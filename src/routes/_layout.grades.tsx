import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  GraduationCap,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/PageHeader";
import { CourseSubjectIcon } from "@/components/icons/CourseSubjectIcon";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useApp } from "@/state/app-state";
import { api, USE_MOCK_API } from "@/lib/api";
import { calculateRequiredGpa, DEFAULT_GRADE_SCALE } from "@/lib/cgpa";

export const Route = createFileRoute("/_layout/grades")({
  head: () => ({
    meta: [
      { title: "Accio Grades — Alohomora!" },
      {
        name: "description",
        content: "Calculate the exact GPA needed next term based on your real completed credits, grades, and university scale.",
      },
      { property: "og:title", content: "Accio Grades — Alohomora!" },
      { property: "og:description", content: "Real CGPA goal calculator." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Grades,
});

export function Grades() {
  const { state, cgpaResult, setTargetCgpa, setUpcomingCredits } = useApp();

  const scale = state.profile.gradeScale ?? DEFAULT_GRADE_SCALE;
  const maxScaleGpa = useMemo(() => {
    const vals = Object.values(scale);
    return vals.length > 0 ? Math.max(...vals) : 4.0;
  }, [scale]);

  const [current, setCurrent] = useState(
    cgpaResult.totalCredits > 0 ? cgpaResult.cgpa.toFixed(2) : "0.00",
  );
  const [doneCredits, setDoneCredits] = useState(
    cgpaResult.totalCredits > 0 ? String(cgpaResult.totalCredits) : "0",
  );
  const [upcomingCredits, setUpcomingCreditsInput] = useState(
    String(state.upcomingCredits > 0 ? state.upcomingCredits : 15),
  );
  const [target, setTarget] = useState(
    String(state.targetCgpa > 0 ? state.targetCgpa.toFixed(2) : "3.50"),
  );
  const [savingGoal, setSavingGoal] = useState(false);
  const [showFormula, setShowFormula] = useState(false);

  // Synchronize automatically whenever Academic Record courses or target goals hydrate/update
  useEffect(() => {
    setCurrent(cgpaResult.totalCredits > 0 ? cgpaResult.cgpa.toFixed(2) : "0.00");
    setDoneCredits(String(cgpaResult.totalCredits));
  }, [cgpaResult.cgpa, cgpaResult.totalCredits]);

  useEffect(() => {
    if (state.targetCgpa > 0) setTarget(state.targetCgpa.toFixed(2));
    if (state.upcomingCredits > 0) setUpcomingCreditsInput(String(state.upcomingCredits));
  }, [state.targetCgpa, state.upcomingCredits]);

  const calculation = useMemo(() => {
    const cur = parseFloat(current);
    const done = parseFloat(doneCredits);
    const up = parseFloat(upcomingCredits);
    const tgt = parseFloat(target);
    if (Number.isNaN(tgt) || tgt < 0 || tgt > maxScaleGpa) {
      return { kind: "invalid" as const };
    }
    if (Number.isNaN(cur) || cur < 0 || cur > maxScaleGpa) {
      return { kind: "invalid" as const };
    }
    return calculateRequiredGpa(cur, done, up, tgt);
  }, [current, doneCredits, upcomingCredits, target, maxScaleGpa]);

  async function handleSaveGoal() {
    const up = parseFloat(upcomingCredits);
    const tgt = parseFloat(target);
    if (Number.isNaN(tgt) || tgt < 0 || tgt > maxScaleGpa) {
      toast.error(`Target CGPA must be between 0.00 and ${maxScaleGpa.toFixed(2)}.`);
      return;
    }
    if (Number.isNaN(up) || up < 1) {
      toast.error("Upcoming credits must be at least 1.");
      return;
    }

    setSavingGoal(true);
    try {
      setUpcomingCredits(up);
      setTargetCgpa(tgt);
      if (!USE_MOCK_API) {
        await api.user.updateProfile({
          targetCgpa: tgt,
          upcomingCredits: up,
        });
      }
      toast.success("CGPA goal saved to your profile.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save target goal.");
    } finally {
      setSavingGoal(false);
    }
  }

  const gradedCourses = useMemo(
    () => state.courses.filter((c) => c.status !== "not_completed" && c.credits > 0),
    [state.courses],
  );

  return (
    <div className="space-y-8">
      <PageHeader
        title="Accio Grades"
        subtitle="Real CGPA standing and required GPA target planner."
        icon={<Calculator className="size-8" />}
      />

      {/* Live Academic Record Summary Strip */}
      <section className="rounded-2xl border border-gold-muted/35 bg-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Connected Academic History · {state.profile.university ? state.profile.university.split("—")[0]?.trim() : "UGC Scale"} (Max {maxScaleGpa.toFixed(2)})
          </p>
          {cgpaResult.totalCredits > 0 ? (
            <p className="text-base text-foreground">
              Computed CGPA: <strong>{cgpaResult.cgpa.toFixed(2)}</strong> across{" "}
              <strong>{cgpaResult.totalCredits}</strong> completed credit hours ({gradedCourses.length} graded courses). Zero-credit &amp; incomplete courses excluded automatically.
            </p>
          ) : (
            <p className="text-base text-muted-foreground">
              No completed credit courses found in your Academic Record yet — add grades in Onboarding or enter hypothetical numbers below.
            </p>
          )}
        </div>
        <Button asChild variant="outline" size="sm" className="font-semibold">
          <Link to="/onboarding" hash="academics">Edit Academic Record</Link>
        </Button>
      </section>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 items-start">
        {/* Parameters Card */}
        <Card className="p-6 sm:p-8 space-y-6">
          <CardHeader className="p-0 pb-2">
            <CardTitle className="font-display text-2xl font-bold text-foreground">
              Your Target Parameters
            </CardTitle>
          </CardHeader>

          <CardContent className="p-0 space-y-5 text-base">
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="ag-current" className="text-sm font-semibold text-foreground">
                  Current CGPA (0.00–{maxScaleGpa.toFixed(2)})
                </Label>
                <Input
                  id="ag-current"
                  inputMode="decimal"
                  value={current}
                  onChange={(e) => setCurrent(e.target.value)}
                  className="min-h-[48px] text-lg font-medium"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="ag-done" className="text-sm font-semibold text-foreground">
                  Completed credit hours
                </Label>
                <Input
                  id="ag-done"
                  inputMode="numeric"
                  value={doneCredits}
                  onChange={(e) => setDoneCredits(e.target.value)}
                  className="min-h-[48px] text-lg font-medium"
                />
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="ag-upcoming" className="text-sm font-semibold text-foreground">
                  Upcoming term credits
                </Label>
                <Input
                  id="ag-upcoming"
                  inputMode="numeric"
                  value={upcomingCredits}
                  onChange={(e) => setUpcomingCreditsInput(e.target.value)}
                  className="min-h-[48px] text-lg font-medium"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="ag-target" className="text-sm font-semibold text-foreground">
                  Target CGPA goal (Max {maxScaleGpa.toFixed(2)})
                </Label>
                <Input
                  id="ag-target"
                  inputMode="decimal"
                  value={target}
                  onChange={(e) => setTarget(e.target.value)}
                  className="min-h-[48px] text-lg font-medium"
                />
              </div>
            </div>

            <div className="pt-2">
              <Button
                type="button"
                disabled={savingGoal}
                onClick={handleSaveGoal}
                className="w-full min-h-[48px] text-base font-semibold btn-sparkle"
              >
                {savingGoal ? (
                  <Loader2 className="size-5 mr-2 animate-spin" />
                ) : (
                  <GraduationCap className="size-5 mr-2" />
                )}
                Save CGPA Goal
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Result Card */}
        <div className="space-y-4">
          <Card className="p-8 sm:p-10 flex flex-col justify-between border-gold-muted/50 bg-card">
            <CardHeader className="p-0 pb-4">
              <span className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                Target Projection
              </span>
              <CardTitle className="font-display text-2xl font-bold text-foreground mt-1">
                Required GPA Next Term
              </CardTitle>
            </CardHeader>

            <CardContent className="p-0 space-y-6">
              {calculation.kind === "ok" && (
                <div className="space-y-4">
                  <div className="flex items-baseline gap-3">
                    <span className="font-display text-6xl font-bold text-gold-muted">
                      {calculation.requiredGpa.toFixed(2)}
                    </span>
                    <span className="text-base text-muted-foreground">
                      / {maxScaleGpa.toFixed(2)} needed across {upcomingCredits} credits
                    </span>
                  </div>
                  <p className="text-lg text-foreground leading-relaxed">
                    Achieving a <strong>{calculation.requiredGpa.toFixed(2)} GPA</strong> next term will lift your cumulative standing to <strong>{target}</strong>.
                  </p>
                  <p className="text-base text-muted-foreground">
                    Highest possible CGPA with straight {maxScaleGpa.toFixed(2)}s: <strong>{calculation.maxPossibleCgpa.toFixed(2)}</strong>.
                  </p>
                </div>
              )}

              {calculation.kind === "impossible" && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-destructive font-bold text-lg">
                    <AlertTriangle className="size-6 shrink-0" /> Mathematically Out of Reach for 1 Term
                  </div>
                  <div className="font-display text-5xl font-bold text-destructive">
                    {calculation.requiredGpa.toFixed(2)}
                  </div>
                  <p className="text-base text-muted-foreground leading-relaxed">
                    Exceeds your university&apos;s {maxScaleGpa.toFixed(2)} cap. Highest achievable CGPA next term is{" "}
                    <strong>{calculation.maxPossibleCgpa.toFixed(2)}</strong>.
                  </p>
                </div>
              )}

              {calculation.kind === "achieved" && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-success font-bold text-lg">
                    <CheckCircle2 className="size-6 shrink-0" /> Goal Already Met!
                  </div>
                  <div className="font-display text-5xl font-bold text-success">
                    {current}
                  </div>
                  <p className="text-base text-foreground leading-relaxed">
                    Your current CGPA already meets or exceeds your goal of {target}.
                  </p>
                </div>
              )}

              {calculation.kind === "invalid" && (
                <div className="p-4 rounded-xl bg-destructive/10 text-destructive text-base font-medium">
                  Enter valid values between 0.00 and {maxScaleGpa.toFixed(2)} with positive upcoming credits.
                </div>
              )}
            </CardContent>

            <div className="pt-6 border-t border-border/40 mt-6">
              <Button
                variant="ghost"
                onClick={() => setShowFormula((prev) => !prev)}
                className="text-base font-semibold text-gold-muted hover:text-foreground p-0 h-auto"
              >
                {showFormula ? (
                  <>
                    <ChevronUp className="size-4 mr-1.5" /> Hide explanation
                  </>
                ) : (
                  <>
                    <ChevronDown className="size-4 mr-1.5" /> How is this calculated?
                  </>
                )}
              </Button>

              {showFormula && (
                <div className="mt-4 rounded-xl bg-muted/60 p-5 text-sm text-muted-foreground space-y-2">
                  <p className="font-semibold text-foreground">Exact Arithmetic Formula:</p>
                  <p className="font-mono text-foreground">
                    Required GPA = (Target × (Done + Upcoming) - Current × Done) / Upcoming
                  </p>
                  <p>
                    Weighted against your university grading scale (max {maxScaleGpa.toFixed(2)}). Zero-credit courses never alter credit-weighted CGPA.
                  </p>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* Connected Course Breakdown */}
      {gradedCourses.length > 0 && (
        <section className="rounded-2xl border border-border bg-card p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-foreground">
            Graded Courses Contributing to Your CGPA ({gradedCourses.length})
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {gradedCourses.map((c) => (
              <div
                key={c.id || c.code}
                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background/70 p-3.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <CourseSubjectIcon code={c.code} name={c.name} size="sm" />
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-bold text-plum">{c.code}</p>
                    <p className="text-sm font-semibold text-foreground truncate">{c.name}</p>
                  </div>
                </div>
                <span className="rounded-full bg-emerald-600/15 px-2.5 py-0.5 text-xs font-bold text-emerald-900 shrink-0">
                  {c.grade} ({c.credits} cr)
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
