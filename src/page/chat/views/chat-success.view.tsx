// Success state for the shared chat screen. Renders the conversation header,
// message list, order context header (when linked), and the message input bar.

import { useCallback, useMemo } from "react";
import { FlatList, StyleSheet, TouchableOpacity, View } from "react-native";
import { useRouter } from "expo-router";
import { Text } from "react-native-paper";
import { Ionicons } from "@expo/vector-icons";

import { BackHeader, GlassCard, KeyboardSafeView, MessageBubble, MessageInputBar } from "@/components";
import { TAB_BAR_CLEARANCE } from "@/constants/layout";
import { useConversations } from "@/page/chat/hooks/use-conversations";
import { useUserProfile } from "@/page/auth/hooks/use-user-profile";
import { useOrder } from "@/hooks/use-order";
import { useAuthContext } from "@/providers/auth-provider";
import { colors, fontSize, fontWeight, spacing } from "@/theme";
import { formatDateTime } from "@/utils/format";
import type { CometChatMessage } from "@/services/comet-chat-service";

import { CHAT_COPY } from "../chat.constants";

type ChatSuccessViewProps = {
  conversationId: string;
  currentUserId?: string;
  isSending: boolean;
  messages: CometChatMessage[];
  onSend: (text: string) => void;
  orderId?: string;
};

export const ChatSuccessView = ({
  conversationId,
  currentUserId,
  isSending,
  messages,
  onSend,
  orderId,
}: ChatSuccessViewProps) => {
  const { role } = useAuthContext();
  const router = useRouter();
  const { data: conversations } = useConversations();
  const { data: order } = useOrder(orderId);
  const { data: otherProfile } = useUserProfile(conversationId);

  const otherPartyName = useMemo(() => {
    // Order-linked chats: always show the customer's name from the order,
    // never the raw CometChat UID.
    if (order?.customerName) {
      return order.customerName;
    }

    if (otherProfile) {
      const fullName = [otherProfile.firstName, otherProfile.lastName].filter(Boolean).join(" ").trim();
      return fullName || otherProfile.email || CHAT_COPY.headerPlaceholder;
    }

    const match = conversations?.find(
      (conversation) => conversation.conversationWith.uid === conversationId,
    );

    const cometChatName = match?.conversationWith.name;
    if (cometChatName && !cometChatName.includes("_") && cometChatName.length < 30) {
      return cometChatName;
    }

    return CHAT_COPY.headerPlaceholder;
  }, [conversations, conversationId, order?.customerName, otherProfile]);

  const handleOrderPress = useCallback(() => {
    if (!orderId) return;

    const path =
      role === "provider"
        ? `/(provider-tabs)/queue/${orderId}`
        : `/(customer-tabs)/requests/${orderId}`;

    router.push(path as any);
  }, [orderId, role, router]);

  const renderItem = useCallback(
    ({ item }: { item: CometChatMessage }) => {
      const isOwn = item.senderUid.toLowerCase() === (currentUserId ?? "").toLowerCase();
      return (
        <MessageBubble
          message={item}
          isOwnMessage={isOwn}
          senderName={isOwn ? undefined : otherPartyName}
          senderPhotoUrl={isOwn ? undefined : (item.senderAvatar ?? otherProfile?.photoUrl ?? undefined)}
        />
      );
    },
    [currentUserId, otherPartyName, otherProfile?.photoUrl],
  );

  const orderLocation = useMemo(() => {
    if (!order?.locationDetails) return null;
    const { address, city, state, zip } = order.locationDetails;
    return [address, city, state, zip].filter(Boolean).join(", ");
  }, [order?.locationDetails]);

  return (
    <>
      <BackHeader title={otherPartyName} />
      <KeyboardSafeView scrollable={false} style={styles.container}>
        {order ? (
          <TouchableOpacity activeOpacity={0.8} onPress={handleOrderPress}>
            <GlassCard style={styles.orderHeader}>
              <View style={styles.orderHeaderRow}>
                <Ionicons name="car-outline" size={20} color={colors.primary} />
                <Text style={styles.orderHeaderTitle}>{order.vehicleInfo}</Text>
              </View>

              <View style={styles.orderHeaderRow}>
                <Ionicons name="person-outline" size={16} color={colors.textSecondary} />
                <Text style={styles.orderHeaderText}>{order.customerName}</Text>
              </View>

              {orderLocation ? (
                <View style={styles.orderHeaderRow}>
                  <Ionicons name="location-outline" size={16} color={colors.textSecondary} />
                  <Text style={styles.orderHeaderText} numberOfLines={1}>
                    {orderLocation}
                  </Text>
                </View>
              ) : null}

              {order.scheduledAt ? (
                <View style={styles.orderHeaderRow}>
                  <Ionicons name="time-outline" size={16} color={colors.textSecondary} />
                  <Text style={styles.orderHeaderText}>{formatDateTime(order.scheduledAt)}</Text>
                </View>
              ) : null}
            </GlassCard>
          </TouchableOpacity>
        ) : null}

        {messages.length === 0 ? (
          <View style={styles.empty}>
            <Text variant="titleMedium" style={styles.emptyTitle}>
              {CHAT_COPY.emptyTitle}
            </Text>
            <Text variant="bodyMedium" style={styles.emptyBody}>
              {CHAT_COPY.emptyBody}
            </Text>
          </View>
        ) : (
          <FlatList
            style={styles.list}
            contentContainerStyle={styles.listContent}
            data={messages}
            inverted
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          />
        )}

        <View style={styles.inputBarContainer}>
          <MessageInputBar onSend={onSend} isLoading={isSending} />
        </View>
      </KeyboardSafeView>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  empty: {
    alignItems: "center",
    flex: 1,
    gap: spacing.sm,
    justifyContent: "center",
    padding: spacing.lg,
  },
  emptyBody: {
    color: colors.textSecondary,
    textAlign: "center",
  },
  emptyTitle: {
    color: colors.textPrimary,
  },
  inputBarContainer: {
    marginBottom: TAB_BAR_CLEARANCE,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingVertical: spacing.md,
  },
  orderHeader: {
    gap: spacing.xs,
    margin: spacing.md,
    marginBottom: 0,
  },
  orderHeaderRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
  },
  orderHeaderText: {
    color: colors.textSecondary,
    flex: 1,
    fontSize: fontSize.sm,
  },
  orderHeaderTitle: {
    color: colors.textPrimary,
    flex: 1,
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
  },
});
