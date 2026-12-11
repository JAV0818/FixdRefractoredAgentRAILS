// User service — the only file that reads/writes the `users` Firestore collection.
// Hooks call these; views and components never import this directly.

import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "./firebase";
import {
  MAX_ADDRESSES,
  MAX_VEHICLES,
  type MechanicProfile,
  type ProviderDetails,
  type SavedAddress,
  type SavedAddressInput,
  type UserProfile,
  type UserRole,
  type Vehicle,
  type VehicleInput,
} from "@/types/user.interface";

// Coerce a possibly-partial provider profile (older / hand-edited docs) into a
// fully-formed ProviderDetails so the UI never reads an undefined field.
const normalizeProviderProfile = (raw: unknown): ProviderDetails | undefined => {
  if (!raw || typeof raw !== "object") return undefined;
  const p = raw as Partial<ProviderDetails>;
  return {
    bio: p.bio ?? "",
    isAvailable: p.isAvailable ?? true,
    specialties: Array.isArray(p.specialties) ? p.specialties : [],
    averageRating: p.averageRating ?? 0,
    totalEarnings: p.totalEarnings ?? 0,
    totalJobsCompleted: p.totalJobsCompleted ?? 0,
    totalRatingsCount: p.totalRatingsCount ?? 0,
    yearsExperience: p.yearsExperience ?? 0,
  };
};

// Vehicles saved before ids existed have none. Backfill a deterministic id from
// the array position so the UI always has a stable key; the next add/remove
// transaction persists the backfilled ids.
const normalizeVehicles = (raw: unknown): Vehicle[] => {
  if (!Array.isArray(raw)) return [];
  return raw.map((v, i) => ({ ...(v as Vehicle), id: (v as Partial<Vehicle>).id ?? `legacy-${i}` }));
};

// Addresses saved before ids existed have none — same backfill as vehicles.
const normalizeAddresses = (raw: unknown): SavedAddress[] => {
  if (!Array.isArray(raw)) return [];
  return raw.map((a, i) => ({ ...(a as SavedAddress), id: (a as Partial<SavedAddress>).id ?? `legacy-${i}` }));
};

const mapToMechanicProfile = (id: string, data: Record<string, unknown>): MechanicProfile => {
  const firstName = (data.firstName as string | null) ?? "";
  const lastName = (data.lastName as string | null) ?? "";
  return {
    uid: id,
    name: `${firstName} ${lastName}`.trim() || (data.email as string) || id,
    email: (data.email as string) ?? "",
    isActive: (data.isActive as boolean | undefined) ?? true,
    providerProfile: normalizeProviderProfile(data.providerProfile) ?? {
      averageRating: 0,
      bio: "",
      isAvailable: true,
      specialties: [],
      totalEarnings: 0,
      totalJobsCompleted: 0,
      totalRatingsCount: 0,
      yearsExperience: 0,
    },
  };
};

type MechanicProfileData = {
  bio: string;
  specialties: string[];
  yearsExperience: number;
};

