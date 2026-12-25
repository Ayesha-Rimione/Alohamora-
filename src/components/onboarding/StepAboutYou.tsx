import { Lock, Palette, SlidersHorizontal } from "lucide-react";
import { HouseSelectorGrid } from "@/components/HouseSelector";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { STUDY_LEVELS } from "@/data/skills";
import { UNIVERSITIES } from "@/config/universities";
import type { HogwartsHouse, UniversityInfo } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { DEGREE_PRESETS, SEMESTER_OPTIONS } from "./types";

interface StepAboutYouProps {
  name: string;
  studentId: string;
  accountEmail: string;
  house: HogwartsHouse | null;
  university: string;
  universities: UniversityInfo[];
  degree: string;
  phone: string;
  academicYear: string;
  semester: string;
  weeklyHours: number;
  links: string;
  onChangeHouse: (v: HogwartsHouse) => void;
  onChangeUniversity: (v: string) => void;
  onChangeDegree: (v: string) => void;
  onChangePhone: (v: string) => void;
  onChangeAcademicYear: (v: string) => void;
  onChangeSemester: (v: string) => void;
  onChangeWeeklyHours: (v: number) => void;
  onChangeLinks: (v: string) => void;
}

export function StepAboutYou({
  name,
  studentId,
  accountEmail,
  house,
  university,
  universities,
  degree,
  phone,
  academicYear,
  semester,
  weeklyHours,
  links,
  onChangeHouse,
  onChangeUniversity,
  onChangeDegree,
  onChangePhone,
  onChangeAcademicYear,
  onChangeSemester,
  onChangeWeeklyHours,
  onChangeLinks,
}: StepAboutYouProps) {
  const universityNames = universities.length > 0
    ? universities.map((u) => u.name)
    : UNIVERSITIES.map((u) => u.name);

  // Ensure the student's registered university name always appears in the list even if phrased slightly differently
  const allUniversityOptions = university && !universityNames.includes(university)
    ? [university, ...universityNames]
    : universityNames;

  const matchedUniInfo = universities.find(
    (u) => u.name === university || university.toLowerCase().includes(u.shortName.toLowerCase()),
  );

  return (
    <div className="space-y-8">
      <div className="border-b border-border pb-5">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          About You
        </h1>
        <p className="mt-1.5 text-base text-muted-foreground max-w-3xl">
          Confirm your university and program details. Your verified account identity is pre-linked; academic fields start blank until you fill them in.
        </p>
      </div>

      {/* Verified Identity Strip */}
      <section className="rounded-2xl border border-gold-muted/35 bg-gold/10 p-5 sm:p-6">
        <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-plum mb-4">
          <Lock className="size-4 text-gold-muted" />
          <span>Verified Student Identity</span>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label className="text-sm font-medium text-muted-foreground">Full Name</Label>
            <Input value={name} readOnly disabled className="min-h-[48px] bg-card/80 font-semibold text-foreground opacity-90" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm font-medium text-muted-foreground">Student ID</Label>
            <Input value={studentId} readOnly disabled className="min-h-[48px] bg-card/80 font-mono font-semibold text-foreground opacity-90" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm font-medium text-muted-foreground">University Email</Label>
            <Input value={accountEmail} readOnly disabled className="min-h-[48px] bg-card/80 font-mono text-sm sm:text-base text-foreground opacity-90" />
          </div>
        </div>
      </section>

      {/* Hogwarts House Theme Selection */}
      <section className="rounded-2xl border border-border bg-background/70 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Palette className="size-5 text-gold-muted" />
            <div>
              <Label className="text-base font-bold text-foreground">
                Your Hogwarts House <span className="text-destructive">*</span>
              </Label>
              <p className="text-sm text-muted-foreground">
                Sets your permanent accent theme across the entire academy.
              </p>
            </div>
          </div>
          {!house && (
            <span className="rounded-full bg-amber-500/15 px-3 py-1 text-sm font-semibold text-amber-800">
              Required
            </span>
          )}
        </div>
        <HouseSelectorGrid value={house} onChange={onChangeHouse} compact />
      </section>

      {/* Main 2-Column Form */}
      <div className="grid gap-8 lg:grid-cols-2 items-start">
        <div className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="ob-uni" className="text-base font-semibold text-foreground">
              University <span className="text-destructive">*</span>
            </Label>
            <Select value={university} onValueChange={onChangeUniversity}>
              <SelectTrigger id="ob-uni" className="min-h-[48px] w-full bg-background text-base text-foreground">
                <SelectValue placeholder="Select your university" />
              </SelectTrigger>
              <SelectContent>
                {allUniversityOptions.map((uniName) => (
                  <SelectItem key={uniName} value={uniName} className="text-base">
                    {uniName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {matchedUniInfo && (
              <p className="text-sm text-muted-foreground">
                Grading policy linked: <strong>{matchedUniInfo.shortName}</strong> scale (e.g. A+ = {matchedUniInfo.gradingScale["A+"]?.toFixed(2) ?? "4.00"}, A- = {matchedUniInfo.gradingScale["A-"]?.toFixed(2) ?? "3.75"}).
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="ob-degree" className="text-base font-semibold text-foreground">
              Department / Degree Program <span className="text-destructive">*</span>
            </Label>
            <Input
              id="ob-degree"
              value={degree}
              onChange={(e) => onChangeDegree(e.target.value)}
              placeholder="e.g. B.Sc. in Computer Science and Engineering"
              className="min-h-[48px] bg-background text-base text-foreground"
            />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {DEGREE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onChangeDegree(preset)}
                  className={cn(
                    "rounded-lg border px-2.5 py-1 text-sm transition-colors",
                    degree === preset
                      ? "border-gold-muted bg-gold/25 font-semibold text-foreground"
                      : "border-border bg-background text-muted-foreground hover:text-foreground",
                  )}
                >
                  {preset.replace("B.Sc. in ", "")}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="ob-year" className="text-base font-semibold text-foreground">
                Academic Standing
              </Label>
              <Select value={academicYear} onValueChange={onChangeAcademicYear}>
                <SelectTrigger id="ob-year" className="min-h-[48px] w-full bg-background text-base text-foreground">
                  <SelectValue placeholder="Select year (optional)" />
                </SelectTrigger>
                <SelectContent>
                  {STUDY_LEVELS.map((lvl) => (
                    <SelectItem key={lvl} value={lvl} className="text-base">
                      {lvl}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="ob-phone" className="text-base font-semibold text-foreground">
                Phone Number (Optional)
              </Label>
              <Input
                id="ob-phone"
                type="tel"
                value={phone}
                onChange={(e) => onChangePhone(e.target.value)}
                placeholder="+880 1700 000000"
                className="min-h-[48px] bg-background text-base text-foreground"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="ob-links" className="text-base font-semibold text-foreground">
              GitHub or Portfolio Link (Optional)
            </Label>
            <Input
              id="ob-links"
              type="url"
              value={links}
              onChange={(e) => onChangeLinks(e.target.value)}
              placeholder="https://github.com/your-username"
              className="min-h-[48px] bg-background text-base text-foreground"
            />
          </div>
        </div>

        {/* Right Column: Semester + Weekly Hours */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-border bg-background/70 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <Label className="text-base font-bold text-foreground">
                  Current Semester <span className="text-destructive">*</span>
                </Label>
                <p className="text-sm text-muted-foreground mt-0.5">
                  Used to focus your curriculum review in the next step.
                </p>
              </div>
              <span
                className={cn(
                  "rounded-full px-3 py-1 text-sm font-semibold",
                  semester ? "bg-gold/25 text-foreground" : "bg-amber-500/15 text-amber-800",
                )}
              >
                {semester || "Required"}
              </span>
            </div>

            <div
              role="radiogroup"
              aria-label="Current Semester Selection"
              className="grid grid-cols-2 sm:grid-cols-3 gap-2.5"
            >
              {SEMESTER_OPTIONS.map((semOption) => {
                const isSelected = semester === semOption;
                return (
                  <button
                    key={semOption}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => onChangeSemester(semOption)}
                    className={cn(
                      "min-h-[48px] rounded-xl border px-3 py-2.5 text-sm sm:text-base font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      isSelected
                        ? "border-plum bg-plum text-gold shadow-sm"
                        : "border-border bg-card text-foreground hover:border-gold-muted hover:bg-gold/10",
                    )}
                  >
                    {semOption}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-background/70 p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="size-5 text-gold-muted" />
                <div>
                  <Label htmlFor="ob-hours" className="text-base font-bold text-foreground">
                    Weekly Career-Prep Study Goal
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Powers your Potion Lab weekly schedule.
                  </p>
                </div>
              </div>
              <span className="rounded-xl border border-gold-muted/40 bg-gold/20 px-3.5 py-1.5 text-lg font-bold text-foreground shrink-0">
                {weeklyHours} hrs/wk
              </span>
            </div>
            <Slider
              id="ob-hours"
              value={[weeklyHours]}
              onValueChange={(v) => onChangeWeeklyHours(v[0] ?? weeklyHours)}
              min={1}
              max={20}
              step={1}
              className="py-2"
            />
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>1 hr (Light)</span>
              <span>8 hrs (Balanced)</span>
              <span>20 hrs (Intensive)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
