"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { OvrBadge } from "./badges";
import { Loader2, Trophy, Medal, Crown, Shield, Sparkles, Star } from "lucide-react";
import type { GameStateDTO } from "@/lib/game/api-helpers";
import { cn } from "@/lib/utils";

interface AwardsProps {
  state: GameStateDTO;
}

interface AwardDTO {
  id: string;
  seasonYear: number;
  type: string;
  playerId: string;
  playerName: string;
  teamAbbr: string | null;
  playerOvr: number;
  ppg: number;
  rpg: number;
  apg: number;
}

const AWARD_META: Record<string, { label: string; icon: React.ReactNode; color: string; bg: string }> = {
  MVP: { label: "Most Valuable Player", icon: <Crown className="h-5 w-5" />, color: "text-amber-400", bg: "from-amber-500/20 to-yellow-600/10 border-amber-500/40" },
  FMVP: { label: "Finals MVP", icon: <Trophy className="h-5 w-5" />, color: "text-amber-400", bg: "from-orange-500/20 to-red-600/10 border-orange-500/40" },
  DPOY: { label: "Defensive Player of the Year", icon: <Shield className="h-5 w-5" />, color: "text-emerald-400", bg: "from-emerald-500/20 to-teal-600/10 border-emerald-500/40" },
  ROY: { label: "Rookie of the Year", icon: <Sparkles className="h-5 w-5" />, color: "text-sky-400", bg: "from-sky-500/20 to-blue-600/10 border-sky-500/40" },
  SIXTH_MAN: { label: "Sixth Man of the Year", icon: <Star className="h-5 w-5" />, color: "text-purple-400", bg: "from-purple-500/20 to-fuchsia-600/10 border-purple-500/40" },
  SCORING_LEADER: { label: "Scoring Champion", icon: <Medal className="h-5 w-5" />, color: "text-rose-400", bg: "from-rose-500/20 to-pink-600/10 border-rose-500/40" },
  ASSIST_LEADER: { label: "Assist Champion", icon: <Medal className="h-5 w-5" />, color: "text-cyan-400", bg: "from-cyan-500/20 to-blue-600/10 border-cyan-500/40" },
  REBOUND_LEADER: { label: "Rebound Champion", icon: <Medal className="h-5 w-5" />, color: "text-indigo-400", bg: "from-indigo-500/20 to-purple-600/10 border-indigo-500/40" },
};

export function AwardsTab({ state }: AwardsProps) {
  const [awards, setAwards] = useState<AwardDTO[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/game/awards")
      .then((r) => r.json())
      .then((d) => {
        setAwards(d.awards ?? []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (awards.length === 0) {
    return (
      <Card>
        <CardContent className="text-center py-12 text-sm text-muted-foreground">
          <Trophy className="h-10 w-10 mx-auto mb-3 text-muted-foreground/40" />
          No awards yet. Complete a regular season to compute MVP, DPOY, ROY and more.
        </CardContent>
      </Card>
    );
  }

  // Group awards by season year
  const bySeason = new Map<number, AwardDTO[]>();
  for (const a of awards) {
    if (!bySeason.has(a.seasonYear)) bySeason.set(a.seasonYear, []);
    bySeason.get(a.seasonYear)!.push(a);
  }
  const seasons = Array.from(bySeason.keys()).sort((a, b) => b - a);

  return (
    <div className="space-y-6">
      {seasons.map((year) => {
        const seasonAwards = bySeason.get(year)!;
        // Sort awards by importance
        const order = ["MVP", "FMVP", "DPOY", "ROY", "SIXTH_MAN", "SCORING_LEADER", "ASSIST_LEADER", "REBOUND_LEADER"];
        const sorted = [...seasonAwards].sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type));

        return (
          <div key={year}>
            <h3 className="text-lg font-bold mb-3 flex items-center gap-2">
              <Trophy className="h-5 w-5 text-amber-400" />
              {year}-{(year + 1 - 2000).toString().padStart(2, "0")} Season
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {sorted.map((a) => {
                const meta = AWARD_META[a.type] ?? { label: a.type, icon: <Medal className="h-5 w-5" />, color: "text-zinc-400", bg: "from-zinc-500/10 border-zinc-500/30" };
                const isUser = a.teamAbbr === state.userTeam.abbr;
                return (
                  <Card
                    key={a.id}
                    className={cn(
                      "overflow-hidden border bg-gradient-to-br",
                      meta.bg,
                      isUser && "ring-2 ring-primary"
                    )}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className={cn("rounded-lg p-2 bg-background/40", meta.color)}>
                          {meta.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                            {a.type === "FMVP" ? "Finals" : "Regular Season"}
                          </div>
                          <div className={cn("text-sm font-bold", meta.color)}>{meta.label}</div>
                          <div className="flex items-center gap-2 mt-1">
                            <OvrBadge ovr={a.playerOvr} />
                            <span className={cn("font-semibold truncate", isUser && "text-primary")}>{a.playerName}</span>
                            <span className="text-xs text-muted-foreground">{a.teamAbbr}</span>
                          </div>
                          <div className="text-xs text-muted-foreground mt-1">
                            {a.ppg} PPG · {a.rpg} RPG · {a.apg} APG
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