export const userService = {
  async getProfile(userId: string): Promise<UserProfile | undefined> {
    const ref = doc(db, "users", userId);
    const snap = await getDoc(ref);
    if (!snap.exists()) return undefined;
    const data = snap.data();
    // Default the aggregates so docs created before these fields read safely.
    return {
      ...(data as UserProfile),
      id: snap.id,
      completedOrdersCount: data.completedOrdersCount ?? 0,
      averageRating: data.averageRating ?? null,
      totalRatingsCount: data.totalRatingsCount ?? 0,
      // A provider doc with a partial providerProfile would otherwise crash the
      // profile screen (e.g. specialties missing → .map on undefined).
      providerProfile: normalizeProviderProfile(data.providerProfile),
      savedAddresses: data.savedAddresses === undefined ? undefined : normalizeAddresses(data.savedAddresses),
      vehicles: data.vehicles === undefined ? undefined : normalizeVehicles(data.vehicles),
    };
  },

  async upsertProfile(profile: UserProfile): Promise<void> {
    const ref = doc(db, "users", profile.id);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, { ...profile, updatedAt: Date.now() });
    } else {
      await setDoc(ref, { ...profile, updatedAt: Date.now() });
    }
  },

  // Appends a vehicle (id generated here). Runs in a transaction so the
  // MAX_VEHICLES cap holds even with concurrent writes from two devices.
  // Returns the updated list so callers can patch their cache without a refetch.
  async addVehicle(userId: string, input: VehicleInput): Promise<Vehicle[]> {
    const ref = doc(db, "users", userId);
    const vehicle: Vehicle = { ...input, id: doc(collection(db, "users")).id };
    return runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      const vehicles = normalizeVehicles(snap.data()?.vehicles);
      if (vehicles.length >= MAX_VEHICLES) throw new Error("Vehicle limit reached");
      const next = [...vehicles, vehicle];
      tx.update(ref, { vehicles: next, updatedAt: Date.now() });
      return next;
    });
  },

  // Removes a vehicle by id. Filtering by id (not arrayRemove's deep equality)
  // can't silently miss on a stale or legacy object.
  async removeVehicle(userId: string, vehicleId: string): Promise<Vehicle[]> {
    const ref = doc(db, "users", userId);
    return runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      const vehicles = normalizeVehicles(snap.data()?.vehicles).filter((v) => v.id !== vehicleId);
      tx.update(ref, { vehicles, updatedAt: Date.now() });
      return vehicles;
    });
  },

  // Appends a saved address (id generated here). Transactional so the
  // MAX_ADDRESSES cap holds even with concurrent writes.
  async addAddress(userId: string, input: SavedAddressInput): Promise<SavedAddress[]> {
    const ref = doc(db, "users", userId);
    const saved: SavedAddress = { ...input, id: doc(collection(db, "users")).id };
    return runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      const addresses = normalizeAddresses(snap.data()?.savedAddresses);
      if (addresses.length >= MAX_ADDRESSES) throw new Error("Address limit reached");
      const next = [...addresses, saved];
      tx.update(ref, { savedAddresses: next, updatedAt: Date.now() });
      return next;
    });
  },

  // Removes a saved address by id.
  async removeAddress(userId: string, addressId: string): Promise<SavedAddress[]> {
    const ref = doc(db, "users", userId);
    return runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      const addresses = normalizeAddresses(snap.data()?.savedAddresses).filter((a) => a.id !== addressId);
      tx.update(ref, { savedAddresses: addresses, updatedAt: Date.now() });
      return addresses;
    });
  },

  async saveMechanicProfile(userId: string, profile: MechanicProfileData): Promise<void> {
    const ref = doc(db, "users", userId);
    await updateDoc(ref, {
      providerProfile: {
        ...profile,
        isAvailable: true,
        averageRating: 0,
        totalJobsCompleted: 0,
        totalRatingsCount: 0,
        totalEarnings: 0,
      },
      updatedAt: Date.now(),
    });
  },

  async completeOnboarding(userId: string, role: UserRole): Promise<void> {
    const ref = doc(db, "users", userId);
    await updateDoc(ref, {
      role,
      hasCompletedOnboarding: true,
      updatedAt: Date.now(),
    });
  },

  // One-time test helper: promote an existing Firebase Auth user to owner so
  // the admin tab group can be exercised locally. Never called from in-app UI.
  async setOwnerRole(userId: string): Promise<void> {
    const ref = doc(db, "users", userId);
    await updateDoc(ref, {
      role: "owner",
      hasCompletedOnboarding: true,
      updatedAt: Date.now(),
    });
  },

  // Profile edits — identity/contact fields the user can change from their
  // profile screen.
  async updateContactInfo(
    userId: string,
    info: { firstName: string | null; lastName: string | null; phone: string | null },
  ): Promise<void> {
    await updateDoc(doc(db, "users", userId), { ...info, updatedAt: Date.now() });
  },

  async updatePhotoUrl(userId: string, photoUrl: string): Promise<void> {
    await updateDoc(doc(db, "users", userId), { photoUrl, updatedAt: Date.now() });
  },

  // Mechanic availability toggle. Dot-notation patches just the nested flag
  // without clobbering the rest of providerProfile.
  async setAvailability(userId: string, isAvailable: boolean): Promise<void> {
    await updateDoc(doc(db, "users", userId), {
      "providerProfile.isAvailable": isAvailable,
      updatedAt: Date.now(),
    });
  },

  // Customer search — used by the mechanic's custom-quote flow to find a
  // customer by name or phone. Firestore doesn't support full-text search so
  // this fetches the first 100 customers and filters client-side.
  // TODO(M10): swap for a proper search index (Algolia / Typesense) once the
  // user base grows beyond a few hundred customers.
  async searchCustomers(term: string): Promise<UserProfile[]> {
    const q = query(
      collection(db, "users"),
      where("role", "==", "customer"),
      where("hasCompletedOnboarding", "==", true),
      limit(100),
    );
    const snap = await getDocs(q);
    const lower = term.toLowerCase().trim();
    return snap.docs
      .map((d) => ({ ...(d.data() as UserProfile), id: d.id }))
      .filter((u) => {
        const name = `${u.firstName ?? ""} ${u.lastName ?? ""}`.toLowerCase();
        const phone = u.phone ?? "";
        return name.includes(lower) || phone.includes(lower);
      });
  },

  // Mechanic edits their About section (bio + specialties). Dot-notation patches
  // just these nested fields, leaving the rest of providerProfile intact.
  async updateMechanicAbout(
    userId: string,
    about: { bio: string; specialties: string[] },
  ): Promise<void> {
    await updateDoc(doc(db, "users", userId), {
      "providerProfile.bio": about.bio,
      "providerProfile.specialties": about.specialties,
      updatedAt: Date.now(),
    });
  },

  // Full provider profile edit — bio, specialties, and yearsExperience.
  // Dot-notation patches each nested field individually so we don't clobber
  // stats or availability.
  async updateProviderProfile(
    userId: string,
    data: { bio: string; specialties: string[]; yearsExperience: number },
  ): Promise<void> {
    await updateDoc(doc(db, "users", userId), {
      "providerProfile.bio": data.bio,
      "providerProfile.specialties": data.specialties,
      "providerProfile.yearsExperience": data.yearsExperience,
      updatedAt: Date.now(),
    });
  },

  // Owner/admin: list every mechanic account, newest first.
  async getMechanics(): Promise<MechanicProfile[]> {
    const q = query(
      collection(db, "users"),
      where("role", "==", "provider"),
      orderBy("createdAt", "desc"),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapToMechanicProfile(d.id, d.data()));
  },

  // Owner/admin: live stream the mechanics list so availability/status changes
  // made by mechanics or other admins appear without a manual refresh.
  subscribeToMechanics(
    onData: (mechanics: MechanicProfile[]) => void,
    onError: (error: Error) => void,
  ): Unsubscribe {
    const q = query(
      collection(db, "users"),
      where("role", "==", "provider"),
      orderBy("createdAt", "desc"),
    );
    return onSnapshot(
      q,
      (snap) => onData(snap.docs.map((d) => mapToMechanicProfile(d.id, d.data()))),
      onError,
    );
  },

  // Owner/admin: live stream a single mechanic profile.
  subscribeToMechanic(
    providerId: string,
    onData: (mechanic: MechanicProfile | undefined) => void,
    onError: (error: Error) => void,
  ): Unsubscribe {
    return onSnapshot(
      doc(db, "users", providerId),
      (snap) => onData(snap.exists() ? mapToMechanicProfile(snap.id, snap.data()) : undefined),
      onError,
    );
  },

  // Owner/admin: enable or disable a mechanic account.
  async toggleMechanicActive(providerId: string, isActive: boolean): Promise<void> {
    await updateDoc(doc(db, "users", providerId), {
      isActive,
      updatedAt: Date.now(),
    });
  },
};
