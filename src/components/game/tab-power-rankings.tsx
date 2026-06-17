"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, BarChart3 } from "lucide-react";
import type { GameStateDTO } from "@/lib/game/api-helpers";
import { cn } from "@/lib/utils";

interface PowerRankingsProps {
  state: GameStateDTO;
}

interface RankingRow {
  rank: number;
  teamId: string;
  abbr: string;
  city: string;
  name: string;
  logo: string;
  color: string;
  conference: string;
  score: number;
  winPct: number;
  teamStrength: number;
  recentForm: number;
  isUser: boolean;
}

export function PowerRankingsTab({ state }: PowerRankingsProps) {
  const [rankings, setRankings] = useState<RankingRow[]>([]);
  const [week, setWeek] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/game/power-rankings")
      .then((r) => r.json())
      .then((d) => {
        setRankings(d.rankings ?? []);
        setWeek(d.week ?? 0);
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

  if (rankings.length === 0) {
    return (
      <Card>
        <CardContent className="text-center py-12 text-sm text-muted-foreground">
          No power rankings yet. Simulate some games to compute the rankings.
        </CardContent>
      </Card>
    );
  }

  // Get max score for bar visualization
  const maxScore = Math.max(...rankings.map((r) => r.score));
  const minScore = Math.min(...rankings.map((r) => r.score));
  const range = maxScore - minScore;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <BarChart3 className="h-4 w-4" /> Power Rankings
            <span className="text-xs text-muted-foreground font-normal ml-auto">
              Week {week} · {state.game.seasonYear}-{(state.game.seasonYear + 1 - 2000).toString().padStart(2, "0")}
            </span>
          </CardTitle>
          <p className="text-xs text-muted-foreground mt-1">
            Composite score based on win %, team strength (top 9 OVR), and recent form (last 5 games).
          </p>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y">
            {rankings.map((r) => {
              const pct = range > 0 ? ((r.score - minScore) / range) * 100 : 50;
              return (
                <div
                  key={r.teamId}
                  className={cn(
                    "flex items-center gap-3 px-4 py-2.5",
                    r.isUser && "bg-primary/10",
                    r.rank <= 5 && "bg-amber-500/5"
                  )}
                >
                  <div className={cn(
                    "w-8 text-center font-bold tabular-nums",
                    r.rank === 1 ? "text-amber-400 text-lg" :
                    r.rank <= 3 ? "text-amber-500" :
                    r.rank <= 5 ? "text-emerald-500" :
                    r.rank >= 28 ? "text-rose-500" :
                    "text-muted-foreground"
                  )}>
                    {r.rank}
                  </div>
                  <div className="text-xl">{r.logo}</div>
                  <div className="flex-1 min-w-0">
                    <div className={cn("font-semibold text-sm truncate", r.isUser && "text-primary")}>
                      {r.city} {r.name}
                    </div>
                    <div className="text-xs text-muted-foreground flex items-center gap-2">
                      <span>{r.abbr}</span>
                      <span>·</span>
                      <span className="tabular-nums">{Math.round(r.winPct * 1000) / 10}% win</span>
                      <span>·</span>
                      <span className={cn(
                        "tabular-nums",
                        r.recentForm >= 0.7 ? "text-emerald-400" : r.recentForm <= 0.3 ? "text-rose-400" : ""
                      )}>
                        {(Math.round(r.recentForm * 100))}% L5
                      </span>
                    </div>
                    {/* Strength bar */}
                    <div className="mt-1 h-1 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${pct}%`,
                          background: `linear-gradient(90deg, ${r.color}, ${r.color}aa)`,
                        }}
                      />
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold tabular-nums">{r.score.toFixed(1)}</div>
                    <div className="text-[10px] text-muted-foreground">score</div>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
