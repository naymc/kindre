"use client";

import { FormEvent, useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/components/platform/auth-context";

export function LoginPage() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { login, signup } = useAuth();
  const router = useRouter();

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (!email || !password || (mode === "signup" && !name)) {
      setError("Please fill in all fields.");
      return;
    }

    setIsSubmitting(true);

    const result =
      mode === "signup"
        ? await signup(name, email, password)
        : await login(email, password);

    setIsSubmitting(false);

    if (result.ok) {
      router.push("/");
      return;
    }

    setError(result.error || "Something went wrong.");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0f0f0f] p-4">
      <div className="relative z-10 w-full max-w-[400px]">
        <div className="mb-10 text-center">
          <h1 className="mb-1 text-[32px] font-bold tracking-[-0.02em] text-[#f1f1f1]">
            Kindred
          </h1>
          <p className="text-sm text-[#888]">learn with a mind like yours</p>
        </div>

        <div className="rounded-2xl border border-[#333] bg-[#1a1a1a] p-8">
          <div className="mb-6 flex rounded-lg bg-[#0f0f0f] p-1">
            {(["login", "signup"] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => {
                  setMode(value);
                  setError("");
                }}
                className="flex-1 rounded-md py-2 text-sm transition-all"
                style={{
                  fontWeight: mode === value ? 600 : 400,
                  color: mode === value ? "#f1f1f1" : "#888",
                  background: mode === value ? "#272727" : "transparent",
                }}
              >
                {value === "login" ? "Sign in" : "Create account"}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
            {mode === "signup" ? (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#888]">
                  Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="What should we call you?"
                  className="w-full rounded-lg border border-[#333] bg-[#272727] px-4 py-3 text-sm text-[#f1f1f1] outline-none"
                />
              </div>
            ) : null}

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#888]">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-[#333] bg-[#272727] px-4 py-3 text-sm text-[#f1f1f1] outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#888]">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Min 6 characters"
                  className="w-full rounded-lg border border-[#333] bg-[#272727] px-4 py-3 pr-11 text-sm text-[#f1f1f1] outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#888]"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error ? (
              <div className="rounded-lg border border-[rgba(229,85,85,0.2)] bg-[rgba(229,85,85,0.1)] px-3 py-2">
                <p className="text-sm text-[#e55]">{error}</p>
              </div>
            ) : null}

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-[#f1f1f1] py-3 text-sm font-semibold text-[#0f0f0f] transition-colors hover:bg-[#e0e0e0] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isSubmitting ? <Loader2 className="animate-spin" size={16} /> : null}
              {mode === "signup" ? "Create account" : "Sign in"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
