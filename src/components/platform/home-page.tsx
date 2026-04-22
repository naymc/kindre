/* eslint-disable @next/next/no-img-element */
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Brain,
  Flame,
  MessageSquare,
  Search,
  TrendingUp,
  Users,
} from "lucide-react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/components/platform/auth-context";
import { companions, friends } from "@/components/platform/companions";
import { Sidebar, type RecentChat } from "@/components/platform/sidebar";
import { StudySessionModal } from "@/components/platform/study-session-modal";

type StreakData = {
  streak: number;
  totalSessions: number;
  days: string[];
  mastery: number;
};

const QUICK_ACTIONS = [
  {
    icon: BookOpen,
    label: "Study Session",
    desc: "Start a focused study session",
  },
  {
    icon: Brain,
    label: "Knowledge Map",
    desc: "See your learning progress",
  },
  {
    icon: TrendingUp,
    label: "Weekly Review",
    desc: "Your stats from this week",
  },
  {
    icon: Users,
    label: "Study Groups",
    desc: "Join or create a group",
  },
] as const;

export function HomePage() {
  const { user, apiFetch } = useAuth();
  const router = useRouter();
  const [recents, setRecents] = useState<RecentChat[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [studySessionOpen, setStudySessionOpen] = useState(false);
  const [streakData, setStreakData] = useState<StreakData>({
    streak: 0,
    totalSessions: 0,
    days: [],
    mastery: 0,
  });

  useEffect(() => {
    let cancelled = false;

    const loadHomeData = async () => {
      try {
        const [chatResponse, streakResponse] = await Promise.all([
          apiFetch("/chats"),
          apiFetch("/streak"),
        ]);
        const chatPayload = (await chatResponse.json()) as {
          recents?: RecentChat[];
        };
        const streakPayload = (await streakResponse.json()) as Partial<StreakData>;

        if (cancelled) {
          return;
        }

        setRecents(chatPayload.recents || []);

        if (typeof streakPayload.streak === "number") {
          setStreakData({
            streak: streakPayload.streak,
            totalSessions: streakPayload.totalSessions || 0,
            days: Array.isArray(streakPayload.days) ? streakPayload.days : [],
            mastery: streakPayload.mastery || 0,
          });
        }
      } catch {
        if (!cancelled) {
          setRecents([]);
        }
      }
    };

    void loadHomeData();

    return () => {
      cancelled = true;
    };
  }, [apiFetch]);

  const handleDeleteRecent = useCallback(
    async (companionId: string) => {
      setRecents((current) =>
        current.filter((recent) => recent.companionId !== companionId),
      );

      try {
        await apiFetch("/chats/save", {
          method: "POST",
          body: JSON.stringify({
            companionId,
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

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredCompanions = useMemo(() => {
    if (!normalizedQuery) {
      return companions;
    }

    return companions.filter((companion) =>
      [
        companion.name,
        companion.traits,
        companion.desc,
        ...companion.subjects,
      ].some((value) => value.toLowerCase().includes(normalizedQuery)),
    );
  }, [normalizedQuery]);

  const filteredFriends = useMemo(() => {
    if (!normalizedQuery) {
      return friends;
    }

    return friends.filter(
      (friend) =>
        friend.name.toLowerCase().includes(normalizedQuery) ||
        (friend.studying || "").toLowerCase().includes(normalizedQuery),
    );
  }, [normalizedQuery]);

  const emptySearch =
    normalizedQuery && !filteredCompanions.length && !filteredFriends.length;

  return (
    <div className="flex h-screen bg-[#0f0f0f] text-[#f1f1f1]">
      <Sidebar
        recents={recents}
        onDeleteRecent={handleDeleteRecent}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      <div className="relative z-10 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-[920px] px-8 py-8">
          <div className="mb-8">
            <h1 className="mb-1 text-[26px] font-bold tracking-[-0.02em]">
              {normalizedQuery
                ? `Results for "${searchQuery}"`
                : `Welcome back, ${user?.name || "there"}`}
            </h1>
            <p className="text-sm text-[#888]">
              {normalizedQuery
                ? `${filteredCompanions.length} companions and ${filteredFriends.length} friends found`
                : "What do you want to learn today?"}
            </p>
          </div>

          {emptySearch ? (
            <div className="py-16 text-center">
              <Search size={40} className="mx-auto mb-3 text-[#888]" />
              <div className="mb-1 text-lg font-semibold">No results found</div>
              <div className="text-sm text-[#888]">
                Try a different search term.
              </div>
            </div>
          ) : null}

          {filteredFriends.length ? (
            <section className="mb-8">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-[15px] font-semibold">Friends</h2>
                <span className="text-xs text-[#888]">
                  Study partners online
                </span>
              </div>
              <div className="flex gap-3 overflow-x-auto pb-2">
                {filteredFriends.map((friend) => (
                  <div
                    key={friend.name}
                    className="w-[84px] shrink-0 text-center"
                  >
                    <div className="relative mx-auto h-[52px] w-[52px]">
                      <img
                        src={friend.avatar}
                        alt={friend.name}
                        className="h-full w-full rounded-full object-cover"
                        style={{
                          border: friend.online
                            ? "2px solid #4ade80"
                            : "2px solid #333",
                        }}
                      />
                      {friend.online ? (
                        <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-[2.5px] border-[#0f0f0f] bg-[#4ade80]" />
                      ) : null}
                    </div>
                    <p className="mt-2 truncate text-xs text-[#f1f1f1]">
                      {friend.name}
                    </p>
                    <p className="truncate text-[10px] text-[#888]">
                      {friend.studying || "Offline"}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {filteredCompanions.length ? (
            <section className="mb-8">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-[15px] font-semibold">Companions</h2>
                <span className="text-xs text-[#888]">AI study partners</span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {filteredCompanions.map((companion) => (
                  <button
                    key={companion.id}
                    type="button"
                    onClick={() => router.push(`/chat/${companion.id}`)}
                    className="overflow-hidden rounded-2xl border border-[#333] bg-[#1a1a1a] text-left transition-transform hover:scale-[1.015]"
                  >
                    <div
                      className="relative h-24"
                      style={{ background: companion.bgGradient }}
                    >
                      <div
                        className="absolute inset-0"
                        style={{ background: companion.bgPattern }}
                      />
                    </div>
                    <div className="-mt-7 px-4 pb-4">
                      <div className="h-14 w-14 overflow-hidden rounded-full border-[3px] border-[#1a1a1a] bg-[#1a1a1a]">
                        <img
                          src={companion.avatar}
                          alt={companion.name}
                          className="h-full w-full object-cover"
                          style={{ objectPosition: "50% 20%" }}
                        />
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-[#f1f1f1]">
                            {companion.name}
                          </p>
                          <p className="text-[11px] text-[#888]">
                            {companion.traits}
                          </p>
                        </div>
                        <MessageSquare size={16} className="text-[#888]" />
                      </div>
                      <p className="mt-3 text-xs leading-6 text-[#aaa]">
                        {companion.desc}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {companion.subjects.map((subject) => (
                          <span
                            key={subject}
                            className="rounded bg-[#272727] px-2 py-1 text-[10px] text-[#aaa]"
                          >
                            {subject}
                          </span>
                        ))}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          ) : null}

          {!normalizedQuery ? (
            <section className="mb-8">
              <h2 className="mb-3 text-[15px] font-semibold">Quick Actions</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {QUICK_ACTIONS.map((action) => (
                  <button
                    key={action.label}
                    type="button"
                    onClick={
                      action.label === "Study Session"
                        ? () => setStudySessionOpen(true)
                        : undefined
                    }
                    className="flex items-start gap-3 rounded-xl border border-[#333] bg-[#1a1a1a] p-4 text-left transition-colors hover:bg-[#202020]"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#272727]">
                      <action.icon size={18} className="text-[#888]" />
                    </div>
                    <div>
                      <p className="mb-1 text-sm font-medium">
                        {action.label}
                      </p>
                      <p className="text-xs leading-5 text-[#888]">
                        {action.desc}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          ) : null}

          {!normalizedQuery ? (
            <section className="rounded-xl border border-[#333] bg-[#1a1a1a] p-5">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#272727]">
                    <Flame
                      size={20}
                      className={
                        streakData.streak > 0 ? "text-[#fb923c]" : "text-[#888]"
                      }
                    />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">
                      {streakData.streak > 0
                        ? `${streakData.streak}-day streak`
                        : "Start your streak"}
                    </p>
                    <p className="text-xs text-[#888]">
                      {streakData.streak > 0
                        ? "Keep the momentum going."
                        : "Study today to begin."}
                    </p>
                  </div>
                </div>
                <div className="flex gap-5 text-center">
                  <div>
                    <p className="text-xl font-bold">
                      {streakData.totalSessions}
                    </p>
                    <p className="text-[10px] uppercase tracking-[0.12em] text-[#888]">
                      sessions
                    </p>
                  </div>
                  <div>
                    <p className="text-xl font-bold">{streakData.mastery}%</p>
                    <p className="text-[10px] uppercase tracking-[0.12em] text-[#888]">
                      mastery
                    </p>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-7 gap-2">
                {Array.from({ length: 7 }, (_, index) => {
                  const day = new Date();
                  day.setDate(day.getDate() - (6 - index));
                  const isoDay = day.toISOString().slice(0, 10);
                  const active = streakData.days.includes(isoDay);

                  return (
                    <div key={isoDay} className="text-center">
                      <p className="mb-1 text-[10px] text-[#888]">
                        {day.toLocaleDateString(undefined, {
                          weekday: "narrow",
                        })}
                      </p>
                      <div
                        className="flex h-8 items-center justify-center rounded-lg"
                        style={{
                          background: active
                            ? "rgba(251, 146, 60, 0.2)"
                            : "#272727",
                          border: active
                            ? "1px solid rgba(251, 146, 60, 0.3)"
                            : "1px solid transparent",
                        }}
                      >
                        {active ? (
                          <Flame size={14} className="text-[#fb923c]" />
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ) : null}
        </div>
      </div>

      <StudySessionModal
        open={studySessionOpen}
        onClose={() => setStudySessionOpen(false)}
      />
    </div>
  );
}
