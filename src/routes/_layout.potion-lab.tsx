import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  FlaskConical,
  Loader2,
  RotateCcw,
  Sparkles,
  Target,
} from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/PageHeader";
import { SkillIcon } from "@/components/icons/SkillIcon";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { api, USE_MOCK_API, type PlanTaskRecord } from "@/lib/api";
import { generatePlan } from "@/data/plan";
import { getCareer, getSkill } from "@/data/skills";
import { useApp } from "@/state/app-state";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_layout/potion-lab")({
  head: () => ({
    meta: [
      { title: "Potion Lab — Alohomora!" },
      {
        name: "description",
        content: "Interactive weekly learning schedule tailored to your career goal, skills, and coursework.",
      },
      { property: "og:title", content: "Potion Lab — Alohomora!" },
      { property: "og:description", content: "Interactive weekly learning planner." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PotionLab,
});

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;

const KIND_BADGE: Record<PlanTaskRecord["kind"], string> = {
  Learn: "bg-lavender/35 text-plum border-lavender/60",
  Practice: "bg-gold/25 text-foreground border-gold-muted/50",
  Build: "bg-success/15 text-success border-success/40",
  Share: "bg-card text-foreground border-border",
};

function todayWeekdayName(): string {
  return ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][new Date().getDay()] ?? "Monday";
}

function buildLocalFallbackTasks(
  roleId: string,
  skills: Record<string, { status: "demonstrated" | "developing" | "missing" }>,
  hoursPerWeek: number,
  doneMap: Record<string, boolean>,
): PlanTaskRecord[] {
  const weeks = generatePlan(roleId || "aiml", skills, hoursPerWeek, 0);
  return weeks.flatMap((w, wi) =>
    w.tasks.map((t) => ({
      id: t.id,
      week: wi + 1,
      day: t.day,
      kind: t.kind,
      title: t.title,
      skill: w.focusSkill,
      hours: Math.max(1, Math.round(t.minutes / 60)),
      minutes: t.minutes,
      ...(t.url ? { url: t.url } : {}),
      reason: `Tailored to ${getCareer(roleId || "aiml").title} requirements`,
      done: Boolean(doneMap[t.id]),
    })),
  );
}

function PotionLab() {
  const { state, setProfile, toggle } = useApp();
  const effectiveRoleId = state.profile.targetRole || "aiml";
  const career = getCareer(effectiveRoleId);

  const [tasks, setTasks] = useState<PlanTaskRecord[]>(() =>
    USE_MOCK_API
      ? buildLocalFallbackTasks(effectiveRoleId, state.skills, state.profile.weeklyHours || 8, state.planDone)
      : [],
  );
  const [loading, setLoading] = useState(!USE_MOCK_API);
  const [regenerating, setRegenerating] = useState(false);
  const [activeWeek, setActiveWeek] = useState(1);
  const [expandedTaskIds, setExpandedTaskIds] = useState<Record<string, boolean>>({});
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const [hoursDraft, setHoursDraft] = useState<number>(state.profile.weeklyHours || 8);

  useEffect(() => {
    setHoursDraft(state.profile.weeklyHours || 8);
  }, [state.profile.weeklyHours]);

  const loadPlan = useCallback(async () => {
    if (USE_MOCK_API) {
      setTasks(buildLocalFallbackTasks(effectiveRoleId, state.skills, hoursDraft, state.planDone));
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const res = await api.plan.getPlan(effectiveRoleId, hoursDraft);
      setTasks(res.tasks ?? []);
    } catch {
      // Fallback to transparent client planner if offline
      setTasks(buildLocalFallbackTasks(effectiveRoleId, state.skills, hoursDraft, state.planDone));
    } finally {
      setLoading(false);
    }
  }, [effectiveRoleId, hoursDraft, state.skills, state.planDone]);

  useEffect(() => {
    loadPlan();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveRoleId]);

  async function handleRegenerate(nextHours = hoursDraft) {
    setRegenerating(true);
    try {
      setProfile({ weeklyHours: nextHours });
      if (USE_MOCK_API) {
        setTasks(buildLocalFallbackTasks(effectiveRoleId, state.skills, nextHours, state.planDone));
        toast.success("Weekly learning schedule regenerated around your skills & courses.");
        return;
      }
      await api.plan.updateSettings({ hoursPerWeek: nextHours, roleId: effectiveRoleId });
      const fresh = await api.plan.regeneratePlan(effectiveRoleId, nextHours);
      setTasks(fresh.tasks ?? []);
      setActiveWeek(1);
      toast.success("Learning plan regenerated from your latest skills, coursework & hours.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not regenerate learning plan.");
    } finally {
      setRegenerating(false);
    }
  }

  async function handleToggleComplete(task: PlanTaskRecord) {
    const nextDone = !task.done;
    setUpdatingTaskId(task.id);
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, done: nextDone } : t)));
    if (USE_MOCK_API) toggle("planDone", task.id);

    try {
      if (!USE_MOCK_API) {
        await api.plan.toggleTask(task.id, { done: nextDone });
      }
      if (nextDone) toast.success(`Completed: ${task.title}`);
    } catch {
      // Revert optimistic update on server failure
      setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, done: !nextDone } : t)));
      toast.error("Could not update session completion.");
    } finally {
      setUpdatingTaskId(null);
    }
  }

  async function handleReschedule(task: PlanTaskRecord, nextDay: string) {
    if (nextDay === task.day) return;
    const prevDay = task.day;
    setUpdatingTaskId(task.id);
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, day: nextDay } : t)));

    try {
      if (!USE_MOCK_API) {
        await api.plan.toggleTask(task.id, { day: nextDay });
      }
      toast.success(`Moved session to ${nextDay}.`);
    } catch {
      setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, day: prevDay } : t)));
      toast.error("Could not reschedule session.");
    } finally {
      setUpdatingTaskId(null);
    }
  }

  const weekNumbers = useMemo(() => {
    const set = new Set<number>(tasks.map((t) => t.week));
    return set.size > 0 ? Array.from(set).sort((a, b) => a - b) : [1];
  }, [tasks]);

  const currentWeekTasks = useMemo(() => {
    const byDayOrder = (a: PlanTaskRecord, b: PlanTaskRecord) =>
      WEEKDAYS.indexOf(a.day as (typeof WEEKDAYS)[number]) -
      WEEKDAYS.indexOf(b.day as (typeof WEEKDAYS)[number]);
    return tasks.filter((t) => t.week === activeWeek).sort(byDayOrder);
  }, [tasks, activeWeek]);

  const totalDone = tasks.filter((t) => t.done).length;
  const totalPct = tasks.length > 0 ? Math.round((totalDone / tasks.length) * 100) : 0;

  const weekDone = currentWeekTasks.filter((t) => t.done).length;
  const weekPct =
    currentWeekTasks.length > 0 ? Math.round((weekDone / currentWeekTasks.length) * 100) : 0;

  const todayName = todayWeekdayName();
  const todaysPriorities = useMemo(() => {
    const matchingToday = tasks.filter(
      (t) => t.week === 1 && t.day.toLowerCase() === todayName.toLowerCase() && !t.done,
    );
    if (matchingToday.length > 0) return matchingToday.slice(0, 2);
    return tasks.filter((t) => !t.done).slice(0, 2);
  }, [tasks, todayName]);

  const focusSkillsThisWeek = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const t of currentWeekTasks) {
      if (t.skill && !seen.has(t.skill)) {
        seen.add(t.skill);
        list.push(t.skill);
      }
    }
    return list;
  }, [currentWeekTasks]);

  function toggleExpand(taskId: string) {
    setExpandedTaskIds((prev) => ({ ...prev, [taskId]: !prev[taskId] }));
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Potion Lab"
        subtitle={`Weekly schedule tailored for ${career.title}, your skills, and coursework.`}
        icon={<FlaskConical className="size-8" />}
        actions={
          <Button
            type="button"
            onClick={() => handleRegenerate(hoursDraft)}
            disabled={regenerating || loading}
            className="btn-sparkle min-h-[48px] px-5 text-base font-semibold"
          >
            {regenerating ? (
              <Loader2 className="size-4 mr-2 animate-spin" />
            ) : (
              <RotateCcw className="size-4 mr-2" />
            )}
            Regenerate plan
          </Button>
        }
      />

      {/* Unified Compact Control & Progress Workspace Bar */}
      <section className="rounded-3xl border border-gold-muted/35 bg-card p-5 sm:p-6 shadow-xs">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] items-center">
          {/* Study Budget Control */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-sm font-semibold text-foreground">
              <span>Weekly Study Budget</span>
              <span className="font-display text-xl font-bold text-plum">{hoursDraft} hrs / wk</span>
            </div>
            <Slider
              id="pl-hours"
              value={[hoursDraft]}
              onValueChange={(v) => setHoursDraft(v[0] ?? hoursDraft)}
              min={2}
              max={24}
              step={1}
              aria-label="Weekly study hours"
            />
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Adjust & apply to reshape sessions</span>
              {hoursDraft !== state.profile.weeklyHours && (
                <button
                  type="button"
                  onClick={() => handleRegenerate(hoursDraft)}
                  disabled={regenerating}
                  className="font-bold text-plum underline hover:text-gold-muted"
                >
                  Apply {hoursDraft}h pace
                </button>
              )}
            </div>
          </div>

          {/* Overall Progress */}
          <div className="space-y-2 border-t lg:border-t-0 lg:border-l border-border pt-4 lg:pt-0 lg:pl-6">
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-semibold text-muted-foreground">Overall Plan Progress</span>
              <span className="font-display text-xl font-bold text-foreground">
                {totalDone} / {tasks.length} sessions ({totalPct}%)
              </span>
            </div>
            <div
              className="h-3 w-full overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-valuenow={totalPct}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="progress-magic h-full rounded-full transition-all duration-500"
                style={{ width: `${totalPct}%` }}
              />
            </div>
          </div>

          {/* Active Career & Week Focus */}
          <div className="space-y-2 border-t lg:border-t-0 lg:border-l border-border pt-4 lg:pt-0 lg:pl-6">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Target className="size-3.5 text-gold-muted" />
                {career.title}
              </span>
              <Link to="/profile" className="text-plum hover:underline normal-case font-semibold">
                Change goal
              </Link>
            </div>
            <div className="flex flex-wrap gap-2">
              {focusSkillsThisWeek.length > 0 ? (
                focusSkillsThisWeek.map((sid) => {
                  const sk = getSkill(sid);
                  return (
                    <span
                      key={sid}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 text-xs font-semibold text-foreground"
                    >
                      <SkillIcon skillId={sid} size="xs" />
                      {sk?.name ?? sid}
                    </span>
                  );
                })
              ) : (
                <span className="text-sm text-muted-foreground">Set a career goal in Profile</span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Today's Priorities Banner */}
      <section aria-label="Today's priorities" className="rounded-3xl border border-plum/25 bg-plum/5 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Sparkles className="size-5 text-plum" />
            <h2 className="font-display text-xl font-bold text-foreground">
              Today&apos;s Priorities ({todayName})
            </h2>
          </div>
          <span className="text-xs font-semibold text-muted-foreground">
            {state.courses.length} course{state.courses.length === 1 ? "" : "s"} &amp;{" "}
            {Object.keys(state.skills).length} skill{Object.keys(state.skills).length === 1 ? "" : "s"} factored in
          </span>
        </div>

        {loading ? (
          <div className="flex items-center gap-2 py-4 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> Brewing your weekly schedule…
          </div>
        ) : todaysPriorities.length === 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-success/35 bg-success/10 p-4">
            <p className="text-sm sm:text-base font-medium text-foreground">
              All sessions in your current batch are completed!
            </p>
            <Button size="sm" onClick={() => handleRegenerate(hoursDraft)} className="font-semibold">
              Brew next batch
            </Button>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {todaysPriorities.map((task) => {
              const sk = getSkill(task.skill);
              return (
                <div
                  key={task.id}
                  className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-card p-4 shadow-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Checkbox
                      checked={task.done}
                      disabled={updatingTaskId === task.id}
                      onCheckedChange={() => handleToggleComplete(task)}
                      aria-label={`Mark ${task.title} complete`}
                      className="size-6 shrink-0"
                    />
                    {sk && <SkillIcon skillId={sk.id} size="md" />}
                    <div className="min-w-0">
                      <p className="font-semibold text-base text-foreground truncate">{task.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {task.day} · {task.minutes} min · {task.kind}
                      </p>
                    </div>
                  </div>
                  {(task.url || sk?.resource.url) && (
                    <Button asChild variant="outline" size="sm" className="shrink-0 font-semibold">
                      <a href={task.url || sk?.resource.url} target="_blank" rel="noopener noreferrer">
                        Open <ExternalLink className="size-3.5 ml-1" />
                      </a>
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Interactive Weekly Schedule Timeline */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-2xl font-bold text-foreground mr-2">Weekly Timeline</h2>
            {weekNumbers.map((wk) => {
              const wkTasks = tasks.filter((t) => t.week === wk);
              const wkDone = wkTasks.filter((t) => t.done).length;
              return (
                <button
                  key={wk}
                  type="button"
                  onClick={() => setActiveWeek(wk)}
                  className={cn(
                    "min-h-[40px] rounded-xl border px-4 py-1.5 text-sm font-semibold transition-colors",
                    activeWeek === wk
                      ? "border-plum bg-plum text-gold shadow-xs"
                      : "border-border bg-card text-foreground hover:border-gold-muted",
                  )}
                >
                  Week {wk} ({wkDone}/{wkTasks.length})
                </button>
              );
            })}
          </div>

          <span className="text-sm font-semibold text-muted-foreground">
            Week {activeWeek}: {weekPct}% completed
          </span>
        </div>

        {/* Vertical Timeline of Sessions */}
        <div className="rounded-3xl border border-border bg-card overflow-hidden shadow-xs">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Loader2 className="size-7 animate-spin text-gold-muted" />
              <p className="mt-2 text-sm text-muted-foreground">Loading your weekly sessions…</p>
            </div>
          ) : currentWeekTasks.length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-base font-semibold text-foreground">No sessions planned for Week {activeWeek}</p>
              <Button onClick={() => handleRegenerate(hoursDraft)} className="font-semibold">
                Generate Plan
              </Button>
            </div>
          ) : (
            <ul className="divide-y divide-border/70">
              {currentWeekTasks.map((task) => {
                const isExpanded = Boolean(expandedTaskIds[task.id]);
                const skillDef = getSkill(task.skill);
                const resourceUrl = task.url || skillDef?.resource.url;

                return (
                  <li
                    key={task.id}
                    className={cn(
                      "transition-colors",
                      task.done ? "bg-success/5" : "hover:bg-background/60",
                    )}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 sm:px-6 sm:py-4">
                      {/* Left: Day column + Checkbox + Skill Icon + Title */}
                      <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                        <div className="w-24 shrink-0 hidden sm:flex items-center gap-1.5 text-sm font-bold text-plum">
                          <Calendar className="size-3.5 text-gold-muted" />
                          <span>{task.day.slice(0, 3)}</span>
                        </div>

                        <Checkbox
                          id={`pl-task-${task.id}`}
                          checked={task.done}
                          disabled={updatingTaskId === task.id}
                          onCheckedChange={() => handleToggleComplete(task)}
                          aria-label={`Mark session done: ${task.title}`}
                          className="size-6 mt-0.5 sm:mt-0 shrink-0"
                        />

                        {skillDef && <SkillIcon skillId={skillDef.id} size="md" />}

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={cn(
                                "rounded-full border px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider",
                                KIND_BADGE[task.kind] ?? KIND_BADGE.Practice,
                              )}
                            >
                              {task.kind}
                            </span>
                            <span className="sm:hidden text-xs font-bold text-plum">{task.day}</span>
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
                              <Clock className="size-3.5" /> {task.minutes} min
                            </span>
                          </div>

                          <label
                            htmlFor={`pl-task-${task.id}`}
                            className={cn(
                              "mt-1 block cursor-pointer font-semibold text-base text-foreground",
                              task.done && "line-through opacity-60",
                            )}
                          >
                            {task.title}
                          </label>
                        </div>
                      </div>

                      {/* Right: Done indicator + Expand details toggle */}
                      <div className="flex items-center gap-2 shrink-0 justify-end">
                        {task.done && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2.5 py-1 text-xs font-bold text-success">
                            <CheckCircle2 className="size-3.5" /> Done
                          </span>
                        )}
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleExpand(task.id)}
                          aria-expanded={isExpanded}
                          className="min-h-[38px] text-sm font-semibold text-plum hover:bg-gold/15"
                        >
                          {isExpanded ? "Hide details" : "Details & Reschedule"}
                          {isExpanded ? (
                            <ChevronUp className="size-4 ml-1" />
                          ) : (
                            <ChevronDown className="size-4 ml-1" />
                          )}
                        </Button>
                      </div>
                    </div>

                    {/* Expandable Exercise, Resource & Reschedule Drawer */}
                    {isExpanded && (
                      <div className="border-t border-border/50 bg-background/70 px-4 py-4 sm:px-6 space-y-4">
                        <div className="grid gap-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] items-start">
                          <div className="space-y-2 text-sm">
                            {task.reason && (
                              <p className="text-muted-foreground">
                                <strong className="text-foreground">Why recommended:</strong> {task.reason}
                              </p>
                            )}
                            {skillDef?.quest && (
                              <p className="text-foreground">
                                <strong>Practical exercise:</strong> {skillDef.quest}
                              </p>
                            )}
                            {resourceUrl && (
                              <a
                                href={resourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 font-semibold text-plum hover:underline pt-1"
                              >
                                Open learning material: {skillDef?.resource.title ?? "Resource"}{" "}
                                <ExternalLink className="size-3.5" />
                              </a>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center justify-start md:justify-end gap-2.5">
                            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                              Reschedule day:
                            </span>
                            <Select
                              value={task.day}
                              disabled={updatingTaskId === task.id}
                              onValueChange={(day) => handleReschedule(task, day)}
                            >
                              <SelectTrigger className="h-9 w-[150px] bg-card text-sm font-semibold">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {WEEKDAYS.map((d) => (
                                  <SelectItem key={d} value={d}>
                                    {d}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
