import { ArrowRight, BookOpen, Compass, GraduationCap, Map as MapIcon, Sparkles, UserCheck } from "lucide-react";
import { Owl } from "@/components/Owl";
import { Button } from "@/components/ui/button";

interface StepMeetOwlProps {
  studentName: string;
  university: string;
  hasExistingProgress: boolean;
  savedCoursesCount: number;
  savedSkillsCount: number;
  onStart: () => void;
}

const SETUP_PILLARS = [
  {
    icon: UserCheck,
    title: "Academic Identity",
    desc: "Verify your department, active semester, and weekly study hours.",
  },
  {
    icon: BookOpen,
    title: "Curriculum Record",
    desc: "Log real courses, grades, and personal learning ratings to compute CGPA.",
  },
  {
    icon: GraduationCap,
    title: "Skills & Proof",
    desc: "Separate self-reported skills from skills backed by projects or coursework.",
  },
  {
    icon: Compass,
    title: "Career Destination",
    desc: "Pick your target role so Potion Lab and Professor Who? tailor guidance.",
  },
  {
    icon: MapIcon,
    title: "Live Readiness Map",
    desc: "Review exactly what data is ready and unlock your Marauder Map.",
  },
];

export function StepMeetOwl({
  studentName,
  university,
  hasExistingProgress,
  savedCoursesCount,
  savedSkillsCount,
  onStart,
}: StepMeetOwlProps) {
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(340px,0.85fr)] items-center py-4">
      <div className="space-y-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-gold-muted/40 bg-gold/15 px-4 py-1.5 text-sm font-semibold text-foreground">
          <Sparkles className="size-4 text-gold-muted" />
          <span>{university || "University Student Onboarding"}</span>
        </div>

        <div className="space-y-3">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
            Welcome{studentName ? `, ${studentName}` : " to Alohomora!"}
          </h1>
          <p className="max-w-2xl text-base sm:text-lg leading-relaxed text-muted-foreground">
            Your university transcript shows what you studied. Alohomora! turns your real coursework,
            skills, and project proof into a personalized career roadmap and smarter study coaching with{" "}
            <strong className="text-foreground">Professor Who?</strong>.
          </p>
        </div>

        {hasExistingProgress && (
          <div className="rounded-2xl border border-emerald-700/25 bg-emerald-500/10 px-5 py-4 text-base text-foreground">
            <p className="font-semibold">
              Saved progress detected ({savedCoursesCount} course{savedCoursesCount === 1 ? "" : "s"},{" "}
              {savedSkillsCount} skill{savedSkillsCount === 1 ? "" : "s"}).
            </p>
            <p className="text-sm text-muted-foreground mt-0.5">
              Your previous entries are loaded from your account. You can update any step at your own pace.
            </p>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          {SETUP_PILLARS.map((item) => (
            <div
              key={item.title}
              className="flex items-start gap-3.5 rounded-2xl border border-border bg-background/70 p-4"
            >
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gold/20 text-plum">
                <item.icon className="size-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-foreground">{item.title}</h2>
                <p className="text-sm text-muted-foreground leading-snug mt-0.5">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="pt-2 flex flex-wrap items-center gap-4">
          <Button type="button" size="lg" onClick={onStart} className="btn-sparkle min-h-[52px] px-7 text-base font-bold">
            {hasExistingProgress ? "Continue Setup" : "Begin Your Setup"}
            <ArrowRight className="size-5 ml-2" />
          </Button>
          <span className="text-sm text-muted-foreground">
            Takes ~4 minutes · Saved directly to your account
          </span>
        </div>
      </div>

      <div className="flex flex-col items-center justify-center rounded-3xl border border-gold-muted/30 bg-plum p-8 sm:p-10 text-center text-cream shadow-magic">
        <Owl size={160} className="animate-bob" alt="Keykeeper Owl" />
        <p className="mt-6 font-display text-xl font-bold text-gold">
          The Keykeeper Owl
        </p>
        <p className="mt-2 max-w-sm text-base leading-relaxed text-cream/85">
          Nothing is guessed or pre-filled. Every course, grade, rating, and skill comes directly from you so your recommendations stay accurate.
        </p>
      </div>
    </div>
  );
}
