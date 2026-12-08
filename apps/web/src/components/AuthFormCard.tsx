"use client";

import { useEffect, useState } from "react";
import { Button } from "@ui-sdk/react/button";

export interface AuthUser {
  userId: string;
  name: string;
  email: string;
  verified?: boolean;
}

export type AuthMode = "login" | "register";

interface AuthFormCardProps {
  mode: AuthMode;
  onModeChange: (mode: AuthMode) => void;
  onSuccess: (user: AuthUser) => void;
  notice?: string | null;
}

export function AuthFormCard({
  mode,
  onModeChange,
  onSuccess,
  notice = null,
}: AuthFormCardProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [verifyStep, setVerifyStep] = useState<"email" | "code">("email");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
    setEmail("");
    setPassword("");
    setCode("");
    setVerifyStep("email");
  }, [mode]);

  const handleSendVerification = async () => {
    setError(null);
    const res = await fetch("/api/auth/send-verification", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ email }),
    });

    const json = (await res.json().catch(() => null)) as {
      data?: { email?: string };
      message?: string;
    } | null;

    if (!res.ok) {
      setError(json?.message || "Could not send verification email");
      return;
    }

    setVerifyStep("code");
  };

  const handleVerifyCode = async () => {
    setError(null);
    const res = await fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        email,
        code,
        ...(password ? { password } : {}),
      }),
    });

    const json = (await res.json().catch(() => null)) as {
      data?: { user?: AuthUser };
      message?: string;
    } | null;

    if (!res.ok || !json?.data?.user) {
      setError(json?.message || "Invalid verification code");
      return;
    }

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
      data?: { user?: AuthUser };
      message?: string;
    } | null;

    if (!res.ok || !json?.data?.user) {
      setError(json?.message || "Authentication failed");
      return;
    }

    onSuccess(json.data.user);
  };

  const handleSubmit = async () => {
    if (mode === "register") {
      if (verifyStep === "email") {
        await handleSendVerification();
      } else {
        await handleVerifyCode();
      }
      return;
    }
    await handleLogin();
  };

  return (
    <div className="auth-card">
      <div className="auth-card-head">
        <div>
          <span className="eyebrow">
            {mode === "register" ? "Verify Email" : "Welcome Back"}
          </span>
          <h1 className="auth-title">
            {mode === "register"
              ? "Sign up for Portal"
              : "Log in to your workspace"}
          </h1>
          <p className="auth-sub">
            {mode === "register"
              ? verifyStep === "email"
                ? "Enter your email address and click Verify to create your private workspace ID."
                : `Enter the 6-digit verification code sent to ${email}.`
              : "Enter your credentials to download manifest.json and access your workspace."}
          </p>
        </div>
      </div>

      {notice ? <div className="auth-notice">{notice}</div> : null}

      <div
        className="auth-switch"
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

      <form
        className="auth-form"
        autoComplete="off"
        onSubmit={(e) => {
          e.preventDefault();
        }}
      >
        <label className="auth-field">
          <span className="auth-label">Email</span>
          <input
            className="auth-input"
            type="email"
            name="portal_email"
            autoComplete="off"
            placeholder="you@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            readOnly={mode === "register" && verifyStep === "code"}
            required
          />
        </label>

        {mode === "register" && verifyStep === "code" ? (
          <>
            <label className="auth-field">
              <span className="auth-label">Verification code</span>
              <input
                className="auth-input"
                type="text"
                inputMode="numeric"
                name="portal_otp"
                autoComplete="one-time-code"
                placeholder="6-digit code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                required
                minLength={6}
                maxLength={6}
              />
            </label>

            <label className="auth-field">
              <span className="auth-label">
                Password (optional for later login)
              </span>
              <input
                className="auth-input"
                type="password"
                name="portal_new_password"
                autoComplete="new-password"
                placeholder="At least 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={6}
              />
            </label>
          </>
        ) : null}

        {mode === "login" ? (
          <label className="auth-field">
            <span className="auth-label">Password</span>
            <input
              className="auth-input"
              type="password"
              name="portal_password"
              autoComplete="new-password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={1}
            />
          </label>
        ) : null}

        {error ? (
          <div className="auth-error" role="alert">
            {error}
          </div>
        ) : null}

        <Button
          type="submit"
          className="btn-primary auth-submit"
          pendingAnnouncement={
            mode === "register"
              ? verifyStep === "email"
                ? "Sending verification code"
                : "Verifying email"
              : "Signing in"
          }
          onClick={() => handleSubmit()}
        >
          <span className="btn-label-stack">
            <span data-show="idle">
              {mode === "register"
                ? verifyStep === "email"
                  ? "Verify"
                  : "Verify & Open Workspace"
                : "Log in"}
            </span>
            <span data-show="pending">
              {mode === "register"
                ? verifyStep === "email"
                  ? "Sending..."
                  : "Verifying..."
                : "Signing in..."}
            </span>
          </span>
        </Button>

        {mode === "register" && verifyStep === "code" ? (
          <button
            type="button"
            className=""
            style={{ width: "100%", justifyContent: "center" }}
            onClick={() => {
              setVerifyStep("email");
              setCode("");
              setError(null);
            }}
          >
            Use a different email
          </button>
        ) : null}
      </form>
    </div>
  );
}
