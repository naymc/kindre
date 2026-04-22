/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Clock,
  Home,
  LogOut,
  Search,
  Settings,
  Trash2,
  X,
} from "lucide-react";

import { useAuth } from "@/components/platform/auth-context";
import { companionsById } from "@/components/platform/companions";

const S = {
  bg: "#0f0f0f",
  surface2: "#272727",
  border: "#333",
  text: "#f1f1f1",
  muted: "#888",
  mutedLight: "#aaa",
};

function relativeTime(timestamp: number): string {
  const diff = Date.now() - timestamp;
  const mins = Math.floor(diff / 60000);

  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;

  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;

  return new Date(timestamp).toLocaleDateString();
}

export type RecentChat = {
  companionId: string;
  title: string;
  updatedAt: number;
};

type SidebarProps = {
  recents: RecentChat[];
  onDeleteRecent?: (companionId: string) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
};

export function Sidebar({
  recents,
  onDeleteRecent,
  searchQuery,
  onSearchChange,
}: SidebarProps) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const isHome = pathname === "/";
  const currentCompanionId = pathname.startsWith("/chat/")
    ? pathname.split("/chat/")[1]
    : null;

  useEffect(() => {
    const handleMouseDown = (event: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node)
      ) {
        setShowUserMenu(false);
      }
    };

    document.addEventListener("mousedown", handleMouseDown);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
    };
  }, []);

  const filteredRecents = useMemo(() => {
    if (!searchQuery.trim()) {
      return recents;
    }

    const query = searchQuery.toLowerCase();
    return recents.filter((recent) => {
      const name =
        companionsById[recent.companionId]?.name || recent.companionId;
      return (
        name.toLowerCase().includes(query) ||
        recent.title.toLowerCase().includes(query)
      );
    });
  }, [recents, searchQuery]);

  const companionResults = useMemo(() => {
    if (!searchQuery.trim()) {
      return [];
    }

    const query = searchQuery.toLowerCase();
    return Object.entries(companionsById).filter(
      ([id, companion]) =>
        companion.name.toLowerCase().includes(query) &&
        !filteredRecents.some((recent) => recent.companionId === id),
    );
  }, [filteredRecents, searchQuery]);

  return (
    <div
      className="relative z-10 flex h-full w-[260px] shrink-0 flex-col"
      style={{ background: S.bg, borderRight: `1px solid ${S.border}` }}
    >
      <div className="px-5 pb-3 pt-5">
        <button
          onClick={() => router.push("/")}
          className="cursor-pointer"
          style={{ background: "none", border: "none" }}
        >
          <span
            style={{
              fontSize: 20,
              fontWeight: 700,
              color: S.text,
              letterSpacing: "-0.02em",
            }}
          >
            Kindred
          </span>
        </button>
      </div>

      <div className="flex flex-col gap-0.5 px-3">
        <button
          onClick={() => router.push("/")}
          className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 transition-colors"
          style={{
            background: isHome ? S.surface2 : "transparent",
            color: isHome ? S.text : S.muted,
            border: "none",
            fontSize: 14,
          }}
        >
          <Home size={18} /> Home
        </button>
      </div>

      <div className="mt-3 px-3">
        <div
          className="relative flex items-center overflow-hidden rounded-lg"
          style={{
            background: S.surface2,
            border: `1px solid ${searchFocused ? "#555" : S.border}`,
          }}
        >
          <Search
            size={14}
            className="pointer-events-none absolute left-3"
            color={S.muted}
          />
          <input
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            placeholder="Search..."
            className="w-full py-2 pl-9 pr-8 outline-none"
            style={{
              background: "transparent",
              color: S.text,
              fontSize: 13,
              border: "none",
            }}
          />
          {searchQuery ? (
            <button
              onClick={() => onSearchChange("")}
              className="absolute right-2 flex cursor-pointer items-center justify-center"
              style={{
                background: "transparent",
                border: "none",
                color: S.muted,
              }}
            >
              <X size={12} />
            </button>
          ) : null}
        </div>
      </div>

      {companionResults.length > 0 ? (
        <div className="mt-3 px-3">
          <div className="mb-1.5 px-2">
            <span
              style={{
                fontSize: 11,
                color: S.muted,
                textTransform: "uppercase",
                letterSpacing: "0.05em",
                fontWeight: 500,
              }}
            >
              Companions
            </span>
          </div>
          {companionResults.map(([id, companion]) => (
            <button
              key={id}
              onClick={() => router.push(`/chat/${id}`)}
              className="group flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-[#272727]"
              style={{ background: "transparent", border: "none" }}
            >
              <div
                className="shrink-0 overflow-hidden rounded-full"
                style={{ width: 24, height: 24 }}
              >
                <img
                  src={companion.avatar}
                  alt={companion.name}
                  className="h-full w-full object-cover"
                  style={{ objectPosition: "50% 20%" }}
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px]" style={{ color: S.text }}>
                  {companion.name}
                </div>
                <div style={{ fontSize: 11, color: S.muted }}>
                  Start new chat
                </div>
              </div>
            </button>
          ))}
        </div>
      ) : null}

      <div className="mt-4 flex-1 overflow-y-auto px-3">
        <div className="mb-2 flex items-center justify-between px-2">
          <span
            style={{
              fontSize: 11,
              color: S.muted,
              textTransform: "uppercase",
              letterSpacing: "0.05em",
              fontWeight: 500,
            }}
          >
            {searchQuery ? `Results (${filteredRecents.length})` : "Recents"}
          </span>
          {recents.length > 0 && !searchQuery ? (
            <span style={{ fontSize: 11, color: S.muted }}>
              <Clock
                size={10}
                style={{
                  display: "inline",
                  marginRight: 3,
                  verticalAlign: "middle",
                }}
              />
              {recents.length}
            </span>
          ) : null}
        </div>

        <div className="flex flex-col gap-0.5">
          {filteredRecents.length === 0 ? (
            <div
              className="px-2 py-6 text-center"
              style={{ fontSize: 13, color: S.muted }}
            >
              {searchQuery
                ? `No results for "${searchQuery}"`
                : "No recent chats yet.\nStart with a companion!"}
            </div>
          ) : null}

          {filteredRecents.map((recent, index) => {
            const meta = companionsById[recent.companionId];
            const isActive = currentCompanionId === recent.companionId;

            return (
              <div
                key={`${recent.companionId}-${index}`}
                className="group relative"
              >
                <button
                  onClick={() => router.push(`/chat/${recent.companionId}`)}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2.5 text-left transition-colors"
                  style={{
                    background: isActive ? S.surface2 : "transparent",
                    border: "none",
                  }}
                >
                  <div
                    className="shrink-0 overflow-hidden rounded-full"
                    style={{ width: 24, height: 24 }}
                  >
                    <img
                      src={meta?.avatar || companionsById.nyx.avatar}
                      alt={meta?.name || "Companion"}
                      className="h-full w-full object-cover"
                      style={{ objectPosition: "50% 20%" }}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div
                      className="truncate"
                      style={{
                        fontSize: 13,
                        color: isActive ? S.text : S.mutedLight,
                      }}
                    >
                      {recent.title || meta?.name || recent.companionId}
                    </div>
                    <div style={{ fontSize: 11, color: S.muted }}>
                      {(meta?.name || recent.companionId) +
                        " / " +
                        relativeTime(recent.updatedAt)}
                    </div>
                  </div>
                </button>

                {onDeleteRecent ? (
                  <button
                    onClick={(event) => {
                      event.stopPropagation();
                      onDeleteRecent(recent.companionId);
                    }}
                    className="absolute right-1.5 top-1/2 flex -translate-y-1/2 cursor-pointer items-center justify-center rounded-md opacity-0 transition-opacity group-hover:opacity-100"
                    style={{
                      width: 24,
                      height: 24,
                      background: "rgba(255,255,255,0.08)",
                      border: "none",
                      color: S.muted,
                    }}
                    title="Delete chat"
                  >
                    <Trash2 size={12} />
                  </button>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      <div
        className="relative px-3 py-3"
        ref={menuRef}
        style={{ borderTop: `1px solid ${S.border}` }}
      >
        <button
          onClick={() => setShowUserMenu((current) => !current)}
          className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-2 py-2 transition-colors"
          style={{
            background: showUserMenu ? S.surface2 : "transparent",
            border: "none",
          }}
        >
          <div
            className="flex shrink-0 items-center justify-center rounded-full"
            style={{
              width: 32,
              height: 32,
              background: "#333",
              fontSize: 13,
              fontWeight: 600,
              color: S.text,
            }}
          >
            {user?.name?.[0]?.toUpperCase() || "?"}
          </div>
          <div className="min-w-0 flex-1 text-left">
            <div className="truncate" style={{ fontSize: 13, color: S.text }}>
              {user?.name}
            </div>
            <div className="truncate" style={{ fontSize: 11, color: S.muted }}>
              {user?.email}
            </div>
          </div>
        </button>

        {showUserMenu ? (
          <div
            className="absolute bottom-full left-3 right-3 z-50 mb-2 rounded-lg py-1"
            style={{
              background: S.surface2,
              border: `1px solid ${S.border}`,
              boxShadow: "0 -4px 24px rgba(0,0,0,0.4)",
            }}
          >
            <button
              className="flex w-full cursor-pointer items-center gap-2.5 px-4 py-2.5 hover:bg-[#333]"
              style={{
                background: "none",
                border: "none",
                color: S.text,
                fontSize: 13,
              }}
            >
              <Settings size={14} color={S.muted} /> Account settings
            </button>
            <div
              style={{ borderTop: `1px solid ${S.border}`, margin: "2px 0" }}
            />
            <button
              onClick={() => {
                logout();
                router.push("/login");
              }}
              className="flex w-full cursor-pointer items-center gap-2.5 px-4 py-2.5 hover:bg-[#333]"
              style={{
                background: "none",
                border: "none",
                color: "#e55",
                fontSize: 13,
              }}
            >
              <LogOut size={14} /> Log out
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
