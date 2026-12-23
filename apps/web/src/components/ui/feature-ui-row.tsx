"use client";

import * as React from "react";
import { motion, useInView } from "motion/react";
import { Check, ChevronRight } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/* ---------- odometer ---------- */

function Reel({
  digit,
  lh,
  delay,
}: {
  digit: number;
  lh: number;
  delay: number;
}) {
  return (
    <span
      className="inline-block overflow-hidden align-top"
      style={{ height: lh }}
    >
      <motion.span
        className="flex flex-col"
        initial={{ y: 0 }}
        animate={{ y: -digit * lh }}
        transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1], delay }}
      >
        {Array.from({ length: 10 }).map((_, d) => (
          <span
            key={d}
            className="block"
            style={{ height: lh, lineHeight: `${lh}px` }}
          >
            {d}
          </span>
        ))}
      </motion.span>
    </span>
  );
}

function Odometer({
  value,
  size,
  run,
  suffix,
}: {
  value: number;
  size: number;
  run: boolean;
  suffix?: string;
}) {
  const lh = Math.round(size * 1.05);
  const chars = String(value).split("");
  return (
    <span
      className="inline-flex tabular-nums"
      style={{ fontSize: size, height: lh, lineHeight: `${lh}px` }}
      role="img"
      aria-label={`${value}${suffix ?? ""}`}
    >
      <span aria-hidden className="inline-flex select-none">
        {chars.map((c, i) => (
          <Reel
            key={i}
            digit={run ? Number(c) : 0}
            lh={lh}
            delay={0.4 + i * 0.08}
          />
        ))}
        {suffix && <span>{suffix}</span>}
      </span>
    </span>
  );
}

/* ---------- visuals ---------- */

export interface ChecklistVisualProps {
  title: string;
  rows: { label: string; value: string }[];
  stat: { value: number; suffix?: string; label: string };
}

export function ChecklistVisual({ title, rows, stat }: ChecklistVisualProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.3 });
  return (
    <div ref={ref} className="relative mt-10 w-[min(340px,76vw)]">
      <motion.div
        className="absolute -right-2 -top-16 z-10 rounded-[10px] border border-white/10 bg-[#0b1424] px-4 py-3 text-white md:-right-6"
        initial={{ opacity: 0, y: 24 }}
        animate={inView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.9, ease: [0.42, 0, 0, 1], delay: 0.2 }}
      >
        <div className="font-serif font-light">
          <Odometer
            value={stat.value}
            size={36}
            run={inView}
            suffix={stat.suffix}
          />
        </div>
        <p className="mt-1 text-[12px] text-white/60">{stat.label}</p>
      </motion.div>

      <motion.div
        className="rounded-[12px] border border-white/15 bg-white/[0.06] p-2 backdrop-blur-md"
        initial={{ opacity: 0, y: 60 }}
        animate={inView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.95, ease: [0.42, 0, 0, 1] }}
      >
        <div className="rounded-[8px] bg-white p-4">
          <p className="pb-3 text-[14px] text-[#0b1424]">{title}</p>
          <ul>
            {rows.map((r, i) => (
              <motion.li
                key={r.label}
                className="flex items-center justify-between gap-4 border-t border-black/[0.07] py-2.5 text-[13px]"
                initial={{ opacity: 0, y: 14 }}
                animate={inView ? { opacity: 1, y: 0 } : {}}
                transition={{
                  duration: 0.7,
                  ease: [0.42, 0, 0, 1],
                  delay: 0.35 + i * 0.09,
                }}
              >
                <span className="flex items-center gap-2 text-black/70">
                  <motion.span
                    className="grid size-4 place-items-center rounded-full bg-[#0b1424] text-white"
                    initial={{ scale: 0 }}
                    animate={inView ? { scale: 1 } : {}}
                    transition={{
                      type: "spring",
                      bounce: 0.5,
                      duration: 0.5,
                      delay: 0.9 + i * 0.25,
                    }}
                  >
                    <Check className="size-2.5" strokeWidth={3} />
                  </motion.span>
                  {r.label}
                </span>
                <span className="text-black">{r.value}</span>
              </motion.li>
            ))}
          </ul>
        </div>
      </motion.div>
    </div>
  );
}

export interface TimelineVisualProps {
  title: string;
  stages: { label: string; units: number }[];
  total: number;
  unitLabel?: string;
  note: string;
}

