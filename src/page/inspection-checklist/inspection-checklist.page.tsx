// Composition shell for the mechanic's inspection checklist.

import { StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { BackHeader } from "@/components";
import { colors } from "@/theme";

import { INSPECTION_COPY } from "./inspection-checklist.constants";
import { InspectionChecklistView } from "./views";

export const InspectionChecklistPage = () => (
  <SafeAreaView style={styles.container} edges={["bottom"]}>
    <BackHeader title={INSPECTION_COPY.title} />
    <InspectionChecklistView />
  </SafeAreaView>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
