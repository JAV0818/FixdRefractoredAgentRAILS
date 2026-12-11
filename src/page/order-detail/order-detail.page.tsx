// Composition shell for the shared order-detail screen (customer + provider).

import { StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { BackHeader } from "@/components";
import { colors } from "@/theme";

import { OrderDetailView } from "./views";

export const OrderDetailPage = () => (
  <SafeAreaView style={styles.container} edges={["bottom"]}>
    <BackHeader />
    <OrderDetailView />
  </SafeAreaView>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
