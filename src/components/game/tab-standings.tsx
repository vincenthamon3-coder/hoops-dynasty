"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { GameStateDTO, StandingRowDTO } from "@/lib/game/api-helpers";
import { cn } from "@/lib/utils";

export function StandingsTab({ state }: { state: GameStateDTO }) {
  const { east, west } = state.standings;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <StandingsCard title="Eastern Conference" rows={east} userAbbr={state.userTeam.abbr} />
        <StandingsCard title="Western Conference" rows={west} userAbbr={state.userTeam.abbr} />
      </div>
    </div>
  );
}

function StandingsCard({ title, rows, userAbbr }: { title: string; rows: StandingRowDTO[]; userAbbr: string }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="text-xs">
          {/* Header row */}
          <div className="grid grid-cols-[24px_28px_1fr_64px_56px_48px] gap-2 px-3 py-2 border-b bg-muted/30 font-semibold text-muted-foreground">
            <div className="text-center">#</div>
            <div></div>
            <div>Team</div>
            <div className="text-right">Record</div>
            <div className="text-right">PCT</div>
            <div className="text-right">STRK</div>
          </div>
          {/* Rows */}
          {rows.map((row, i) => {
            const pct = row.wins + row.losses > 0 ? row.wins / (row.wins + row.losses) : 0;
            const isPlayoff = i < 8;
            return (
              <div
                key={row.teamId}
                className={cn(
                  "grid grid-cols-[24px_28px_1fr_64px_56px_48px] gap-2 px-3 py-2 items-center border-b last:border-b-0",
                  row.isUser ? "bg-primary/10" : i % 2 === 0 ? "bg-card/30" : "",
                  isPlayoff && "border-l-2 border-l-emerald-500/60"
                )}
              >
                <div className="text-center font-bold tabular-nums text-muted-foreground">{i + 1}</div>
                <div className="text-center text-base">{row.logo}</div>
                <div className="min-w-0">
                  <div className={cn("font-semibold truncate", row.isUser && "text-primary")}>
                    {row.city} {row.name}
                  </div>
                  <div className="text-[10px] text-muted-foreground">{row.abbr} · {row.division}</div>
                </div>
                <div className="text-right tabular-nums font-semibold">{row.wins}-{row.losses}</div>
                <div className="text-right tabular-nums text-muted-foreground">{pct.toFixed(3).slice(1)}</div>
                <div className={cn(
                  "text-right tabular-nums text-xs font-semibold",
                  row.streak > 0 ? "text-emerald-500" : row.streak < 0 ? "text-rose-500" : "text-muted-foreground"
                )}>
                  {row.streak > 0 ? `W${row.streak}` : row.streak < 0 ? `L${Math.abs(row.streak)}` : "—"}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
