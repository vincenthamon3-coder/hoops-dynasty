"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { GameStateDTO } from "@/lib/game/api-helpers";
import { cn } from "@/lib/utils";

interface ScheduleTabProps {
  state: GameStateDTO;
  onViewMatch?: (matchId: string) => void;
}

export function ScheduleTab({ state, onViewMatch }: ScheduleTabProps) {
  const { schedule, userTeam } = state;

  // Group by week
  const byWeek = new Map<number, typeof schedule>();
  for (const g of schedule) {
    if (!byWeek.has(g.week)) byWeek.set(g.week, []);
    byWeek.get(g.week)!.push(g);
  }
  const weeks = Array.from(byWeek.keys()).sort((a, b) => a - b);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          {userTeam.city} {userTeam.name} · {state.game.seasonYear} Schedule
          <span className="ml-auto text-xs text-muted-foreground font-normal">
            {schedule.filter((s) => s.played).length} / {schedule.length} GP
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="divide-y">
          {weeks.map((week) => {
            // Should only be one game per week for user team, but allow multiple
            const games = byWeek.get(week)!;
            return (
              <div key={week} className={cn(
                "flex items-center gap-3 px-4 py-2 text-sm",
                onViewMatch && "cursor-pointer hover:bg-muted/40"
              )} onClick={() => onViewMatch?.(games[0].id)}>
                <div className="w-12 text-xs text-muted-foreground font-mono">W{week}</div>
                {games.map((g) => {
                  const isHome = g.homeAbbr === userTeam.abbr;
                  const oppAbbr = isHome ? g.awayAbbr : g.homeAbbr;
                  const oppLogo = isHome ? g.awayLogo : g.homeLogo;
                  const oppColor = isHome ? g.awayColor : g.homeColor;
                  const userScore = isHome ? g.homeScore : g.awayScore;
                  const oppScore = isHome ? g.awayScore : g.homeScore;
                  const won = g.played && userScore > oppScore;
                  return (
                    <div key={g.id} className="flex-1 flex items-center gap-3">
                      <span
                        className={cn("text-xs font-bold uppercase w-6", isHome ? "text-emerald-500" : "text-sky-500")}
                      >
                        {isHome ? "VS" : "@"}
                      </span>
                      <span className="text-base">{oppLogo}</span>
                      <span className="font-semibold flex-1">{oppAbbr}</span>
                      {g.played ? (
                        <span className={cn("font-bold tabular-nums", won ? "text-emerald-500" : "text-rose-500")}>
                          {userScore}-{oppScore}
                        </span>
                      ) : (
                        <span className="text-muted-foreground text-xs">—</span>
                      )}
                      {g.played && (
                        <span className={cn(
                          "text-xs font-bold px-1.5 py-0.5 rounded",
                          won ? "bg-emerald-500/15 text-emerald-400" : "bg-rose-500/15 text-rose-400"
                        )}>
                          {won ? "W" : "L"}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
