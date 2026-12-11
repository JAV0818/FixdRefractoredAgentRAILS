// Composition shell for the mechanic's custom-quote wizard.

import { StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { BackHeader } from "@/components";
import { colors } from "@/theme";

import { MECHANIC_CUSTOM_QUOTE_COPY } from "./mechanic-custom-quote.constants";
import { MechanicCustomQuoteView } from "./views";

export const MechanicCustomQuotePage = () => (
  <SafeAreaView style={styles.container} edges={["bottom"]}>
    <BackHeader title={MECHANIC_CUSTOM_QUOTE_COPY.title} />
    <MechanicCustomQuoteView />
  </SafeAreaView>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
