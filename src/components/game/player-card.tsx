"use client";

import { Card, CardContent } from "@/components/ui/card";
import { OvrBadge } from "./badges";
import type { PlayerDTO } from "@/lib/game/api-helpers";
import { Trash2, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface PlayerCardProps {
  player: PlayerDTO;
  onTrade?: (p: PlayerDTO) => void;
  onRelease?: (p: PlayerDTO) => void;
  compact?: boolean;
  selected?: boolean;
  onClick?: () => void;
}

export function PlayerCard({ player, onTrade, onRelease, compact, selected, onClick }: PlayerCardProps) {
  return (
    <Card
      className={cn(
        "transition-all hover:shadow-md cursor-pointer overflow-hidden",
        selected && "ring-2 ring-primary",
        onClick && "hover:scale-[1.01]"
      )}
      onClick={onClick}
    >
      <CardContent className={cn("p-3", compact ? "text-xs" : "p-4 text-sm")}>
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="flex items-center gap-2 min-w-0">
            {player.isStarter && (
              <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400 shrink-0" />
            )}
            <div className="min-w-0">
              <div className="font-semibold truncate">{player.name}</div>
              <div className="text-muted-foreground text-xs flex items-center gap-1">
                <span className="rounded bg-muted px-1 py-0.5 font-mono font-bold">{player.position}</span>
                <span>· {player.age}y · {player.height}</span>
              </div>
            </div>
          </div>
          <OvrBadge ovr={player.overall} />
        </div>

        {/* Ratings radar */}
        <div className="grid grid-cols-6 gap-1 mb-2">
          {[
            { label: "INS", value: player.inside },
            { label: "OUT", value: player.outside },
            { label: "ATH", value: player.ath },
            { label: "PLA", value: player.play },
            { label: "DEF", value: player.def },
            { label: "REB", value: player.reb },
          ].map((r) => (
            <div key={r.label} className="flex flex-col items-center">
              <div className="text-[10px] text-muted-foreground">{r.label}</div>
              <div className={cn(
                "text-xs font-bold tabular-nums",
                r.value >= 85 ? "text-emerald-400" : r.value >= 75 ? "text-sky-400" : r.value >= 65 ? "text-amber-400" : "text-zinc-400"
              )}>
                {r.value}
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>${player.salary.toFixed(1)}M · {player.yearsLeft}y left</span>
          <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
            {onTrade && (
              <Button
                size="sm"
                variant="outline"
                className="h-7 px-2 text-xs"
                onClick={() => onTrade(player)}
              >
                Trade
              </Button>
            )}
            {onRelease && (
              <Button
                size="sm"
                variant="ghost"
                className="h-7 px-2 text-xs text-destructive hover:text-destructive"
                onClick={() => onRelease(player)}
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
