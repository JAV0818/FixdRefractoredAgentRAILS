// Composition shell for the admin mechanic detail screen.

import { StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { BackHeader } from "@/components";
import { colors } from "@/theme";

import { MECHANIC_DETAIL_COPY } from "./mechanic-detail.constants";
import { MechanicDetailView } from "./views";

export const MechanicDetailPage = () => (
  <SafeAreaView style={styles.container} edges={["bottom"]}>
    <BackHeader title={MECHANIC_DETAIL_COPY.title} />
    <MechanicDetailView />
  </SafeAreaView>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
