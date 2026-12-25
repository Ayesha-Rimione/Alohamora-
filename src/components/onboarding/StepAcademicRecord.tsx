import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleDashed,
  GraduationCap,
  Loader2,
  Search,
  Star,
  Trash2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { CourseSubjectIcon } from "@/components/icons/CourseSubjectIcon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { CurriculumCoursePayload } from "@/lib/api/types";
import { calculateCGPA, getGradeOptions, type CourseRecord } from "@/lib/cgpa";
import { cn } from "@/lib/utils";
import { ordinalSemester, parseCurriculumItems } from "./types";

interface StepAcademicRecordProps {
  curriculum: CurriculumCoursePayload[];
  curriculumLoading: boolean;
  curriculumError: string | null;
  currentSemesterLabel: string;
  universityName: string;
  gradeScale?: Record<string, number>;
  courses: CourseRecord[];
  onSaveCourse: (payload: Omit<CourseRecord, "id">, existingId?: string) => Promise<void>;
  onDeleteCourse: (course: CourseRecord) => Promise<void>;
  onRetryCurriculum: () => void;
}

interface CourseDraftState {
  statusChoice: "completed" | "not_completed" | null;
  gradeChoice: string;
  ratingChoice: number | null;
  dirty: boolean;
}

export function StepAcademicRecord({
  curriculum,
  curriculumLoading,
  curriculumError,
  currentSemesterLabel,
  universityName,
  gradeScale,
  courses,
  onSaveCourse,
  onDeleteCourse,
  onRetryCurriculum,
}: StepAcademicRecordProps) {
  const availableSemesters = useMemo(() => {
    const set = new Set<number>();
    for (const c of curriculum) set.add(c.semester);
    return Array.from(set).sort((a, b) => a - b);
  }, [curriculum]);

  const semesterCounts = useMemo(() => {
    const counts = new Map<number, number>();
    for (const c of curriculum) {
      counts.set(c.semester, (counts.get(c.semester) ?? 0) + 1);
    }
    return counts;
  }, [curriculum]);

  // Default to student's current semester (or Semester 1 if out of catalog range)
  const [selectedSem, setSelectedSem] = useState<number>(() => {
    const match = currentSemesterLabel.match(/(\d+)/);
    if (match && match[1]) {
      const n = parseInt(match[1], 10);
      if (n >= 1 && n <= 11) return n;
    }
    return 1;
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [activeCode, setActiveCode] = useState<string>("");
  const [showSyllabusDetails, setShowSyllabusDetails] = useState(false);
  const [showAllSavedDrawer, setShowAllSavedDrawer] = useState(false);

  // Per-course draft memory so moving between courses never drops entered selections
  const [draftsByCode, setDraftsByCode] = useState<Record<string, CourseDraftState>>({});
  const [courseFormError, setCourseFormError] = useState<string>("");
  const [savingCourse, setSavingCourse] = useState(false);
  const [deletingCourseId, setDeletingCourseId] = useState<string | null>(null);

  const gradeOptions = useMemo(() => getGradeOptions(gradeScale), [gradeScale]);
  const cgpaSummary = useMemo(() => calculateCGPA(courses, gradeScale), [courses, gradeScale]);

  const savedByCode = useMemo(() => {
    const map = new Map<string, CourseRecord>();
    for (const c of courses) {
      map.set(c.code.trim().toUpperCase(), c);
    }
    return map;
  }, [courses]);

  const completedCoursesCount = useMemo(
    () => courses.filter((c) => c.status !== "not_completed").length,
    [courses],
  );
  const notCompletedCoursesCount = useMemo(
    () => courses.filter((c) => c.status === "not_completed").length,
    [courses],
  );

  const selectedSemesterNumber = useMemo(() => {
    const m = currentSemesterLabel.match(/(\d+)/);
    return m && m[1] ? parseInt(m[1], 10) : null;
  }, [currentSemesterLabel]);

  // Complete list for the selected semester (filtered by search only if typed)
  const semesterCourses = useMemo(() => {
    const semList = curriculum.filter((c) => c.semester === selectedSem);
    if (!searchQuery.trim()) return semList;
    const q = searchQuery.trim().toLowerCase();
    return curriculum.filter(
      (c) => c.code.toLowerCase().includes(q) || c.name.toLowerCase().includes(q),
    );
  }, [curriculum, selectedSem, searchQuery]);

  // Ensure activeCode points to a valid visible course when semester/filter updates
  useEffect(() => {
    if (semesterCourses.length === 0) return;
    if (!semesterCourses.some((c) => c.code === activeCode)) {
      setActiveCode(semesterCourses[0]!.code);
      setCourseFormError("");
    }
  }, [semesterCourses, activeCode]);

  const activeCourse = useMemo(() => {
    if (semesterCourses.length === 0) return null;
    return semesterCourses.find((c) => c.code === activeCode) ?? semesterCourses[0] ?? null;
  }, [semesterCourses, activeCode]);

  const activeIndex = useMemo(() => {
    if (!activeCourse) return -1;
    return semesterCourses.findIndex((c) => c.code === activeCourse.code);
  }, [semesterCourses, activeCourse]);

  // Resolve current draft or saved state for any course code
  function getCourseEffectiveState(code: string): CourseDraftState {
    const upper = code.trim().toUpperCase();
    const draft = draftsByCode[upper];
    if (draft) return draft;
    const saved = savedByCode.get(upper);
    if (saved) {
      return {
        statusChoice: saved.status === "not_completed" ? "not_completed" : "completed",
        gradeChoice: saved.status === "not_completed" ? "" : saved.grade || "",
        ratingChoice: saved.rating ?? null,
        dirty: false,
      };
    }
    return { statusChoice: null, gradeChoice: "", ratingChoice: null, dirty: false };
  }

  function updateDraft(code: string, patch: Partial<CourseDraftState>) {
    const upper = code.trim().toUpperCase();
    setDraftsByCode((prev) => {
      const current = prev[upper] ?? getCourseEffectiveState(code);
      return {
        ...prev,
        [upper]: { ...current, ...patch, dirty: true },
      };
    });
    setCourseFormError("");
  }

  function selectCourse(course: CurriculumCoursePayload) {
    setActiveCode(course.code);
    setCourseFormError("");
  }

  function handleEditSavedRecord(record: CourseRecord) {
    const match = curriculum.find(
      (item) => item.code.trim().toUpperCase() === record.code.trim().toUpperCase(),
    );
    if (!match) {
      toast.info(`${record.code} is not in the loaded curriculum catalog.`);
      return;
    }
    setSearchQuery("");
    setSelectedSem(match.semester);
    setActiveCode(match.code);
    setCourseFormError("");
    setShowAllSavedDrawer(false);
  }

  async function submitActiveCourse(advanceNext: boolean) {
    if (!activeCourse) return;
    setCourseFormError("");
    const current = getCourseEffectiveState(activeCourse.code);

    if (!current.statusChoice) {
      setCourseFormError("Please explicitly choose Completed or Not Completed before saving.");
      return;
    }
    if (current.statusChoice === "completed" && !current.gradeChoice) {
      setCourseFormError("Please select your letter grade for this completed course.");
      return;
    }

    const upper = activeCourse.code.trim().toUpperCase();
    const existing = savedByCode.get(upper);
    const payload: Omit<CourseRecord, "id"> = {
      code: activeCourse.code,
      name: activeCourse.name,
      credits: activeCourse.credits,
      semester: ordinalSemester(activeCourse.semester),
      status: current.statusChoice,
      grade: current.statusChoice === "completed" ? current.gradeChoice : "",
      ...(current.ratingChoice !== null ? { rating: current.ratingChoice } : {}),
    };

    setSavingCourse(true);
    try {
      await onSaveCourse(payload, existing?.id);
      setDraftsByCode((prev) => {
        const next = { ...prev };
        delete next[upper];
        return next;
      });

      toast.success(
        current.statusChoice === "completed"
          ? `Saved ${activeCourse.code} · Completed (${current.gradeChoice}).`
          : `Saved ${activeCourse.code} · Not Completed.`,
      );

      if (advanceNext && activeIndex >= 0 && activeIndex < semesterCourses.length - 1) {
        selectCourse(semesterCourses[activeIndex + 1]!);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not save this course.";
      setCourseFormError(msg);
      toast.error(msg);
    } finally {
      setSavingCourse(false);
    }
  }

  async function handleRemoveRecord(record: CourseRecord) {
    setDeletingCourseId(record.id);
    try {
      await onDeleteCourse(record);
      const upper = record.code.trim().toUpperCase();
      setDraftsByCode((prev) => {
        const next = { ...prev };
        delete next[upper];
        return next;
      });
      toast.info(`Removed ${record.code} from your academic record.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not remove course.");
    } finally {
      setDeletingCourseId(null);
    }
  }

  const activeState = activeCourse
    ? getCourseEffectiveState(activeCourse.code)
    : { statusChoice: null, gradeChoice: "", ratingChoice: null, dirty: false };
  const activeExisting = activeCourse ? savedByCode.get(activeCourse.code.trim().toUpperCase()) : undefined;
  const activeTopics = parseCurriculumItems(activeCourse?.topics);
  const activeProjects = parseCurriculumItems(activeCourse?.projects);
  const activeCOs = [
    activeCourse?.co1,
    activeCourse?.co2,
    activeCourse?.co3,
    activeCourse?.co4,
    activeCourse?.co5,
  ].filter((x): x is string => Boolean(x && x.trim()));

  const semesterReviewedCount = useMemo(() => {
    return semesterCourses.filter((c) => {
      const upper = c.code.trim().toUpperCase();
      return savedByCode.has(upper) || Boolean(draftsByCode[upper]?.statusChoice);
    }).length;
  }, [semesterCourses, savedByCode, draftsByCode]);

  return (
    <div className="space-y-6">
      {/* Header + Overall Academic Stats Strip */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Academic Record
          </h1>
          <p className="mt-1.5 text-base text-muted-foreground">
            Choose a semester on the left, review every course in order, and mark each course as Completed or Not Completed.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="rounded-xl border border-gold-muted/40 bg-card px-3.5 py-2 text-sm">
            <span className="text-muted-foreground mr-1.5">CGPA:</span>
            <strong className="font-display text-base text-foreground">
              {cgpaSummary.totalCredits > 0 ? cgpaSummary.cgpa.toFixed(2) : "—"}
            </strong>
          </div>
          <div className="rounded-xl border border-border bg-card px-3.5 py-2 text-sm">
            <span className="text-muted-foreground mr-1.5">Credits:</span>
            <strong className="text-foreground">{cgpaSummary.totalCredits}</strong>
          </div>
          <div className="rounded-xl border border-emerald-600/35 bg-emerald-500/10 px-3.5 py-2 text-sm text-emerald-900 font-semibold">
            {completedCoursesCount} Completed
          </div>
          <div className="rounded-xl border border-red-600/35 bg-red-500/10 px-3.5 py-2 text-sm text-red-900 font-semibold">
            {notCompletedCoursesCount} Not Completed
          </div>
        </div>
      </div>

      {selectedSemesterNumber !== null && selectedSemesterNumber > 11 && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm sm:text-base text-foreground">
          <AlertCircle className="size-5 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <strong>12th Semester notice:</strong> The official IUBAT B231 CSE curriculum spans{" "}
            <strong>Semesters 1 through 11</strong>. Select any semester below to review all courses for that term.
          </div>
        </div>
      )}

      {/* Semester Selector + Search Controls */}
      <div className="rounded-2xl border border-border bg-background/85 p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <Label htmlFor="semester-select" className="text-sm font-bold text-foreground shrink-0">
              Select Semester:
            </Label>
            <Select
              value={String(selectedSem)}
              onValueChange={(v) => {
                setSearchQuery("");
                setSelectedSem(Number(v));
              }}
            >
              <SelectTrigger id="semester-select" className="min-h-[44px] w-[220px] bg-card font-semibold">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {availableSemesters.map((sem) => (
                  <SelectItem key={sem} value={String(sem)}>
                    {ordinalSemester(sem)} ({semesterCounts.get(sem) ?? 0} courses)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Quick search course code or title..."
              aria-label="Search curriculum courses"
              className="pl-10 min-h-[44px] bg-card text-sm sm:text-base"
            />
          </div>
        </div>

        {/* Compact Semester Quick Pills */}
        <div className="flex flex-wrap gap-1.5">
          {availableSemesters.map((sem) => {
            const active = selectedSem === sem && !searchQuery.trim();
            return (
              <button
                key={sem}
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedSem(sem);
                }}
                className={cn(
                  "min-h-[36px] rounded-lg border px-3 py-1 text-xs sm:text-sm font-semibold transition-colors",
                  active
                    ? "border-plum bg-plum text-gold"
                    : "border-border bg-card text-foreground hover:border-gold-muted",
                )}
              >
                Sem {sem} ({semesterCounts.get(sem) ?? 0})
              </button>
            );
          })}
        </div>
      </div>

      {/* Curriculum Loading / Error / Empty States */}
      {curriculumLoading ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-background/60 p-12 text-center">
          <Loader2 className="size-8 animate-spin text-gold-muted" />
          <p className="mt-3 text-base font-medium text-foreground">Loading official curriculum catalog…</p>
        </div>
      ) : curriculumError ? (
        <div className="rounded-2xl border border-destructive/40 bg-destructive/10 p-6 space-y-3">
          <div className="flex items-center gap-2 font-semibold text-destructive text-base">
            <AlertCircle className="size-5" />
            <span>Could not load curriculum catalog</span>
          </div>
          <p className="text-base text-foreground">{curriculumError}</p>
          <Button type="button" variant="outline" onClick={onRetryCurriculum} className="min-h-[44px]">
            Retry Loading Curriculum
          </Button>
        </div>
      ) : semesterCourses.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-background/60 p-8 text-center space-y-3">
          <p className="text-lg font-semibold text-foreground">No matching courses found</p>
          <p className="text-base text-muted-foreground">
            {searchQuery.trim()
              ? `No curriculum course matched "${searchQuery}".`
              : "No courses found for this semester."}
          </p>
          {searchQuery.trim() && (
            <Button type="button" variant="outline" onClick={() => setSearchQuery("")} className="min-h-[44px]">
              Clear Search
            </Button>
          )}
        </div>
      ) : (
        /* TWO-COLUMN PORTAL: Dedicated Left Sidebar (Full Semester List) + Main Academic Form */
        <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)] items-start">
          {/* LEFT-HAND SIDEBAR: COMPLETE SEMESTER COURSE LIST */}
          <aside
            aria-label="Semester course list"
            className="rounded-3xl border border-border bg-background/90 p-4 space-y-3 lg:sticky lg:top-6"
          >
            <div className="flex items-center justify-between border-b border-border pb-3 px-1">
              <div>
                <h2 className="font-display text-lg font-bold text-foreground">
                  {searchQuery.trim() ? "Search Results" : `${ordinalSemester(selectedSem)} Courses`}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {semesterReviewedCount} of {semesterCourses.length} reviewed
                </p>
              </div>
              <span className="rounded-full bg-gold/20 px-2.5 py-0.5 text-xs font-bold text-foreground">
                {semesterCourses.length} total
              </span>
            </div>

            <div className="space-y-2 max-h-[620px] overflow-y-auto pr-1">
              {semesterCourses.map((course) => {
                const upper = course.code.trim().toUpperCase();
                const saved = savedByCode.get(upper);
                const draft = draftsByCode[upper];
                const effectiveStatus = draft?.statusChoice ?? (saved ? (saved.status === "not_completed" ? "not_completed" : "completed") : null);
                const effectiveGrade = draft ? draft.gradeChoice : saved?.grade ?? "";
                const isSelected = activeCourse?.code === course.code;
                const isUnsavedDraft = Boolean(draft?.dirty);

                return (
                  <button
                    key={course.code}
                    type="button"
                    onClick={() => selectCourse(course)}
                    aria-current={isSelected ? "true" : undefined}
                    className={cn(
                      "w-full rounded-2xl border-2 p-3 text-left transition-all flex items-start gap-3",
                      effectiveStatus === "not_completed"
                        ? isSelected
                          ? "border-red-600 bg-red-600/15 ring-2 ring-red-500/30 shadow-sm"
                          : "border-red-500/60 bg-red-500/10 hover:bg-red-500/15"
                        : effectiveStatus === "completed"
                          ? isSelected
                            ? "border-emerald-700 bg-emerald-500/12 ring-2 ring-emerald-600/25 shadow-sm"
                            : "border-emerald-600/40 bg-emerald-500/8 hover:border-emerald-600/70"
                          : isSelected
                            ? "border-plum bg-gold/15 ring-2 ring-plum/25 shadow-sm"
                            : "border-border bg-card hover:border-gold-muted",
                    )}
                  >
                    <CourseSubjectIcon code={course.code} name={course.name} size="sm" className="mt-0.5" />

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={cn(
                            "font-mono text-sm font-extrabold",
                            effectiveStatus === "not_completed"
                              ? "text-red-800"
                              : effectiveStatus === "completed"
                                ? "text-emerald-900"
                                : "text-plum",
                          )}
                        >
                          {course.code}
                        </span>
                        <span className="text-xs text-muted-foreground shrink-0">
                          {course.credits} cr
                        </span>
                      </div>

                      <p
                        className={cn(
                          "text-sm font-semibold leading-snug line-clamp-2",
                          effectiveStatus === "not_completed" ? "text-red-950" : "text-foreground",
                        )}
                      >
                        {course.name}
                      </p>

                      {/* Clear Status Indicator */}
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        {effectiveStatus === "completed" ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600/15 px-2 py-0.5 text-[11px] font-bold text-emerald-900">
                            <CheckCircle2 className="size-3" />
                            Completed{effectiveGrade ? ` · ${effectiveGrade}` : ""}
                          </span>
                        ) : effectiveStatus === "not_completed" ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-600/20 px-2 py-0.5 text-[11px] font-bold text-red-900">
                            <XCircle className="size-3" />
                            Not Completed
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                            <CircleDashed className="size-3" />
                            Not reviewed
                          </span>
                        )}

                        {isUnsavedDraft && (
                          <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-900">
                            Unsaved
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* MAIN WORKSPACE: SELECTED COURSE ACADEMIC EVALUATION FORM */}
          <div className="space-y-5 min-w-0">
            {activeCourse && (
              <div className="rounded-3xl border-2 border-gold-muted/35 bg-card p-6 sm:p-8 shadow-sm space-y-6">
                {/* Course Header */}
                <div className="space-y-3 border-b border-border pb-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5">
                      <CourseSubjectIcon code={activeCourse.code} name={activeCourse.name} size="lg" />
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-xl bg-plum px-3 py-1 font-mono text-base sm:text-lg font-extrabold tracking-wide text-gold">
                            {activeCourse.code}
                          </span>
                          <span className="rounded-full border border-border bg-background px-3 py-0.5 text-sm font-semibold text-foreground">
                            {ordinalSemester(activeCourse.semester)}
                          </span>
                          <span
                            className={cn(
                              "rounded-full px-3 py-0.5 text-sm font-semibold",
                              activeCourse.credits === 0
                                ? "bg-amber-500/15 text-amber-900 border border-amber-500/30"
                                : "bg-gold/20 text-foreground border border-gold-muted/30",
                            )}
                          >
                            {activeCourse.credits} Credit{activeCourse.credits === 1 ? "" : "s"}
                            {activeCourse.credits === 0 ? " (Non-CGPA)" : ""}
                          </span>
                        </div>
                        <h2 className="font-display text-2xl sm:text-3xl font-bold leading-snug text-foreground">
                          {activeCourse.name}
                        </h2>
                      </div>
                    </div>

                    {activeExisting && (
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold",
                          activeExisting.status === "not_completed"
                            ? "bg-red-600/15 text-red-900 border border-red-600/30"
                            : "bg-emerald-600/15 text-emerald-900 border border-emerald-600/30",
                        )}
                      >
                        {activeExisting.status === "not_completed" ? (
                          <>
                            <XCircle className="size-4" /> Saved · Not Completed
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="size-4" /> Saved · Grade {activeExisting.grade}
                          </>
                        )}
                      </span>
                    )}
                  </div>

                  <p className="text-base leading-relaxed text-muted-foreground">
                    {activeCourse.description || "No course description is listed in the official curriculum sheet."}
                  </p>

                  {(activeTopics.length > 0 || activeProjects.length > 0 || activeCOs.length > 0) && (
                    <div>
                      <button
                        type="button"
                        onClick={() => setShowSyllabusDetails((s) => !s)}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-plum hover:underline"
                      >
                        <BookOpen className="size-4" />
                        {showSyllabusDetails ? "Hide syllabus topics & outcomes" : "View syllabus topics & outcomes"}
                        {showSyllabusDetails ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
                      </button>

                      {showSyllabusDetails && (
                        <div className="mt-3 grid gap-4 sm:grid-cols-2 rounded-2xl border border-border bg-background/70 p-4 text-sm">
                          {activeTopics.length > 0 && (
                            <div>
                              <p className="font-bold text-foreground mb-1.5">Key Topics</p>
                              <ul className="list-disc pl-4 space-y-1 text-muted-foreground">
                                {activeTopics.map((t) => (
                                  <li key={t}>{t}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {activeProjects.length > 0 && (
                            <div>
                              <p className="font-bold text-foreground mb-1.5">Projects / Labs</p>
                              <ul className="list-disc pl-4 space-y-1 text-muted-foreground">
                                {activeProjects.map((p) => (
                                  <li key={p}>{p}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {activeCOs.length > 0 && (
                            <div className="sm:col-span-2">
                              <p className="font-bold text-foreground mb-1.5">Course Outcomes</p>
                              <ul className="list-disc pl-4 space-y-1 text-muted-foreground">
                                {activeCOs.map((co) => (
                                  <li key={co}>{co}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Explicit Completion Radio Buttons */}
                <div className="space-y-6">
                  <div className="space-y-2.5">
                    <Label className="text-base font-bold text-foreground">
                      1. Course Completion Status <span className="text-destructive">*</span>
                    </Label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          updateDraft(activeCourse.code, { statusChoice: "completed" })
                        }
                        className={cn(
                          "flex items-center justify-center gap-2.5 min-h-[54px] rounded-2xl border-2 px-4 py-3 text-base font-bold transition-all",
                          activeState.statusChoice === "completed"
                            ? "border-emerald-700 bg-emerald-700 text-white shadow-sm"
                            : "border-border bg-background text-foreground hover:border-emerald-600/60",
                        )}
                      >
                        <CheckCircle2 className="size-5" />
                        Completed
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          updateDraft(activeCourse.code, {
                            statusChoice: "not_completed",
                            gradeChoice: "",
                          })
                        }
                        className={cn(
                          "flex items-center justify-center gap-2.5 min-h-[54px] rounded-2xl border-2 px-4 py-3 text-base font-bold transition-all",
                          activeState.statusChoice === "not_completed"
                            ? "border-red-700 bg-red-600 text-white shadow-sm"
                            : "border-border bg-background text-foreground hover:border-red-500/60 hover:text-red-800",
                        )}
                      >
                        <XCircle className="size-5" />
                        Not Completed
                      </button>
                    </div>
                  </div>

                  {/* Grade & Personal Understanding */}
                  <div className="grid gap-6 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="course-grade-select" className="text-base font-bold text-foreground">
                        2. Academic Grade{" "}
                        {activeState.statusChoice === "completed" && <span className="text-destructive">*</span>}
                      </Label>
                      {activeState.statusChoice === "completed" ? (
                        <Select
                          value={activeState.gradeChoice}
                          onValueChange={(v) => updateDraft(activeCourse.code, { gradeChoice: v })}
                        >
                          <SelectTrigger
                            id="course-grade-select"
                            className="min-h-[48px] w-full bg-background text-base font-semibold text-foreground"
                          >
                            <SelectValue placeholder="Choose letter grade" />
                          </SelectTrigger>
                          <SelectContent>
                            {gradeOptions.map((g) => (
                              <SelectItem key={g.letter} value={g.letter} className="text-base">
                                {g.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <div className="min-h-[48px] rounded-xl border border-dashed border-border bg-background/50 px-3.5 flex items-center text-sm text-muted-foreground">
                          {activeState.statusChoice === "not_completed"
                            ? "No grade needed — marked as Not Completed."
                            : "Select Completed first to enter a letter grade."}
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <Label className="text-base font-bold text-foreground">
                          3. Personal Understanding <span className="font-normal text-muted-foreground">(Optional)</span>
                        </Label>
                        {activeState.ratingChoice !== null && (
                          <button
                            type="button"
                            onClick={() => updateDraft(activeCourse.code, { ratingChoice: null })}
                            className="text-sm font-medium text-muted-foreground hover:text-foreground underline"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                      <div className="min-h-[48px] flex items-center justify-between rounded-xl border border-border bg-background px-3.5">
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => updateDraft(activeCourse.code, { ratingChoice: star })}
                              aria-label={`Rate personal understanding ${star} out of 5`}
                              className="p-1.5 rounded-lg hover:bg-gold/15 transition-colors"
                            >
                              <Star
                                className={cn(
                                  "size-5",
                                  (activeState.ratingChoice ?? 0) >= star
                                    ? "fill-gold text-gold-muted"
                                    : "text-muted-foreground/40",
                                )}
                              />
                            </button>
                          ))}
                        </div>
                        <span className="text-sm font-medium text-muted-foreground">
                          {activeState.ratingChoice ? `${activeState.ratingChoice} / 5` : "Unrated"}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Personal confidence for Professor Who? — excluded from CGPA.
                      </p>
                    </div>
                  </div>

                  {courseFormError && (
                    <div className="flex items-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
                      <AlertCircle className="size-4 shrink-0" />
                      <span>{courseFormError}</span>
                    </div>
                  )}

                  {/* Save + Prev/Next Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <Button
                        type="button"
                        disabled={savingCourse}
                        onClick={() => submitActiveCourse(activeIndex < semesterCourses.length - 1)}
                        className="btn-sparkle min-h-[48px] px-5 text-base font-bold"
                      >
                        {savingCourse && <Loader2 className="size-4 mr-2 animate-spin" />}
                        {activeExisting
                          ? activeIndex < semesterCourses.length - 1
                            ? "Update & Next Course"
                            : `Update ${activeCourse.code}`
                          : activeIndex < semesterCourses.length - 1
                            ? "Save & Next Course"
                            : `Save ${activeCourse.code}`}
                      </Button>

                      {activeIndex < semesterCourses.length - 1 && (
                        <Button
                          type="button"
                          variant="outline"
                          disabled={savingCourse}
                          onClick={() => submitActiveCourse(false)}
                          className="min-h-[48px] px-4 text-sm font-semibold"
                        >
                          Save Course
                        </Button>
                      )}

                      {activeExisting && (
                        <Button
                          type="button"
                          variant="ghost"
                          disabled={deletingCourseId === activeExisting.id}
                          onClick={() => handleRemoveRecord(activeExisting)}
                          className="min-h-[48px] text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="size-4 mr-1.5" />
                          Clear Record
                        </Button>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        disabled={activeIndex <= 0}
                        onClick={() => {
                          if (activeIndex > 0) selectCourse(semesterCourses[activeIndex - 1]!);
                        }}
                        className="min-h-[44px] px-3.5 text-sm font-semibold"
                      >
                        <ChevronLeft className="size-4 mr-1" />
                        Previous
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={activeIndex < 0 || activeIndex >= semesterCourses.length - 1}
                        onClick={() => {
                          if (activeIndex >= 0 && activeIndex < semesterCourses.length - 1) {
                            selectCourse(semesterCourses[activeIndex + 1]!);
                          }
                        }}
                        className="min-h-[44px] px-3.5 text-sm font-semibold"
                      >
                        Next
                        <ChevronRight className="size-4 ml-1" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Collapsible All Saved Academic Records Summary */}
            <div className="rounded-2xl border border-border bg-background/80 overflow-hidden">
              <button
                type="button"
                onClick={() => setShowAllSavedDrawer((v) => !v)}
                className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left hover:bg-card/80 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <GraduationCap className="size-5 text-gold-muted" />
                  <div>
                    <p className="font-display text-base font-bold text-foreground">
                      Saved Academic Records ({courses.length})
                    </p>
                    <p className="text-xs sm:text-sm text-muted-foreground">
                      {universityName ? universityName.split("—")[0]?.trim() : "UGC grading scale"} ·{" "}
                      Zero-credit courses and personal ratings never affect CGPA
                    </p>
                  </div>
                </div>
                {showAllSavedDrawer ? (
                  <ChevronUp className="size-5 text-muted-foreground" />
                ) : (
                  <ChevronDown className="size-5 text-muted-foreground" />
                )}
              </button>

              {showAllSavedDrawer && (
                <div className="border-t border-border p-4 sm:p-5">
                  {courses.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      No courses saved yet. Select any course from the left sidebar and save it above.
                    </p>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {courses.map((c) => {
                        const isNotCompleted = c.status === "not_completed";
                        const isDeleting = deletingCourseId === c.id;
                        return (
                          <div
                            key={c.id || c.code}
                            className={cn(
                              "flex items-center justify-between gap-3 rounded-xl border p-3.5",
                              isNotCompleted
                                ? "border-red-500/45 bg-red-500/8"
                                : "border-border bg-card",
                            )}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <CourseSubjectIcon code={c.code} name={c.name} size="sm" />
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-xs font-extrabold text-plum">
                                    {c.code}
                                  </span>
                                  <span className="text-xs text-muted-foreground">
                                    {c.semester} · {c.credits} cr
                                  </span>
                                </div>
                                <p className="truncate text-sm font-semibold text-foreground">
                                  {c.name}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <span
                                className={cn(
                                  "rounded-full px-2.5 py-0.5 text-xs font-bold",
                                  isNotCompleted
                                    ? "bg-red-600/15 text-red-900"
                                    : "bg-emerald-600/15 text-emerald-900",
                                )}
                              >
                                {isNotCompleted ? "Not Completed" : c.grade}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleEditSavedRecord(c)}
                                className="text-xs font-semibold text-plum hover:underline px-1.5 py-1"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => handleRemoveRecord(c)}
                                aria-label={`Remove ${c.code}`}
                                className="text-destructive hover:bg-destructive/10 p-1 rounded"
                              >
                                {isDeleting ? (
                                  <Loader2 className="size-3.5 animate-spin" />
                                ) : (
                                  <Trash2 className="size-3.5" />
                                )}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
