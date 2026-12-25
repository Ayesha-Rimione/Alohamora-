import { createFileRoute, redirect, useNavigate, useRouterState } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
  Save,
} from "lucide-react";
import { toast } from "sonner";

import { api, USE_MOCK_API } from "@/lib/api";
import type {
  CurriculumCoursePayload,
  EvidenceType,
  HogwartsHouse,
  UniversityInfo,
} from "@/lib/api/types";
import { applyHouseTheme, isHogwartsHouse } from "@/config/houses";
import { LogoLockup } from "@/components/Brand";
import { Button } from "@/components/ui/button";
import { StepMeetOwl } from "@/components/onboarding/StepMeetOwl";
import { StepAboutYou } from "@/components/onboarding/StepAboutYou";
import { StepAcademicRecord } from "@/components/onboarding/StepAcademicRecord";
import { StepYourSkills } from "@/components/onboarding/StepYourSkills";
import {
  StepChooseDestination,
  StepRevealMap,
} from "@/components/onboarding/StepDestinationAndReveal";
import {
  ONBOARDING_STEPS,
  type EvidenceDraftItem,
  type SelectedSkillState,
} from "@/components/onboarding/types";
import { CAREERS, type CareerDef } from "@/data/skills";
import { DEFAULT_GRADE_SCALE, type CourseRecord } from "@/lib/cgpa";
import { LEVEL_TO_STATUS } from "@/lib/coverage";
import { cn } from "@/lib/utils";
import { useApp, type SkillEntry } from "@/state/app-state";

