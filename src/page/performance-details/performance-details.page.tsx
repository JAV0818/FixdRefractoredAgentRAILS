// PerformanceDetailsPage — mechanic's earnings and job history screen.

import { StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { BackHeader } from "@/components";
import { colors } from "@/theme";

import { PERFORMANCE_COPY } from "./performance-details.constants";
import { PerformanceDetailsView } from "./views/performance-details.view";

export const PerformanceDetailsPage = () => (
  <SafeAreaView style={styles.container} edges={["bottom"]}>
    <BackHeader title={PERFORMANCE_COPY.title} />
    <PerformanceDetailsView />
  </SafeAreaView>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
