// AddressPicker — selectable list of saved addresses plus a "save this address"
// checkbox when entering a new one. Dumb: data in, events out.

import { memo } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Checkbox, Text } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import { colors, fontSize, fontWeight, radii, spacing } from "@/theme";
import type { SavedAddress } from "@/types/user.interface";
import { addressDetail, addressTitle } from "@/utils/address";

import { QUOTE_REQUEST_COPY } from "../quote-request.constants";

type AddressPickerProps = {
  addresses: SavedAddress[];
  selected: string | null;
  onSelect: (address: SavedAddress) => void;
  onClearSelection: () => void;
  saveChecked: boolean;
  onToggleSave: () => void;
  showSaveOption: boolean;
};

export const AddressPicker = memo(function AddressPicker({
  addresses,
  selected,
  onSelect,
  onClearSelection,
  saveChecked,
  onToggleSave,
  showSaveOption,
}: AddressPickerProps) {
  const { addressPicker } = QUOTE_REQUEST_COPY;

  if (addresses.length === 0 && !showSaveOption) return null;

  return (
    <View style={styles.list}>
      {addresses.map((a) => {
        const isSelected = a.id === selected;
        const detail = addressDetail(a);
        return (
          <TouchableOpacity
            key={a.id}
            activeOpacity={0.7}
            onPress={() => (isSelected ? onClearSelection() : onSelect(a))}
            style={[styles.row, isSelected && styles.rowSelected]}
          >
            <View style={styles.text}>
              <Text style={styles.name}>{addressTitle(a)}</Text>
              {detail !== a.address || a.label ? (
                <Text style={styles.detail}>{detail}</Text>
              ) : null}
            </View>
            {isSelected ? (
              <MaterialCommunityIcons name="check-circle" size={22} color={colors.primary} />
            ) : null}
          </TouchableOpacity>
        );
      })}

      {selected ? (
        <TouchableOpacity activeOpacity={0.7} onPress={onClearSelection} style={styles.addRow}>
          <MaterialCommunityIcons name="map-marker-plus-outline" size={20} color={colors.primary} />
          <Text style={styles.addText}>{addressPicker.enterNew}</Text>
        </TouchableOpacity>
      ) : null}

      {showSaveOption && !selected ? (
        <TouchableOpacity activeOpacity={0.7} onPress={onToggleSave} style={styles.saveRow}>
          <Checkbox.Android
            status={saveChecked ? "checked" : "unchecked"}
            onPress={onToggleSave}
            color={colors.primary}
          />
          <Text style={styles.saveText}>{addressPicker.saveLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  list: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.outline,
    padding: spacing.lg,
  },
  rowSelected: {
    borderColor: colors.primary,
    borderWidth: 2,
  },
  text: {
    flex: 1,
    gap: spacing.xxs,
  },
  name: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.medium,
    color: colors.textPrimary,
  },
  detail: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
  },
  addRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.primary,
    padding: spacing.lg,
  },
  addText: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.medium,
    color: colors.primary,
  },
  saveRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  saveText: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
  },
});
