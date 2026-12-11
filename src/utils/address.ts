// Pure formatters for a SavedAddress. Shared by the profile card and the
// quote wizard's address picker.

import type { SavedAddress } from "@/types/user.interface";

// "Home" or "123 Main St" if no label
export const addressTitle = (a: SavedAddress) => a.label || a.address;

// "123 Main St, Portland, OR 97201"
export const addressDetail = (a: SavedAddress) => {
  const stateZip = [a.state, a.zip].filter(Boolean).join(" ");
  return [a.address, a.city, stateZip].filter(Boolean).join(", ");
};
