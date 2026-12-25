"use client";

import { useState } from "react";
import { useClerk } from "@clerk/nextjs";
import { Check, Clock, Copy, LogOut, User } from "lucide-react";
import { Button } from "@ui-sdk/react/button";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from "@ui-sdk/react/popover";
import { useAuthStore } from "@/store/useAuthStore";

export interface ProfileModalUser {
  userId: string;
  name: string;
  email: string;
}

interface ProfileMenuModalProps {
  user: ProfileModalUser;
}

export function ProfileMenuModal({ user }: ProfileMenuModalProps) {
  const { signOut } = useClerk();
  const clearSession = useAuthStore((s) => s.clearSession);
  const [open, setOpen] = useState(false);

  const initials = (user.name || user.email || "P")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  const handleCopyProfileToken = async () => {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(user.userId);
    }
    await new Promise((resolve) => setTimeout(resolve, 1200));
  };

  const handleLogout = async () => {
    await clearSession();
    setOpen(false);
    await signOut({ redirectUrl: "/" });
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        className="profile-trigger-btn"
        type="button"
        aria-label="Open profile menu"
        title={user.name || user.email}
      >
        <User className="size-4" />
      </PopoverTrigger>

      <PopoverContent
        side="bottom"
        align="end"
        sideOffset={8}
        className="z-50 w-[320px] max-w-[calc(100vw-24px)] rounded-[22px] border border-transparent bg-gradient-to-b from-[#102046]/95 to-[#0b1424]/98 p-[18px] text-white shadow-[0_0_0_1px_rgba(255,255,255,0.14),0_24px_56px_rgba(0,0,0,0.55)] backdrop-blur-xl outline-none [transform-origin:var(--transform-origin,top_right)] transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] data-[starting-style]:opacity-0 data-[starting-style]:-translate-y-1 data-[starting-style]:scale-95 data-[ending-style]:opacity-0 data-[ending-style]:-translate-y-0.5 data-[ending-style]:scale-95 data-[ending-style]:duration-140"
      >
        <PopoverTitle className="sr-only">Account Profile</PopoverTitle>
        <PopoverDescription className="sr-only">
          View your account details, copy your Profile Token, or sign out.
        </PopoverDescription>

        {/* Top Status Row */}
        <div className="mb-4 flex items-center justify-between text-[12px] text-white/70">
          <span className="pill-status">
            <span>Workspace Active</span>
          </span>
          <div className="flex items-center gap-1.5 text-white/60">
            <Clock className="size-3.5" aria-hidden="true" />
            <span className="tabular-nums">24h TTL</span>
          </div>
        </div>

        {/* Profile Identity */}
        <div className="flex items-center gap-3.5 rounded-[12px] border border-transparent bg-white/[0.05] p-3 shadow-[0_0_0_1px_rgba(255,255,255,0.1)]">
          <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/[0.1] text-[13px] font-semibold text-white shadow-[0_0_0_1px_rgba(255,255,255,0.14)]">
            {initials}
          </div>
          <div className="min-w-0">
            <h3 className="m-0 truncate text-[15px] font-semibold tracking-[-0.02em] text-white">
              {user.name || "Portal User"}
            </h3>
            <p className="m-0 mt-0.5 truncate text-[12px] text-white/65">
              {user.email}
            </p>
          </div>
        </div>

        {/* Actions Grid (raw userId string kept hidden) */}
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <Button
            className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-transparent bg-white/[0.08] px-3.5 py-2 text-[12px] font-medium text-white shadow-[0_0_0_1px_rgba(255,255,255,0.14)] transition-[background-color,box-shadow,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-white/[0.14] hover:shadow-[0_0_0_1px_rgba(255,255,255,0.24)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 cursor-pointer"
            pendingAnnouncement="Copied Profile Token"
            onClick={handleCopyProfileToken}
          >
            <span className="btn-icon-stack" aria-hidden="true">
              <Copy data-show="idle" className="size-3.5" />
              <Check data-show="pending" className="size-3.5 text-emerald-400" />
            </span>
            <span className="btn-label-stack">
              <span data-show="idle">Copy token</span>
              <span data-show="pending">Copied</span>
            </span>
          </Button>

          <Button
            className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-transparent bg-red-600/15 px-3.5 py-2 text-[12px] font-medium text-red-300 shadow-[0_0_0_1px_rgba(248,113,113,0.28)] transition-[background-color,box-shadow,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-red-600/25 hover:shadow-[0_0_0_1px_rgba(248,113,113,0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400/40 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 cursor-pointer"
            pendingAnnouncement="Logging out"
            onClick={handleLogout}
          >
            <LogOut className="size-3.5" aria-hidden="true" />
            <span className="btn-label-stack">
              <span data-show="idle">Log out</span>
              <span data-show="pending">Bye...</span>
            </span>
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
