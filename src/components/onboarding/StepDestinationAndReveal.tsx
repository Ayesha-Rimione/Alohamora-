import {
  AlertCircle,
  BookOpen,
  Check,
  CheckCircle2,
  Compass,
  GraduationCap,
  Loader2,
  Map as MapIcon,
  Sparkles,
} from "lucide-react";
import { Owl } from "@/components/Owl";
import { SkillIcon } from "@/components/icons/SkillIcon";
import { Button } from "@/components/ui/button";
import { CAREERS, getCareer, getSkill, type CareerDef } from "@/data/skills";
import { calculateCGPA, type CourseRecord } from "@/lib/cgpa";
import { computeSkillCoverage } from "@/lib/coverage";
import { cn } from "@/lib/utils";
import type { SelectedSkillState } from "./types";

interface StepChooseDestinationProps {
  roles: CareerDef[];
  selectedRole: string;
  assessed: Record<string, SelectedSkillState>;
  onSelectRole: (roleId: string) => void;
}

export function StepChooseDestination({
  roles,
  selectedRole,
  assessed,
  onSelectRole,
}: StepChooseDestinationProps) {
  const roleList = roles.length > 0 ? roles : CAREERS;

  return (
    <div className="space-y-8">
      <div className="border-b border-border pb-5">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          Choose Destination
        </h1>
        <p className="mt-1.5 text-base text-muted-foreground max-w-3xl">
          Picking a career destination sets the target skill checklist for your Marauder Map, prioritizes your weekly Potion Lab plan, and gives Professor Who? clear context for project and interview advice. You can change this later anytime.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {roleList.map((career) => {
          const isSelected = selectedRole === career.id;
          const requiredIds = career.required ?? [];
          const matchedCount = requiredIds.filter((id) => Boolean(assessed[id])).length;

          return (
            <button
              key={career.id}
              type="button"
              onClick={() => onSelectRole(career.id)}
              className={cn(
                "flex flex-col justify-between rounded-3xl border-2 p-6 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isSelected
                  ? "border-plum bg-gold/20 shadow-magic"
                  : "border-border bg-background/80 hover:border-gold-muted hover:bg-card",
              )}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={cn(
                        "flex size-10 items-center justify-center rounded-xl",
                        isSelected ? "bg-plum text-gold" : "bg-gold/20 text-plum",
                      )}
                    >
                      <Compass className="size-5" />
                    </div>
                    <h2 className="font-display text-lg font-bold text-foreground">
                      {career.title}
                    </h2>
                  </div>
                  {isSelected && (
                    <span className="inline-flex size-7 items-center justify-center rounded-full bg-plum text-gold">
                      <Check className="size-4" />
                    </span>
                  )}
                </div>

                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                  {career.blurb}
                </p>
              </div>

              <div className="mt-5 space-y-3 border-t border-border/70 pt-4">
                <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  <span>Required Skills ({requiredIds.length})</span>
                  {Object.keys(assessed).length > 0 && (
                    <span className="text-foreground">
                      {matchedCount} added by you
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {requiredIds.map((reqSkillId) => {
                    const def = getSkill(reqSkillId);
                    const has = Boolean(assessed[reqSkillId]);
                    return (
                      <span
                        key={reqSkillId}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold",
                          has
                            ? "bg-emerald-500/15 text-emerald-900 border border-emerald-700/25"
                            : "bg-card border border-border text-muted-foreground",
                        )}
                      >
                        <SkillIcon skillId={reqSkillId} size="xs" />
                        {def?.name || reqSkillId}
                      </span>
                    );
                  })}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface StepRevealMapProps {
  name: string;
  studentId: string;
  university: string;
  degree: string;
  semester: string;
  weeklyHours: number;
  selectedRole: string;
  roles: CareerDef[];
  courses: CourseRecord[];
  gradeScale?: Record<string, number>;
  assessed: Record<string, SelectedSkillState>;
  finishing: boolean;
  onFinish: (destination: "/map" | "/dashboard") => void;
}

export function StepRevealMap({
  name,
  studentId,
  university,
  degree,
  semester,
  weeklyHours,
  selectedRole,
  roles,
  courses,
  gradeScale,
  assessed,
  finishing,
  onFinish,
}: StepRevealMapProps) {
  const cgpa = calculateCGPA(courses, gradeScale);
  const completedCount = courses.filter((c) => c.status !== "not_completed").length;
  const pendingCount = courses.filter((c) => c.status === "not_completed").length;
  const ratedCount = courses.filter((c) => typeof c.rating === "number").length;

  const skillEntries = Object.entries(assessed);
  const evidenceSkillCount = skillEntries.filter(([, s]) => s.evidences.length > 0).length;
  const selfOnlySkillCount = skillEntries.length - evidenceSkillCount;

  const careerDef = selectedRole
    ? roles.find((r) => r.id === selectedRole) ?? getCareer(selectedRole)
    : null;

  const hasEnoughForCoverage = Boolean(careerDef && skillEntries.length > 0);
  const coverage = hasEnoughForCoverage && careerDef
    ? computeSkillCoverage(
        careerDef.required,
        Object.fromEntries(
          skillEntries.map(([id, s]) => [
            id,
            {
              level: s.level,
              hasEvidence: s.evidences.length > 0,
              evidence: s.evidences[0]?.url || s.evidences[0]?.title || "",
              confidence: s.confidence,
            },
          ]),
        ),
      )
    : null;

  const readinessItems = [
    {
      label: "Student & Program Profile",
      ready: Boolean(degree.trim() && semester),
      detail: degree && semester ? `${degree} · ${semester} (${weeklyHours} hrs/wk)` : "Missing degree or semester",
    },
    {
      label: "Academic Course Record",
      ready: courses.length > 0,
      detail:
        courses.length > 0
          ? `${courses.length} course${courses.length === 1 ? "" : "s"} recorded (${completedCount} completed, ${cgpa.totalCredits} credits)`
          : "No courses recorded yet — can be added anytime in Grades or Onboarding",
    },
    {
      label: "Personal Skill Assessment",
      ready: skillEntries.length > 0,
      detail:
        skillEntries.length > 0
          ? `${skillEntries.length} skill${skillEntries.length === 1 ? "" : "s"} (${evidenceSkillCount} with proof, ${selfOnlySkillCount} self-reported)`
          : "No skills added yet — Marauder Map needs at least your current skills",
    },
    {
      label: "Career Destination",
      ready: Boolean(careerDef),
      detail: careerDef ? careerDef.title : "No target role selected",
    },
  ];

  const missingCount = readinessItems.filter((item) => !item.ready).length;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Review & Reveal Your Map
          </h1>
          <p className="mt-1.5 text-base text-muted-foreground">
            Here is an honest summary of the real academic and skill data saved to your account.
          </p>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-border bg-background/80 px-4 py-2.5">
          <Owl size={44} animate={false} alt="" />
          <div className="text-sm">
            <p className="font-bold text-foreground">{name || "Student"}</p>
            <p className="text-muted-foreground font-mono text-xs">{studentId} · {university.split("—")[0]?.trim()}</p>
          </div>
        </div>
      </div>

      {/* Summary Cards Grid */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-border bg-background/80 p-5 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            <GraduationCap className="size-4 text-gold-muted" />
            <span>Calculated CGPA</span>
          </div>
          <p className="font-display text-3xl font-bold text-foreground">
            {cgpa.totalCredits > 0 ? cgpa.cgpa.toFixed(2) : "—"}
          </p>
          <p className="text-sm text-muted-foreground">
            {cgpa.totalCredits > 0
              ? `${cgpa.totalCredits} earned credit hours`
              : "No completed credit courses yet"}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-background/80 p-5 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            <BookOpen className="size-4 text-gold-muted" />
            <span>Academic Record</span>
          </div>
          <p className="font-display text-3xl font-bold text-foreground">
            {courses.length}
          </p>
          <p className="text-sm text-muted-foreground">
            {completedCount} completed · {pendingCount} pending · {ratedCount} rated
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-background/80 p-5 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            <Sparkles className="size-4 text-gold-muted" />
            <span>Skills Recorded</span>
          </div>
          <p className="font-display text-3xl font-bold text-foreground">
            {skillEntries.length}
          </p>
          <p className="text-sm text-muted-foreground">
            {evidenceSkillCount} evidence-backed · {selfOnlySkillCount} self-only
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-background/80 p-5 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            <Compass className="size-4 text-gold-muted" />
            <span>Destination</span>
          </div>
          <p className="font-display text-xl font-bold text-foreground leading-snug pt-1">
            {careerDef ? careerDef.title : "Not selected"}
          </p>
          <p className="text-sm text-muted-foreground">
            {weeklyHours} hrs/week study plan
          </p>
        </div>
      </div>

      {/* Checklist + Preparation / Coverage Panel */}
      <div className="grid gap-6 lg:grid-cols-2 items-start">
        <div className="rounded-3xl border border-border bg-background/80 p-6 space-y-4">
          <h2 className="font-display text-xl font-bold text-foreground">
            Collected vs. Missing Information
          </h2>
          <ul className="space-y-3">
            {readinessItems.map((item) => (
              <li
                key={item.label}
                className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4"
              >
                {item.ready ? (
                  <CheckCircle2 className="size-5 text-emerald-700 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="size-5 text-amber-700 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-base text-foreground">{item.label}</span>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-xs font-bold",
                        item.ready ? "bg-emerald-500/15 text-emerald-900" : "bg-amber-500/15 text-amber-900",
                      )}
                    >
                      {item.ready ? "Available" : "Missing"}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-0.5">{item.detail}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* Honest Map Readiness Card */}
        <div className="rounded-3xl border border-gold-muted/40 bg-plum p-6 sm:p-8 text-cream space-y-5">
          {coverage && careerDef ? (
            <>
              <div className="space-y-2">
                <span className="inline-block rounded-full bg-gold/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-gold">
                  Self-Assessed Alignment Preview
                </span>
                <h2 className="font-display text-2xl font-bold text-cream">
                  {careerDef.title}
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-4 rounded-2xl border border-gold/20 bg-plum-deep/60 p-4">
                <div>
                  <span className="block text-xs uppercase tracking-wider text-lavender">
                    Requirement Coverage
                  </span>
                  <span className="font-display text-3xl font-bold text-gold">
                    {coverage.percent}%
                  </span>
                  <span className="block text-xs text-cream/75 mt-0.5">
                    {coverage.demonstratedCount} demonstrated · {coverage.developingCount} developing
                  </span>
                </div>
                <div>
                  <span className="block text-xs uppercase tracking-wider text-lavender">
                    Evidence-Backed
                  </span>
                  <span className="font-display text-3xl font-bold text-cream">
                    {coverage.evidencePercent}%
                  </span>
                  <span className="block text-xs text-cream/75 mt-0.5">
                    {coverage.evidenceCount} of {careerDef.required.length} required skills have proof
                  </span>
                </div>
              </div>

              <p className="text-sm text-cream/80 leading-relaxed">
                This percentage measures how your self-assessed skills align with the skills defined for{" "}
                <strong>{careerDef.title}</strong> — it is not a job-offer probability or verified credential.
              </p>
            </>
          ) : (
            <div className="space-y-3">
              <span className="inline-block rounded-full bg-amber-400/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-gold">
                Preparation State
              </span>
              <h2 className="font-display text-2xl font-bold text-cream">
                Ready to initialize your profile
              </h2>
              <p className="text-base text-cream/85 leading-relaxed">
                {missingCount > 0
                  ? "You haven't added skills yet (or haven't selected a career destination), so we are not showing a skill coverage score yet. You can finish onboarding now and add skills or proof anytime from the Marauder Map."
                  : "Your account profile is ready."}
              </p>
            </div>
          )}

          <div className="pt-2 flex flex-col sm:flex-row gap-3">
            <Button
              type="button"
              size="lg"
              disabled={finishing}
              onClick={() => onFinish("/map")}
              className="btn-sparkle flex-1 min-h-[52px] text-base font-bold"
            >
              {finishing ? (
                <Loader2 className="size-5 mr-2 animate-spin" />
              ) : (
                <MapIcon className="size-5 mr-2" />
              )}
              Complete & Open Marauder Map
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={finishing}
              onClick={() => onFinish("/dashboard")}
              className="min-h-[52px] border-gold/40 bg-transparent text-cream hover:bg-gold/15 hover:text-gold text-base font-semibold"
            >
              Open Great Hall
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
