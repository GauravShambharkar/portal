"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { AuthUser } from "@/components/AuthFormCard";
import AuthSectionThree from "@/components/ui/auth-section-3";

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextAction = searchParams.get("next");

  const notice =
    nextAction === "download"
      ? "Sign in or verify your email to download manifest.json."
      : null;

  const handleSuccess = (_user: AuthUser) => {
    if (nextAction === "download") {
      const link = document.createElement("a");
      link.href = "/download-manifest";
      link.download = "manifest.json";
      document.body.appendChild(link);
      link.click();
      link.remove();
    }
    const target =
      nextAction && nextAction.startsWith("/") && !nextAction.startsWith("//")
        ? nextAction
        : "/sessions";
    router.push(target);
    router.refresh();
  };

  return (
    <AuthSectionThree
      mode="login"
      notice={notice}
      onModeChange={(nextMode) => {
        if (nextMode === "register") {
          router.push(
            nextAction === "download" ? "/register?next=download" : "/register",
          );
        }
      }}
      onSuccess={handleSuccess}
    />
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginPageContent />
    </Suspense>
  );
}
