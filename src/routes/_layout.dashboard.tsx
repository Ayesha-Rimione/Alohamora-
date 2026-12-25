import { Link, createFileRoute } from "@tanstack/react-router";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Circle,
  FlaskConical,
  Flame,
  GraduationCap,
  Map as MapIcon,
  Rocket,
  Sparkles,
  Target,
  Trophy,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { UserAvatar } from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api, USE_MOCK_API, type ActivityResponse } from "@/lib/api";
import { useApp } from "@/state/app-state";
import { computeCoverage, getCareer } from "@/data/skills";
import { generatePlan, nextPlanTask } from "@/data/plan";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_layout/dashboard")({
  head: () => ({
    meta: [
      { title: "The Great Hall — Alohomora!" },
      {
        name: "description",
        content: "Your career-readiness dashboard: skill coverage, academic standing, learning schedule and real milestones.",
      },
      { property: "og:title", content: "The Great Hall — Alohomora!" },
      { property: "og:description", content: "Your personalized career and academic overview." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

function CoverageRing({ percent, size = 110 }: { percent: number; size?: number }) {
  const r = 45;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox="0 0 110 110" role="img" aria-label={`Skill coverage ${percent} percent`}>
      <circle cx="55" cy="55" r={r} fill="none" stroke="oklch(0.925 0.024 83)" strokeWidth="10" />
      <circle
        cx="55"
        cy="55"
        r={r}
        fill="none"
        stroke="oklch(0.679 0.106 81.4)"
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray={`${(percent / 100) * c} ${c}`}
        transform="rotate(-90 55 55)"
      />
      <text x="55" y="54" textAnchor="middle" className="fill-foreground font-display" fontSize="22" fontWeight="700">
        {percent}%
      </text>
      <text x="55" y="70" textAnchor="middle" fontSize="10" fill="oklch(0.45 0.05 300)">
        coverage
      </text>
    </svg>
  );
}

function Dashboard() {
  const { state, cgpaResult } = useApp();
  const [activity, setActivity] = useState<ActivityResponse | null>(null);

  useEffect(() => {
    let active = true;
    api.activity
      .getActivity()
      .then((res) => {
        if (active) setActivity(res);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [state.courses.length, state.skills, state.planDone]);

  const role = getCareer(state.profile.targetRole) ?? getCareer("aiml")!;
  const coverage = useMemo(
    () => computeCoverage(state.profile.targetRole || "aiml", state.skills),
    [state.profile.targetRole, state.skills],
  );

  const localPlan = useMemo(
    () => generatePlan(state.profile.targetRole || "aiml", state.skills, state.profile.weeklyHours || 8),
    [state.profile.targetRole, state.skills, state.profile.weeklyHours],
  );
  const nextTask = nextPlanTask(localPlan, state.planDone);

  // Derive genuine achievements client-side when backend activity isn't loaded or in mock mode
  const achievements = useMemo(() => {
    if (activity?.achievements && activity.achievements.length > 0) {
      return activity.achievements;
    }
    const skillCount = Object.keys(state.skills).length;
    const evidenceCount = Object.values(state.skills).filter((s) => Boolean(s.evidence?.trim())).length;
    const sessionsDone = Object.values(state.planDone).filter(Boolean).length;
    return [
      {
        id: "academic_record",
        title: "Academic Chronicler",
        description: "Recorded at least 1 course in your Academic Record.",
        earned: state.courses.length >= 1,
        progressLabel: `${state.courses.length} / 1 course`,
      },
      {
        id: "skill_inventoried",
        title: "Spellcaster's Toolkit",
        description: "Added at least 3 skills to your Skills profile.",
        earned: skillCount >= 3,
        progressLabel: `${Math.min(skillCount, 3)} / 3 skills`,
      },
      {
        id: "proof_builder",
        title: "Proof Over Promises",
        description: "Attached project, lab, or assessment proof to a skill.",
        earned: evidenceCount >= 1,
        progressLabel: `${evidenceCount} / 1 artifact`,
      },
      {
        id: "potion_brewer",
        title: "First Brew Complete",
        description: "Finished a scheduled Potion Lab learning session.",
        earned: sessionsDone >= 1,
        progressLabel: `${sessionsDone} / 1 session`,
      },
    ];
  }, [activity, state.courses.length, state.skills, state.planDone]);

  const earnedBadgesCount = achievements.filter((a) => a.earned).length;
  const localSessionsDone = Object.values(state.planDone).filter(Boolean).length;
  const completedQuests = USE_MOCK_API
    ? localSessionsDone
    : activity?.completedQuests ?? localSessionsDone;
  const streakDays = USE_MOCK_API ? (localSessionsDone > 0 ? 1 : 0) : activity?.streakDays ?? 0;
  const proofCount = USE_MOCK_API
    ? Object.values(state.skills).filter((s) => Boolean(s.evidence?.trim())).length
    : activity?.evidenceCount ?? 0;

  // Real dynamic next recommended actions derived from user's missing/incomplete data
  const dynamicMoves = useMemo(() => {
    const moves: Array<{ id: string; title: string; desc: string; to: string; hash?: string; cta: string }> = [];
    if (state.courses.length === 0) {
      moves.push({
        id: "rec-courses",
        title: "Log your semester courses",
        desc: "Sync Spellbook, Accio Grades, Marauder Mode, and OWL Panic Room with your real courses.",
        to: "/onboarding",
        hash: "academics",
        cta: "Open Academic Record",
      });
    }
    if (Object.keys(state.skills).length < 3 || proofCount === 0) {
      moves.push({
        id: "rec-skills",
        title: proofCount === 0 ? "Attach project or lab proof" : "Expand your recorded skills",
        desc: "Turn self-assessed skills into verifiable milestones on your Marauder Map.",
        to: "/onboarding",
        hash: "skills",
        cta: "Update Your Skills",
      });
    }
    if (nextTask) {
      moves.push({
        id: "rec-potion",
        title: nextTask.title,
        desc: `${nextTask.day} · ~${nextTask.minutes} min weekly priority in Potion Lab.`,
        to: "/potion-lab",
        cta: "Open Potion Lab",
      });
    }
    if (moves.length < 3) {
      moves.push({
        id: "rec-prof",
        title: "Consult Professor Who?",
        desc: `Practice interview prep or review course concepts for ${role.title}.`,
        to: "/professor",
        cta: "Ask Professor Who?",
      });
    }
    return moves.slice(0, 3);
  }, [state.courses.length, state.skills, proofCount, nextTask, role.title]);

  return (
    <div className="space-y-10">
      {/* Welcome Card */}
      <section className="plum-panel relative overflow-hidden rounded-3xl p-6 sm:p-10">
        <div className="relative flex flex-wrap items-center gap-6">
          <UserAvatar
            name={state.profile.name || "Student"}
            avatarUrl={state.profile.avatarUrl}
            house={state.profile.house}
            size="xl"
          />
          <div className="min-w-0 flex-1 space-y-2.5">
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-wide text-cream">
              Welcome back, {state.profile.name || "Student"}.
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-cream/90">
              Your real academic courses, skill evidence, and weekly schedule stay connected in one place.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button asChild className="btn-sparkle glow-magic font-semibold min-h-[48px] text-base px-6">
                <Link to="/map">
                  <MapIcon className="size-5 mr-2" /> Explore your Marauder Map
                </Link>
              </Button>
              <Button asChild variant="outline" className="min-h-[48px] border-gold/40 bg-transparent text-gold hover:bg-gold/15 hover:text-gold font-semibold">
                <Link to="/profile">Manage Profile</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Three Large Core Overview Cards */}
      <section aria-label="Progress summary" className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        <Card className="flex flex-col justify-between">
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-base font-medium flex items-center gap-2">
              <Target className="size-5 text-gold-muted" /> Target Career Role
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="font-display text-2xl sm:text-3xl font-bold text-foreground">
              {state.profile.targetRole ? role.title : "Not selected yet"}
            </div>
            <p className="text-base text-muted-foreground line-clamp-2">{role.blurb}</p>
          </CardContent>
          <div className="p-6 pt-0 border-t border-border/40 mt-4">
            <Button asChild variant="outline" size="sm" className="w-full min-h-[44px] text-base font-semibold">
              <Link to="/profile">
                Manage career &amp; skills <ArrowRight className="size-4 ml-1.5" />
              </Link>
            </Button>
          </div>
        </Card>

        <Card className="flex flex-col justify-between">
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-base font-medium">Skill Coverage</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center gap-6">
            <CoverageRing percent={coverage.percent} />
            <div className="space-y-1.5 text-base">
              <p className="flex items-center gap-2 text-foreground font-medium">
                <CheckCircle2 className="size-4 text-success" aria-hidden /> {coverage.demonstrated} demonstrated
              </p>
              <p className="flex items-center gap-2 text-foreground font-medium">
                <Circle className="size-4 text-gold-muted" aria-hidden /> {coverage.developing} developing
              </p>
              <p className="flex items-center gap-2 text-muted-foreground">
                <Circle className="size-4 text-muted-foreground" aria-hidden /> {coverage.missing} need evidence
              </p>
            </div>
          </CardContent>
          <div className="p-6 pt-0 border-t border-border/40 mt-4">
            <Button asChild variant="outline" size="sm" className="w-full min-h-[44px] text-base font-semibold">
              <Link to="/map">
                Inspect Marauder Map <ArrowRight className="size-4 ml-1.5" />
              </Link>
            </Button>
          </div>
        </Card>

        <Card className="flex flex-col justify-between md:col-span-2 xl:col-span-1">
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-base font-medium flex items-center gap-2">
              <GraduationCap className="size-5 text-gold-muted" /> Academic Standing
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="font-display text-3xl font-bold text-foreground">
              {cgpaResult.totalCredits > 0 ? `${cgpaResult.cgpa.toFixed(2)} CGPA` : "No grades yet"}
            </div>
            <p className="text-base text-muted-foreground">
              {state.courses.length} recorded course{state.courses.length === 1 ? "" : "s"} ·{" "}
              {cgpaResult.totalCredits} earned credit{cgpaResult.totalCredits === 1 ? "" : "s"}
            </p>
          </CardContent>
          <div className="p-6 pt-0 border-t border-border/40 mt-4">
            <Button asChild variant="outline" size="sm" className="w-full min-h-[44px] text-base font-semibold">
              <Link to="/spellbook">
                Open Spellbook <ArrowRight className="size-4 ml-1.5" />
              </Link>
            </Button>
          </div>
        </Card>
      </section>

      {/* Honest Achievements, Streaks & Progress Milestones (Integrated from Comeback Codex) */}
      <section aria-label="Achievements and streaks" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
              Milestones, Streaks &amp; Achievements
            </h2>
            <p className="text-base text-muted-foreground mt-1">
              Earned strictly from your real recorded courses, skill proof, completed sessions, and study activity.
            </p>
          </div>
          <span className="rounded-full border border-border bg-card px-3.5 py-1 text-sm font-semibold text-foreground">
            {earnedBadgesCount} / {achievements.length} earned
          </span>
        </div>

        {/* Genuine 4-metric strip */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="p-5 flex items-center gap-4">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-plum/10 text-plum">
              <FlaskConical className="size-6" />
            </span>
            <div>
              <p className="font-display text-2xl font-bold text-foreground">{completedQuests}</p>
              <p className="text-sm text-muted-foreground">Sessions Completed</p>
            </div>
          </Card>

          <Card className="p-5 flex items-center gap-4">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-gold/20 text-gold-muted">
              <Flame className="size-6" />
            </span>
            <div>
              <p className="font-display text-2xl font-bold text-foreground">
                {streakDays} day{streakDays === 1 ? "" : "s"}
              </p>
              <p className="text-sm text-muted-foreground">Active Learning Streak</p>
            </div>
          </Card>

          <Card className="p-5 flex items-center gap-4">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-800">
              <Rocket className="size-6" />
            </span>
            <div>
              <p className="font-display text-2xl font-bold text-foreground">{proofCount}</p>
              <p className="text-sm text-muted-foreground">Evidence Artifacts</p>
            </div>
          </Card>

          <Card className="p-5 flex items-center gap-4">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-plum text-gold">
              <Trophy className="size-6" />
            </span>
            <div>
              <p className="font-display text-2xl font-bold text-foreground">
                {earnedBadgesCount} / {achievements.length}
              </p>
              <p className="text-sm text-muted-foreground">Milestones Earned</p>
            </div>
          </Card>
        </div>

        {/* Achievement Badges + Genuine Recent Activity */}
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] items-start">
          <Card className="p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-foreground flex items-center gap-2">
              <Award className="size-5 text-gold-muted" /> Earned Milestones
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              {achievements.map((badge) => (
                <div
                  key={badge.id}
                  className={cn(
                    "rounded-2xl border p-4 space-y-1.5 transition-colors",
                    badge.earned
                      ? "border-emerald-600/45 bg-emerald-500/10"
                      : "border-border bg-background/60 opacity-80",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-foreground">{badge.title}</span>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[11px] font-bold",
                        badge.earned
                          ? "bg-emerald-700 text-white"
                          : "bg-muted text-muted-foreground",
                      )}
                    >
                      {badge.earned ? "Earned" : badge.progressLabel}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">{badge.description}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-foreground flex items-center gap-2">
              <Sparkles className="size-5 text-gold-muted" /> Recent Recorded Activity
            </h3>
            {activity?.recentActivity && activity.recentActivity.length > 0 ? (
              <ul className="divide-y divide-border/60">
                {activity.recentActivity.map((item) => (
                  <li key={item.id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-foreground truncate">{item.title}</p>
                      <p className="text-xs text-muted-foreground">{item.detail}</p>
                    </div>
                    <span className="text-xs text-muted-foreground shrink-0">
                      {new Date(item.at).toLocaleDateString()}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="rounded-xl border border-dashed border-border p-6 text-center space-y-2">
                <p className="text-sm font-semibold text-foreground">No recorded activity yet</p>
                <p className="text-xs text-muted-foreground">
                  Save courses, add skills with proof, complete Potion Lab sessions, or finish deadlines to build your genuine record.
                </p>
              </div>
            )}
          </Card>
        </div>
      </section>

      {/* Dynamic Recommended Next Actions */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
          Your Next Moves
        </h2>
        <div className="grid gap-6 md:grid-cols-3">
          {dynamicMoves.map((move) => (
            <Card key={move.id} className="p-6 flex flex-col justify-between">
              <div className="space-y-2">
                <h3 className="text-lg font-bold text-foreground">{move.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{move.desc}</p>
              </div>
              <div className="pt-4 mt-4 border-t border-border/50">
                <Button asChild variant="outline" size="sm" className="w-full min-h-[42px] font-semibold">
                  <Link to={move.to as any} {...(move.hash ? { hash: move.hash } : {})}>
                    {move.cta} <ArrowRight className="size-4 ml-1.5" />
                  </Link>
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
