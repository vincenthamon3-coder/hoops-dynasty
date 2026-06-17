"use client";

import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PlayerCard } from "./player-card";
import type { GameStateDTO, PlayerDTO } from "@/lib/game/api-helpers";
import { ArrowLeftRight, Loader2, Search, X, Check, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface TradeTabProps {
  state: GameStateDTO;
  onUpdated: () => void;
}

interface TradeTarget extends PlayerDTO {
  value: number;
}

export function TradeTab({ state, onUpdated }: TradeTabProps) {
  const [targets, setTargets] = useState<TradeTarget[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [confFilter, setConfFilter] = useState<"All" | "East" | "West">("All");
  const [minOvr, setMinOvr] = useState(75);
  const [give, setGive] = useState<Set<string>>(new Set());
  const [receive, setReceive] = useState<Set<string>>(new Set());
  const [submitting, setSubmitting] = useState(false);

  const userRoster = state.userTeam.roster;

  useEffect(() => {
    fetch("/api/game/trade")
      .then((r) => r.json())
      .then((d) => {
        setTargets(d.players ?? []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const filteredTargets = useMemo(() => {
    return targets.filter((p) => {
      if (p.overall < minOvr) return false;
      if (search && !p.name.toLowerCase().includes(search.toLowerCase()) && !p.teamAbbr?.toLowerCase().includes(search.toLowerCase())) return false;
      if (confFilter !== "All") {
        const team = targets.find((t) => t.id === p.id);
        // we don't have conf on player; let's filter by team abbr prefix
        // simple alternative: skip filter or fetch later
      }
      return true;
    });
  }, [targets, search, minOvr, confFilter]);

  const givePlayers = userRoster.filter((p) => give.has(p.id));
  const receivePlayers = filteredTargets.filter((p) => receive.has(p.id));

  const giveValue = givePlayers.reduce((a, p) => {
    // simple value calc matching engine
    let val = p.overall;
    if (p.age <= 23) val += 12;
    else if (p.age <= 26) val += 6;
    else if (p.age <= 29) val += 0;
    else if (p.age <= 32) val -= 8;
    else val -= 18;
    return a + val;
  }, 0);
  const receiveValue = receivePlayers.reduce((a, p) => a + p.value, 0);
  const tradeFair = giveValue + 2 >= receiveValue; // need to slightly overpay

  const toggleGive = (id: string) => {
    const next = new Set(give);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setGive(next);
  };
  const toggleReceive = (id: string) => {
    const next = new Set(receive);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setReceive(next);
  };

  const reset = () => {
    setGive(new Set());
    setReceive(new Set());
  };

  const proposeTrade = async () => {
    if (give.size === 0 || receive.size === 0) {
      toast.error("Select players from both sides");
      return;
    }
    // Verify all receive are from the same team
    const teams = new Set(receivePlayers.map((p) => p.teamId));
    if (teams.size > 1) {
      toast.error("All received players must be from the same team");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/game/trade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          give: Array.from(give),
          receive: Array.from(receive),
        }),
      });
      const data = await res.json();
      if (data.accepted) {
        toast.success(data.message);
        reset();
        onUpdated();
      } else {
        toast.error(data.message);
      }
    } catch {
      toast.error("Trade failed");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <ArrowLeftRight className="h-4 w-4" /> Trade Center
          </CardTitle>
          <p className="text-xs text-muted-foreground mt-1">
            Select players to give (your team) and receive (other team). The AI evaluates offers based on player value: youth, overall, salary, contract.
          </p>
        </CardHeader>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* User side - give */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">
              You Give ({give.size})
              <span className="ml-2 text-xs text-muted-foreground">Value: {giveValue.toFixed(1)}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="max-h-96 overflow-y-auto">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {userRoster.map((p) => (
                <PlayerCard
                  key={p.id}
                  player={p}
                  selected={give.has(p.id)}
                  onClick={() => toggleGive(p.id)}
                  compact
                />
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Targets - receive */}
        <Card>
          <CardHeader className="pb-2 space-y-2">
            <CardTitle className="text-sm">
              You Receive ({receive.size})
              <span className="ml-2 text-xs text-muted-foreground">Value: {receiveValue.toFixed(1)}</span>
            </CardTitle>
            <div className="flex gap-2 items-center">
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  placeholder="Search player or team..."
                  className="pl-8 h-8 text-xs"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <select
                className="h-8 rounded-md border bg-background px-2 text-xs"
                value={minOvr}
                onChange={(e) => setMinOvr(parseInt(e.target.value))}
              >
                <option value={70}>70+ OVR</option>
                <option value={75}>75+ OVR</option>
                <option value={80}>80+ OVR</option>
                <option value={85}>85+ OVR</option>
                <option value={0}>Any OVR</option>
              </select>
            </div>
          </CardHeader>
          <CardContent className="max-h-96 overflow-y-auto">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {filteredTargets.slice(0, 80).map((p) => (
                <PlayerCard
                  key={p.id}
                  player={p}
                  selected={receive.has(p.id)}
                  onClick={() => toggleReceive(p.id)}
                  compact
                />
              ))}
            </div>
            {filteredTargets.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">No players match filters</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Trade summary & action */}
      {(give.size > 0 || receive.size > 0) && (
        <Card className={cn("border-2", tradeFair ? "border-emerald-500/40" : "border-rose-500/40")}>
          <CardContent className="p-4">
            <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
              <div className="flex-1 text-sm">
                <div className="flex items-center gap-2 mb-1">
                  {tradeFair ? (
                    <Check className="h-4 w-4 text-emerald-500" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-rose-500" />
                  )}
                  <span className={cn("font-semibold", tradeFair ? "text-emerald-500" : "text-rose-500")}>
                    {tradeFair ? "Fair offer — likely accepted" : "Offer likely rejected — add more value"}
                  </span>
                </div>
                <div className="text-xs text-muted-foreground">
                  Give: <span className="text-foreground font-medium">{givePlayers.map((p) => `${p.name} (${p.overall})`).join(", ") || "—"}</span>
                  <br />
                  Receive: <span className="text-foreground font-medium">{receivePlayers.map((p) => `${p.name} (${p.overall})`).join(", ") || "—"}</span>
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={reset} disabled={submitting}>
                  <X className="h-4 w-4 mr-1" /> Clear
                </Button>
                <Button
                  onClick={proposeTrade}
                  disabled={submitting || give.size === 0 || receive.size === 0}
                  className="font-semibold"
                >
                  {submitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <ArrowLeftRight className="h-4 w-4 mr-2" />}
                  Propose Trade
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
