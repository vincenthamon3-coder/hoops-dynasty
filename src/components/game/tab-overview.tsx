"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { OvrBadge, OvrBadgeProps } from "./badges";
import type { GameStateDTO } from "@/lib/game/api-helpers";
import { Trophy, TrendingUp, TrendingDown, Calendar, Users, DollarSign, ChevronRight, Loader2, Flame } from "lucide-react";
import { cn } from "@/lib/utils";

interface OverviewProps {
  state: GameStateDTO;
  onSimWeek: () => void;
  onSimMonth: () => void;
  onSimSeason: () => void;
  onPlayoffs: () => void;
  busy: boolean;
  onViewMatch?: (matchId: string) => void;
}

export function Overview({ state, onSimWeek, onSimMonth, onSimSeason, onPlayoffs, busy, onViewMatch }: OverviewProps) {
  const { userTeam, game, standings, schedule, champions, phase } = state;

  const recent = schedule.filter((s) => s.played).slice(-5).reverse();
  const upcoming = schedule.filter((s) => !s.played).slice(0, 5);

  const totalGames = userTeam.record.wins + userTeam.record.losses;
  const winPct = totalGames > 0 ? userTeam.record.wins / totalGames : 0;

  const avgOvr = userTeam.roster.length > 0
    ? Math.round(userTeam.roster.reduce((a, p) => a + p.overall, 0) / userTeam.roster.length)
    : 0;
  const topOvr = userTeam.roster[0]?.overall ?? 0;

  const isRegularSeason = phase === "regular";
  const isPlayoffs = phase === "playoffs";

  return (
    <div className="space-y-6">
      {/* Hero record card */}
      <div
        className="rounded-2xl p-6 relative overflow-hidden border"
        style={{
          background: `linear-gradient(135deg, ${userTeam.primaryColor}30, ${userTeam.primaryColor}10 60%, transparent)`,
          borderColor: `${userTeam.primaryColor}40`,
        }}
      >
        <div className="absolute -right-4 -top-4 text-9xl opacity-10 select-none">{userTeam.logo}</div>
        <div className="relative flex flex-col md:flex-row md:items-center gap-6 justify-between">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div
                className="h-14 w-14 rounded-full flex items-center justify-center text-3xl shadow-lg"
                style={{ background: userTeam.primaryColor }}
              >
                {userTeam.logo}
              </div>
              <div>
                <h2 className="text-2xl font-bold leading-tight">{userTeam.city} {userTeam.name}</h2>
                <p className="text-sm text-muted-foreground">
                  {userTeam.conference}ern Conference · {userTeam.division} Division · Season {game.seasonYear}-{(game.seasonYear + 1 - 2000).toString().padStart(2, "0")}
                </p>
              </div>
            </div>
            <div className="flex gap-5 mt-3">
              <div>
                <div className="text-3xl font-bold tabular-nums">
                  {userTeam.record.wins}<span className="text-muted-foreground text-xl">-{userTeam.record.losses}</span>
                </div>
                <div className="text-xs text-muted-foreground uppercase tracking-wide">Record</div>
              </div>
              <div>
                <div className="text-3xl font-bold tabular-nums">{(winPct * 100).toFixed(1)}%</div>
                <div className="text-xs text-muted-foreground uppercase tracking-wide">Win %</div>
              </div>
              <div>
                <div className="text-3xl font-bold tabular-nums">#{userTeam.seed}</div>
                <div className="text-xs text-muted-foreground uppercase tracking-wide">Seed</div>
              </div>
              <div>
                <div className={cn("text-3xl font-bold tabular-nums flex items-center gap-1", userTeam.streak > 0 ? "text-emerald-500" : userTeam.streak < 0 ? "text-rose-500" : "")}>
                  {userTeam.streak > 0 && <Flame className="h-5 w-5" />}
                  {userTeam.streak === 0 ? "—" : Math.abs(userTeam.streak)}
                </div>
                <div className="text-xs text-muted-foreground uppercase tracking-wide">
                  {userTeam.streak > 0 ? "Win Streak" : userTeam.streak < 0 ? "Loss Streak" : "Streak"}
                </div>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            <StatCard icon={<Users className="h-4 w-4" />} label="Roster" value={`${userTeam.roster.length}`} sub={`${avgOvr} avg`} />
            <StatCard icon={<DollarSign className="h-4 w-4" />} label="Payroll" value={`$${userTeam.salaryTotal}M`} sub="this year" />
            <StatCard icon={<Trophy className="h-4 w-4" />} label="Rings" value={`${champions.filter((c) => c.teamAbbr === userTeam.abbr).length}`} sub="all-time" />
          </div>
        </div>
      </div>

      {/* Simulation controls */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Calendar className="h-4 w-4" /> Simulate
            <span className="text-xs text-muted-foreground font-normal ml-auto">
              Week {game.currentWeek} / 26 · {totalGames} GP
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isRegularSeason && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              <Button onClick={onSimWeek} disabled={busy} variant="default" className="font-semibold">
                {busy && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Sim 1 Week
              </Button>
              <Button onClick={onSimMonth} disabled={busy} variant="secondary">Sim 4 Weeks</Button>
              <Button onClick={onSimSeason} disabled={busy} variant="secondary">Sim to Playoffs</Button>
              <Button onClick={onPlayoffs} disabled={busy || game.currentWeek <= 26}
                className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-semibold">
                <Trophy className="h-4 w-4 mr-1" /> Start Playoffs
              </Button>
            </div>
          )}
          {isPlayoffs && (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">Regular season complete. Simulate the playoffs to crown a champion!</p>
              <Button onClick={onPlayoffs} disabled={busy}
                className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-semibold">
                {busy && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                <Trophy className="h-4 w-4 mr-1" /> Simulate Playoffs
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Recent results */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Recent Results</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {recent.length === 0 && (
              <p className="text-sm text-muted-foreground py-4 text-center">No games played yet</p>
            )}
            {recent.map((g) => {
              const isHome = g.homeAbbr === userTeam.abbr;
              const userScore = isHome ? g.homeScore : g.awayScore;
              const oppScore = isHome ? g.awayScore : g.homeScore;
              const oppAbbr = isHome ? g.awayAbbr : g.homeAbbr;
              const oppLogo = isHome ? g.awayLogo : g.homeLogo;
              const oppColor = isHome ? g.awayColor : g.homeColor;
              const won = userScore > oppScore;
              return (
                <div
                  key={g.id}
                  className={cn(
                    "flex items-center justify-between gap-2 p-2 rounded-lg",
                    onViewMatch ? "cursor-pointer hover:bg-muted/80" : "hover:bg-muted/50"
                  )}
                  onClick={() => onViewMatch?.(g.id)}
                >
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="font-mono">W{g.week}</span>
                    <span className={isHome ? "text-emerald-500 font-bold" : "text-sky-500 font-bold"}>
                      {isHome ? "vs" : "@"}
                    </span>
                    <span className="text-base">{oppLogo}</span>
                    <span className="font-semibold text-foreground">{oppAbbr}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={cn("font-bold tabular-nums", won ? "text-emerald-500" : "text-rose-500")}>
                      {userScore}-{oppScore}
                    </span>
                    <span className={cn("text-xs font-bold uppercase px-1.5 py-0.5 rounded", won ? "bg-emerald-500/15 text-emerald-400" : "bg-rose-500/15 text-rose-400")}>
                      {won ? "W" : "L"}
                    </span>
                    {onViewMatch && (
                      <span className="text-[10px] text-muted-foreground/60 hover:text-muted-foreground">→</span>
                    )}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* Upcoming */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Upcoming Schedule</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {upcoming.length === 0 && (
              <p className="text-sm text-muted-foreground py-4 text-center">No upcoming games</p>
            )}
            {upcoming.map((g) => {
              const isHome = g.homeAbbr === userTeam.abbr;
              const oppAbbr = isHome ? g.awayAbbr : g.homeAbbr;
              const oppLogo = isHome ? g.awayLogo : g.homeLogo;
              return (
                <div key={g.id} className="flex items-center justify-between gap-2 p-2 rounded-lg hover:bg-muted/50">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="font-mono">W{g.week}</span>
                    <span className={isHome ? "text-emerald-500 font-bold" : "text-sky-500 font-bold"}>
                      {isHome ? "vs" : "@"}
                    </span>
                    <span className="text-base">{oppLogo}</span>
                    <span className="font-semibold text-foreground">{oppAbbr}</span>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* Conference standings snapshot */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">{userTeam.conference}ern Conference Standings</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-1">
            {(userTeam.conference === "East" ? standings.east : standings.west).slice(0, 10).map((row, i) => (
              <div
                key={row.teamId}
                className={cn(
                  "flex items-center gap-3 p-2 rounded text-sm",
                  row.isUser ? "bg-primary/10 ring-1 ring-primary/30" : "hover:bg-muted/50"
                )}
              >
                <div className="w-6 text-center font-bold tabular-nums text-muted-foreground">{i + 1}</div>
                <div className="text-base">{row.logo}</div>
                <div className="flex-1 truncate">
                  <span className={cn("font-semibold", row.isUser && "text-primary")}>{row.city} {row.name}</span>
                  <span className="ml-2 text-xs text-muted-foreground">{row.abbr}</span>
                </div>
                <div className="tabular-nums font-semibold">{row.wins}-{row.losses}</div>
                <div className="text-xs text-muted-foreground w-16 text-right">
                  {row.streak > 0 ? `W${row.streak}` : row.streak < 0 ? `L${Math.abs(row.streak)}` : "—"}
                </div>
                {i < 8 && <div className="text-xs text-emerald-500 font-bold w-6 text-center">●</div>}
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground mt-2">● = playoff spot (top 8)</p>
        </CardContent>
      </Card>

      {/* Recent champions */}
      {champions.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2"><Trophy className="h-4 w-4 text-amber-400" /> Champions History</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {champions.map((c) => (
                <div
                  key={c.seasonYear}
                  className={cn(
                    "flex items-center gap-2 px-3 py-1.5 rounded-full border text-sm",
                    c.teamAbbr === userTeam.abbr ? "bg-amber-500/15 border-amber-500/40" : "bg-muted/50 border-transparent"
                  )}
                >
                  <span>{c.teamLogo}</span>
                  <span className="font-semibold">{c.teamAbbr}</span>
                  <span className="text-xs text-muted-foreground">{c.seasonYear}</span>
                  {c.teamAbbr === userTeam.abbr && <Trophy className="h-3 w-3 text-amber-400" />}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function StatCard({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-lg border bg-card/50 p-3 text-center">
      <div className="flex items-center justify-center text-muted-foreground mb-1">{icon}</div>
      <div className="font-bold text-lg tabular-nums">{value}</div>
      <div className="text-xs text-muted-foreground">{label}</div>
      {sub && <div className="text-[10px] text-muted-foreground/70">{sub}</div>}
    </div>
  );
}
