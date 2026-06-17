"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PlayerCard } from "./player-card";
import type { GameStateDTO, PlayerDTO } from "@/lib/game/api-helpers";
import { Users, DollarSign } from "lucide-react";
import { cn } from "@/lib/utils";

interface RosterTabProps {
  state: GameStateDTO;
  onTrade?: (p: PlayerDTO) => void;
  onRelease?: (p: PlayerDTO) => void;
}

export function RosterTab({ state, onTrade, onRelease }: RosterTabProps) {
  const { roster } = state.userTeam;
  const starters = roster.filter((p) => p.isStarter);
  const bench = roster.filter((p) => !p.isStarter);

  const totalSalary = roster.reduce((a, p) => a + p.salary, 0);
  const avgOvr = roster.length > 0 ? Math.round(roster.reduce((a, p) => a + p.overall, 0) / roster.length) : 0;
  const luxuryTax = 170.0; // simplified cap
  const overCap = totalSalary > luxuryTax;

  return (
    <div className="space-y-4">
      {/* Salary cap summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-3">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1"><Users className="h-3 w-3" /> Players</div>
            <div className="text-xl font-bold">{roster.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1"><DollarSign className="h-3 w-3" /> Payroll</div>
            <div className={cn("text-xl font-bold", overCap && "text-rose-500")}>${totalSalary.toFixed(1)}M</div>
            <div className="text-[10px] text-muted-foreground">Cap: ${luxuryTax}M</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <div className="text-xs text-muted-foreground mb-1">Avg Overall</div>
            <div className="text-xl font-bold">{avgOvr}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <div className="text-xs text-muted-foreground mb-1">Starters / Bench</div>
            <div className="text-xl font-bold">{starters.length} / {bench.length}</div>
          </CardContent>
        </Card>
      </div>

      {/* Starters */}
      <div>
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-2 flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-500" /> Starting Five
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
          {starters.map((p) => (
            <PlayerCard key={p.id} player={p} onTrade={onTrade} onRelease={onRelease} compact />
          ))}
        </div>
      </div>

      {/* Bench */}
      <div>
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-2 flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-zinc-500" /> Bench
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
          {bench.map((p) => (
            <PlayerCard key={p.id} player={p} onTrade={onTrade} onRelease={onRelease} compact />
          ))}
          {bench.length === 0 && (
            <p className="text-sm text-muted-foreground">No bench players</p>
          )}
        </div>
      </div>
    </div>
  );
}
