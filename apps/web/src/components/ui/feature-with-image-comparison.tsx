"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { GripVertical } from "lucide-react";

const INITIAL_INSET = 50;

export function Feature() {
  const [inset, setInset] = useState<number>(INITIAL_INSET);
  const [onMouseDown, setOnMouseDown] = useState<boolean>(false);

  const releaseToInitial = () => {
    setOnMouseDown(false);
    setInset(INITIAL_INSET);
  };

  useEffect(() => {
    if (!onMouseDown) return;
    const handleGlobalUp = () => {
      releaseToInitial();
    };
    window.addEventListener("mouseup", handleGlobalUp);
    window.addEventListener("touchend", handleGlobalUp);
    return () => {
      window.removeEventListener("mouseup", handleGlobalUp);
      window.removeEventListener("touchend", handleGlobalUp);
    };
  }, [onMouseDown]);

  const onMouseMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!onMouseDown) return;

    const rect = e.currentTarget.getBoundingClientRect();
    let x = 0;

    if ("touches" in e && e.touches.length > 0) {
      x = e.touches[0].clientX - rect.left;
    } else if ("clientX" in e) {
      x = e.clientX - rect.left;
    }

    const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setInset(percentage);
  };

  return (
    <section className="w-full" aria-label="Figma to HTML comparison">
      <div className="rounded-[22px] border border-transparent bg-white/[0.06] p-[10px] shadow-[0_0_0_1px_rgba(255,255,255,0.12)]">
        <div
          className="relative aspect-video w-full overflow-hidden rounded-[12px] bg-[#0b1424] shadow-[0_0_0_1px_rgba(255,255,255,0.12)] select-none"
          onMouseMove={onMouseMove}
          onMouseUp={releaseToInitial}
          onMouseLeave={releaseToInitial}
          onTouchMove={onMouseMove}
          onTouchEnd={releaseToInitial}
        >
          <div
            className={`pointer-events-none absolute top-0 z-20 h-full w-px -ml-px bg-white/70 select-none ${
              onMouseDown
                ? ""
                : "transition-[left] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]"
            }`}
            style={{
              left: inset + "%",
            }}
          >
            <button
              type="button"
              aria-label="Drag to compare Figma frame and live browser preview"
              className="pointer-events-auto absolute top-1/2 z-30 -ml-3.5 flex h-10 w-7 -translate-y-1/2 cursor-ew-resize items-center justify-center rounded-full border border-transparent bg-[#0b1424]/90 text-white shadow-[0_0_0_1px_rgba(255,255,255,0.28),0_4px_12px_rgba(0,0,0,0.45)] backdrop-blur-md transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:scale-105 active:scale-95 select-none"
              onTouchStart={(e) => {
                setOnMouseDown(true);
                onMouseMove(e);
              }}
              onMouseDown={(e) => {
                setOnMouseDown(true);
                onMouseMove(e);
              }}
              onTouchEnd={releaseToInitial}
              onMouseUp={releaseToInitial}
            >
              <GripVertical className="h-4 w-4 select-none" />
            </button>
          </div>

          <Image
            src="/figmaFrame1.png"
            alt="Original Figma Desktop frame"
            width={1920}
            height={1080}
            priority
            className={`pointer-events-none absolute left-0 top-0 z-10 h-full w-full object-cover select-none ${
              onMouseDown
                ? ""
                : "transition-[clip-path] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]"
            }`}
            style={{
              clipPath: "inset(0 0 0 " + inset + "%)",
            }}
          />
          <Image
            src="/LiveFrameMac.png"
            alt="Live HTML and CSS browser preview rendered by Portal"
            width={1920}
            height={1080}
            priority
            className="pointer-events-none absolute left-0 top-0 h-full w-full object-cover select-none"
          />
        </div>
      </div>
    </section>
  );
}
