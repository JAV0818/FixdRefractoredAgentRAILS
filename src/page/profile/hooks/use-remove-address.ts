// useRemoveAddress — remove a saved address (by id) from the signed-in
// customer's profile and patch the profile query cache.

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useAuthContext } from "@/providers/auth-provider";
import { userService } from "@/services/user-service";
import type { UserProfile } from "@/types/user.interface";

export const useRemoveAddress = () => {
  const queryClient = useQueryClient();
  const { currentUser } = useAuthContext();
  return useMutation({
    mutationFn: (addressId: string) => {
      if (!currentUser) throw new Error("Not authenticated");
      return userService.removeAddress(currentUser.id, addressId);
    },
    onSuccess: (savedAddresses) => {
      queryClient.setQueryData<UserProfile | null>(["userProfile", currentUser?.id], (old) =>
        old ? { ...old, savedAddresses } : old,
      );
    },
  });
};
