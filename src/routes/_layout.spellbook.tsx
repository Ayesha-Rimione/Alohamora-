import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  ChevronRight,
  GraduationCap,
  Loader2,
  Plus,
  Star,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/PageHeader";
import { CourseSubjectIcon } from "@/components/icons/CourseSubjectIcon";
import { EmptyState } from "@/components/EmptyState";
import { Owl } from "@/components/Owl";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useApp } from "@/state/app-state";
import { api, USE_MOCK_API, type CurriculumCoursePayload } from "@/lib/api";
import { getGradeOptions, type CourseRecord } from "@/lib/cgpa";
import { DEMO_NOTES, DEMO_QUESTIONS } from "@/data/academic";
import { IUBAT_CSE_B231_CURRICULUM } from "@/data/iubat-curriculum";
import { parseCurriculumItems, ordinalSemester } from "@/components/onboarding/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_layout/spellbook")({
  head: () => ({
    meta: [
      { title: "Spellbook — Alohomora!" },
      {
        name: "description",
        content: "Your personalized course library synced with your Academic Record: syllabuses, outcomes and practice.",
      },
      { property: "og:title", content: "Spellbook — Alohomora!" },
      { property: "og:description", content: "Actual academic courses, syllabus outcomes, and practice." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Spellbook,
});

function CourseQuiz({ courseCode, courseName }: { courseCode: string; courseName: string }) {
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const keyword = courseName.toLowerCase();
  const matched = DEMO_QUESTIONS.filter((q) => {
    const target = q.course.toLowerCase();
    return (
      target.includes(courseCode.toLowerCase()) ||
      (keyword.includes("algorithm") && target.includes("algorithm")) ||
      (keyword.includes("database") && target.includes("database")) ||
      (keyword.includes("machine learning") && target.includes("machine learning")) ||
      (keyword.includes("statistic") && target.includes("statistic"))
    );
  });

  if (matched.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card p-6 text-center space-y-3">
        <p className="text-base font-semibold text-foreground">No preset quiz bank for {courseCode} yet</p>
        <p className="text-sm text-muted-foreground">
          Use <strong>Professor Who?</strong> to generate custom practice questions tailored to {courseName}.
        </p>
        <Button asChild variant="outline" size="sm" className="font-semibold">
          <Link to="/professor">Ask Professor Who? for a quiz</Link>
        </Button>
      </div>
    );
  }

  const q = matched[idx] ?? matched[0]!;

  function answer(i: number) {
    if (picked !== null) return;
    setPicked(i);
    if (i === q.answer) setScore((s) => s + 1);
  }

  function nextQuestion() {
    if (idx + 1 >= matched.length) {
      setFinished(true);
      return;
    }
    setIdx((i) => i + 1);
    setPicked(null);
  }

  if (finished) {
    return (
      <div className="flex flex-col items-center rounded-2xl border border-gold-muted/40 bg-gold/10 p-6 text-center">
        <Owl size={72} alt="" />
        <p className="mt-3 font-display text-xl font-bold text-foreground">
          {score} / {matched.length} correct
        </p>
        <Button
          variant="outline"
          size="sm"
          className="mt-4 min-h-[42px] text-sm"
          onClick={() => {
            setIdx(0);
            setScore(0);
            setPicked(null);
            setFinished(false);
          }}
        >
          Retake practice quiz
        </Button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>Question {idx + 1} of {matched.length}</span>
        <span className="font-semibold text-gold-muted">{q.course}</span>
      </div>
      <p className="font-medium text-base text-foreground">{q.question}</p>
      <div className="space-y-2">
        {q.options.map((opt, i) => {
          const isPicked = picked === i;
          const isRight = picked !== null && i === q.answer;
          return (
            <button
              key={opt}
              type="button"
              onClick={() => answer(i)}
              disabled={picked !== null}
              className={cn(
                "flex w-full items-center justify-between gap-2 rounded-xl border p-3 text-left text-sm font-medium transition-colors min-h-[44px]",
                isRight
                  ? "border-success bg-success/10 text-success"
                  : isPicked
                    ? "border-destructive bg-destructive/10 text-destructive"
                    : "border-border bg-background hover:border-gold-muted/60",
              )}
            >
              <span>{opt}</span>
              {isRight && <CheckCircle2 className="size-4 shrink-0 text-success" />}
              {isPicked && !isRight && <XCircle className="size-4 shrink-0 text-destructive" />}
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <div className="rounded-xl bg-muted/60 p-4 text-sm space-y-3">
          <p className="text-foreground">{q.explain}</p>
          <Button size="sm" onClick={nextQuestion} className="w-full min-h-[42px] text-sm font-semibold">
            Next question
          </Button>
        </div>
      )}
    </div>
  );
}

function Spellbook() {
  const { state, setCourses } = useApp();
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
  const [statusFilter, setStatusFilter] = useState<"all" | "completed" | "not_completed">("all");
  const [selectedCourse, setSelectedCourse] = useState<CourseRecord | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);

  // Add-from-curriculum form state (no duplicates allowed)
  const [selectedCatalogCode, setSelectedCatalogCode] = useState("");
  const [addStatus, setAddStatus] = useState<"completed" | "not_completed">("completed");
  const [addGrade, setAddGrade] = useState("A");
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    let active = true;
    if (!USE_MOCK_API) {
      api.courses
        .getCourses()
        .then((serverCourses) => {
          if (active && Array.isArray(serverCourses)) setCourses(serverCourses);
        })
        .catch(() => {});
      api.courses
        .getCurriculum()
        .then((list) => {
          if (active && Array.isArray(list) && list.length > 0) setCurriculum(list);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const curriculumByCode = useMemo(() => {
    const map = new Map<string, CurriculumCoursePayload>();
    for (const item of curriculum) {
      map.set(item.code.trim().toUpperCase(), item);
    }
    return map;
  }, [curriculum]);

  const recordedCodes = useMemo(
    () => new Set(state.courses.map((c) => c.code.trim().toUpperCase())),
    [state.courses],
  );

  const availableToAdd = useMemo(
    () => curriculum.filter((c) => !recordedCodes.has(c.code.trim().toUpperCase())),
    [curriculum, recordedCodes],
  );

  const filteredCourses = useMemo(() => {
    return state.courses.filter((c) => {
      const isNotCompleted = c.status === "not_completed";
      if (statusFilter === "completed" && isNotCompleted) return false;
      if (statusFilter === "not_completed" && !isNotCompleted) return false;
      return true;
    });
  }, [state.courses, statusFilter]);

  const completedCount = state.courses.filter((c) => c.status !== "not_completed").length;
  const incompleteCount = state.courses.filter((c) => c.status === "not_completed").length;
  const gradeOptions = useMemo(() => getGradeOptions(state.profile.gradeScale), [state.profile.gradeScale]);

  async function handleAddFromCurriculum(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCatalogCode) {
      toast.error("Choose a course from your curriculum first.");
      return;
    }
    if (recordedCodes.has(selectedCatalogCode.trim().toUpperCase())) {
      toast.error(`${selectedCatalogCode} is already in your academic record.`);
      return;
    }
    const meta = curriculumByCode.get(selectedCatalogCode.trim().toUpperCase());
    if (!meta) return;

    const payload: Omit<CourseRecord, "id"> = {
      code: meta.code,
      name: meta.name,
      credits: meta.credits,
      semester: ordinalSemester(meta.semester),
      status: addStatus,
      grade: addStatus === "completed" ? addGrade : "",
    };

    setAdding(true);
    try {
      const created = await api.courses.addCourse(payload);
      setCourses([created, ...state.courses]);
      setIsAddOpen(false);
      setSelectedCatalogCode("");
      toast.success(`Added ${created.code} to your Academic Record & Spellbook.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not add course.");
    } finally {
      setAdding(false);
    }
  }

  const selectedMeta = selectedCourse
    ? curriculumByCode.get(selectedCourse.code.trim().toUpperCase())
    : undefined;
  const selectedTopics = parseCurriculumItems(selectedMeta?.topics);
  const selectedProjects = parseCurriculumItems(selectedMeta?.projects);
  const selectedCOs = [
    selectedMeta?.co1,
    selectedMeta?.co2,
    selectedMeta?.co3,
    selectedMeta?.co4,
    selectedMeta?.co5,
  ].filter((x): x is string => Boolean(x && x.trim()));

  const relatedNotes = selectedCourse
    ? DEMO_NOTES.filter((n) =>
        selectedCourse.name.toLowerCase().includes("database")
          ? n.course.includes("325")
          : selectedCourse.name.toLowerCase().includes("algorithm")
            ? n.course.includes("331")
            : selectedCourse.name.toLowerCase().includes("machine learning")
              ? n.course.includes("338")
              : false,
      )
    : [];

  return (
    <div className="space-y-8">
      <PageHeader
        title="Spellbook"
        subtitle="Synced directly with your recorded courses, syllabuses, and outcomes."
        icon={<BookOpen className="size-8" />}
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <Button asChild variant="outline" className="min-h-[48px] font-semibold">
              <Link to="/onboarding" hash="academics">
                <GraduationCap className="size-4 mr-2" /> Open Academic Record
              </Link>
            </Button>
            <Button
              onClick={() => setIsAddOpen(true)}
              disabled={availableToAdd.length === 0}
              className="btn-sparkle min-h-[48px] px-5 text-base font-semibold"
            >
              <Plus className="size-5 mr-1.5" /> Add course
            </Button>
          </div>
        }
      />

      {state.courses.length === 0 ? (
        <EmptyState
          title="Your Spellbook is waiting for your courses"
          message="Spellbook reads directly from your Academic Record. Review and save your courses in the Academic Record portal (or add one here) to see syllabuses and outcomes."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Button asChild className="btn-sparkle min-h-[48px] font-semibold">
                <Link to="/onboarding" hash="academics">
                  Record My Semester Courses
                </Link>
              </Button>
              <Button variant="outline" onClick={() => setIsAddOpen(true)} className="min-h-[48px] font-semibold">
                Add Single Course
              </Button>
            </div>
          }
        />
      ) : (
        <>
          {/* Filter Tabs: All / Completed / Not Completed */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setStatusFilter("all")}
                className={cn(
                  "min-h-[40px] rounded-xl border px-4 py-1.5 text-sm font-semibold transition-colors",
                  statusFilter === "all"
                    ? "border-plum bg-plum text-gold"
                    : "border-border bg-card text-foreground hover:border-gold-muted",
                )}
              >
                All Courses ({state.courses.length})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter("completed")}
                className={cn(
                  "min-h-[40px] rounded-xl border px-4 py-1.5 text-sm font-semibold transition-colors",
                  statusFilter === "completed"
                    ? "border-emerald-700 bg-emerald-700 text-white"
                    : "border-border bg-card text-foreground hover:border-emerald-600/50",
                )}
              >
                Completed ({completedCount})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter("not_completed")}
                className={cn(
                  "min-h-[40px] rounded-xl border px-4 py-1.5 text-sm font-semibold transition-colors",
                  statusFilter === "not_completed"
                    ? "border-red-600 bg-red-600 text-white"
                    : "border-border bg-card text-foreground hover:border-red-500/50",
                )}
              >
                Not Completed / Ongoing ({incompleteCount})
              </button>
            </div>

            <span className="text-sm text-muted-foreground">
              Changes made here stay synced with Academic Record &amp; Accio Grades
            </span>
          </div>

          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {filteredCourses.map((course) => {
              const isIncomplete = course.status === "not_completed";
              return (
                <Card
                  key={course.id || course.code}
                  onClick={() => setSelectedCourse(course)}
                  className={cn(
                    "cursor-pointer transition-all hover:shadow-md flex flex-col justify-between",
                    isIncomplete
                      ? "border-red-500/55 bg-red-500/6 hover:border-red-600"
                      : "border-border hover:border-gold-muted/70",
                  )}
                >
                  <CardHeader className="space-y-2 pb-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <CourseSubjectIcon code={course.code} name={course.name} size="md" />
                        <span className="font-mono text-lg font-bold text-plum">
                          {course.code}
                        </span>
                      </div>
                      <span
                        className={cn(
                          "rounded-full px-3 py-1 text-xs font-bold",
                          isIncomplete
                            ? "bg-red-600/15 text-red-900"
                            : "bg-emerald-600/15 text-emerald-900",
                        )}
                      >
                        {isIncomplete ? "Not Completed" : `Completed · ${course.grade}`}
                      </span>
                    </div>
                    <CardTitle className="text-xl font-bold text-foreground leading-snug">
                      {course.name}
                    </CardTitle>
                  </CardHeader>

                  <CardContent className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
                      <span>{course.semester} · {course.credits} Credits</span>
                      {course.rating ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                          <Star className="size-3.5 fill-gold text-gold-muted" />
                          {course.rating}/5
                        </span>
                      ) : (
                        <span>Unrated</span>
                      )}
                    </div>
                  </CardContent>

                  <div className="p-6 pt-0 border-t border-border/40 mt-2 flex items-center justify-between text-sm font-semibold text-gold-muted">
                    <span>Open syllabus, outcomes &amp; practice</span>
                    <ChevronRight className="size-4" />
                  </div>
                </Card>
              );
            })}
          </div>
        </>
      )}

      {/* Course Detail Drawer */}
      <Sheet open={Boolean(selectedCourse)} onOpenChange={(open) => !open && setSelectedCourse(null)}>
        <SheetContent side="right" className="w-full sm:max-w-xl overflow-y-auto space-y-6 p-6 sm:p-8">
          {selectedCourse && (
            <>
              <SheetHeader className="text-left space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-gold/15 px-3 py-1 text-sm font-bold text-gold-muted">
                    {selectedCourse.semester}
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-3 py-1 text-sm font-bold",
                      selectedCourse.status === "not_completed"
                        ? "bg-red-600/15 text-red-900"
                        : "bg-emerald-600/15 text-emerald-900",
                    )}
                  >
                    {selectedCourse.status === "not_completed"
                      ? "Not Completed / Ongoing"
                      : `Completed · Grade ${selectedCourse.grade}`}
                  </span>
                </div>
                <div className="flex items-center gap-3 pt-1">
                  <CourseSubjectIcon code={selectedCourse.code} name={selectedCourse.name} size="md" />
                  <SheetTitle className="font-display text-2xl font-bold text-foreground">
                    {selectedCourse.code}: {selectedCourse.name}
                  </SheetTitle>
                </div>
                <SheetDescription className="text-base text-muted-foreground">
                  {selectedCourse.credits} Credits
                  {selectedCourse.rating ? ` · Personal rating: ${selectedCourse.rating}/5` : ""}
                </SheetDescription>
              </SheetHeader>

              <Tabs defaultValue="syllabus" className="w-full space-y-4">
                <TabsList className="grid grid-cols-3 min-h-[48px] p-1 bg-muted/60">
                  <TabsTrigger value="syllabus" className="text-base font-semibold min-h-[40px]">Syllabus</TabsTrigger>
                  <TabsTrigger value="notes" className="text-base font-semibold min-h-[40px]">Materials</TabsTrigger>
                  <TabsTrigger value="quiz" className="text-base font-semibold min-h-[40px]">Quiz</TabsTrigger>
                </TabsList>

                <TabsContent value="syllabus" className="space-y-4">
                  <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
                    <h4 className="font-bold text-base text-foreground">Course Overview</h4>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {selectedMeta?.description ||
                        "Official curriculum syllabus metadata is available for matched B231 CSE catalog courses."}
                    </p>
                  </div>

                  {selectedTopics.length > 0 && (
                    <div className="rounded-2xl border border-border bg-card p-5 space-y-2">
                      <h4 className="font-bold text-base text-foreground">Syllabus Topics</h4>
                      <ul className="list-disc pl-5 space-y-1 text-sm text-muted-foreground">
                        {selectedTopics.map((topic) => (
                          <li key={topic}>{topic}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {selectedCOs.length > 0 && (
                    <div className="rounded-2xl border border-border bg-card p-5 space-y-2">
                      <h4 className="font-bold text-base text-foreground">Course Outcomes</h4>
                      <ul className="list-disc pl-5 space-y-1.5 text-sm text-muted-foreground">
                        {selectedCOs.map((co) => (
                          <li key={co}>{co}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="notes" className="space-y-4">
                  {selectedProjects.length > 0 && (
                    <div className="rounded-2xl border border-border bg-card p-5 space-y-2">
                      <h4 className="font-bold text-base text-foreground">Recommended Projects &amp; Labs</h4>
                      <ul className="list-disc pl-5 space-y-1 text-sm text-muted-foreground">
                        {selectedProjects.map((p) => (
                          <li key={p}>{p}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {relatedNotes.length > 0 ? (
                    <div className="space-y-3">
                      {relatedNotes.map((note) => (
                        <div key={note.id} className="rounded-2xl border border-border bg-card p-4 space-y-1.5">
                          <h5 className="font-semibold text-base text-foreground">{note.title}</h5>
                          <p className="text-sm text-muted-foreground leading-relaxed">{note.excerpt}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
                      <p className="text-sm text-muted-foreground">
                        Need help reviewing {selectedCourse.code}? Upload lecture slides or ask Professor Who? directly.
                      </p>
                      <Button asChild variant="outline" size="sm" className="font-semibold">
                        <Link to="/professor">Open Professor Who?</Link>
                      </Button>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="quiz">
                  <CourseQuiz courseCode={selectedCourse.code} courseName={selectedCourse.name} />
                </TabsContent>
              </Tabs>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* Add Course From Curriculum Dialog */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="sm:max-w-md p-6">
          <form onSubmit={handleAddFromCurriculum} className="space-y-5">
            <DialogHeader>
              <DialogTitle className="font-display text-2xl font-bold text-foreground">
                Add Course to Record
              </DialogTitle>
              <DialogDescription className="text-sm text-muted-foreground">
                Choose a course from your curriculum catalog. Already-recorded courses are excluded to prevent duplicates.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="sb-course-pick">Curriculum Course</Label>
                <Select value={selectedCatalogCode} onValueChange={setSelectedCatalogCode}>
                  <SelectTrigger id="sb-course-pick" className="min-h-[46px]">
                    <SelectValue placeholder="Choose course…" />
                  </SelectTrigger>
                  <SelectContent className="max-h-64">
                    {availableToAdd.map((c) => (
                      <SelectItem key={c.code} value={c.code}>
                        {c.code} — {c.name} ({c.credits} cr)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="sb-status">Status</Label>
                <Select value={addStatus} onValueChange={(v) => setAddStatus(v as typeof addStatus)}>
                  <SelectTrigger id="sb-status" className="min-h-[46px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="not_completed">Not Completed / Ongoing</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {addStatus === "completed" && (
                <div className="space-y-2">
                  <Label htmlFor="sb-grade">Grade</Label>
                  <Select value={addGrade} onValueChange={setAddGrade}>
                    <SelectTrigger id="sb-grade" className="min-h-[46px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {gradeOptions.map((g) => (
                        <SelectItem key={g.letter} value={g.letter}>
                          {g.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>

            <DialogFooter>
              <Button type="submit" disabled={adding || !selectedCatalogCode} className="w-full min-h-[46px] font-bold">
                {adding && <Loader2 className="size-4 mr-2 animate-spin" />}
                Save to Academic Record
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