export const Route = createFileRoute("/onboarding")({
  beforeLoad: async () => {
    if (!USE_MOCK_API) {
      const user = await api.auth.getCurrentUser();
      if (!user) {
        throw redirect({
          to: "/login",
          search: { redirect: "/onboarding" },
        });
      }
      return { user };
    }
    return {};
  },
  head: () => ({
    meta: [
      { title: "Onboarding — Alohomora!" },
      {
        name: "description",
        content:
          "Set up your Alohomora! profile, academic record, skills, and career destination.",
      },
      { property: "og:title", content: "Onboarding — Alohomora!" },
      { property: "og:description", content: "Personalized student onboarding." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Onboarding,
});

function toAppSkillMap(assessed: Record<string, SelectedSkillState>): Record<string, SkillEntry> {
  const result: Record<string, SkillEntry> = {};
  for (const [id, s] of Object.entries(assessed)) {
    result[id] = {
      level: s.level,
      status: LEVEL_TO_STATUS[s.level] ?? "developing",
      confidence: s.confidence,
      evidence: s.evidences[0]?.url || s.evidences[0]?.title || "",
    };
  }
  return result;
}

export function resolveOnboardingStepTarget(hash?: string, searchStr?: string): number | null {
  const rawHash = (hash ?? "").replace(/^#/, "").trim().toLowerCase();
  const rawParam = searchStr ? new URLSearchParams(searchStr).get("step")?.trim().toLowerCase() ?? "" : "";
  const token = rawHash || rawParam;
  if (!token) return null;
  if (token === "about" || token === "1") return 1;
  if (token === "academics" || token === "records" || token === "2") return 2;
  if (token === "skills" || token === "3") return 3;
  if (token === "destination" || token === "career" || token === "4") return 4;
  if (token === "reveal" || token === "map" || token === "5") return 5;
  return null;
}

export function Onboarding() {
  const { state, update, setProfile, setCourses } = useApp();
  const navigate = useNavigate();
  const locationHash = useRouterState({ select: (r) => r.location.hash });
  const locationSearch = useRouterState({ select: (r) => r.location.searchStr });
  const requestedStep = resolveOnboardingStepTarget(locationHash, locationSearch);

  const [step, setStep] = useState<number>(() => requestedStep ?? 0);
  const [initialLoading, setInitialLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [stepSaving, setStepSaving] = useState(false);
  const [savingLater, setSavingLater] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [error, setError] = useState("");

  // Authenticated identity (read-only)
  const [accountEmail, setAccountEmail] = useState("");
  const [name, setName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [university, setUniversity] = useState("");

  // Step 2: About You
  const [house, setHouse] = useState<HogwartsHouse | null>(null);
  const [degree, setDegree] = useState("");
  const [phone, setPhone] = useState("");
  const [academicYear, setAcademicYear] = useState("");
  const [semester, setSemester] = useState("");
  const [weeklyHours, setWeeklyHours] = useState(8);
  const [links, setLinks] = useState("");

  // Reference catalogs loaded from backend
  const [universities, setUniversities] = useState<UniversityInfo[]>([]);
  const [gradeScale, setGradeScale] = useState<Record<string, number>>(DEFAULT_GRADE_SCALE);
  const [curriculum, setCurriculum] = useState<CurriculumCoursePayload[]>([]);
  const [curriculumLoading, setCurriculumLoading] = useState(true);
  const [curriculumError, setCurriculumError] = useState<string | null>(null);
  const [roles, setRoles] = useState<CareerDef[]>(CAREERS);

  // Step 3: Academic Record
  const [courses, setLocalCourses] = useState<CourseRecord[]>([]);

  // Step 4: Skills & Proof
  const [assessed, setAssessed] = useState<Record<string, SelectedSkillState>>({});

  // Step 5: Destination
  const [role, setRole] = useState("");

  const loadCurriculum = useCallback(async () => {
    setCurriculumLoading(true);
    setCurriculumError(null);
    try {
      const items = await api.courses.getCurriculum();
      setCurriculum(Array.isArray(items) ? items : []);
    } catch (err) {
      setCurriculumError(
        err instanceof Error ? err.message : "Failed to load curriculum catalog from server.",
      );
    } finally {
      setCurriculumLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      setInitialLoading(true);
      setLoadError(null);
      try {
        const [user, uniList, roleList, saved] = await Promise.all([
          api.auth.getCurrentUser(),
          api.user.getUniversities().catch(() => [] as UniversityInfo[]),
          api.roles.getRoles().catch(() => CAREERS),
          USE_MOCK_API ? Promise.resolve(null) : api.onboarding.getState().catch(() => null),
        ]);

        if (!active) return;

        if (uniList.length > 0) setUniversities(uniList);
        if (roleList.length > 0) setRoles(roleList);

        if (user) {
          setName(user.name || "");
          setStudentId(user.studentId || "");
          setAccountEmail(user.email || "");
          setUniversity(user.university || "");
          if (isHogwartsHouse(user.house)) {
            setHouse(user.house);
            applyHouseTheme(user.house);
          }
        }

        if (saved) {
          if (saved.profile?.name) setName(saved.profile.name);
          if (saved.profile?.studentId) setStudentId(saved.profile.studentId);
          if (saved.profile?.email) setAccountEmail(saved.profile.email);
          if (saved.profile?.university) setUniversity(saved.profile.university);
          if (isHogwartsHouse(saved.profile?.house)) {
            setHouse(saved.profile.house);
            applyHouseTheme(saved.profile.house);
          }
          if (saved.profile?.degree) setDegree(saved.profile.degree);
          if (saved.profile?.phone) setPhone(saved.profile.phone);
          if (saved.profile?.academicYear) setAcademicYear(saved.profile.academicYear);
          if (saved.profile?.semester) setSemester(saved.profile.semester);
          if (saved.profile?.weeklyHours) setWeeklyHours(saved.profile.weeklyHours);
          if (saved.profile?.targetRole) setRole(saved.profile.targetRole);
          if (saved.profile?.links) setLinks(saved.profile.links);
          if (saved.profile?.gradeScale) setGradeScale(saved.profile.gradeScale);

          if (Array.isArray(saved.courses)) {
            setLocalCourses(saved.courses);
            setCourses(saved.courses);
          }

          if (saved.skills && Object.keys(saved.skills).length > 0) {
            const hydrated: Record<string, SelectedSkillState> = {};
            for (const [skillId, sk] of Object.entries(saved.skills)) {
              const clampedLevel = Math.max(1, Math.min(4, sk.level || 1));
              const evList: EvidenceDraftItem[] = (sk.evidences ?? []).map((ev) => ({
                id: ev.id,
                skillId: ev.skillId || skillId,
                type: ev.type ?? "project",
                title: ev.title ?? "",
                url: ev.url ?? "",
                notes: ev.notes ?? "",
                verified: Boolean(ev.verified),
                submittedAt: ev.submittedAt,
              }));
              hydrated[skillId] = {
                level: clampedLevel,
                confidence: sk.confidence || clampedLevel,
                evidences: evList,
              };
            }
            setAssessed(hydrated);
            update({ skills: toAppSkillMap(hydrated) });
          }

          if (saved.onboarded) {
            update({ onboarded: true });
          }

          if (
            requestedStep === null &&
            typeof saved.currentStep === "number" &&
            saved.currentStep >= 0 &&
            saved.currentStep < ONBOARDING_STEPS.length
          ) {
            setStep(saved.currentStep);
          }
        }
      } catch (err) {
        if (!active) return;
        setLoadError(err instanceof Error ? err.message : "Could not load onboarding data.");
      } finally {
        if (active) setInitialLoading(false);
      }
    }

    bootstrap();
    loadCurriculum();

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (requestedStep !== null) {
      setStep(requestedStep);
    }
  }, [requestedStep]);

  // Keep active university grading scale synced when student switches university in Step 2
  useEffect(() => {
    if (!university || universities.length === 0) return;
    const matched = universities.find(
      (u) => u.name === university || university.toLowerCase().includes(u.shortName.toLowerCase()),
    );
    if (matched?.gradingScale) {
      setGradeScale(matched.gradingScale);
    }
  }, [university, universities]);

  function syncStoreFromLocal() {
    setProfile({
      name: name.trim() || "Student",
      studentId: studentId.trim(),
      university: university.trim(),
      house,
      degree: degree.trim(),
      ...(phone.trim() ? { phone: phone.trim() } : {}),
      academicYear,
      semester,
      weeklyHours,
      targetRole: role,
      links: links.trim(),
      gradeScale,
    });
    setCourses(courses);
    update({ skills: toAppSkillMap(assessed) });
  }

  async function persistOnboardingMeta(nextStep: number, finish: boolean) {
    if (USE_MOCK_API) {
      syncStoreFromLocal();
      if (finish) update({ onboarded: true });
      return;
    }

    const updated = await api.onboarding.saveState({
      step: nextStep,
      ...(house ? { house } : {}),
      ...(name.trim() ? { name: name.trim() } : {}),
      ...(university.trim() ? { university: university.trim() } : {}),
      degree: degree.trim(),
      phone: phone.trim(),
      academicYear,
      semester,
      weeklyHours,
      targetRole: role,
      links: links.trim(),
      finish,
    });

    if (updated && "profile" in updated) {
      const serverProfile = (updated as { profile?: { gradeScale?: Record<string, number> } }).profile;
      if (serverProfile?.gradeScale) {
        setGradeScale(serverProfile.gradeScale);
      }
    }

    syncStoreFromLocal();
    if (finish) update({ onboarded: true });
  }

  // Real-time persistence for Step 3: Courses
  async function handleSaveCourse(payload: Omit<CourseRecord, "id">, existingId?: string) {
    const saved = existingId
      ? await api.courses.updateCourse(existingId, payload)
      : await api.courses.addCourse(payload);

    setLocalCourses((prev) => {
      const next = prev.filter(
        (c) => c.id !== saved.id && c.code.toUpperCase() !== saved.code.toUpperCase(),
      );
      const updatedList = [...next, saved];
      setCourses(updatedList);
      return updatedList;
    });
  }

  async function handleDeleteCourse(course: CourseRecord) {
    await api.courses.deleteCourse(course.id);
    setLocalCourses((prev) => {
      const updatedList = prev.filter((c) => c.id !== course.id);
      setCourses(updatedList);
      return updatedList;
    });
  }

  // Real-time persistence for Step 4: Skills & Evidence
  async function handleSaveSkill(skillId: string, level: number) {
    const status = LEVEL_TO_STATUS[level] ?? "developing";
    await api.skills.updateSkill(skillId, {
      level,
      status,
      confidence: level,
    });
    setAssessed((prev) => {
      const current = prev[skillId];
      const next: Record<string, SelectedSkillState> = {
        ...prev,
        [skillId]: {
          level,
          confidence: level,
          evidences: current?.evidences ?? [],
        },
      };
      update({ skills: toAppSkillMap(next) });
      return next;
    });
  }

  async function handleDeleteSkill(skillId: string) {
    await api.skills.deleteSkill(skillId);
    setAssessed((prev) => {
      const next = { ...prev };
      delete next[skillId];
      update({ skills: toAppSkillMap(next) });
      return next;
    });
  }

  async function handleAddEvidence(
    skillId: string,
    payload: { type: EvidenceType; title?: string; url?: string; notes?: string },
  ): Promise<EvidenceDraftItem> {
    const created = await api.skills.addEvidence(skillId, payload);
    const item: EvidenceDraftItem = {
      id: created.id,
      skillId: created.skillId,
      type: created.type ?? payload.type,
      title: created.title ?? payload.title ?? "",
      url: created.url ?? "",
      notes: created.notes ?? payload.notes ?? "",
      verified: Boolean(created.verified),
      submittedAt: created.submittedAt,
    };

    setAssessed((prev) => {
      const existing = prev[skillId] ?? { level: 2, confidence: 2, evidences: [] };
      const next: Record<string, SelectedSkillState> = {
        ...prev,
        [skillId]: {
          ...existing,
          evidences: [item, ...existing.evidences],
        },
      };
      update({ skills: toAppSkillMap(next) });
      return next;
    });
    return item;
  }

  async function handleDeleteEvidence(skillId: string, evidenceId: string) {
    await api.skills.deleteEvidence(evidenceId);
    setAssessed((prev) => {
      const existing = prev[skillId];
      if (!existing) return prev;
      const next: Record<string, SelectedSkillState> = {
        ...prev,
        [skillId]: {
          ...existing,
          evidences: existing.evidences.filter((e) => e.id !== evidenceId),
        },
      };
      update({ skills: toAppSkillMap(next) });
      return next;
    });
  }

  function validateStep(targetStep: number): string | null {
    if (targetStep === 1) {
      if (!house) return "Please select your Hogwarts House to set your academy theme.";
      if (!university.trim()) return "Please select your university.";
      if (!degree.trim()) return "Please enter your department or degree program.";
      if (!semester) return "Please select your current semester before continuing.";
      if (links.trim() && !/^https?:\/\/.+/i.test(links.trim())) {
        return "Portfolio / GitHub link must start with http:// or https:// (or leave it blank).";
      }
    }
    if (targetStep === 4 && !role) {
      return "Please select a career destination before revealing your map.";
    }
    return null;
  }

  async function goToStep(targetStep: number) {
    setError("");
    if (targetStep > step) {
      const validationError = validateStep(step);
      if (validationError) {
        setError(validationError);
        return;
      }
    }

    setStepSaving(true);
    try {
      await persistOnboardingMeta(targetStep, false);
      setStep(targetStep);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not save your progress. Please try again.";
      setError(msg);
      toast.error(msg);
    } finally {
      setStepSaving(false);
    }
  }

  async function handleSaveAndContinueLater() {
    setError("");
    if (links.trim() && !/^https?:\/\/.+/i.test(links.trim())) {
      setError("Portfolio / GitHub link must start with http:// or https:// before saving.");
      return;
    }

    setSavingLater(true);
    try {
      await persistOnboardingMeta(step, false);
      toast.success("Progress saved to your account. Return any time.");
      navigate({ to: "/dashboard" });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not save draft progress to the server.";
      setError(msg);
      toast.error(msg);
    } finally {
      setSavingLater(false);
    }
  }

  async function handleFinish(destination: "/map" | "/dashboard") {
    setError("");
    setFinishing(true);
    try {
      await persistOnboardingMeta(ONBOARDING_STEPS.length - 1, true);
      toast.success("Onboarding complete! Welcome to Alohomora!.");
      navigate({ to: destination });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to complete onboarding. Please try again.";
      setError(msg);
      toast.error(msg);
    } finally {
      setFinishing(false);
    }
  }

  return (
    <div className="min-h-screen bg-transparent">
      <div className="mx-auto flex min-h-screen w-full max-w-[1400px] flex-col px-4 py-6 sm:px-6 lg:px-10">
        {/* Consistent Spacious Top Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gold/25 bg-plum/95 px-5 py-3.5 text-cream shadow-magic">
          <div className="flex items-center gap-4">
            <LogoLockup size={34} wordmarkClassName="text-lg text-cream" />
            {name && (
              <span className="hidden md:inline-flex items-center rounded-full border border-gold/25 bg-plum-deep/60 px-3 py-1 text-sm text-cream/90">
                {name} · {studentId}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              disabled={savingLater || initialLoading}
              onClick={handleSaveAndContinueLater}
              className="min-h-[44px] border-gold/40 bg-transparent text-gold hover:bg-gold/15 hover:text-gold font-semibold"
            >
              {savingLater ? (
                <Loader2 className="size-4 mr-2 animate-spin" />
              ) : (
                <Save className="size-4 mr-2" />
              )}
              Save & Continue Later
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => navigate({ to: "/dashboard" })}
              className="min-h-[44px] text-cream/85 hover:bg-lavender/15 hover:text-cream"
            >
              Exit
            </Button>
          </div>
        </header>

        {/* 6-Step Progress Indicator */}
        <nav aria-label="Onboarding Steps" className="mt-6">
          <div className="rounded-2xl border border-gold/20 bg-plum/90 p-3 sm:p-4 text-cream">
            <div className="flex items-center justify-between sm:hidden mb-2 px-1 text-sm font-semibold">
              <span className="text-gold">
                Step {step + 1} of {ONBOARDING_STEPS.length}: {ONBOARDING_STEPS[step]?.title}
              </span>
              <span className="text-cream/70">
                {Math.round(((step + 1) / ONBOARDING_STEPS.length) * 100)}%
              </span>
            </div>
            <ol className="grid grid-cols-6 gap-2 sm:gap-3">
              {ONBOARDING_STEPS.map((item, idx) => {
                const isDone = idx < step;
                const isCurrent = idx === step;
                const canJump = state.onboarded || idx <= step;
                return (
                  <li key={item.title}>
                    <button
                      type="button"
                      disabled={!canJump || stepSaving}
                      onClick={() => canJump && idx !== step && goToStep(idx)}
                      className={cn(
                        "w-full rounded-xl p-2 sm:p-3 text-left transition-all flex items-center gap-2.5",
                        isCurrent
                          ? "bg-gold text-plum-deep font-bold shadow-sm"
                          : isDone
                            ? "bg-plum-deep/70 text-cream hover:bg-plum-deep"
                            : "bg-plum-deep/30 text-cream/55 cursor-default",
                      )}
                    >
                      <span
                        className={cn(
                          "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                          isCurrent
                            ? "bg-plum text-gold"
                            : isDone
                              ? "bg-gold/25 text-gold"
                              : "bg-cream/10 text-cream/60",
                        )}
                      >
                        {isDone ? <Check className="size-4" /> : idx + 1}
                      </span>
                      <span className="hidden sm:block truncate text-sm font-semibold">
                        {item.title}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        </nav>

        {/* Main Content Surface */}
        <main className="mt-6 flex flex-1 flex-col rounded-3xl border border-gold-muted/25 bg-card p-6 sm:p-8 lg:p-10 text-foreground shadow-magic">
          {initialLoading ? (
            <div className="flex flex-1 flex-col items-center justify-center py-20 text-center">
              <Loader2 className="size-10 animate-spin text-gold-muted" />
              <p className="mt-4 text-lg font-semibold text-foreground">
                Loading your onboarding workspace…
              </p>
              <p className="mt-1 text-base text-muted-foreground">
                Fetching your saved profile, curriculum catalog, and skill records.
              </p>
            </div>
          ) : loadError ? (
            <div className="flex flex-1 flex-col items-center justify-center py-16 text-center space-y-4">
              <AlertCircle className="size-10 text-destructive" />
              <h1 className="font-display text-2xl font-bold text-foreground">
                Could not load your onboarding state
              </h1>
              <p className="max-w-md text-base text-muted-foreground">{loadError}</p>
              <Button type="button" onClick={() => window.location.reload()} className="min-h-[48px]">
                Reload Onboarding
              </Button>
            </div>
          ) : (
            <>
              <div className="flex-1 animate-in fade-in-50 duration-200">
                {step === 0 && (
                  <StepMeetOwl
                    studentName={name}
                    university={university}
                    hasExistingProgress={Boolean(
                      degree || semester || courses.length > 0 || Object.keys(assessed).length > 0,
                    )}
                    savedCoursesCount={courses.length}
                    savedSkillsCount={Object.keys(assessed).length}
                    onStart={() => goToStep(1)}
                  />
                )}

                {step === 1 && (
                  <StepAboutYou
                    name={name}
                    studentId={studentId}
                    accountEmail={accountEmail}
                    house={house}
                    university={university}
                    universities={universities}
                    degree={degree}
                    phone={phone}
                    academicYear={academicYear}
                    semester={semester}
                    weeklyHours={weeklyHours}
                    links={links}
                    onChangeHouse={(h) => {
                      setHouse(h);
                      applyHouseTheme(h);
                      setError("");
                    }}
                    onChangeUniversity={setUniversity}
                    onChangeDegree={setDegree}
                    onChangePhone={setPhone}
                    onChangeAcademicYear={setAcademicYear}
                    onChangeSemester={setSemester}
                    onChangeWeeklyHours={setWeeklyHours}
                    onChangeLinks={setLinks}
                  />
                )}

                {step === 2 && (
                  <StepAcademicRecord
                    curriculum={curriculum}
                    curriculumLoading={curriculumLoading}
                    curriculumError={curriculumError}
                    currentSemesterLabel={semester}
                    universityName={university}
                    gradeScale={gradeScale}
                    courses={courses}
                    onSaveCourse={handleSaveCourse}
                    onDeleteCourse={handleDeleteCourse}
                    onRetryCurriculum={loadCurriculum}
                  />
                )}

                {step === 3 && (
                  <StepYourSkills
                    assessed={assessed}
                    onSaveSkill={handleSaveSkill}
                    onDeleteSkill={handleDeleteSkill}
                    onAddEvidence={handleAddEvidence}
                    onDeleteEvidence={handleDeleteEvidence}
                  />
                )}

                {step === 4 && (
                  <StepChooseDestination
                    roles={roles}
                    selectedRole={role}
                    assessed={assessed}
                    onSelectRole={(id) => {
                      setRole(id);
                      setError("");
                    }}
                  />
                )}

                {step === 5 && (
                  <StepRevealMap
                    name={name}
                    studentId={studentId}
                    university={university}
                    degree={degree}
                    semester={semester}
                    weeklyHours={weeklyHours}
                    selectedRole={role}
                    roles={roles}
                    courses={courses}
                    gradeScale={gradeScale}
                    assessed={assessed}
                    finishing={finishing}
                    onFinish={handleFinish}
                  />
                )}
              </div>

              {error && (
                <div
                  role="alert"
                  className="mt-6 flex items-center gap-2.5 rounded-2xl border border-destructive/40 bg-destructive/10 px-4 py-3.5 text-base font-medium text-destructive"
                >
                  <AlertCircle className="size-5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Bottom Step Navigation */}
              <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
                {step > 0 ? (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={stepSaving || finishing}
                    onClick={() => goToStep(step - 1)}
                    className="min-h-[48px] px-5 text-base font-semibold"
                  >
                    <ArrowLeft className="size-4 mr-2" />
                    Back
                  </Button>
                ) : (
                  <div />
                )}

                {step > 0 && step < ONBOARDING_STEPS.length - 1 && (
                  <Button
                    type="button"
                    disabled={stepSaving}
                    onClick={() => goToStep(step + 1)}
                    className="btn-sparkle min-h-[48px] px-6 text-base font-bold"
                  >
                    {stepSaving && <Loader2 className="size-4 mr-2 animate-spin" />}
                    Save & Continue
                    <ArrowRight className="size-4 ml-2" />
                  </Button>
                )}
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default Onboarding;
