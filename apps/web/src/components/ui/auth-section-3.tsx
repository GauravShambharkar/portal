"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FlutedGlass } from "@paper-design/shaders-react";
import { Button } from "@ui-sdk/react/button";
import { ArrowLeft, ArrowUpRight, Eye, EyeOff, Lock, Trash2 } from "lucide-react";
import { motion } from "motion/react";
import type { AuthMode, AuthUser } from "@/components/AuthFormCard";
import { getLastEmailFromDb } from "@/lib/db";
import { useAuthStore } from "@/store/useAuthStore";

interface AuthSectionThreeProps {
  mode: AuthMode;
  onModeChange: (mode: AuthMode) => void;
  onSuccess: (user: AuthUser) => void;
  notice?: string | null;
}

export default function AuthSectionThree({
  mode,
  onModeChange,
  onSuccess,
  notice = null,
}: AuthSectionThreeProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setError(null);
    setName("");
    setPassword("");
    setShowPassword(false);

    if (mode === "login") {
      getLastEmailFromDb()
        .then((savedEmail) => {
          if (active && savedEmail) {
            setEmail(savedEmail);
          } else if (active) {
            setEmail("");
          }
        })
        .catch(() => {
          if (active) setEmail("");
        });
    } else {
      setEmail("");
    }

    return () => {
      active = false;
    };
  }, [mode]);

  const handleRegisterWithEmail = async () => {
    setError(null);
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ name, email, password }),
    });

    const json = (await res.json().catch(() => null)) as {
      data?: { user?: AuthUser; token?: string };
      message?: string;
    } | null;

    if (!res.ok || !json?.data?.user) {
      setError(
        json?.message ||
          (res.status >= 500
            ? `Engine unavailable (${res.status}). Start apps/engine on port 4173.`
            : "Could not continue with this email"),
      );
      return;
    }

    await useAuthStore.getState().setSession(json.data.user, json.data.token);
    onSuccess(json.data.user);
  };

  const handleLogin = async () => {
    setError(null);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ email, password }),
    });

    const json = (await res.json().catch(() => null)) as {
      data?: { user?: AuthUser; token?: string };
      message?: string;
    } | null;

    if (!res.ok || !json?.data?.user) {
      setError(json?.message || "Invalid email or password");
      return;
    }

    await useAuthStore.getState().setSession(json.data.user, json.data.token);
    onSuccess(json.data.user);
  };

  const handleSubmit = async () => {
    if (mode === "register") {
      await handleRegisterWithEmail();
      return;
    }
    await handleLogin();
  };

  return (
    <section className="landing-shell min-h-screen p-3 text-white antialiased [font-synthesis:none]">
      <div className="grid min-h-[calc(100vh-1.5rem)] gap-4 lg:grid-cols-[0.94fr_1.06fr]">
        {/* Left Side - Portal Auth Form */}
        <div className="flex min-h-[680px] flex-col justify-between rounded-[22px] bg-[#0b1424]/80 px-6 py-8 shadow-[0_0_0_1px_rgba(255,255,255,0.12)] backdrop-blur-xl lg:min-h-0 lg:px-14 lg:py-12 xl:px-20">
          <div className="flex items-center justify-between">
            <Link className="brand" href="/">
              <span className="brand-mark" aria-hidden="true">
                <img
                  src="/logo.jpg"
                  alt=""
                  className="brand-logo"
                  width={28}
                  height={28}
                />
              </span>
              <span className="brand-title">Portal</span>
            </Link>
            <Link className="btn-ghost" href="/">
              <ArrowLeft className="size-3.5" />
              <span>Home</span>
            </Link>
          </div>

          <div className="mx-auto my-auto w-full max-w-[440px] py-8">
            <span className="eyebrow">
              {mode === "register" ? "Get Started" : "Welcome Back"}
            </span>

            <h1 className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-white sm:text-4xl">
              {mode === "register"
                ? "Create your workspace"
                : "Log in to Portal"}
            </h1>
            <p className="mt-2 text-[14px] leading-relaxed text-white/70">
              {mode === "register"
                ? "Enter your name, email, and password to create your private workspace."
                : "Enter your credentials to download manifest.json and access your private preview sessions."}
            </p>

            {/* Mode Switcher */}
            <div
              className="auth-switch mt-6"
              role="tablist"
              aria-label="Authentication mode"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === "register"}
                className={`auth-switch-btn${mode === "register" ? " is-active" : ""}`}
                onClick={() => onModeChange("register")}
              >
                Sign up
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "login"}
                className={`auth-switch-btn${mode === "login" ? " is-active" : ""}`}
                onClick={() => onModeChange("login")}
              >
                Log in
              </button>
            </div>

            {notice ? <div className="auth-notice mt-4">{notice}</div> : null}

            <form
              className="mt-6 space-y-4"
              autoComplete="off"
              onSubmit={(e) => {
                e.preventDefault();
              }}
            >
              {mode === "register" ? (
                <div className="w-full space-y-1.5 text-left">
                  <label className="text-xs font-medium text-white/80">
                    Full name
                  </label>
                  <div className="relative flex h-11 items-center rounded-[12px] bg-white/[0.06] px-3.5 shadow-[0_0_0_1px_rgba(255,255,255,0.14)] focus-within:bg-white/[0.09] focus-within:shadow-[0_0_0_1px_rgba(96,165,250,0.75)]">
                    <input
                      type="text"
                      name="portal_name"
                      autoComplete="off"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your Name"
                      required
                      minLength={2}
                      className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/35"
                    />
                  </div>
                </div>
              ) : null}

              <div className="w-full space-y-1.5 text-left">
                <label className="text-xs font-medium text-white/80">
                  Email
                </label>
                <div className="relative flex h-11 items-center rounded-[12px] bg-white/[0.06] px-3.5 shadow-[0_0_0_1px_rgba(255,255,255,0.14)] focus-within:bg-white/[0.09] focus-within:shadow-[0_0_0_1px_rgba(96,165,250,0.75)]">
                  <input
                    type="email"
                    name="portal_email"
                    autoComplete="off"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    required
                    className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/35"
                  />
                </div>
              </div>

              <div className="w-full space-y-1.5 text-left">
                <label className="text-xs font-medium text-white/80">
                  Password
                </label>
                <div className="relative flex h-11 items-center rounded-[12px] bg-white/[0.06] px-3.5 shadow-[0_0_0_1px_rgba(255,255,255,0.14)] focus-within:bg-white/[0.09] focus-within:shadow-[0_0_0_1px_rgba(96,165,250,0.75)]">
                  <input
                    type={showPassword ? "text" : "password"}
                    name="portal_password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      mode === "register"
                        ? "At least 6 characters"
                        : "Enter password"
                    }
                    required
                    minLength={mode === "register" ? 6 : 1}
                    className="w-full bg-transparent pr-8 text-sm text-white outline-none placeholder:text-white/35"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="absolute right-3.5 cursor-pointer text-white/45 transition-colors hover:text-white"
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                  </button>
                </div>
              </div>

              {error ? (
                <div className="auth-error" role="alert">
                  {error}
                </div>
              ) : null}

              <Button
                type="submit"
                className="btn-primary auth-submit mt-2 h-11"
                pendingAnnouncement={
                  mode === "register" ? "Continuing to workspace" : "Signing in"
                }
                onClick={() => handleSubmit()}
              >
                <span className="btn-label-stack">
                  <span data-show="idle">
                    {mode === "register" ? "Continue" : "Log in"}
                  </span>
                  <span data-show="pending">
                    {mode === "register" ? "Continuing..." : "Signing in..."}
                  </span>
                </span>
              </Button>
            </form>
          </div>

          <p className="text-xs text-white/45">
            Protected with hashed workspace IDs, bcrypt verification, and
            auto-expiring 24h Redis preview sessions.
          </p>
        </div>

        {/* Right Side - FlutedGlass Shader & Portal Preview Mockup */}
        <div className="relative hidden min-h-[580px] flex-col overflow-hidden rounded-[22px] bg-gradient-to-b from-[#102046] via-[#1d3a8a] to-[#0b1424] p-8 text-white shadow-[0_0_0_1px_rgba(255,255,255,0.12)] sm:p-12 lg:flex lg:min-h-0 lg:p-16">
          <div className="pointer-events-none absolute inset-0 z-0 opacity-75">
            <FlutedGlass
              size={0.89}
              shape="lines"
              angle={0}
              distortionShape="prism"
              distortion={0.45}
              shift={0}
              blur={0}
              edges={0.25}
              stretch={0}
              scale={1.11}
              fit="cover"
              highlights={0.14}
              shadows={0.25}
              grainMixer={0.08}
              grainOverlay={0.08}
              colorBack="#00000000"
              colorHighlight="#93c5fd"
              colorShadow="#0b1424"
              className="h-full w-full bg-transparent"
            />
          </div>

          <div className="relative z-10 h-full w-full">
            <div className="max-w-[460px] lg:pt-8">
              <motion.div
                initial={{ opacity: 0, y: 12, filter: "blur(6px)" }}
                whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                viewport={{ once: true, margin: "-10%" }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="font-semibold leading-tight text-white">
                  Portal for Figma Desktop
                </div>
                <div className="mt-0.5 text-xs text-white/65">
                  Real Flexbox DOM &middot; Private /preview/ Links
                </div>
              </motion.div>

              <motion.blockquote
                initial={{ opacity: 0, y: 18, filter: "blur(8px)" }}
                whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                viewport={{ once: true, margin: "-10%" }}
                transition={{
                  duration: 0.8,
                  delay: 0.12,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="mt-7 text-2xl font-medium leading-tight tracking-[-0.03em] text-white/95 sm:text-3xl lg:text-[32px]"
              >
                &ldquo;Turn any Figma Frame into a live HTML &amp; CSS browser preview
                &mdash; Synced in 250ms.&rdquo;
              </motion.blockquote>
            </div>

            <div className="mt-10 w-full translate-y-[45%] overflow-hidden rounded-[20px] bg-[#0b1424]/75 p-2 shadow-[0_0_0_1px_rgba(255,255,255,0.16),0_30px_90px_rgba(0,0,0,0.5)] backdrop-blur-xl sm:translate-y-[48%] lg:absolute lg:left-[10%] lg:bottom-0 lg:mt-0 lg:w-[104%] lg:max-w-none lg:origin-bottom-left lg:translate-y-[56%] lg:-rotate-2">
              <motion.div
                initial={{ opacity: 0, y: 64, filter: "blur(10px)" }}
                whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                viewport={{ once: true, margin: "-10%" }}
                transition={{
                  duration: 0.9,
                  delay: 0.2,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="overflow-hidden rounded-[12px] bg-[#0b1424] shadow-[0_0_0_1px_rgba(255,255,255,0.1)]"
              >
                <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.04] px-4 py-3 select-none">
                  <div className="flex items-center gap-1.5">
                    <div className="size-2 rounded-full bg-white/35" />
                    <div className="size-2 rounded-full bg-white/25" />
                    <div className="size-2 rounded-full bg-white/15" />
                  </div>
                  <div className="flex items-center gap-1.5 rounded-full bg-white/[0.07] px-3 py-1 text-[10px] font-mono text-white/70">
                    <Lock className="size-2.5 text-emerald-400" />
                    <span>liveportalui.vercel.app/preview/session-9f2c...</span>
                  </div>
                  <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                    Live
                  </span>
                </div>

                <div className="bg-[#0b1424] p-5">
                  <div className="mb-5 flex items-end justify-between gap-4">
                    <div>
                      <span className="eyebrow">Sessions</span>
                      <div className="mt-2.5 text-xl font-semibold tracking-[-0.025em] text-white">
                        Preview sessions.
                      </div>
                      <p className="mt-1 text-xs text-white/60">
                        Live HTML &amp; CSS previews synced from your Figma
                        Desktop plugin.
                      </p>
                    </div>
                    <span className="count-pill">2 active</span>
                  </div>

                  <div className="session-editorial-list">
                    <div
                      className="session-row"
                      style={{
                        gridTemplateColumns: "32px minmax(0, 1fr) auto auto",
                        gap: 14,
                        padding: "16px 2px",
                      }}
                    >
                      <span className="session-row-index">01</span>
                      <div className="session-row-main">
                        <div className="session-row-title text-[15px]">
                          Hero Section
                        </div>
                        <div className="session-row-sub text-xs">
                          Revision 4
                        </div>
                      </div>
                      <div className="session-row-tags">
                        <span className="session-chip" data-state="live">
                          live
                        </span>
                        <span className="session-chip">rev 4</span>
                      </div>
                      <div className="session-row-actions">
                        <span
                          className="circle-action-btn is-remove"
                          style={{ width: 32, height: 32 }}
                          aria-hidden="true"
                        >
                          <Trash2 className="size-3.5" />
                        </span>
                        <span
                          className="circle-action-btn is-open"
                          style={{ width: 32, height: 32 }}
                          aria-hidden="true"
                        >
                          <ArrowUpRight className="size-3.5" />
                        </span>
                      </div>
                    </div>

                    <div
                      className="session-row"
                      style={{
                        gridTemplateColumns: "32px minmax(0, 1fr) auto auto",
                        gap: 14,
                        padding: "16px 2px",
                      }}
                    >
                      <span className="session-row-index">02</span>
                      <div className="session-row-main">
                        <div className="session-row-title text-[15px]">
                          Pricing Cards
                        </div>
                        <div className="session-row-sub text-xs">
                          Revision 2
                        </div>
                      </div>
                      <div className="session-row-tags">
                        <span className="session-chip" data-state="live">
                          live
                        </span>
                        <span className="session-chip">rev 2</span>
                      </div>
                      <div className="session-row-actions">
                        <span
                          className="circle-action-btn is-remove"
                          style={{ width: 32, height: 32 }}
                          aria-hidden="true"
                        >
                          <Trash2 className="size-3.5" />
                        </span>
                        <span
                          className="circle-action-btn is-open"
                          style={{ width: 32, height: 32 }}
                          aria-hidden="true"
                        >
                          <ArrowUpRight className="size-3.5" />
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
