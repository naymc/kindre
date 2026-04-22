"use client";

import { FormEvent, useState } from "react";
import { Mic, PhoneOff, Plus } from "lucide-react";

import { useVoiceCall } from "@/lib/voice/use-voice-call";

const SolidSendLine = ({ className }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="currentColor"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
  </svg>
);

const SolidPhone = ({ className }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="currentColor"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z" />
  </svg>
);

const polyChamferOuter =
  "polygon(2rem 0px, calc(100% - 2rem) 0px, 100% 2rem, 100% calc(100% - 2rem), calc(100% - 2rem) 100%, 2rem 100%, 0px calc(100% - 2rem), 0px 2rem)";
const polyChamferInner =
  "polygon(1.8rem 0px, calc(100% - 1.8rem) 0px, 100% 1.8rem, 100% calc(100% - 1.8rem), calc(100% - 1.8rem) 100%, 1.8rem 100%, 0px calc(100% - 1.8rem), 0px 1.8rem)";
const polyChamferInput =
  "polygon(0.85rem 0px, calc(100% - 0.85rem) 0px, 100% 0.85rem, 100% calc(100% - 0.85rem), calc(100% - 0.85rem) 100%, 0.85rem 100%, 0px calc(100% - 0.85rem), 0px 0.85rem)";
const polyOctagon =
  "polygon(28% 0%, 72% 0%, 100% 28%, 100% 72%, 72% 100%, 28% 100%, 0% 72%, 0% 28%)";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

type ChatSuccessResponse = {
  reply: string;
};

type ChatErrorResponse = {
  error: string;
};

type DialogueBoxProps = {
  initialHistory?: ChatMessage[];
  initialReply?: string;
  onConversationChange?: (
    history: ChatMessage[],
    latestReply: string,
  ) => void;
  onInteractionComplete?: () => void;
};

function isChatSuccessResponse(value: unknown): value is ChatSuccessResponse {
  return (
    typeof value === "object" &&
    value !== null &&
    "reply" in value &&
    typeof value.reply === "string"
  );
}

function isChatErrorResponse(value: unknown): value is ChatErrorResponse {
  return (
    typeof value === "object" &&
    value !== null &&
    "error" in value &&
    typeof value.error === "string"
  );
}

function getLatestAssistantReply(history: ChatMessage[]) {
  for (let index = history.length - 1; index >= 0; index -= 1) {
    const message = history[index];

    if (message.role === "assistant" && message.content.trim()) {
      return message.content.trim();
    }
  }

  return "I'm here with you. Show me what you're working on.";
}