export function TimelineVisual({
  title,
  stages,
  total,
  unitLabel = "hours",
  note,
}: TimelineVisualProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.3 });
  let acc = 0;
  return (
    <motion.div
      ref={ref}
      className="w-[min(380px,78vw)] rounded-[12px] border border-white/15 bg-[#0b1424]/70 p-5 text-white backdrop-blur-md"
      initial={{ opacity: 0, y: 60 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.95, ease: [0.42, 0, 0, 1] }}
    >
      <div className="flex items-baseline justify-between text-[14px]">
        <span>{title}</span>
        <span className="text-white/50">
          {total} {unitLabel}
        </span>
      </div>
      <div className="mt-4 flex h-10 overflow-hidden rounded-[6px] bg-white/10">
        {stages.map((s, i) => {
          const start = acc;
          acc += s.units;
          return (
            <motion.div
              key={s.label}
              className={cn(
                "flex h-full items-center px-3 text-[12px]",
                i === 0
                  ? "bg-white text-[#0b1424]"
                  : "bg-[#c9d6ff] text-[#0b1424]",
              )}
              style={{
                width: `${(s.units / total) * 100}%`,
                transformOrigin: "left",
              }}
              initial={{ scaleX: 0 }}
              animate={inView ? { scaleX: 1 } : {}}
              transition={{
                duration: 0.9,
                ease: [0.42, 0, 0, 1],
                delay: 0.4 + (start / total) * 1.2,
              }}
            >
              <span className="truncate">{s.label}</span>
            </motion.div>
          );
        })}
      </div>
      <div className="mt-2 flex justify-between text-[11px] tabular-nums text-white/40">
        {[0, 6, 12, 18, 24].map((tick) => (
          <span key={tick}>{tick}h</span>
        ))}
      </div>
      <motion.p
        className="mt-4 flex items-center gap-2 text-[13px] text-white/70"
        initial={{ opacity: 0 }}
        animate={inView ? { opacity: 1 } : {}}
        transition={{ delay: 1.8, duration: 0.6 }}
      >
        <span className="rounded-[4px] bg-[#f2b24c] px-1.5 py-0.5 text-[11px] text-[#0b1424]">
          TTL
        </span>
        {note}
      </motion.p>
    </motion.div>
  );
}

/* ---------- row ---------- */

export interface FeatureUIRowProps {
  eyebrow: string;
  title: string;
  body: string;
  cta?: { label: string; href: string };
  visual: React.ReactNode;
  /** put the visual on the left */
  reverse?: boolean;
  /** panel background behind the visual */
  tone?: "royal" | "night";
  className?: string;
}

