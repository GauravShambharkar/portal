"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { SignIn, SignUp, useAuth } from "@clerk/nextjs";
import { ArrowLeft } from "lucide-react";
import { motion } from "motion/react";

type AuthMode = "sign-in" | "sign-up";

function AuthPageContent() {
  const router = useRouter();
  const { isLoaded, isSignedIn } = useAuth();
  const searchParams = useSearchParams();
  const initialMode: AuthMode =
    searchParams.get("mode") === "sign-up" ? "sign-up" : "sign-in";
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const nextParam = searchParams.get("next");

  const redirectTarget =
    nextParam === "download" ? "/sessions?download=1" : "/sessions";

  useEffect(() => {
    if (isLoaded && isSignedIn) {
      router.replace(redirectTarget);
    }
  }, [isLoaded, isSignedIn, redirectTarget, router]);

  const notice =
    nextParam === "download"
      ? "Sign in or create an account to download portalManifest.json and open your workspace."
      : null;

  return (
    <section className="landing-shell min-h-screen p-2 text-white antialiased sm:p-3 [font-synthesis:none]">
      <div className="grid w-full min-h-[calc(100vh-1rem)] gap-4 sm:min-h-[calc(100vh-1.5rem)] lg:grid-cols-[0.94fr_1.06fr]">
        {/* Left Side - Clerk Preconfigured Auth */}
        <div className="flex w-full flex-col rounded-[22px] border border-transparent bg-white/[0.04] px-3 pt-4 pb-6 shadow-[0_0_0_1px_rgba(255,255,255,0.12)] backdrop-blur-md sm:min-h-[500px] sm:px-6 sm:pt-8 lg:min-h-0 lg:px-8 lg:pt-12 lg:pb-8 xl:px-12">
          <div className="mx-auto flex w-full flex-1 flex-col">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <Link
                href="/"
                className="inline-flex items-center gap-2 text-[13px] font-medium text-white/70 transition-colors hover:text-white"
              >
                <ArrowLeft className="size-3.5" aria-hidden="true" />
                Back to Portal
              </Link>

              <div
                className="inline-flex rounded-full border border-white/15 bg-white/[0.05] p-1 text-[12px] font-medium"
                role="tablist"
                aria-label="Authentication mode"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "sign-in"}
                  onClick={() => setMode("sign-in")}
                  className={`rounded-full px-3 py-1 transition-colors cursor-pointer ${
                    mode === "sign-in"
                      ? "bg-white text-[#0b1424]"
                      : "text-white/70 hover:text-white"
                  }`}
                >
                  Log in
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "sign-up"}
                  onClick={() => setMode("sign-up")}
                  className={`rounded-full px-3 py-1 transition-colors cursor-pointer ${
                    mode === "sign-up"
                      ? "bg-white text-[#0b1424]"
                      : "text-white/70 hover:text-white"
                  }`}
                >
                  Sign up
                </button>
              </div>
            </div>

            {notice && (
              <div className="mb-4 rounded-[12px] border border-transparent bg-white/[0.08] px-3.5 py-2.5 text-[12.5px] leading-snug text-white/85 shadow-[0_0_0_1px_rgba(255,255,255,0.14)]">
                {notice}
              </div>
            )}

            <div className="flex w-full flex-1 items-center justify-center">
              {mode === "sign-up" ? (
                <SignUp
                  routing="hash"
                  forceRedirectUrl={redirectTarget}
                  fallbackRedirectUrl={redirectTarget}
                  signInUrl="/auth"
                />
              ) : (
                <SignIn
                  routing="hash"
                  forceRedirectUrl={redirectTarget}
                  fallbackRedirectUrl={redirectTarget}
                  signUpUrl="/auth?mode=sign-up"
                />
              )}
            </div>
          </div>
        </div>

        {/* Right Side - Brand Backdrop */}
        <div className="relative hidden min-h-[680px] flex-col overflow-hidden rounded-[22px] border border-transparent bg-[#0b1424] p-6 text-white shadow-[0_0_0_1px_rgba(255,255,255,0.12)] lg:flex lg:min-h-0 lg:p-12">
          <div className="pointer-events-none absolute inset-0 z-0">
            <img
              src="/light-rails-portal.gif"
              alt=""
              aria-hidden="true"
              className="h-full w-full object-cover opacity-85"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, rgba(11, 20, 36, 0.72) 0%, rgba(11, 20, 36, 0.35) 55%, rgba(11, 20, 36, 0.78) 100%)",
              }}
            />
          </div>

          <div className="relative z-10 flex h-full w-full flex-col justify-between">
            <div className="max-w-[480px] lg:pt-4">
              <motion.div
                initial={{ opacity: 0, y: 12, filter: "blur(6px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                className="flex items-center gap-3.5"
              >
                <img
                  src="/logo.jpg"
                  alt="Portal"
                  className="size-10 shrink-0 rounded-full border border-white/20 object-cover"
                />
                <div>
                  <div className="font-semibold leading-tight text-white">
                    Portal Workspace
                  </div>
                  <div className="mt-0.5 text-xs text-white/65">
                    Figma Desktop &rarr; Live Browser DOM
                  </div>
                </div>
              </motion.div>

              <motion.blockquote
                initial={{ opacity: 0, y: 18, filter: "blur(8px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{
                  duration: 0.8,
                  delay: 0.12,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="mt-7 text-2xl font-light leading-tight tracking-[-0.035em] text-white/95 sm:text-3xl lg:text-[32px]"
              >
                &ldquo;Inspect real CSS typography, Flexbox auto layout, and
                live browser previews at your private URL.&rdquo;
              </motion.blockquote>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function AuthPage() {
  return (
    <Suspense>
      <AuthPageContent />
    </Suspense>
  );
}
