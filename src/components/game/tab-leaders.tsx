"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { OvrBadge } from "./badges";
import { Loader2, TrendingUp } from "lucide-react";
import type { GameStateDTO } from "@/lib/game/api-helpers";
import { cn } from "@/lib/utils";

interface LeadersProps {
  state: GameStateDTO;
}

interface LeaderPlayer {
  playerId: string;
  name: string;
  position: string;
  overall: number;
  teamAbbr: string;
  teamCity: string;
  teamName: string;
  teamLogo: string;
  teamColor: string;
  games: number;
  ppg: number;
  rpg: number;
  apg: number;
  spg: number;
  bpg: number;
  fgPct: number;
  tpPct: number;
}

interface LeadersData {
  seasonYear: number;
  userTeamId: string;
  scoring: LeaderPlayer[];
  rebounding: LeaderPlayer[];
  assists: LeaderPlayer[];
  steals: LeaderPlayer[];
  blocks: LeaderPlayer[];
}

export function LeadersTab({ state }: LeadersProps) {
  const [data, setData] = useState<LeadersData | null>(null);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<"scoring" | "rebounding" | "assists" | "steals" | "blocks">("scoring");

  useEffect(() => {
    fetch("/api/game/leaders")
      .then((r) => r.json())
      .then((d) => {
        setData(d);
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

  if (!data || data.scoring.length === 0) {
    return (
      <Card>
        <CardContent className="text-center py-12 text-sm text-muted-foreground">
          No stats available yet. Simulate some games to see league leaders.
        </CardContent>
      </Card>
    );
  }

  const list = data[category];
  const statKey: Record<typeof category, { key: keyof LeaderPlayer; label: string; decimals?: number }> = {
    scoring: { key: "ppg", label: "PPG" },
    rebounding: { key: "rpg", label: "RPG" },
    assists: { key: "apg", label: "APG" },
    steals: { key: "spg", label: "SPG" },
    blocks: { key: "bpg", label: "BPG" },
  };

  const meta = statKey[category];

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <TrendingUp className="h-4 w-4" /> League Leaders · {data.seasonYear}-{(data.seasonYear + 1 - 2000).toString().padStart(2, "0")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs value={category} onValueChange={(v) => setCategory(v as typeof category)}>
            <TabsList className="w-full overflow-x-auto">
              <TabsTrigger value="scoring">Scoring (PPG)</TabsTrigger>
              <TabsTrigger value="rebounding">Rebounds (RPG)</TabsTrigger>
              <TabsTrigger value="assists">Assists (APG)</TabsTrigger>
              <TabsTrigger value="steals">Steals (SPG)</TabsTrigger>
              <TabsTrigger value="blocks">Blocks (BPG)</TabsTrigger>
            </TabsList>
          </Tabs>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <div className="divide-y">
            {list.map((p, i) => {
              const isUser = p.teamAbbr === state.userTeam.abbr;
              const value = p[meta.key] as number;
              return (
                <div
                  key={p.playerId}
                  className={cn(
                    "grid grid-cols-[40px_40px_1fr_60px_60px] gap-3 px-4 py-2.5 items-center text-sm",
                    isUser && "bg-primary/10",
                    i === 0 && "bg-amber-500/5"
                  )}
                >
                  <div className={cn(
                    "text-center font-bold tabular-nums",
                    i === 0 ? "text-amber-500 text-lg" : "text-muted-foreground"
                  )}>
                    {i + 1}
                  </div>
                  <div className="text-center text-xl">{p.teamLogo}</div>
                  <div className="min-w-0">
                    <div className={cn("font-semibold truncate", isUser && "text-primary")}>{p.name}</div>
                    <div className="text-xs text-muted-foreground flex items-center gap-1">
                      <span>{p.teamAbbr}</span>
                      <span>·</span>
                      <span>{p.position}</span>
                      <span>·</span>
                      <span>{p.games} GP</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <OvrBadge ovr={p.overall} />
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-lg tabular-nums">{value.toFixed(1)}</div>
                    <div className="text-[10px] text-muted-foreground">{meta.label}</div>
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
