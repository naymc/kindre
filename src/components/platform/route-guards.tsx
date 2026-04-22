"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/components/platform/auth-context";

function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0f0f0f]">
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#2a2a35] border-t-[#7c6aff]" />
    </div>
  );
}

export function ProtectedPage({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace("/login");
    }
  }, [isLoading, router, user]);

  if (isLoading || !user) {
    return <LoadingScreen />;
  }

  return <>{children}</>;
}

export function PublicPage({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && user) {
      router.replace("/");
    }
  }, [isLoading, router, user]);

  if (isLoading || user) {
    return <LoadingScreen />;
  }

  return <>{children}</>;
}