export function DialogueBox({
  initialHistory = [],
  initialReply,
  onConversationChange,
  onInteractionComplete,
}: DialogueBoxProps) {
  const [inputText, setInputText] = useState("");
  const [latestReply, setLatestReply] = useState(
    initialReply?.trim() || getLatestAssistantReply(initialHistory),
  );
  const [history, setHistory] = useState<ChatMessage[]>(() =>
    initialHistory.slice(-10),
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [textErrorMessage, setTextErrorMessage] = useState<string | null>(null);
  const voiceCall = useVoiceCall({
    initialHistory,
    onAssistantReply: (reply, nextHistory) => {
      setLatestReply(reply);
      setHistory(nextHistory);
      onConversationChange?.(nextHistory, reply);
      onInteractionComplete?.();
    },
  });

  const displayedReply = voiceCall.liveTranscript.trim() || latestReply;
  const activeErrorMessage = voiceCall.errorMessage || textErrorMessage;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const message = inputText.trim();

    if (!message || isSubmitting) {
      return;
    }

    void (async () => {
      setIsSubmitting(true);
      setTextErrorMessage(null);

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            message,
            history,
          }),
        });

        const payload: unknown = await response.json();

        if (!response.ok || !isChatSuccessResponse(payload)) {
          const error = isChatErrorResponse(payload)
            ? payload.error
            : "Unable to reach Frost right now.";

          throw new Error(error);
        }

        const reply = payload.reply.trim();
        const nextMessages: ChatMessage[] = [
          { role: "user", content: message },
          { role: "assistant", content: reply },
        ];
        const updatedHistory = [...history, ...nextMessages].slice(-10);

        setLatestReply(reply);
        setHistory(updatedHistory);
        onConversationChange?.(updatedHistory, reply);
        onInteractionComplete?.();
        setInputText("");
      } catch (error) {
        setTextErrorMessage(
          error instanceof Error
            ? error.message
            : "Unable to reach Frost right now.",
        );
      } finally {
        setIsSubmitting(false);
      }
    })();
  };

  return (
    <div className="absolute inset-x-0 bottom-2 z-30 px-3 sm:bottom-4 sm:px-6 lg:bottom-5">
      <div className="mx-auto w-full max-w-[1420px]">
        <div className="relative w-full drop-shadow-[0_28px_80px_rgba(0,0,0,0.7)]">
          <div
            className="absolute inset-0 translate-y-4 bg-[#12342f]/95 md:translate-y-6"
            style={{ clipPath: polyChamferOuter }}
          />

          <div
            className="absolute inset-0 bg-[#d7dfdd]"
            style={{ clipPath: polyChamferOuter }}
          />

          <div
            className="relative m-[5px] min-h-[280px] bg-[#bcc6c4] md:m-[8px] md:min-h-[360px]"
            style={{ clipPath: polyChamferInner }}
          >
            <div className="relative z-10 px-10 pb-[110px] pt-9 md:px-16 md:pb-[138px] md:pt-12">
              <p className="text-xl font-semibold tracking-tight text-[#253036] md:text-[1.8rem]">
                Frost
              </p>
              <div className="mt-3 max-h-[220px] overflow-y-auto pr-2 md:mt-4 md:max-h-[300px] md:pr-4">
                <p className="whitespace-pre-wrap break-words text-lg font-medium text-[#425158] md:text-[1.6rem] md:leading-9">
                  {isSubmitting && !voiceCall.isActive
                    ? "Thinking..."
                    : displayedReply}
                </p>
              </div>
              {activeErrorMessage ? (
                <p className="mt-3 text-sm font-medium text-[#8b3e36] md:text-base">
                  {activeErrorMessage}
                </p>
              ) : null}
            </div>

            {voiceCall.isActive ? (
              <div className="absolute inset-x-0 bottom-0 z-10 flex items-center justify-between gap-4 px-8 pb-8 pt-0 md:gap-8 md:px-14 md:pb-11">
                <div
                  aria-hidden="true"
                  className="group relative h-[60px] w-[60px] shrink-0 md:h-[78px] md:w-[78px]"
                >
                  <div
                    className="absolute inset-0 translate-y-1.5 bg-[#21483f]"
                    style={{ clipPath: polyOctagon }}
                  />
                  <div
                    className="absolute inset-0 flex items-center justify-center bg-[#4e8e7f]"
                    style={{ clipPath: polyOctagon }}
                  >
                    <Mic
                      className="h-8 w-8 text-white md:h-11 md:w-11"
                      strokeWidth={2.4}
                    />
                  </div>
                </div>

                <div className="relative h-[60px] flex-1 md:h-[78px]">
                  <div
                    className="absolute inset-0 flex flex-col justify-center bg-[#425057] px-7"
                    style={{ clipPath: polyChamferInput }}
                  >
                    <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#9ec6bc] md:text-sm">
                      {voiceCall.statusText}
                    </p>
                    <p className="mt-1 truncate text-base font-medium text-[#ebf0ef] md:text-lg">
                      {voiceCall.liveTranscript ||
                        (voiceCall.state === "listening"
                          ? "Speak naturally. Frost will answer aloud."
                          : voiceCall.state === "speaking"
                            ? "Frost is responding..."
                            : voiceCall.state === "connecting"
                              ? "Requesting microphone and preparing audio..."
                              : voiceCall.state === "error"
                                ? "Call stopped. Tap hang up to reset."
                                : "Wrapping up the call...")}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    void voiceCall.endCall();
                  }}
                  aria-label="Hang up call"
                  className="group relative h-[60px] w-[60px] shrink-0 active:scale-95 md:h-[78px] md:w-[78px]"
                >
                  <div
                    className="absolute inset-0 translate-y-1.5 bg-[#55262b]"
                    style={{ clipPath: polyOctagon }}
                  />
                  <div
                    className="absolute inset-0 flex items-center justify-center bg-[#b45d63] transition-colors group-hover:bg-[#c96a72]"
                    style={{ clipPath: polyOctagon }}
                  >
                    <PhoneOff
                      className="h-7 w-7 text-white md:h-9 md:w-9"
                      strokeWidth={2.4}
                    />
                  </div>
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="absolute inset-x-0 bottom-0 z-10 flex items-center justify-between gap-4 px-8 pb-8 pt-0 md:gap-8 md:px-14 md:pb-11"
              >
                <button
                  type="button"
                  aria-label="Add files"
                  className="group relative h-[60px] w-[60px] shrink-0 active:scale-95 md:h-[78px] md:w-[78px]"
                >
                  <div
                    className="absolute inset-0 translate-y-1.5 bg-[#21483f]"
                    style={{ clipPath: polyOctagon }}
                  />
                  <div
                    className="absolute inset-0 flex items-center justify-center bg-[#4e8e7f] transition-colors group-hover:bg-[#5aa493]"
                    style={{ clipPath: polyOctagon }}
                  >
                    <Plus
                      className="h-8 w-8 text-white md:h-11 md:w-11"
                      strokeWidth={4}
                    />
                  </div>
                </button>

                <div className="relative h-[60px] flex-1 md:h-[78px]">
                  <div
                    className="absolute inset-0 flex items-center bg-[#425057] px-7"
                    style={{ clipPath: polyChamferInput }}
                  >
                    <input
                      type="text"
                      value={inputText}
                      onChange={(event) => setInputText(event.target.value)}
                      placeholder="Talk to your companion..."
                      aria-label="Message Frost"
                      disabled={isSubmitting}
                      className="h-full w-full bg-transparent text-lg font-medium text-[#ebf0ef] outline-none placeholder:text-[#9aa6aa] md:text-[1.35rem]"
                    />
                  </div>
                </div>

                <button
                  type={inputText.trim() ? "submit" : "button"}
                  onClick={() => {
                    if (!inputText.trim()) {
                      void voiceCall.startCall();
                    }
                  }}
                  aria-label={inputText.trim() ? "Send message" : "Start call"}
                  disabled={isSubmitting}
                  className="group relative h-[60px] w-[60px] shrink-0 active:scale-95 disabled:cursor-not-allowed disabled:opacity-70 md:h-[78px] md:w-[78px]"
                >
                  <div
                    className="absolute inset-0 translate-y-1.5 bg-[#21483f]"
                    style={{ clipPath: polyOctagon }}
                  />
                  <div
                    className="absolute inset-0 flex items-center justify-center bg-[#4e8e7f] transition-colors group-hover:bg-[#5aa493]"
                    style={{ clipPath: polyOctagon }}
                  >
                    {inputText.trim() ? (
                      <SolidSendLine className="ml-1 h-7 w-7 text-white md:h-9 md:w-9" />
                    ) : (
                      <SolidPhone className="h-7 w-7 text-white md:h-9 md:w-9" />
                    )}
                  </div>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
