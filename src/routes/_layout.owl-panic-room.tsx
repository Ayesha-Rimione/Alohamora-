import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { AlarmClock, BookOpen, Plus, Trash2, Zap } from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/PageHeader";
import { CourseSubjectIcon } from "@/components/icons/CourseSubjectIcon";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Slider } from "@/components/ui/slider";
import { api, USE_MOCK_API, type CurriculumCoursePayload } from "@/lib/api";
import { IUBAT_CSE_B231_CURRICULUM } from "@/data/iubat-curriculum";
import { parseCurriculumItems } from "@/components/onboarding/types";
import { useApp } from "@/state/app-state";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_layout/owl-panic-room")({
  head: () => ({
    meta: [
      { title: "OWL Panic Room — Alohomora!" },
      {
        name: "description",
        content: "Generate focused, syllabus-driven exam rescue checklists for your actual university courses.",
      },
      { property: "og:title", content: "OWL Panic Room — Alohomora!" },
      { property: "og:description", content: "Subject-specific exam revision rescue plan." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PanicRoom,
});

interface ChecklistTask {
  id: string;
  label: string;
  minutes: number;
  category: "Weak Topic" | "Syllabus Concept" | "Problem Practice" | "Lab / Outcome";
}

function buildSubjectRevisionPlan(params: {
  courseCode: string;
  courseName: string;
  hours: number;
  weakTopics: string[];
  syllabusTopics: string[];
  projects: string[];
  outcomes: string[];
}): ChecklistTask[] {
  const { courseCode, courseName, hours, weakTopics, syllabusTopics, projects, outcomes } = params;
  const tasks: ChecklistTask[] = [];
  const totalMinutes = Math.max(60, hours * 60);

  // 1. User-specified weak topics always go first
  weakTopics.forEach((topic, i) => {
    tasks.push({
      id: `${courseCode}-weak-${i}`,
      category: "Weak Topic",
      label: `Triage weak area in ${courseCode}: review core rules and solve 2 drills on "${topic}"`,
      minutes: 45,
    });
  });

  // 2. Real syllabus topics from curriculum
  const topicLimit = hours >= 10 ? 5 : 3;
  syllabusTopics.slice(0, topicLimit).forEach((topic, i) => {
    tasks.push({
      id: `${courseCode}-topic-${i}`,
      category: "Syllabus Concept",
      label: `Active recall: summarize "${topic}" without notes, then verify edge cases`,
      minutes: 35,
    });
  });

  // 3. Real course projects/labs or outcomes if available
  projects.slice(0, 2).forEach((proj, i) => {
    tasks.push({
      id: `${courseCode}-proj-${i}`,
      category: "Lab / Outcome",
      label: `Trace worked example or code pattern from lab/assignment: ${proj}`,
      minutes: 40,
    });
  });

  outcomes.slice(0, 2).forEach((co, i) => {
    tasks.push({
      id: `${courseCode}-co-${i}`,
      category: "Problem Practice",
      label: `Verify exam outcome for ${courseCode}: ${co}`,
      minutes: 35,
    });
  });

  // Fallback only if custom course has no catalog syllabus metadata
  if (tasks.length === 0) {
    tasks.push(
      {
        id: `${courseCode}-fallback-1`,
        category: "Syllabus Concept",
        label: `Outline the core formulas and definitions from ${courseName} lectures`,
        minutes: Math.round(totalMinutes * 0.4),
      },
      {
        id: `${courseCode}-fallback-2`,
        category: "Problem Practice",
        label: `Re-solve 3 representative midterm/past questions for ${courseCode}`,
        minutes: Math.round(totalMinutes * 0.6),
      },
    );
  }

  // Rebalance minutes proportionally to match requested hours budget
  const rawSum = tasks.reduce((s, t) => s + t.minutes, 0) || 1;
  return tasks.map((t) => ({
    ...t,
    minutes: Math.max(20, Math.round((t.minutes / rawSum) * totalMinutes / 5) * 5),
  }));
}

function PanicRoom() {
  const { state, update, toggle } = useApp();
  const [curriculum, setCurriculum] = useState<CurriculumCoursePayload[]>(() =>
    IUBAT_CSE_B231_CURRICULUM.map((c) => ({
      code: c.code,
      name: c.name,
      credits: c.credits,
      semester: c.semester,
      description: c.description,
      topics: c.topics,
      projects: c.projects,
      co1: c.cos[0] ?? null,
      co2: c.cos[1] ?? null,
      co3: c.cos[2] ?? null,
      co4: c.cos[3] ?? null,
      co5: c.cos[4] ?? null,
    })),
  );

  useEffect(() => {
    if (!USE_MOCK_API) {
      api.courses
        .getCurriculum()
        .then((list) => {
          if (Array.isArray(list) && list.length > 0) setCurriculum(list);
        })
        .catch(() => {});
    }
  }, []);

  // Sort user's courses so incomplete / lower-rated courses appear first for exam triage
  const prioritizedCourses = useMemo(() => {
    return [...state.courses].sort((a, b) => {
      const aInc = a.status === "not_completed" ? 0 : 1;
      const bInc = b.status === "not_completed" ? 0 : 1;
      if (aInc !== bInc) return aInc - bInc;
      return (a.rating ?? 5) - (b.rating ?? 5);
    });
  }, [state.courses]);

  const saved = state.panicPlan;
  const [selectedCode, setSelectedCode] = useState<string>(
    () => saved?.course || prioritizedCourses[0]?.code || "",
  );
  const [hours, setHours] = useState<number>(saved?.hours ?? 8);
  const [weakTopicInput, setWeakTopicInput] = useState("");
  const [weakTopics, setWeakTopics] = useState<string[]>(saved?.topics ?? []);
  const [checklist, setChecklist] = useState<ChecklistTask[] | null>(null);

  useEffect(() => {
    if (!selectedCode && prioritizedCourses.length > 0) {
      setSelectedCode(prioritizedCourses[0]!.code);
    }
  }, [prioritizedCourses, selectedCode]);

  const selectedCourse = useMemo(
    () => prioritizedCourses.find((c) => c.code === selectedCode) ?? prioritizedCourses[0] ?? null,
    [prioritizedCourses, selectedCode],
  );

  const selectedMeta = useMemo(() => {
    if (!selectedCourse) return null;
    return (
      curriculum.find(
        (m) => m.code.trim().toUpperCase() === selectedCourse.code.trim().toUpperCase(),
      ) ?? null
    );
  }, [selectedCourse, curriculum]);

  const syllabusTopics = parseCurriculumItems(selectedMeta?.topics);
  const syllabusProjects = parseCurriculumItems(selectedMeta?.projects);
  const syllabusCOs = [
    selectedMeta?.co1,
    selectedMeta?.co2,
    selectedMeta?.co3,
    selectedMeta?.co4,
    selectedMeta?.co5,
  ].filter((x): x is string => Boolean(x && x.trim()));

  function addWeakTopic() {
    const t = weakTopicInput.trim();
    if (!t) return;
    if (weakTopics.includes(t)) {
      toast.info("Already listed as a weak topic.");
      return;
    }
    setWeakTopics((prev) => [...prev, t]);
    setWeakTopicInput("");
  }

  function handleGenerate() {
    if (!selectedCourse) {
      toast.error("Please select a course from your Academic Record first.");
      return;
    }
    const generated = buildSubjectRevisionPlan({
      courseCode: selectedCourse.code,
      courseName: selectedCourse.name,
      hours,
      weakTopics,
      syllabusTopics,
      projects: syllabusProjects,
      outcomes: syllabusCOs,
    });
    update({
      panicPlan: {
        course: selectedCourse.code,
        examAt: new Date().toISOString().slice(0, 10),
        hours,
        topics: weakTopics,
      },
    });
    setChecklist(generated);
    toast.success(`Revision plan built from ${selectedCourse.code} syllabus!`);
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="OWL Panic Room"
        subtitle="Turn remaining hours into a subject-specific revision checklist."
        icon={<AlarmClock className="size-8" />}
      />

      {prioritizedCourses.length === 0 ? (
        <EmptyState
          title="No courses in your Academic Record yet"
          message="OWL Panic Room builds revision checklists directly from your actual courses and their syllabus topics."
          action={
            <Button asChild className="btn-sparkle min-h-[48px] font-semibold">
              <Link to="/onboarding" hash="academics">Add My Courses First</Link>
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Step 1: Pick User's Actual Course & Weak Topics */}
            <Card className="flex flex-col justify-between">
              <CardHeader className="space-y-2">
                <span className="font-mono text-sm font-bold uppercase tracking-wider text-gold-muted">
                  Step 1
                </span>
                <CardTitle className="font-display text-2xl font-bold text-foreground">
                  Pick Your Course
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="pr-course" className="text-sm font-semibold text-foreground">
                    From your Academic Record ({prioritizedCourses.length})
                  </Label>
                  <Select
                    value={selectedCourse?.code ?? ""}
                    onValueChange={(v) => {
                      setSelectedCode(v);
                      setChecklist(null);
                    }}
                  >
                    <SelectTrigger id="pr-course" className="min-h-[48px] text-base font-medium">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="max-h-64">
                      {prioritizedCourses.map((c) => (
                        <SelectItem key={c.code} value={c.code}>
                          {c.code} — {c.name}
                          {c.status === "not_completed" ? " (Ongoing)" : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {selectedCourse && (
                  <div className="flex items-center gap-2.5 rounded-xl border border-border bg-background/70 p-3 text-sm">
                    <CourseSubjectIcon code={selectedCourse.code} name={selectedCourse.name} size="sm" />
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground truncate">{selectedCourse.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {syllabusTopics.length} syllabus topics loaded
                      </p>
                    </div>
                  </div>
                )}

                <div className="space-y-2 pt-1">
                  <Label htmlFor="pr-weak" className="text-sm font-semibold text-foreground">
                    Flag weak topics (optional)
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      id="pr-weak"
                      value={weakTopicInput}
                      onChange={(e) => setWeakTopicInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addWeakTopic();
                        }
                      }}
                      placeholder="e.g. Recursion, Normalization"
                      className="min-h-[42px]"
                    />
                    <Button type="button" variant="outline" onClick={addWeakTopic} className="min-h-[42px]">
                      <Plus className="size-4" />
                    </Button>
                  </div>
                  {weakTopics.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {weakTopics.map((wt) => (
                        <span
                          key={wt}
                          className="inline-flex items-center gap-1 rounded-full bg-red-500/12 px-2.5 py-0.5 text-xs font-semibold text-red-900"
                        >
                          {wt}
                          <button
                            type="button"
                            aria-label={`Remove ${wt}`}
                            onClick={() => setWeakTopics((prev) => prev.filter((x) => x !== wt))}
                          >
                            <Trash2 className="size-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Step 2: Set Time Budget */}
            <Card className="flex flex-col justify-between">
              <CardHeader className="space-y-2">
                <span className="font-mono text-sm font-bold uppercase tracking-wider text-gold-muted">
                  Step 2
                </span>
                <CardTitle className="font-display text-2xl font-bold text-foreground">
                  Set Study Time
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="flex items-baseline justify-between">
                  <span className="font-display text-5xl font-bold text-gold-muted">{hours}h</span>
                  <span className="text-base text-muted-foreground">Remaining hours</span>
                </div>
                <Slider
                  id="pr-hours"
                  className="py-2"
                  value={[hours]}
                  onValueChange={(v) => setHours(v[0] ?? hours)}
                  min={2}
                  max={24}
                  step={1}
                  aria-label="Available study hours"
                />
                {syllabusTopics.length > 0 && (
                  <div className="rounded-xl border border-border bg-background/70 p-3.5 space-y-1.5">
                    <p className="text-xs font-bold uppercase tracking-wider text-plum flex items-center gap-1.5">
                      <BookOpen className="size-3.5" /> Official Syllabus Scope
                    </p>
                    <p className="text-xs text-muted-foreground line-clamp-3">
                      {syllabusTopics.join(" · ")}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Step 3: Summon Subject-Specific Plan */}
            <Card className="flex flex-col justify-between border-gold-muted/50 bg-gold/10">
              <CardHeader className="space-y-2">
                <span className="font-mono text-sm font-bold uppercase tracking-wider text-gold-muted">
                  Step 3
                </span>
                <CardTitle className="font-display text-2xl font-bold text-foreground">
                  Summon Revision Plan
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-base text-foreground leading-relaxed">
                  Builds a sequenced exam rescue checklist using{" "}
                  <strong>{selectedCourse?.code}</strong>&apos;s real syllabus topics, outcomes, and your flagged weak areas.
                </p>
                <Button
                  type="button"
                  onClick={handleGenerate}
                  className="w-full min-h-[48px] text-base font-semibold btn-sparkle glow-magic"
                >
                  <Zap className="size-5 mr-2" /> Generate rescue plan
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Generated Syllabus-Driven Checklist */}
          {checklist && (
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
                    Revision Checklist for {selectedCourse?.code}: {selectedCourse?.name}
                  </h2>
                  <p className="text-base text-muted-foreground mt-0.5">
                    {checklist.filter((t) => state.panicDone[t.id]).length} of {checklist.length} revision tasks completed
                  </p>
                </div>
              </div>

              <Card className="p-6 sm:p-8">
                <ul className="divide-y divide-border/50">
                  {checklist.map((item) => {
                    const isDone = Boolean(state.panicDone[item.id]);
                    return (
                      <li key={item.id} className="py-4 first:pt-0 last:pb-0 flex items-start justify-between gap-4">
                        <div className="flex items-start gap-4 flex-1">
                          <Checkbox
                            id={`chk-panic-${item.id}`}
                            checked={isDone}
                            onCheckedChange={() => toggle("panicDone", item.id)}
                            className="size-6 mt-0.5"
                          />
                          <div className="space-y-1">
                            <span
                              className={cn(
                                "inline-block rounded-full px-2.5 py-0.5 text-xs font-bold",
                                item.category === "Weak Topic"
                                  ? "bg-red-500/15 text-red-900"
                                  : "bg-gold/25 text-foreground",
                              )}
                            >
                              {item.category} · {item.minutes} min
                            </span>
                            <label
                              htmlFor={`chk-panic-${item.id}`}
                              className={cn(
                                "block cursor-pointer text-base font-medium leading-snug text-foreground",
                                isDone && "line-through opacity-60",
                              )}
                            >
                              {item.label}
                            </label>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </Card>
            </section>
          )}
        </>
      )}
    </div>
  );
}
