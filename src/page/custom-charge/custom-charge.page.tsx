// Composition shell for the mechanic's custom-charge screen.

import { StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { BackHeader } from "@/components";
import { colors } from "@/theme";

import { CUSTOM_CHARGE_COPY } from "./custom-charge.constants";
import { CustomChargeView } from "./views";

export const CustomChargePage = () => (
  <SafeAreaView style={styles.container} edges={["bottom"]}>
    <BackHeader title={CUSTOM_CHARGE_COPY.title} />
    <CustomChargeView />
  </SafeAreaView>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
