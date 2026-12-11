// Composition shell for the mechanic's quote builder.

import { StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { BackHeader } from "@/components";
import { colors } from "@/theme";

import { QUOTE_BUILDER_COPY } from "./quote-builder.constants";
import { QuoteBuilderView } from "./views";

export const QuoteBuilderPage = () => (
  <SafeAreaView style={styles.container} edges={["bottom"]}>
    <BackHeader title={QUOTE_BUILDER_COPY.title} />
    <QuoteBuilderView />
  </SafeAreaView>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
