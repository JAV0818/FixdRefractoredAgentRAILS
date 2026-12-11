// Composition shell for the quote-request wizard.

import { StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { BackHeader } from "@/components";
import { colors } from "@/theme";

import { QuoteRequestView } from "./views";

export const QuoteRequestPage = () => (
  <SafeAreaView style={styles.container} edges={["bottom"]}>
    <BackHeader />
    <QuoteRequestView />
  </SafeAreaView>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
