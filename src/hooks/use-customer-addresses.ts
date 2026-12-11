// useCustomerAddresses — the signed-in customer's saved addresses, read from
// the shared user-profile query (no extra Firestore listener).

import { useAuthContext } from "@/providers/auth-provider";
import { useUserProfile } from "@/page/auth/hooks/use-user-profile";
import type { SavedAddress } from "@/types/user.interface";

const NO_ADDRESSES: SavedAddress[] = [];

export const useCustomerAddresses = () => {
  const { currentUser } = useAuthContext();
  const { data, isLoading } = useUserProfile(currentUser?.id);
  return { addresses: data?.savedAddresses ?? NO_ADDRESSES, isLoading };
};
