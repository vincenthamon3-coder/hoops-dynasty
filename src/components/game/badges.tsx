"use client";

import { cn } from "@/lib/utils";

interface OvrBadgeProps {
  ovr: number;
  className?: string;
}

export function ovrColor(ovr: number): string {
  if (ovr >= 95) return "from-orange-500 to-red-600 text-white";
  if (ovr >= 90) return "from-purple-500 to-fuchsia-600 text-white";
  if (ovr >= 85) return "from-rose-500 to-pink-600 text-white";
  if (ovr >= 80) return "from-sky-500 to-blue-600 text-white";
  if (ovr >= 75) return "from-emerald-500 to-teal-600 text-white";
  if (ovr >= 70) return "from-slate-500 to-slate-600 text-white";
  return "from-zinc-400 to-zinc-500 text-white";
}

export function ovrLabel(ovr: number): string {
  if (ovr >= 95) return "HOF";
  if (ovr >= 90) return "Superstar";
  if (ovr >= 85) return "All-Star";
  if (ovr >= 80) return "Starter";
  if (ovr >= 75) return "Rotation";
  if (ovr >= 70) return "Bench";
  return "Prospect";
}

export function OvrBadge({ ovr, className }: OvrBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-md bg-gradient-to-br px-2 py-0.5 text-xs font-bold tabular-nums shadow-sm",
        ovrColor(ovr),
        className
      )}
      title={ovrLabel(ovr)}
    >
      {ovr}
    </span>
  );
}

export function posColor(pos: string): string {
  switch (pos) {
    case "PG": return "bg-amber-500/15 text-amber-300 border-amber-500/30";
    case "SG": return "bg-rose-500/15 text-rose-300 border-rose-500/30";
    case "SF": return "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";
    case "PF": return "bg-sky-500/15 text-sky-300 border-sky-500/30";
    case "C":  return "bg-purple-500/15 text-purple-300 border-purple-500/30";
    default:   return "bg-zinc-500/15 text-zinc-300 border-zinc-500/30";
  }
}

export function PosBadge({ pos, className }: { pos: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded border px-1.5 py-0.5 text-[10px] font-bold tracking-wide",
        posColor(pos),
        className
      )}
    >
      {pos}
    </span>
  );
}
