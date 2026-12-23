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
  secondaryLabel = "Download portalManifest.json",
  secondaryHref = "/download-manifest",
}: EmptyStateProps) {
  return (
    <Empty className="px-4 py-6 md:px-6 md:py-8">
      <EmptyHeader>
        <div className="mb-3 w-full max-w-xs [mask-image:linear-gradient(to_bottom,transparent,black_20%,black_80%,transparent)]">
          <Marquee className="h-52 [--duration:10s]" repeat={5} vertical>
            <div className="flex w-full items-center gap-3 rounded-[12px] bg-white/[0.06] px-4 py-3 shadow-[0_0_0_1px_rgba(255,255,255,0.1)]">
              <FolderCheck className="size-4 shrink-0 text-white/60" />
              <div className="h-4 w-full rounded-md bg-white/[0.1]" />
              <div className="ms-auto size-5 shrink-0 rounded-full bg-white/[0.14]" />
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
              <a href={secondaryHref} download="portalManifest.json">
                <ImportIcon />
                {secondaryLabel}
              </a>
            </Button>
          ) : null}
        </div>
      </EmptyContent>
    </Empty>
  );
}
