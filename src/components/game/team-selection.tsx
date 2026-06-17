"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { OvrBadge } from "./badges";
import { Trophy, Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

interface TeamChoice {
  id: string;
  nbaId: number;
  city: string;
  name: string;
  abbr: string;
  conference: string;
  division: string;
  primaryColor: string;
  accentColor: string;
  logo: string;
  topPlayer: string;
  topOvr: number;
  avgOvr: number;
  totalSalary: number;
}

export function TeamSelection({ onCreated }: { onCreated: () => void }) {
  const [teams, setTeams] = useState<TeamChoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [conf, setConf] = useState<"All" | "East" | "West">("All");
  const [search, setSearch] = useState("");
  const [dynastyName, setDynastyName] = useState("");

  useEffect(() => {
    fetch("/api/game/new")
      .then((r) => r.json())
      .then((d) => {
        setTeams(d.teams ?? []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const filtered = teams.filter((t) => {
    if (conf !== "All" && t.conference !== conf) return false;
    if (search && !`${t.city} ${t.name} ${t.abbr}`.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const handleCreate = async () => {
    if (!selected) {
      toast.error("Select a team first");
      return;
    }
    setCreating(true);
    try {
      const res = await fetch("/api/game/new", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teamId: selected, name: dynastyName || undefined }),
      });
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      toast.success(`Dynasty started: ${data.name} (${data.seasonYear}-${data.seasonYear + 1})`);
      onCreated();
    } catch (e) {
      toast.error("Failed to create dynasty");
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-zinc-950 via-zinc-900 to-zinc-950 text-zinc-100">
      {/* Hero */}
      <div className="border-b border-zinc-800 bg-zinc-950/80 backdrop-blur sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 py-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center font-bold text-lg shadow-lg">
              🏀
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">NBA Dynasty Manager</h1>
              <p className="text-xs text-zinc-400">Powered by 2K-style ratings · 30 teams · 390+ players</p>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-2 text-xs text-zinc-400">
            <Trophy className="h-4 w-4 text-amber-400" />
            <span>Build a multi-season dynasty</span>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-6">
          <h2 className="text-2xl font-bold mb-1">Choose your franchise</h2>
          <p className="text-sm text-zinc-400">
            Pick any of the 30 NBA teams. Each comes with a realistic 2K-inspired roster, salary structure, and contract years.
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-3 mb-6">
          <Tabs value={conf} onValueChange={(v) => setConf(v as "All" | "East" | "West")}>
            <TabsList>
              <TabsTrigger value="All">All Teams</TabsTrigger>
              <TabsTrigger value="East">Eastern</TabsTrigger>
              <TabsTrigger value="West">Western</TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search team, city, or abbr..."
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* Team grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((t) => {
            const isSel = selected === t.id;
            return (
              <Card
                key={t.id}
                className={`cursor-pointer transition-all hover:scale-[1.02] ${
                  isSel ? "ring-2 ring-orange-500 shadow-lg" : ""
                }`}
                style={{
                  background: `linear-gradient(135deg, ${t.primaryColor}22, transparent 60%)`,
                  borderColor: isSel ? t.primaryColor : undefined,
                }}
                onClick={() => setSelected(t.id)}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <div
                        className="h-10 w-10 rounded-full flex items-center justify-center text-xl shadow-inner"
                        style={{ background: t.primaryColor }}
                      >
                        {t.logo}
                      </div>
                      <div>
                        <CardTitle className="text-base leading-tight">{t.city}</CardTitle>
                        <p className="text-xs text-muted-foreground">{t.name}</p>
                      </div>
                    </div>
                    <OvrBadge ovr={t.topOvr} />
                  </div>
                </CardHeader>
                <CardContent className="pt-0 text-xs">
                  <div className="flex items-center justify-between text-zinc-300">
                    <span>Star: <span className="font-semibold">{t.topPlayer}</span></span>
                  </div>
                  <div className="grid grid-cols-3 gap-1 mt-2 text-center">
                    <div>
                      <div className="text-zinc-500">Top</div>
                      <div className="font-bold">{t.topOvr}</div>
                    </div>
                    <div>
                      <div className="text-zinc-500">Avg</div>
                      <div className="font-bold">{t.avgOvr}</div>
                    </div>
                    <div>
                      <div className="text-zinc-500">Payroll</div>
                      <div className="font-bold">${t.totalSalary}M</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Sticky action bar */}
        {selected && (
          <div className="fixed bottom-0 left-0 right-0 border-t border-zinc-800 bg-zinc-950/95 backdrop-blur p-4 z-40">
            <div className="max-w-7xl mx-auto flex flex-col md:flex-row gap-3 items-stretch md:items-center">
              <Input
                placeholder="Dynasty name (optional)"
                className="md:max-w-xs"
                value={dynastyName}
                onChange={(e) => setDynastyName(e.target.value)}
              />
              <div className="flex-1 text-sm text-zinc-400 hidden md:block">
                Selected: <span className="font-semibold text-zinc-100">{teams.find((t) => t.id === selected)?.city} {teams.find((t) => t.id === selected)?.name}</span>
              </div>
              <Button
                size="lg"
                className="bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 text-white font-semibold"
                disabled={creating}
                onClick={handleCreate}
              >
                {creating ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Starting...
                  </>
                ) : (
                  <>Start Dynasty →</>
                )}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
