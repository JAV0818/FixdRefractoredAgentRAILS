// DateTimeField — tappable field that opens a bottom-sheet datetime spinner and
// returns the chosen date+time as a timestamp. Single-step picker (mode="datetime")
// so the user picks date and time on one screen. Ref-based onChange avoids
// re-render loops on iOS where the spinner fires onChange on every scroll tick.

import { useRef, useState } from "react";
import { Modal, Pressable, StyleSheet, TouchableOpacity, View } from "react-native";
import { Button, Text } from "react-native-paper";
import { Ionicons } from "@expo/vector-icons";
import DateTimePicker, { type DateTimePickerEvent } from "@react-native-community/datetimepicker";

import { colors, fontSize, fontWeight, radii, spacing } from "@/theme";
import { formatDateTime } from "@/utils/format";

type DateTimeFieldProps = {
  label: string;
  value: number | null;
  onChange: (value: number) => void;
  placeholder?: string;
  minimumDate?: Date;
  maximumDate?: Date;
};

export const DateTimeField = ({
  label,
  value,
  onChange,
  placeholder = "Select date & time",
  minimumDate,
  maximumDate,
}: DateTimeFieldProps) => {
  const [open, setOpen] = useState(false);
  // `draft` is set once on open and passed as the picker's `value` prop.
  // It never updates during scrolling — the ref handles that.
  const [draft, setDraft] = useState<Date>(new Date());
  const selectionRef = useRef<Date>(new Date());

  const start = () => {
    const initial = value ? new Date(value) : (minimumDate ?? new Date());
    selectionRef.current = initial;
    setDraft(initial);
    setOpen(true);
  };

  // Write to ref only — no setState, no re-render, spinner stays free.
  const onSpin = (_event: DateTimePickerEvent, selected?: Date) => {
    if (selected) selectionRef.current = selected;
  };

  const cancel = () => setOpen(false);
  const confirm = () => {
    setOpen(false);
    onChange(selectionRef.current.getTime());
  };

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <TouchableOpacity style={styles.field} onPress={start} activeOpacity={0.7}>
        <Ionicons name="calendar-outline" size={18} color={colors.textSecondary} />
        <Text style={[styles.value, value === null && styles.placeholder]}>
          {value !== null ? formatDateTime(value) : placeholder}
        </Text>
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="slide" onRequestClose={cancel}>
        <Pressable style={styles.backdrop} onPress={cancel}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <Text style={styles.sheetTitle}>Pick date & time</Text>
            <DateTimePicker
              value={draft}
              mode="datetime"
              display="spinner"
              minimumDate={minimumDate}
              maximumDate={maximumDate}
              onChange={onSpin}
              themeVariant="light"
            />
            <View style={styles.actions}>
              <Button onPress={cancel} textColor={colors.textSecondary}>
                Cancel
              </Button>
              <Button mode="contained" onPress={confirm}>
                Done
              </Button>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.xs,
  },
  label: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
  },
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outline,
  },
  value: {
    fontSize: fontSize.base,
    color: colors.textPrimary,
  },
  placeholder: {
    color: colors.textSecondary,
  },
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: colors.overlayDark,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  sheetTitle: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
    textAlign: "center",
  },
  actions: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
});
