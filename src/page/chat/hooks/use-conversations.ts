import { useQuery } from "@tanstack/react-query";

import { useCometChatContext } from "@/providers/comet-chat-provider";
import { cometChatService } from "@/services/comet-chat-service";

import type { CometChatConversation } from "@/services/comet-chat-service";

export const useConversations = () => {
  const { isCometChatReady } = useCometChatContext();

  return useQuery<CometChatConversation[], Error>({
    queryKey: ["conversations"],
    queryFn: () => cometChatService.getConversations(),
    enabled: isCometChatReady,
  });
};
