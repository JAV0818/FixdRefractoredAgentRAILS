// useAddAddress — save a new address to the signed-in customer's profile
// and patch the profile query cache (identical pattern to useAddVehicle).

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useAuthContext } from "@/providers/auth-provider";
import { userService } from "@/services/user-service";
import type { SavedAddressInput, UserProfile } from "@/types/user.interface";

export const useAddAddress = () => {
  const queryClient = useQueryClient();
  const { currentUser } = useAuthContext();
  return useMutation({
    mutationFn: (input: SavedAddressInput) => {
      if (!currentUser) throw new Error("Not authenticated");
      return userService.addAddress(currentUser.id, input);
    },
    onSuccess: (savedAddresses) => {
      queryClient.setQueryData<UserProfile | null>(["userProfile", currentUser?.id], (old) =>
        old ? { ...old, savedAddresses } : old,
      );
    },
  });
};
