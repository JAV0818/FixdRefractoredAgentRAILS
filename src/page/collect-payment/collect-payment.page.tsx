// Composition shell for the provider collect-payment screen.

import { StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { BackHeader } from "@/components";
import { colors } from "@/theme";

import { COLLECT_PAYMENT_COPY } from "./collect-payment.constants";
import { CollectPaymentView } from "./views";

export const CollectPaymentPage = () => (
  <SafeAreaView style={styles.container} edges={["bottom"]}>
    <BackHeader title={COLLECT_PAYMENT_COPY.title} />
    <CollectPaymentView />
  </SafeAreaView>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
