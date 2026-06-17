"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PlayerCard } from "./player-card";
import type { GameStateDTO, PlayerDTO } from "@/lib/game/api-helpers";
import { Loader2, Search, UserPlus, Sparkles } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

interface FreeAgentTabProps {
  state: GameStateDTO;
  onUpdated: () => void;
}

export function FreeAgentTab({ state, onUpdated }: FreeAgentTabProps) {
  const [faList, setFaList] = useState<PlayerDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [signing, setSigning] = useState<PlayerDTO | null>(null);
  const [years, setYears] = useState(2);
  const [salary, setSalary] = useState(5);
  const [submitting, setSubmitting] = useState(false);

  const fetchFA = () => {
    setLoading(true);
    fetch("/api/game/free-agents")
      .then((r) => r.json())
      .then((d) => {
        setFaList(d.players ?? []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    fetchFA();
  }, []);

  const filtered = faList.filter((p) => {
    if (search && !p.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const openSign = (p: PlayerDTO) => {
    setSigning(p);
    // Suggested salary based on OVR
    setSalary(Math.max(1, Math.round(p.overall * 0.5)));
    setYears(2);
  };

  const doSign = async () => {
    if (!signing) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/game/free-agents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId: signing.id, years, salary }),
      });
      const data = await res.json();
      if (data.signed) {
        toast.success(data.message);
        setSigning(null);
        fetchFA();
        onUpdated();
      } else {
        toast.error(data.error || "Failed to sign");
      }
    } catch {
      toast.error("Sign failed");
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
            <Sparkles className="h-4 w-4" /> Free Agency
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            Available players after the offseason. Sign them to round out your roster.
          </p>
        </CardHeader>
        <CardContent>
          <div className="relative max-w-md">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Search free agents..."
              className="pl-8 h-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12 text-sm text-muted-foreground">
            No free agents available right now. They appear after the regular season ends.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {filtered.slice(0, 60).map((p) => (
            <PlayerCard key={p.id} player={p} onTrade={(pl) => openSign(pl)} compact />
          ))}
        </div>
      )}

      {/* Sign dialog */}
      <Dialog open={!!signing} onOpenChange={(o) => !o && setSigning(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Sign {signing?.name}</DialogTitle>
            <DialogDescription>
              {signing && (
                <span>
                  {signing.position} · {signing.age}y · {signing.height} · OVR {signing.overall}
                </span>
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Contract length (years)</label>
              <div className="flex gap-2 mt-1">
                {[1, 2, 3, 4].map((y) => (
                  <Button
                    key={y}
                    size="sm"
                    variant={years === y ? "default" : "outline"}
                    onClick={() => setYears(y)}
                    className="flex-1"
                  >
                    {y}y
                  </Button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">
                Salary per year: <span className="text-foreground font-bold">${salary}M</span>
              </label>
              <input
                type="range"
                min={1}
                max={40}
                step={1}
                value={salary}
                onChange={(e) => setSalary(parseInt(e.target.value))}
                className="w-full mt-2"
              />
              <div className="text-xs text-muted-foreground mt-1">
                Total: ${(salary * years).toFixed(1)}M over {years} years
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setSigning(null)}>Cancel</Button>
            <Button onClick={doSign} disabled={submitting} className="font-semibold">
              {submitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <UserPlus className="h-4 w-4 mr-2" />}
              Sign Player
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
