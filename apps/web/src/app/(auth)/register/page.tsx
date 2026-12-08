"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { AuthUser } from "@/components/AuthFormCard";
import AuthSectionThree from "@/components/ui/auth-section-3";

function RegisterPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextAction = searchParams.get("next");

  const notice =
    nextAction === "download"
      ? "Verify your email to download manifest.json and open your workspace."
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
      mode="register"
      notice={notice}
      onModeChange={(nextMode) => {
        if (nextMode === "login") {
          router.push(
            nextAction === "download" ? "/login?next=download" : "/login",
          );
        }
      }}
      onSuccess={handleSuccess}
    />
  );
}

export default function RegisterPage() {
  return (
    <Suspense>
      <RegisterPageContent />
    </Suspense>
  );
}
