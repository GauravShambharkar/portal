"use client";

import Link from "next/link";
import { ArrowLeft, FolderCheck, ImportIcon } from "lucide-react";
import { Marquee } from "@/components/ui/empty-state-04-utils/marquee";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty-state-04-utils/empty";

export interface EmptyStateProps {
  title?: string;
  description?: string;
  primaryHref?: string;
  primaryLabel?: string;
  secondaryLabel?: string;
  secondaryHref?: string;
}

export default function EmptyState({
  title = "No Preview Sessions Yet",
  description = "Open the Portal plugin in Figma Desktop, select any Frame or Section, and click Preview to launch a private URL.",
  primaryHref = "/",
  primaryLabel = "Back to Home",
  secondaryLabel = "Download manifest.json",
  secondaryHref = "/manifest.json",
}: EmptyStateProps) {
  return (
    <div className="rounded-[22px] bg-[#f7f7f8] p-[10px] shadow-[var(--ring)]">
      <Empty className="px-4 py-8 md:px-6 md:py-10">
        <EmptyHeader>
          <div className="mb-3 w-full max-w-xs [mask-image:linear-gradient(to_bottom,transparent,black_20%,black_80%,transparent)]">
            <Marquee className="h-52 [--duration:10s]" repeat={5} vertical>
              <div className="flex w-full items-center gap-3 rounded-[12px] bg-[#f7f7f8] px-4 py-3 shadow-[var(--ring)]">
                <FolderCheck className="size-4 shrink-0 text-[#6b7280]" />
                <div className="h-4 w-full rounded-md bg-black/[0.06]" />
                <div className="ms-auto size-5 shrink-0 rounded-full bg-black/[0.08]" />
              </div>
            </Marquee>
          </div>
          <EmptyTitle>{title}</EmptyTitle>
          <EmptyDescription>{description}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <Button asChild>
              <Link href={primaryHref}>
                <ArrowLeft />
                {primaryLabel}
              </Link>
            </Button>
            {secondaryHref ? (
              <Button variant="outline" asChild>
                <a href={secondaryHref} download="manifest.json">
                  <ImportIcon />
                  {secondaryLabel}
                </a>
              </Button>
            ) : null}
          </div>
        </EmptyContent>
      </Empty>
    </div>
  );
}
