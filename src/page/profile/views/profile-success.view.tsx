// Success view for the profile screen. Owns the contact edit state, the profile
// mutations (avatar / contact / availability), and sign-out. Branches on role to
// render the customer or mechanic sections. The page header lives in the page.

import { useCallback, useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";

import { GlassCard, IconActionButton, KeyboardSafeView } from "@/components";
import { spacing } from "@/theme";
import { TAB_BAR_CLEARANCE } from "@/constants/layout";
import { useImagePicker } from "@/hooks/use-image-picker";
import { useSignOut } from "@/page/auth/hooks/use-sign-out";
import type { SavedAddress, UserProfile, Vehicle } from "@/types/user.interface";
import { addressTitle } from "@/utils/address";
import { vehicleTitle } from "@/utils/vehicle";

import { PROFILE_COPY } from "../profile.constants";
import { displayNameOf, profileSubtitle } from "../utils/profile-format";
import {
  CustomerSections,
  MechanicAvailabilityCard,
  MechanicStatsCard,
  ProfileContactCard,
  ProfileHeader,
  type ContactDraft,
} from "../components";
import { MechanicAboutView } from "./mechanic-about.view";
import { useUpdateAvatar } from "../hooks/use-update-avatar";
import { useUpdateContact } from "../hooks/use-update-contact";
import { useToggleAvailability } from "../hooks/use-toggle-availability";
import { useRemoveAddress } from "../hooks/use-remove-address";
import { useRemoveVehicle } from "../hooks/use-remove-vehicle";

type ProfileSuccessViewProps = {
  profile: UserProfile;
};

const EMPTY_DRAFT: ContactDraft = { firstName: "", lastName: "", phone: "" };

export const ProfileSuccessView = ({ profile }: ProfileSuccessViewProps) => {
  const router = useRouter();
  const pickImage = useImagePicker();
  const updateAvatar = useUpdateAvatar();
  const updateContact = useUpdateContact();
  const toggleAvailability = useToggleAvailability();
  const removeAddress = useRemoveAddress();
  const removeVehicle = useRemoveVehicle();
  const signOut = useSignOut();

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<ContactDraft>(EMPTY_DRAFT);

  const onChangePhoto = useCallback(async () => {
    const picked = await pickImage(1);
    if (picked.length) updateAvatar.mutate(picked[0]);
  }, [pickImage, updateAvatar]);

  const onEdit = useCallback(() => {
    setDraft({
      firstName: profile.firstName ?? "",
      lastName: profile.lastName ?? "",
      phone: profile.phone ?? "",
    });
    setEditing(true);
  }, [profile.firstName, profile.lastName, profile.phone]);

  const onCancel = useCallback(() => setEditing(false), []);

  const onChangeField = useCallback((field: keyof ContactDraft, value: string) => {
    setDraft((prev) => ({ ...prev, [field]: value }));
  }, []);

  const onSave = useCallback(() => {
    updateContact.mutate(
      {
        firstName: draft.firstName.trim() || null,
        lastName: draft.lastName.trim() || null,
        phone: draft.phone.trim() || null,
      },
      { onSuccess: () => setEditing(false) },
    );
  }, [draft, updateContact]);

  const onToggleAvailability = useCallback(
    (next: boolean) => toggleAvailability.mutate(next),
    [toggleAvailability],
  );

  const onAddVehicle = useCallback(
    () => router.push("/(customer-tabs)/profile/add-vehicle"),
    [router],
  );

  const onRemoveVehicle = useCallback(
    (vehicle: Vehicle) => {
      Alert.alert(
        PROFILE_COPY.removeVehicleTitle,
        PROFILE_COPY.removeVehicleMessage(vehicleTitle(vehicle)),
        [
          { text: PROFILE_COPY.cancel, style: "cancel" },
          {
            text: PROFILE_COPY.removeVehicleConfirm,
            style: "destructive",
            onPress: () => removeVehicle.mutate(vehicle.id),
          },
        ],
      );
    },
    [removeVehicle],
  );

  const onRemoveAddress = useCallback(
    (address: SavedAddress) => {
      Alert.alert(
        PROFILE_COPY.removeAddressTitle,
        PROFILE_COPY.removeAddressMessage(addressTitle(address)),
        [
          { text: PROFILE_COPY.cancel, style: "cancel" },
          {
            text: PROFILE_COPY.removeAddressConfirm,
            style: "destructive",
            onPress: () => removeAddress.mutate(address.id),
          },
        ],
      );
    },
    [removeAddress],
  );

  const onSignOut = useCallback(() => signOut.mutate(), [signOut]);

  // The mechanic cards + toolbar need a saved providerProfile.
  const showsMechanicSection = profile.role === "provider" && !!profile.providerProfile;

  return (
    <KeyboardSafeView contentContainerStyle={styles.content}>
      <ProfileHeader
        name={displayNameOf(profile)}
        subtitle={profileSubtitle(profile)}
        photoUrl={profile.photoUrl}
        isUploading={updateAvatar.isPending}
        onChangePhoto={onChangePhoto}
      />

      <ProfileContactCard
        email={profile.email}
        displayName={displayNameOf(profile)}
        phone={profile.phone}
        editing={editing}
        draft={draft}
        saving={updateContact.isPending}
        onChange={onChangeField}
        onEdit={onEdit}
        onSave={onSave}
        onCancel={onCancel}
      />

      {showsMechanicSection && profile.providerProfile ? (
        <>
          <MechanicAvailabilityCard
            isAvailable={profile.providerProfile.isAvailable}
            pending={toggleAvailability.isPending}
            onToggle={onToggleAvailability}
          />
          <MechanicAboutView provider={profile.providerProfile} />
          <MechanicStatsCard provider={profile.providerProfile} />

          <GlassCard style={styles.toolbarCard}>
            <View style={styles.toolbar}>
              <IconActionButton
                icon="pencil-outline"
                label={PROFILE_COPY.editProfileLabel}
                onPress={() => router.push("/(provider-tabs)/profile/edit")}
              />
              <IconActionButton
                icon="chart-bar"
                label={PROFILE_COPY.performanceLabel}
                onPress={() => router.push("/(provider-tabs)/profile/performance")}
              />
              <IconActionButton
                icon="lock-outline"
                label={PROFILE_COPY.changePasswordLabel}
                onPress={() => router.push("/(provider-tabs)/profile/change-password")}
              />
              <IconActionButton
                icon="logout"
                label={PROFILE_COPY.signOutLabel}
                onPress={onSignOut}
                destructive
                loading={signOut.isPending}
                disabled={signOut.isPending}
              />
            </View>
          </GlassCard>
        </>
      ) : null}

      {profile.role === "customer" ? (
        <CustomerSections
          vehicles={profile.vehicles ?? []}
          addresses={profile.savedAddresses ?? []}
          averageRating={profile.averageRating}
          totalRatingsCount={profile.totalRatingsCount}
          completedOrdersCount={profile.completedOrdersCount}
          removingVehicleId={removeVehicle.isPending ? (removeVehicle.variables ?? null) : null}
          removingAddressId={removeAddress.isPending ? (removeAddress.variables ?? null) : null}
          onAddVehicle={onAddVehicle}
          onRemoveVehicle={onRemoveVehicle}
          onRemoveAddress={onRemoveAddress}
        />
      ) : null}

      {/* Everyone except a fully set-up mechanic (whose toolbar above has its own
          sign-out) gets this — customers, owners, and also a mechanic who hasn't
          finished onboarding yet or has no role, so nobody is ever stuck signed in. */}
      {!showsMechanicSection ? (
        <GlassCard style={styles.toolbarCard}>
          <View style={styles.toolbar}>
            <IconActionButton
              icon="logout"
              label={PROFILE_COPY.signOutLabel}
              onPress={onSignOut}
              destructive
              loading={signOut.isPending}
              disabled={signOut.isPending}
            />
          </View>
        </GlassCard>
      ) : null}
    </KeyboardSafeView>
  );
};

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: TAB_BAR_CLEARANCE,
  },
  toolbarCard: {
    paddingVertical: spacing.md,
  },
  toolbar: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "flex-start",
  },
});
