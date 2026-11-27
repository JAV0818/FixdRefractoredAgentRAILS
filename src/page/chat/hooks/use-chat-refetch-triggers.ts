// Invalidates chat-related queries via three event-driven triggers:
//  1. AppState "active"  — user foregrounds the app
//  2. CometChat reconnect — websocket recovers after a drop
//  3. Incoming message    — any message arrives on the websocket
//
// No polling. Fires only when something actually happens.

import { useEffect } from "react";
import { AppState } from "react-native";
import { useQueryClient } from "@tanstack/react-query";

import { useCometChatContext } from "@/providers/comet-chat-provider";
import { cometChatService } from "@/services/comet-chat-service";

const CONNECTION_LISTENER_ID = "chat-refetch-connection";
const MESSAGE_LISTENER_ID = "chat-refetch-message";

export const useChatRefetchTriggers = () => {
  const queryClient = useQueryClient();
  const { isCometChatReady } = useCometChatContext();

  useEffect(() => {
    if (!isCometChatReady) return;

    const invalidateAll = () => {
      queryClient.invalidateQueries({ queryKey: ["messages"] });
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
    };

    const invalidateConversations = () => {
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
    };

    // 1. Refetch when CometChat websocket reconnects after a drop.
    cometChatService.addConnectionListener(CONNECTION_LISTENER_ID, {
      onConnected: invalidateAll,
    });

    // 2. Refetch when the app returns to the foreground.
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") invalidateAll();
    });

    // 3. Invalidate the conversations list when any message arrives so the
    //    inbox always reflects the latest message / unread count.
    cometChatService.addMessageListener(MESSAGE_LISTENER_ID, {
      onTextMessageReceived: invalidateConversations,
    });

    return () => {
      cometChatService.removeConnectionListener(CONNECTION_LISTENER_ID);
      subscription.remove();
      cometChatService.removeMessageListener(MESSAGE_LISTENER_ID);
    };
  }, [queryClient, isCometChatReady]);
};
