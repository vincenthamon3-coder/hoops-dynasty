"use client";

import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { OvrBadge } from "./badges";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface BoxScoreProps {
  matchId: string | null;
  open: boolean;
  onClose: () => void;
}

interface BoxScoreData {
  match: {
    id: string;
    week: number;
    seasonYear: number;
    homeTeam: { abbr: string; city: string; name: string; logo: string; color: string; score: number };
    awayTeam: { abbr: string; city: string; name: string; logo: string; color: string; score: number };
  };
  homeStats: PlayerStat[];
  awayStats: PlayerStat[];
  homeTotals: TeamTotals;
  awayTotals: TeamTotals;
}

interface PlayerStat {
  playerId: string;
  name: string;
  position: string;
  overall: number;
  isStarter: boolean;
  minutes: number;
  points: number;
  rebounds: number;
  assists: number;
  steals: number;
  blocks: number;
  turnovers: number;
  fgMade: number;
  fgAttempted: number;
  tpMade: number;
  tpAttempted: number;
  fgPct: number;
  tpPct: number;
}

interface TeamTotals {
  points: number;
  rebounds: number;
  assists: number;
  steals: number;
  blocks: number;
  fgMade: number;
  fgAttempted: number;
  tpMade: number;
  tpAttempted: number;
}

export function BoxScoreModal({ matchId, open, onClose }: BoxScoreProps) {
  const [data, setData] = useState<BoxScoreData | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!matchId || !open) return;
    let cancelled = false;
    // Use microtask to defer state updates out of the effect body
    Promise.resolve().then(() => {
      if (cancelled) return;
      setLoading(true);
      setData(null);
    });
    fetch(`/api/game/box-score?matchId=${matchId}`)
      .then((r) => {
        if (!r.ok) throw new Error("Failed");
        return r.json();
      })
      .then((d) => {
        if (cancelled) return;
        setData(d);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setData(null);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [matchId, open]);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base">Box Score</DialogTitle>
        </DialogHeader>

        {loading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        )}

        {!loading && data && (
          <div className="space-y-4">
            {/* Score header */}
            <div className="flex items-center justify-center gap-6 p-4 rounded-lg bg-muted/30">
              <TeamHeader team={data.match.awayTeam} winning={data.match.awayTeam.score > data.match.homeTeam.score} />
              <div className="text-2xl font-bold text-muted-foreground">@</div>
              <TeamHeader team={data.match.homeTeam} winning={data.match.homeTeam.score > data.match.awayTeam.score} />
            </div>

            {/* Both box scores side by side on desktop */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <BoxScoreTable title={`${data.match.awayTeam.city} ${data.match.awayTeam.name}`} stats={data.awayStats} totals={data.awayTotals} />
              <BoxScoreTable title={`${data.match.homeTeam.city} ${data.match.homeTeam.name}`} stats={data.homeStats} totals={data.homeTotals} />
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function TeamHeader({ team, winning }: { team: { abbr: string; city: string; name: string; logo: string; color: string; score: number }; winning: boolean }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="text-3xl">{team.logo}</div>
      <div className="font-semibold text-sm">{team.city} {team.name}</div>
      <div className={cn("text-3xl font-bold tabular-nums", winning ? "text-emerald-500" : "")}>{team.score}</div>
    </div>
  );
}

function BoxScoreTable({ title, stats, totals }: { title: string; stats: PlayerStat[]; totals: TeamTotals }) {
  return (
    <div>
      <h4 className="text-sm font-semibold mb-2 px-2">{title}</h4>
      <table className="w-full text-xs">
        <thead>
          <tr className="text-muted-foreground border-b">
            <th className="text-left py-1 px-2 font-medium">Player</th>
            <th className="text-center py-1 px-1 font-medium">MIN</th>
            <th className="text-center py-1 px-1 font-medium">PTS</th>
            <th className="text-center py-1 px-1 font-medium">REB</th>
            <th className="text-center py-1 px-1 font-medium">AST</th>
            <th className="text-center py-1 px-1 font-medium">STL</th>
            <th className="text-center py-1 px-1 font-medium">BLK</th>
            <th className="text-center py-1 px-1 font-medium">FG</th>
            <th className="text-center py-1 px-1 font-medium">3PT</th>
          </tr>
        </thead>
        <tbody>
          {stats.filter((s) => s.isStarter).map((s) => (
            <StatRow key={s.playerId} s={s} />
          ))}
          {stats.filter((s) => !s.isStarter).length > 0 && (
            <tr><td colSpan={9} className="text-[10px] text-muted-foreground pt-2 pb-1 px-2 uppercase tracking-wide">Bench</td></tr>
          )}
          {stats.filter((s) => !s.isStarter).map((s) => (
            <StatRow key={s.playerId} s={s} />
          ))}
          <tr className="border-t-2 font-semibold bg-muted/30">
            <td className="py-1 px-2">TEAM</td>
            <td className="text-center py-1 px-1">—</td>
            <td className="text-center py-1 px-1 tabular-nums">{totals.points}</td>
            <td className="text-center py-1 px-1 tabular-nums">{totals.rebounds}</td>
            <td className="text-center py-1 px-1 tabular-nums">{totals.assists}</td>
            <td className="text-center py-1 px-1 tabular-nums">{totals.steals}</td>
            <td className="text-center py-1 px-1 tabular-nums">{totals.blocks}</td>
            <td className="text-center py-1 px-1 tabular-nums">{totals.fgMade}-{totals.fgAttempted}</td>
            <td className="text-center py-1 px-1 tabular-nums">{totals.tpMade}-{totals.tpAttempted}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function StatRow({ s }: { s: PlayerStat }) {
  return (
    <tr className="border-b border-muted/30 hover:bg-muted/20">
      <td className="py-1 px-2">
        <div className="flex items-center gap-1.5">
          <OvrBadge ovr={s.overall} className="text-[10px] px-1" />
          <span className="font-medium truncate">{s.name}</span>
          <span className="text-muted-foreground text-[10px]">{s.position}</span>
        </div>
      </td>
      <td className="text-center py-1 px-1 tabular-nums">{s.minutes}</td>
      <td className="text-center py-1 px-1 tabular-nums font-bold">{s.points}</td>
      <td className="text-center py-1 px-1 tabular-nums">{s.rebounds}</td>
      <td className="text-center py-1 px-1 tabular-nums">{s.assists}</td>
      <td className="text-center py-1 px-1 tabular-nums">{s.steals}</td>
      <td className="text-center py-1 px-1 tabular-nums">{s.blocks}</td>
      <td className="text-center py-1 px-1 tabular-nums text-muted-foreground">{s.fgMade}-{s.fgAttempted}</td>
      <td className="text-center py-1 px-1 tabular-nums text-muted-foreground">{s.tpMade}-{s.tpAttempted}</td>
    </tr>
  );
}
