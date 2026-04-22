"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";

import { useAuth } from "@/components/platform/auth-context";
import { companionsById } from "@/components/platform/companions";
import { Sidebar, type RecentChat } from "@/components/platform/sidebar";
import { SceneShell } from "@/components/scene/scene-shell";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

type ChatPageProps = {
  companionId: string;
};

function getLatestAssistantReply(history: ChatMessage[]) {
  for (let index = history.length - 1; index >= 0; index -= 1) {
    const message = history[index];

    if (message.role === "assistant" && message.content.trim()) {
      return message.content.trim();
    }
  }

  return "I'm here with you. Show me what you're working on.";
}

function normalizeHistory(value: unknown): ChatMessage[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter(
      (item): item is ChatMessage =>
        typeof item === "object" &&
        item !== null &&
        (item.role === "user" || item.role === "assistant") &&
        typeof item.content === "string",
    )
    .map((item) => ({
      role: item.role,
      content: item.content.trim(),
    }))
    .filter((item) => item.content.length > 0)
    .slice(-10);
}

export function ChatPage({ companionId }: ChatPageProps) {
  const { apiFetch } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [recents, setRecents] = useState<RecentChat[]>([]);
  const [conversation, setConversation] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const companion = companionsById[companionId] || companionsById.nyx;

  const loadRecents = useCallback(async () => {
    try {
      const response = await apiFetch("/chats");
      const payload = (await response.json()) as { recents?: RecentChat[] };
      setRecents(payload.recents || []);
    } catch {
      setRecents([]);
    }
  }, [apiFetch]);

  useEffect(() => {
    let cancelled = false;

    const loadChatData = async () => {
      try {
        const [chatResponse, recentsResponse] = await Promise.all([
          apiFetch(`/chats/${companionId}`),
          apiFetch("/chats"),
        ]);
        const payload = (await chatResponse.json()) as { messages?: unknown };
        const recentsPayload = (await recentsResponse.json()) as {
          recents?: RecentChat[];
        };

        if (!cancelled) {
          setConversation(normalizeHistory(payload.messages));
          setRecents(recentsPayload.recents || []);
        }
      } catch {
        if (!cancelled) {
          setConversation([]);
          setRecents([]);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void loadChatData();

    return () => {
      cancelled = true;
    };
  }, [apiFetch, companionId]);

  const handleDeleteRecent = useCallback(
    async (recentCompanionId: string) => {
      setRecents((current) =>
        current.filter((recent) => recent.companionId !== recentCompanionId),
      );

      try {
        await apiFetch("/chats/save", {
          method: "POST",
          body: JSON.stringify({
            companionId: recentCompanionId,
            messages: [],
            title: "",
          }),
        });
      } catch {
        // Keep the optimistic UI update.
      }
    },
    [apiFetch],
  );

  const handleConversationChange = useCallback(
    async (history: ChatMessage[]) => {
      setConversation(history);

      const firstMeaningfulUserTurn = history.find(
        (message) =>
          message.role === "user" &&
          message.content.trim() &&
          message.content.trim() !== "[Voice note]",
      );

      const title = firstMeaningfulUserTurn
        ? firstMeaningfulUserTurn.content.slice(0, 60)
        : `Session with ${companion.name}`;

      try {
        await apiFetch("/chats/save", {
          method: "POST",
          body: JSON.stringify({
            companionId,
            messages: history,
            title,
          }),
        });
        void loadRecents();
      } catch {
        // Keep the local conversation even if saving fails.
      }

      void apiFetch("/streak/log", { method: "POST" }).catch(() => undefined);
    },
    [apiFetch, companion.name, companionId, loadRecents],
  );

  const latestReply = useMemo(
    () => getLatestAssistantReply(conversation),
    [conversation],
  );

  return (
    <div className="flex h-screen bg-[#0f0f0f] text-[#f1f1f1]">
      <Sidebar
        recents={recents}
        onDeleteRecent={handleDeleteRecent}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      <div className="min-w-0 flex-1">
        {isLoading ? (
          <div className="flex h-full items-center justify-center bg-[#07131a]">
            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#0c1720]/85 px-5 py-4 text-sm text-[#dce7e5] backdrop-blur-sm">
              <Loader2 className="animate-spin" size={18} />
              Preparing your study space with {companion.name}...
            </div>
          </div>
        ) : (
          <SceneShell
            key={companionId}
            initialHistory={conversation}
            initialReply={latestReply}
            onConversationChange={handleConversationChange}
          />
        )}
      </div>
    </div>
  );
}
