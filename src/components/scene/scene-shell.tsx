"use client";

import { useCallback, useState } from "react";
import Image from "next/image";

import { BoardPanel } from "@/components/scene/board-panel";
import { CompanionStage } from "@/components/scene/companion-stage";
import { DialogueBox } from "@/components/scene/dialogue-box";

const FROST_POSES = [
  "/art/frost_a.png",
  "/art/frost_b.png",
  "/art/frost_c.png",
  "/art/frost_d.png",
  "/art/frost_e.png",
] as const;

type SceneMessage = {
  role: "user" | "assistant";
  content: string;
};

type SceneShellProps = {
  initialHistory?: SceneMessage[];
  initialReply?: string;
  onConversationChange?: (
    history: SceneMessage[],
    latestReply: string,
  ) => void;
  showBoard?: boolean;
};

export function SceneShell({
  initialHistory,
  initialReply,
  onConversationChange,
  showBoard = true,
}: SceneShellProps) {
  const [poseIndex, setPoseIndex] = useState(0);

  const handleInteractionComplete = useCallback(() => {
    setPoseIndex((currentIndex) => (currentIndex + 1) % FROST_POSES.length);
  }, []);

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#07131a] text-[#edf5f3]">
      <Image
        src="/art/library-bg.png"
        alt="Low-poly study library background"
        fill
        priority
        className="object-cover object-center"
        sizes="100vw"
      />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(13,20,26,0.2)_0%,rgba(11,19,24,0.38)_50%,rgba(6,11,15,0.88)_100%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_22%,rgba(255,247,225,0.14),transparent_26%),radial-gradient(circle_at_14%_24%,rgba(174,218,193,0.12),transparent_24%),radial-gradient(circle_at_86%_18%,rgba(190,166,220,0.1),transparent_20%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(7,19,26,0.22),transparent_12%,transparent_88%,rgba(7,19,26,0.22)),linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))] opacity-50" />
      <div className="absolute inset-x-6 top-6 bottom-24 border border-white/6 sm:inset-x-8 sm:top-8 sm:bottom-28" />
      <div className="absolute inset-x-[8%] bottom-0 h-40 bg-[radial-gradient(circle_at_center,rgba(8,18,24,0),rgba(2,7,11,0.75)_70%)]" />

      <div className="relative z-10 flex min-h-screen flex-col">
        <div className="mx-auto flex w-full max-w-[1480px] flex-1 items-center px-4 pb-28 pt-6 sm:px-6 sm:pb-32 sm:pt-8 lg:px-10 lg:pb-36">
          <div
            className={`grid w-full items-center gap-6 ${
              showBoard ? "lg:grid-cols-[minmax(0,1fr)_320px]" : ""
            }`}
          >
            <div className="relative">
              <CompanionStage
                poseSrc={FROST_POSES[poseIndex] || FROST_POSES[0]}
              />
            </div>
            {showBoard ? (
              <div className="hidden lg:block">
                <BoardPanel />
              </div>
            ) : null}
          </div>
        </div>

        <DialogueBox
          initialHistory={initialHistory}
          initialReply={initialReply}
          onConversationChange={onConversationChange}
          onInteractionComplete={handleInteractionComplete}
        />
      </div>
    </main>
  );
}
