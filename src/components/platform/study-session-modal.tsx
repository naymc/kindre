/* eslint-disable @next/next/no-img-element */
"use client";

import { useState } from "react";
import { Check, Sparkles, X } from "lucide-react";
import { useRouter } from "next/navigation";

import { companions, friends } from "@/components/platform/companions";

const S = {
  surface: "#1a1a1a",
  surface2: "#272727",
  border: "#333",
  text: "#f1f1f1",
  muted: "#888",
  mutedLight: "#aaa",
};

type StudySessionModalProps = {
  open: boolean;
  onClose: () => void;
};

export function StudySessionModal({
  open,
  onClose,
}: StudySessionModalProps) {
  const router = useRouter();
  const [selectedCompanion, setSelectedCompanion] = useState("nyx");
  const [selectedFriend, setSelectedFriend] = useState<string | null>(null);
  const [sessionName, setSessionName] = useState("");

  if (!open) {
    return null;
  }

  const companion =
    companions.find((item) => item.id === selectedCompanion) || companions[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at 20% 50%, rgba(88, 28, 135, 0.15) 0%, transparent 60%), radial-gradient(ellipse at 80% 20%, rgba(30, 64, 175, 0.12) 0%, transparent 50%), radial-gradient(ellipse at 60% 80%, rgba(21, 128, 61, 0.1) 0%, transparent 50%), rgba(0,0,0,0.78)",
        }}
        onClick={onClose}
      />

      <button
        onClick={onClose}
        className="absolute right-6 top-6 z-10 flex h-10 w-10 items-center justify-center rounded-full"
        style={{
          background: "rgba(255,255,255,0.1)",
          backdropFilter: "blur(10px)",
          border: "1px solid rgba(255,255,255,0.1)",
        }}
      >
        <X size={18} color="#fff" />
      </button>

      <div
        className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl"
        style={{
          background: "rgba(26, 26, 26, 0.88)",
          backdropFilter: "blur(40px)",
          border: "1px solid rgba(255,255,255,0.08)",
          boxShadow: "0 25px 60px rgba(0,0,0,0.5)",
        }}
      >
        <div className="p-6 pb-4">
          <div className="mb-5 flex items-center gap-2">
            <Sparkles size={18} color={S.mutedLight} />
            <span
              style={{
                fontSize: 11,
                fontWeight: 600,
                color: S.muted,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
              }}
            >
              New Study Session
            </span>
          </div>

          <input
            type="text"
            placeholder="Session name..."
            value={sessionName}
            onChange={(event) => setSessionName(event.target.value)}
            className="mb-4 w-full rounded-lg px-4 py-2.5 outline-none placeholder:text-[#555]"
            style={{
              background: S.surface2,
              border: `1px solid ${S.border}`,
              color: S.text,
              fontSize: 14,
            }}
          />

          <div className="mb-5">
            <div
              className="mb-2"
              style={{ fontSize: 12, fontWeight: 500, color: S.muted }}
            >
              AI Companion
            </div>
            <div className="flex gap-2">
              {companions.map((item) => {
                const active = selectedCompanion === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setSelectedCompanion(item.id)}
                    className="flex flex-1 flex-col items-center gap-1.5 rounded-xl p-3"
                    style={{
                      background: active
                        ? "rgba(255,255,255,0.1)"
                        : "rgba(255,255,255,0.03)",
                      border: `1px solid ${
                        active
                          ? "rgba(255,255,255,0.18)"
                          : "rgba(255,255,255,0.05)"
                      }`,
                    }}
                  >
                    <div
                      className="overflow-hidden rounded-full"
                      style={{ width: 32, height: 32 }}
                    >
                      <img
                        src={item.avatar}
                        alt={item.name}
                        className="h-full w-full object-cover"
                        style={{ objectPosition: "50% 20%" }}
                      />
                    </div>
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: active ? 600 : 400,
                        color: active ? S.text : S.muted,
                      }}
                    >
                      {item.name}
                    </span>
                  </button>
                );
              })}
            </div>

            <div
              className="mt-2.5 rounded-lg p-3"
              style={{
                background: "rgba(255,255,255,0.03)",
                border: "1px solid rgba(255,255,255,0.05)",
              }}
            >
              <div className="mb-1 flex items-center gap-2">
                <span style={{ fontSize: 14, fontWeight: 600, color: S.text }}>
                  {companion.name}
                </span>
                <span style={{ fontSize: 11, color: S.muted }}>
                  {companion.traits}
                </span>
              </div>
              <p
                style={{
                  fontSize: 12,
                  color: S.mutedLight,
                  lineHeight: 1.5,
                  marginTop: 4,
                }}
              >
                {companion.desc}
              </p>
            </div>
          </div>

          <div className="mb-5">
            <div
              className="mb-2"
              style={{ fontSize: 12, fontWeight: 500, color: S.muted }}
            >
              Invite a Friend
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {friends.map((friend) => {
                const active = selectedFriend === friend.name;
                return (
                  <button
                    key={friend.name}
                    onClick={() =>
                      setSelectedFriend(active ? null : friend.name)
                    }
                    className="flex w-[72px] shrink-0 flex-col items-center gap-1.5 rounded-xl p-2"
                    style={{
                      background: active
                        ? "rgba(255,255,255,0.1)"
                        : "transparent",
                      border: `1px solid ${
                        active ? "rgba(255,255,255,0.15)" : "transparent"
                      }`,
                    }}
                  >
                    <div className="relative">
                      <img
                        src={friend.avatar}
                        alt={friend.name}
                        className="rounded-full object-cover"
                        style={{
                          width: 40,
                          height: 40,
                          border: friend.online
                            ? "2px solid #4ade80"
                            : `2px solid ${S.border}`,
                        }}
                      />
                      {active ? (
                        <div
                          className="absolute -right-1 -top-1 flex items-center justify-center rounded-full"
                          style={{
                            width: 18,
                            height: 18,
                            background: "#4ade80",
                          }}
                        >
                          <Check size={11} color="#000" strokeWidth={3} />
                        </div>
                      ) : null}
                    </div>
                    <span style={{ fontSize: 11, color: active ? S.text : S.muted }}>
                      {friend.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="px-6 pb-6">
          <button
            className="flex w-full items-center justify-center gap-2 rounded-xl py-3"
            style={{
              background: "rgba(255,255,255,0.1)",
              border: "1px solid rgba(255,255,255,0.12)",
              color: S.text,
              fontSize: 14,
              fontWeight: 600,
            }}
            onClick={() => {
              onClose();
              router.push(`/chat/${selectedCompanion}`);
            }}
          >
            <Sparkles size={16} />
            Create Study Session
          </button>
        </div>
      </div>
    </div>
  );
}