export function FeatureUIRow({
  eyebrow,
  title,
  body,
  cta,
  visual,
  reverse,
  tone = "royal",
  className,
}: FeatureUIRowProps) {
  return (
    <div
      className={cn(
        "grid w-full items-center gap-8 md:gap-12",
        reverse
          ? "md:grid-cols-[494px_minmax(0,1fr)]"
          : "md:grid-cols-[minmax(0,1fr)_494px]",
        className,
      )}
    >
      <div className={cn("max-w-[440px]", reverse && "md:order-2")}>
        <p className="flex items-center gap-2 text-[14px] text-white/70">
          <span className="h-px w-5 bg-white/40" />
          {eyebrow}
        </p>
        <h3 className="mt-6 font-sans text-[clamp(26px,2.8vw,36px)] font-semibold leading-[1.12] tracking-[-0.03em] text-white">
          {title}
        </h3>
        <p className="mt-4 text-[16px] leading-relaxed text-white/70">{body}</p>
        {cta && (
          <a
            href={cta.href}
            className="mt-7 inline-flex items-center gap-1 rounded-full border border-white/15 px-4 py-2 text-[14px] text-white"
          >
            {cta.label}
            <ChevronRight className="size-4" strokeWidth={1.6} />
          </a>
        )}
      </div>

      <div
        className={cn(
          "relative flex min-h-[380px] w-full items-center justify-center overflow-hidden rounded-[12px] border border-white/15 px-5 py-12 backdrop-blur-md md:h-[400px] md:w-[494px] md:px-8 md:py-0",
          tone === "royal" ? "bg-[#1d3a8a]/55" : "bg-[#0b1424]/75",
          reverse && "md:order-1",
        )}
      >
        {/* hairline texture on both edges */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-0 w-1/4 opacity-40"
          style={{
            backgroundImage:
              "repeating-linear-gradient(90deg, rgba(255,255,255,.35) 0 1px, transparent 1px 9px)",
            maskImage: "linear-gradient(90deg, #000, transparent)",
          }}
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 right-0 w-1/4 opacity-40"
          style={{
            backgroundImage:
              "repeating-linear-gradient(90deg, rgba(255,255,255,.35) 0 1px, transparent 1px 9px)",
            maskImage: "linear-gradient(270deg, #000, transparent)",
          }}
        />
        <div className="relative">{visual}</div>
      </div>
    </div>
  );
}

export interface TypographyVisualProps {
  title: string;
  specimens: { role: string; sample: string; meta: string }[];
}

export function TypographyVisual({ title, specimens }: TypographyVisualProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.3 });
  return (
    <motion.div
      ref={ref}
      className="w-[min(376px,78vw)] rounded-[12px] border border-white/15 bg-white/[0.06] p-2 backdrop-blur-md"
      initial={{ opacity: 0, y: 40 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.85, ease: [0.42, 0, 0, 1] }}
    >
      <div className="rounded-[8px] bg-white p-4">
        <div className="flex items-center justify-between pb-3">
          <p className="text-[14px] font-medium text-[#0b1424]">{title}</p>
          <span className="rounded-full bg-[#eef2ff] px-2 py-0.5 text-[11px] font-semibold text-[#1d3a8a]">
            Aa
          </span>
        </div>
        <div className="space-y-2.5">
          {specimens.map((s, i) => (
            <motion.div
              key={s.role}
              className="rounded-[6px] border border-black/[0.07] px-3 py-2"
              initial={{ opacity: 0, y: 12 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{
                duration: 0.65,
                ease: [0.42, 0, 0, 1],
                delay: 0.25 + i * 0.1,
              }}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[13px] font-semibold text-[#0b1424]">
                  {s.sample}
                </span>
                <span className="text-[11px] text-black/45">{s.role}</span>
              </div>
              <p className="mt-0.5 text-[11px] tabular-nums text-black/55">
                {s.meta}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

export interface FlexLayoutVisualProps {
  title: string;
  cssRule: string;
  items: string[];
}

export function FlexLayoutVisual({
  title,
  cssRule,
  items,
}: FlexLayoutVisualProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.3 });
  const segmentColors = [
    "bg-white text-[#0b1424]",
    "bg-[#c9d6ff] text-[#0b1424]",
    "bg-[#94b0ff] text-[#0b1424]",
  ];
  return (
    <motion.div
      ref={ref}
      className="w-[min(380px,78vw)] rounded-[12px] border border-white/15 bg-[#0b1424]/70 p-5 text-white backdrop-blur-md"
      initial={{ opacity: 0, y: 60 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.95, ease: [0.42, 0, 0, 1] }}
    >
      <div className="flex items-baseline justify-between text-[14px]">
        <span>{title}</span>
        <span className="text-white/50">flex-row · gap 12</span>
      </div>
      <div className="mt-4 flex h-10 gap-1.5 overflow-hidden rounded-[6px] bg-white/10 p-1">
        {items.map((item, i) => (
          <motion.div
            key={item}
            className={cn(
              "flex h-full flex-1 items-center justify-center rounded-[4px] px-2 text-[12px] font-medium",
              segmentColors[i % segmentColors.length],
            )}
            style={{ transformOrigin: "left" }}
            initial={{ scaleX: 0 }}
            animate={inView ? { scaleX: 1 } : {}}
            transition={{
              duration: 0.85,
              ease: [0.42, 0, 0, 1],
              delay: 0.35 + i * 0.2,
            }}
          >
            <span className="truncate">{item}</span>
          </motion.div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[11px] tabular-nums text-white/40">
        <span>pad 16</span>
        <span>gap 12</span>
        <span>flex: 1</span>
        <span>pad 16</span>
      </div>
      <motion.p
        className="mt-4 flex items-center gap-2 text-[13px] text-white/70"
        initial={{ opacity: 0 }}
        animate={inView ? { opacity: 1 } : {}}
        transition={{ delay: 1.4, duration: 0.6 }}
      >
        <span className="rounded-[4px] bg-[#f2b24c] px-1.5 py-0.5 text-[11px] text-[#0b1424]">
          CSS
        </span>
        <span className="truncate font-mono text-[12px]">{cssRule}</span>
      </motion.p>
    </motion.div>
  );
}

export interface LiveSyncVisualProps {
  title: string;
  revisions: { rev: string; change: string; time: string }[];
}

export function LiveSyncVisual({ title, revisions }: LiveSyncVisualProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.3 });
  return (
    <motion.div
      ref={ref}
      className="w-[min(376px,78vw)] rounded-[12px] border border-white/15 bg-white/[0.06] p-2 backdrop-blur-md"
      initial={{ opacity: 0, y: 40 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.85, ease: [0.42, 0, 0, 1] }}
    >
      <div className="rounded-[8px] bg-white p-4">
        <div className="flex items-center justify-between pb-3">
          <p className="text-[14px] font-medium text-[#0b1424]">{title}</p>
          <span className="rounded-full bg-[#ecfdf5] px-2 py-0.5 text-[11px] font-medium text-[#059669]">
            Live
          </span>
        </div>
        <ul className="space-y-2">
          {revisions.map((item, i) => (
            <motion.li
              key={item.rev}
              className="flex items-center justify-between gap-3 rounded-[6px] border border-black/[0.07] px-3 py-2 text-[12px]"
              initial={{ opacity: 0, x: -10 }}
              animate={inView ? { opacity: 1, x: 0 } : {}}
              transition={{
                duration: 0.55,
                ease: [0.42, 0, 0, 1],
                delay: 0.3 + i * 0.12,
              }}
            >
              <span className="flex items-center gap-2">
                <span className="shrink-0 rounded bg-[#0b1424] px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-white">
                  {item.rev}
                </span>
                <span className="text-[#0b1424]">{item.change}</span>
              </span>
              <span className="tabular-nums text-black/45">{item.time}</span>
            </motion.li>
          ))}
        </ul>
      </div>
    </motion.div>
  );
}

export default FeatureUIRow;
