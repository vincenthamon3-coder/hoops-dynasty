"use client";

import { useEffect, useState } from "react";
import { useGame } from "@/lib/game/store";
import { TeamSelection } from "./team-selection";
import { Overview } from "./tab-overview";
import { RosterTab } from "./tab-roster";
import { StandingsTab } from "./tab-standings";
import { ScheduleTab } from "./tab-schedule";
import { TradeTab } from "./tab-trade";
import { FreeAgentTab } from "./tab-free-agents";
import { DraftTab } from "./tab-draft";
import { LeadersTab } from "./tab-leaders";
import { AwardsTab } from "./tab-awards";
import { PowerRankingsTab } from "./tab-power-rankings";
import { BoxScoreModal } from "./box-score-modal";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import type { PlayerDTO } from "@/lib/game/api-helpers";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Loader2, Calendar, Users, Trophy, ArrowLeftRight, Sparkles, GraduationCap, LayoutDashboard, TrendingUp, Award, BarChart3 } from "lucide-react";

export function DynastyApp() {
  const { state, loading, fetchState } = useGame();
  const [tab, setTab] = useState("overview");
  const [busy, setBusy] = useState(false);
  const [releaseTarget, setReleaseTarget] = useState<PlayerDTO | null>(null);
  const [boxScoreMatchId, setBoxScoreMatchId] = useState<string | null>(null);

  useEffect(() => {
    fetchState();
  }, [fetchState]);

  const handleSimulate = async (mode: "week" | "month" | "season") => {
    setBusy(true);
    try {
      const body =
        mode === "week" ? { weeks: 1 } :
        mode === "month" ? { weeks: 4 } :
        { restOfSeason: true };
      const res = await fetch("/api/game/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data.advanced) {
        const userW = data.userResults?.filter((r: any) => r.won).length ?? 0;
        const userL = data.userResults?.filter((r: any) => !r.won).length ?? 0;
        if (data.userResults?.length > 0) {
          toast.success(`Simulated ${data.playedCount} games. You went ${userW}-${userL}.`);
        } else {
          toast.success(`Simulated ${data.playedCount} games (week ${data.newWeek}).`);
        }
        if (data.regularSeasonOver) {
          toast.info("Regular season over! Head to the playoffs.");
        }
        fetchState();
      } else if (data.message) {
        toast.info(data.message);
      }
    } catch {
      toast.error("Simulation failed");
    } finally {
      setBusy(false);
    }
  };

  const handlePlayoffs = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/game/playoffs", {
        method: "POST",
      });
      const data = await res.json();
      if (data.error) {
        toast.error(data.error);
      } else {
        if (data.userWon) {
          toast.success(`🏆 CHAMPIONSHIP! ${data.champion.teamCity} ${data.champion.teamName} win it all!`);
        } else {
          toast.info(`🏆 ${data.champion.teamCity} ${data.champion.teamName} are NBA Champions!`);
        }
        fetchState();
        setTab("overview");
      }
    } catch {
      toast.error("Playoffs simulation failed");
    } finally {
      setBusy(false);
    }
  };

  const handleAdvanceSeason = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/game/advance-season", {
        method: "POST",
      });
      const data = await res.json();
      if (data.error) {
        toast.error(data.error);
      } else {
        toast.success(`Advanced to season ${data.newSeasonYear}-${(data.newSeasonYear + 1 - 2000).toString().padStart(2, "0")}`);
        fetchState();
        setTab("draft");
      }
    } catch {
      toast.error("Failed to advance season");
    } finally {
      setBusy(false);
    }
  };

  const handleRelease = async () => {
    if (!releaseTarget) return;
    setBusy(true);
    try {
      const res = await fetch("/api/game/release", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId: releaseTarget.id }),
      });
      const data = await res.json();
      if (data.released) {
        toast.success(data.message);
        fetchState();
      } else {
        toast.error(data.error);
      }
    } catch {
      toast.error("Release failed");
    } finally {
      setBusy(false);
      setReleaseTarget(null);
    }
  };

  // ---------- Render ----------

  if (loading && !state) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!state) {
    return <TeamSelection onCreated={fetchState} />;
  }

  const playoffsCompleted = state.champions.some((c) => c.seasonYear === state.game.seasonYear);
  const isOffseason = state.phase === "playoffs" && playoffsCompleted;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Top bar */}
      <header className="border-b border-zinc-800 bg-zinc-950/80 backdrop-blur sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="h-9 w-9 rounded-full flex items-center justify-center text-lg shrink-0"
              style={{ background: state.userTeam.primaryColor }}
            >
              {state.userTeam.logo}
            </div>
            <div className="min-w-0">
              <div className="font-bold text-sm truncate">
                {state.userTeam.city} {state.userTeam.name}
              </div>
              <div className="text-xs text-zinc-400">
                Season {state.game.seasonYear}-{(state.game.seasonYear + 1 - 2000).toString().padStart(2, "0")} · {state.userTeam.record.wins}-{state.userTeam.record.losses} · #{state.userTeam.seed} seed
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isOffseason ? (
              <Button
                onClick={handleAdvanceSeason}
                disabled={busy}
                className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-semibold"
              >
                {busy && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Advance to {state.game.seasonYear + 1} Season →
              </Button>
            ) : state.phase === "playoffs" && !playoffsCompleted ? (
              <Button
                onClick={handlePlayoffs}
                disabled={busy}
                className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-semibold"
              >
                {busy && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                <Trophy className="h-4 w-4 mr-2" /> Simulate Playoffs
              </Button>
            ) : null}
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-7xl mx-auto px-4 py-6 pb-24">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="bg-zinc-900 border border-zinc-800 w-full md:w-auto overflow-x-auto">
            <TabsTrigger value="overview" className="gap-1.5"><LayoutDashboard className="h-3.5 w-3.5" />Overview</TabsTrigger>
            <TabsTrigger value="roster" className="gap-1.5"><Users className="h-3.5 w-3.5" />Roster</TabsTrigger>
            <TabsTrigger value="standings" className="gap-1.5"><Trophy className="h-3.5 w-3.5" />Standings</TabsTrigger>
            <TabsTrigger value="schedule" className="gap-1.5"><Calendar className="h-3.5 w-3.5" />Schedule</TabsTrigger>
            <TabsTrigger value="leaders" className="gap-1.5"><TrendingUp className="h-3.5 w-3.5" />Leaders</TabsTrigger>
            <TabsTrigger value="power-rankings" className="gap-1.5"><BarChart3 className="h-3.5 w-3.5" />Power</TabsTrigger>
            <TabsTrigger value="awards" className="gap-1.5"><Award className="h-3.5 w-3.5" />Awards</TabsTrigger>
            <TabsTrigger value="trade" className="gap-1.5"><ArrowLeftRight className="h-3.5 w-3.5" />Trade</TabsTrigger>
            <TabsTrigger value="free-agents" className="gap-1.5"><Sparkles className="h-3.5 w-3.5" />Free Agents</TabsTrigger>
            <TabsTrigger value="draft" className="gap-1.5"><GraduationCap className="h-3.5 w-3.5" />Draft</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="mt-4">
            <Overview
              state={state}
              onSimWeek={() => handleSimulate("week")}
              onSimMonth={() => handleSimulate("month")}
              onSimSeason={() => handleSimulate("season")}
              onPlayoffs={handlePlayoffs}
              busy={busy}
              onViewMatch={(matchId) => setBoxScoreMatchId(matchId)}
            />
          </TabsContent>

          <TabsContent value="roster" className="mt-4">
            <RosterTab state={state} onRelease={(p) => setReleaseTarget(p)} />
          </TabsContent>

          <TabsContent value="standings" className="mt-4">
            <StandingsTab state={state} />
          </TabsContent>

          <TabsContent value="schedule" className="mt-4">
            <ScheduleTab state={state} onViewMatch={(matchId) => setBoxScoreMatchId(matchId)} />
          </TabsContent>

          <TabsContent value="leaders" className="mt-4">
            <LeadersTab state={state} />
          </TabsContent>

          <TabsContent value="power-rankings" className="mt-4">
            <PowerRankingsTab state={state} />
          </TabsContent>

          <TabsContent value="awards" className="mt-4">
            <AwardsTab state={state} />
          </TabsContent>

          <TabsContent value="trade" className="mt-4">
            <TradeTab state={state} onUpdated={fetchState} />
          </TabsContent>

          <TabsContent value="free-agents" className="mt-4">
            <FreeAgentTab state={state} onUpdated={fetchState} />
          </TabsContent>

          <TabsContent value="draft" className="mt-4">
            <DraftTab state={state} onUpdated={fetchState} />
          </TabsContent>
        </Tabs>
      </main>

      {/* Box score modal */}
      <BoxScoreModal
        matchId={boxScoreMatchId}
        open={!!boxScoreMatchId}
        onClose={() => setBoxScoreMatchId(null)}
      />

      {/* Release confirm dialog */}
      <AlertDialog open={!!releaseTarget} onOpenChange={(o) => !o && setReleaseTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Release {releaseTarget?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This will waive the player to free agency. Their contract comes off your books immediately. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleRelease}
              className="bg-rose-600 hover:bg-rose-700 text-white"
            >
              Release Player
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
