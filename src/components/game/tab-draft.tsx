"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { OvrBadge } from "./badges";
import type { GameStateDTO } from "@/lib/game/api-helpers";
import { Loader2, Trophy, ChevronRight, Check, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { playerValue } from "@/lib/game/engine";

interface Prospect {
  name: string;
  position: string;
  age: number;
  height: string;
  ovr: number;
  inside: number;
  outside: number;
  ath: number;
  play: number;
  def: number;
  reb: number;
  college: string;
  scoutGrade: number;
}

interface DraftTabProps {
  state: GameStateDTO;
  onUpdated: () => void;
}

export function DraftTab({ state, onUpdated }: DraftTabProps) {
  const [prospects, setProspects] = useState<Prospect[]>([]);
  const [loading, setLoading] = useState(true);
  const [userPick, setUserPick] = useState(1);
  const [madePlayoffs, setMadePlayoffs] = useState(false);
  const [alreadyPicked, setAlreadyPicked] = useState(false);
  const [pickedPlayer, setPickedPlayer] = useState<{ name: string; ovr: number } | null>(null);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchDraft = () => {
    setLoading(true);
    fetch("/api/game/draft")
      .then((r) => r.json())
      .then((d) => {
        setProspects(d.prospects ?? []);
        setUserPick(d.userPick ?? 1);
        setMadePlayoffs(d.madePlayoffs ?? false);
        setAlreadyPicked(d.alreadyPicked ?? false);
        setPickedPlayer(d.pickedPlayer ?? null);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    fetchDraft();
  }, []);

  const makePick = async () => {
    if (selectedIdx === null) {
      toast.error("Select a prospect to draft");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/game/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prospectIndex: selectedIdx }),
      });
      const data = await res.json();
      if (data.picked) {
        toast.success(`Drafted ${data.player.name} (OVR ${data.player.overall})`);
        fetchDraft();
        onUpdated();
      } else {
        toast.error(data.error || "Failed to make pick");
      }
    } catch {
      toast.error("Draft failed");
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

  // Compute simple prospect value for sorting display
  const valueOf = (p: Prospect) => playerValue({ age: p.age, overall: p.ovr, salary: 2.5, yearsLeft: 4 });

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-400" /> NBA Draft {state.game.seasonYear + 1}
          </CardTitle>
          <p className="text-xs text-muted-foreground mt-1">
            Your pick: <span className="font-bold text-foreground">#{userPick}</span> (Round 1) · {madePlayoffs ? "Made playoffs" : "Lottery team"}
          </p>
        </CardHeader>
        <CardContent>
          {alreadyPicked ? (
            <div className="flex items-center gap-3 p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/30">
              <Check className="h-5 w-5 text-emerald-500" />
              <div>
                <p className="font-semibold text-emerald-500">Pick made!</p>
                <p className="text-sm text-muted-foreground">
                  You drafted <span className="font-semibold text-foreground">{pickedPlayer?.name}</span> (OVR {pickedPlayer?.ovr})
                </p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Browse the draft class below and select your future star. After making your pick, AI teams will fill out the rest of round 1.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Big Board ({prospects.length} prospects)</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y max-h-[600px] overflow-y-auto">
            {prospects.map((p, i) => {
              const isSel = selectedIdx === i;
              return (
                <div
                  key={i}
                  className={cn(
                    "flex items-center gap-3 p-3 cursor-pointer hover:bg-muted/50",
                    isSel && "bg-primary/10 ring-1 ring-inset ring-primary",
                    alreadyPicked && "opacity-60 pointer-events-none"
                  )}
                  onClick={() => !alreadyPicked && setSelectedIdx(i)}
                >
                  <div className="w-8 text-center font-bold tabular-nums text-muted-foreground">{i + 1}</div>
                  <OvrBadge ovr={p.ovr} />
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold truncate">{p.name}</div>
                    <div className="text-xs text-muted-foreground">
                      <span className={cn("rounded px-1 py-0.5 font-mono font-bold mr-1", 
                        p.position === "PG" ? "bg-amber-500/15 text-amber-300" :
                        p.position === "SG" ? "bg-rose-500/15 text-rose-300" :
                        p.position === "SF" ? "bg-emerald-500/15 text-emerald-300" :
                        p.position === "PF" ? "bg-sky-500/15 text-sky-300" :
                        "bg-purple-500/15 text-purple-300"
                      )}>{p.position}</span>
                      {p.age}y · {p.height} · {p.college}
                    </div>
                  </div>
                  <div className="hidden md:flex gap-3 text-xs tabular-nums">
                    <Rating label="INS" v={p.inside} />
                    <Rating label="OUT" v={p.outside} />
                    <Rating label="ATH" v={p.ath} />
                    <Rating label="DEF" v={p.def} />
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-muted-foreground">Val</div>
                    <div className="font-bold tabular-nums">{valueOf(p).toFixed(0)}</div>
                  </div>
                  {isSel && <Check className="h-4 w-4 text-primary" />}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {!alreadyPicked && (
        <div className="sticky bottom-4">
          <Card className="border-2 border-primary/40 shadow-lg">
            <CardContent className="p-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold">
                  {selectedIdx !== null ? (
                    <>Pick #{userPick}: <span className="text-primary">{prospects[selectedIdx]?.name}</span></>
                  ) : (
                    <>Select a prospect to draft</>
                  )}
                </div>
                {selectedIdx !== null && (
                  <div className="text-xs text-muted-foreground">
                    {prospects[selectedIdx]?.position} · OVR {prospects[selectedIdx]?.ovr} · {prospects[selectedIdx]?.college}
                  </div>
                )}
              </div>
              <Button onClick={makePick} disabled={submitting || selectedIdx === null} className="font-semibold">
                {submitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Trophy className="h-4 w-4 mr-2" />}
                Draft Player
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

function Rating({ label, v }: { label: string; v: number }) {
  return (
    <div className="text-center">
      <div className="text-[10px] text-muted-foreground">{label}</div>
      <div className={cn(
        "font-bold",
        v >= 80 ? "text-emerald-400" : v >= 70 ? "text-sky-400" : v >= 60 ? "text-amber-400" : "text-zinc-400"
      )}>{v}</div>
    </div>
  );
}
