import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/PageHeader";
import { CourseSubjectIcon } from "@/components/icons/CourseSubjectIcon";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { api, USE_MOCK_API, type DeadlineRecord } from "@/lib/api";
import { useApp } from "@/state/app-state";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_layout/marauder-mode")({
  head: () => ({
    meta: [
      { title: "Marauder Mode — Alohomora!" },
      {
        name: "description",
        content: "Semester timeline synced with your actual courses, assignments, quizzes, and exam deadlines.",
      },
      { property: "og:title", content: "Marauder Mode — Alohomora!" },
      { property: "og:description", content: "Personalized semester deadlines and academic timeline." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MarauderMode,
});

function daysUntil(iso: string): number {
  const now = new Date();
  const target = new Date(`${iso}T00:00:00Z`).getTime();
  if (Number.isNaN(target)) return 0;
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.round((target - today) / 86_400_000);
}

function MarauderMode() {
  const { state, setCourses } = useApp();
  const [deadlines, setDeadlines] = useState<DeadlineRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "upcoming" | "overdue" | "completed">("all");

  const [title, setTitle] = useState("");
  const [courseCode, setCourseCode] = useState("");
  const [date, setDate] = useState("");
  const [kind, setKind] = useState<DeadlineRecord["type"]>("assignment");
  const [notes, setNotes] = useState("");

  // Prioritize ongoing (not_completed) courses first, then all other recorded courses
  const userCourses = useMemo(() => {
    const ongoing = state.courses.filter((c) => c.status === "not_completed");
    const completed = state.courses.filter((c) => c.status !== "not_completed");
    return [...ongoing, ...completed];
  }, [state.courses]);

  const courseNameByCode = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of state.courses) {
      map.set(c.code.trim().toUpperCase(), c.name);
    }
    return map;
  }, [state.courses]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [dls, serverCourses] = await Promise.all([
        api.deadlines.getDeadlines().catch(() => [] as DeadlineRecord[]),
        USE_MOCK_API ? Promise.resolve(null) : api.courses.getCourses().catch(() => null),
      ]);
      setDeadlines(Array.isArray(dls) ? dls : []);
      if (Array.isArray(serverCourses)) setCourses(serverCourses);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!courseCode && userCourses.length > 0) {
      setCourseCode(userCourses[0]!.code);
    }
  }, [userCourses, courseCode]);

  async function handleAddDeadline(e: React.FormEvent) {
    e.preventDefault();
    const cleanCourse = (courseCode || userCourses[0]?.code || "").trim();
    if (!title.trim()) {
      toast.error("Please enter a deadline title.");
      return;
    }
    if (!cleanCourse) {
      toast.error("Add a course to your Academic Record first.");
      return;
    }
    if (!date) {
      toast.error("Please pick a due date.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await api.deadlines.addDeadline({
        title: title.trim(),
        course: cleanCourse,
        date,
        type: kind,
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      });
      setDeadlines((prev) => [...prev, created].sort((a, b) => a.date.localeCompare(b.date)));
      setIsAddOpen(false);
      setTitle("");
      setDate("");
      setNotes("");
      toast.success("Deadline saved to your semester timeline.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save deadline.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleComplete(d: DeadlineRecord) {
    const nextStatus: DeadlineRecord["status"] =
      d.status === "completed" ? "pending" : "completed";
    setBusyId(d.id);
    setDeadlines((prev) =>
      prev.map((item) => (item.id === d.id ? { ...item, status: nextStatus } : item)),
    );
    try {
      await api.deadlines.updateDeadline(d.id, { status: nextStatus });
      if (nextStatus === "completed") toast.success(`Completed: ${d.title}`);
    } catch {
      setDeadlines((prev) =>
        prev.map((item) => (item.id === d.id ? { ...item, status: d.status } : item)),
      );
      toast.error("Could not update deadline status.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id: string) {
    setBusyId(id);
    try {
      await api.deadlines.deleteDeadline(id);
      setDeadlines((prev) => prev.filter((item) => item.id !== id));
      toast.info("Deadline removed.");
    } catch {
      toast.error("Could not delete deadline.");
    } finally {
      setBusyId(null);
    }
  }

  const enrichedDeadlines = useMemo(() => {
    return [...deadlines]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((d) => {
        const diff = daysUntil(d.date);
        const isCompleted = d.status === "completed";
        const isOverdue = !isCompleted && diff < 0;
        const bucket: "completed" | "overdue" | "upcoming" = isCompleted
          ? "completed"
          : isOverdue
            ? "overdue"
            : "upcoming";
        return { ...d, diff, bucket };
      });
  }, [deadlines]);

  const counts = useMemo(
    () => ({
      all: enrichedDeadlines.length,
      upcoming: enrichedDeadlines.filter((d) => d.bucket === "upcoming").length,
      overdue: enrichedDeadlines.filter((d) => d.bucket === "overdue").length,
      completed: enrichedDeadlines.filter((d) => d.bucket === "completed").length,
    }),
    [enrichedDeadlines],
  );

  const visibleDeadlines = useMemo(() => {
    if (filter === "all") return enrichedDeadlines;
    return enrichedDeadlines.filter((d) => d.bucket === filter);
  }, [enrichedDeadlines, filter]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Marauder Mode"
        subtitle="Track assignments, quizzes, and exams across your recorded courses."
        icon={<CalendarDays className="size-8" />}
        actions={
          <Button
            onClick={() => setIsAddOpen(true)}
            className="btn-sparkle min-h-[48px] px-6 text-base font-semibold"
          >
            <Plus className="size-5 mr-2" /> Add deadline
          </Button>
        }
      />

      {/* Current Courses Context Bar */}
      <section className="rounded-2xl border border-border bg-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-foreground">
            Your Active Semester Courses ({userCourses.length})
          </h2>
          <Link to="/onboarding" hash="academics" className="text-sm font-semibold text-plum hover:underline">
            Manage courses in Academic Record
          </Link>
        </div>

        {userCourses.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No courses found in your Academic Record yet. Add courses so deadlines stay tied to your real classes.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {userCourses.map((c) => (
              <span
                key={c.id || c.code}
                className={cn(
                  "inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-sm font-medium",
                  c.status === "not_completed"
                    ? "border-red-500/40 bg-red-500/8 text-foreground"
                    : "border-border bg-background text-muted-foreground",
                )}
              >
                <CourseSubjectIcon code={c.code} name={c.name} size="sm" />
                <span className="font-mono font-bold text-plum">{c.code}</span>
                <span className="truncate max-w-44">{c.name}</span>
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { key: "all", label: `All (${counts.all})` },
            { key: "upcoming", label: `Upcoming (${counts.upcoming})` },
            { key: "overdue", label: `Overdue (${counts.overdue})` },
            { key: "completed", label: `Completed (${counts.completed})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={cn(
              "min-h-[40px] rounded-xl border px-4 py-1.5 text-sm font-semibold transition-colors",
              filter === tab.key
                ? tab.key === "overdue"
                  ? "border-red-600 bg-red-600 text-white"
                  : "border-plum bg-plum text-gold"
                : "border-border bg-card text-foreground hover:border-gold-muted",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Deadlines List */}
      {loading ? (
        <div className="flex items-center justify-center py-12 text-muted-foreground">
          <Loader2 className="size-6 animate-spin mr-2" /> Loading your semester timeline…
        </div>
      ) : visibleDeadlines.length === 0 ? (
        <EmptyState
          title={deadlines.length === 0 ? "No deadlines logged yet" : "No deadlines in this filter"}
          message={
            deadlines.length === 0
              ? "Add your upcoming assignments, labs, quizzes, and midterms tied directly to your courses."
              : "Switch tabs above or add a new deadline."
          }
          action={
            <Button onClick={() => setIsAddOpen(true)} className="btn-sparkle min-h-[46px] font-semibold">
              <Plus className="size-4 mr-1.5" /> Add first deadline
            </Button>
          }
        />
      ) : (
        <div className="space-y-3.5">
          {visibleDeadlines.map((d) => {
            const isOverdue = d.bucket === "overdue";
            const isCompleted = d.bucket === "completed";
            const isUrgent = !isOverdue && !isCompleted && d.diff <= 3;
            const courseTitle = courseNameByCode.get(d.course.trim().toUpperCase()) ?? d.title;

            const formattedDate = new Date(`${d.date}T00:00:00Z`).toLocaleDateString("en-GB", {
              day: "numeric",
              month: "short",
              year: "numeric",
              timeZone: "UTC",
            });

            return (
              <Card
                key={d.id}
                className={cn(
                  "p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors",
                  isCompleted
                    ? "border-success/35 bg-success/5"
                    : isOverdue
                      ? "border-red-600/50 bg-red-500/10"
                      : isUrgent
                        ? "border-amber-600/45 bg-amber-500/8"
                        : "border-border bg-card",
                )}
              >
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <Checkbox
                    checked={isCompleted}
                    disabled={busyId === d.id}
                    onCheckedChange={() => handleToggleComplete(d)}
                    aria-label={`Mark ${d.title} completed`}
                    className="size-6 mt-1 shrink-0"
                  />
                  <CourseSubjectIcon code={d.course} name={courseTitle} size="md" className="mt-0.5" />
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-plum">
                        {d.course}
                      </span>
                      {courseNameByCode.has(d.course.trim().toUpperCase()) && (
                        <span className="text-xs text-muted-foreground truncate max-w-52">
                          {courseNameByCode.get(d.course.trim().toUpperCase())}
                        </span>
                      )}
                      <span className="rounded-full border border-border bg-muted/60 px-2.5 py-0.5 text-xs font-semibold capitalize text-muted-foreground">
                        {d.type}
                      </span>
                    </div>
                    <h3
                      className={cn(
                        "text-lg font-bold font-sans text-foreground",
                        isCompleted && "line-through opacity-65",
                      )}
                    >
                      {d.title}
                    </h3>
                    {d.notes && <p className="text-sm text-muted-foreground">{d.notes}</p>}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-border/40">
                  <span className="text-sm font-medium text-muted-foreground">{formattedDate}</span>
                  <span
                    className={cn(
                      "rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider",
                      isCompleted
                        ? "bg-success/15 text-success inline-flex items-center gap-1"
                        : isOverdue
                          ? "bg-red-600/20 text-red-900"
                          : isUrgent
                            ? "bg-amber-500/20 text-amber-900"
                            : "bg-gold/20 text-foreground",
                    )}
                  >
                    {isCompleted ? (
                      <>
                        <CheckCircle2 className="size-3.5" /> Done
                      </>
                    ) : isOverdue ? (
                      `${Math.abs(d.diff)}d overdue`
                    ) : d.diff === 0 ? (
                      "Due today"
                    ) : (
                      `${d.diff}d left`
                    )}
                  </span>

                  <button
                    type="button"
                    disabled={busyId === d.id}
                    onClick={() => handleDelete(d.id)}
                    aria-label={`Delete ${d.title}`}
                    className="p-2 rounded-lg text-destructive hover:bg-destructive/10 disabled:opacity-50"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add Deadline Drawer */}
      <Sheet open={isAddOpen} onOpenChange={setIsAddOpen}>
        <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto space-y-6 p-6 sm:p-8">
          <form onSubmit={handleAddDeadline} className="space-y-5">
            <SheetHeader className="text-left space-y-2">
              <SheetTitle className="font-display text-2xl font-bold text-foreground">
                Add Deadline
              </SheetTitle>
              <SheetDescription className="text-base text-muted-foreground">
                Schedule an assignment, quiz, lab, or exam linked to your Academic Record.
              </SheetDescription>
            </SheetHeader>

            <div className="space-y-4 text-base">
              <div className="space-y-2">
                <Label htmlFor="mm-course">Course</Label>
                {userCourses.length > 0 ? (
                  <Select value={courseCode} onValueChange={setCourseCode}>
                    <SelectTrigger id="mm-course" className="min-h-[48px] text-base">
                      <SelectValue placeholder="Choose one of your courses" />
                    </SelectTrigger>
                    <SelectContent className="max-h-64">
                      {userCourses.map((c) => (
                        <SelectItem key={c.code} value={c.code}>
                          {c.code} — {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <div className="space-y-2">
                    <Input
                      id="mm-course"
                      value={courseCode}
                      onChange={(e) => setCourseCode(e.target.value)}
                      placeholder="e.g. CSC 433"
                      className="min-h-[48px] text-base"
                    />
                    <p className="text-xs text-muted-foreground">
                      Tip: Record courses in{" "}
                      <Link to="/onboarding" hash="academics" className="text-plum underline">
                        Academic Record
                      </Link>{" "}
                      for automatic suggestions.
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="mm-title">Deadline Title</Label>
                <Input
                  id="mm-title"
                  placeholder="e.g. Lab Report 3"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="min-h-[48px] text-base"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="mm-kind">Type</Label>
                <Select value={kind} onValueChange={(v) => setKind(v as DeadlineRecord["type"])}>
                  <SelectTrigger id="mm-kind" className="min-h-[48px] text-base">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="assignment">Assignment</SelectItem>
                    <SelectItem value="quiz">Quiz</SelectItem>
                    <SelectItem value="exam">Exam</SelectItem>
                    <SelectItem value="lab">Lab</SelectItem>
                    <SelectItem value="project">Project</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="mm-due">Due Date</Label>
                <Input
                  id="mm-due"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="min-h-[48px] text-base"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="mm-notes">Notes (Optional)</Label>
                <Input
                  id="mm-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Chapters covered or submission portal"
                  className="min-h-[48px] text-base"
                />
              </div>
            </div>

            <div className="pt-2">
              <Button type="submit" disabled={submitting} className="btn-sparkle w-full min-h-[48px] text-base font-semibold">
                {submitting && <Loader2 className="size-4 mr-2 animate-spin" />}
                Save deadline
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
