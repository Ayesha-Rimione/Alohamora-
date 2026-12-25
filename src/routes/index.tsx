import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Compass, FlaskConical, LogOut, Map as MapIcon, MessageCircle, Moon, Sparkles, Sun, Volume2, VolumeX } from "lucide-react";
import { toast } from "sonner";
import heroImg from "@/assets/hero-library.jpg";
import landingThemeAudio from "@/assets/landing-theme.mp3";
import { LandingMagicCanvas, type LandingTimeMode } from "@/components/AlohomoraHero";
import { LogoLockup } from "@/components/Brand";
import { SiteFooter } from "@/components/Footer";
import { Owl } from "@/components/Owl";
import { Button } from "@/components/ui/button";
import { api, USE_MOCK_API, type AuthUser } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useApp } from "@/state/app-state";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Alohomora! — Unlock your potential. Build your proof." },
      {
        name: "description",
        content:
          "A magical career-readiness platform for university students in Bangladesh. Discover career paths, close skill gaps, build proof of your abilities.",
      },
      { property: "og:title", content: "Alohomora! — Unlock your potential. Build your proof." },
      {
        property: "og:description",
        content:
          "Your degree tells the world what you studied. Alohomora! helps you prove what you can do.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const LANDING_THEME_STORAGE_KEY = "alohomora.landing.mode";
const LANDING_SOUND_STORAGE_KEY = "alohomora.landing.sound";

function readInitialLandingMode(): LandingTimeMode {
  if (typeof window === "undefined") return "night";
  try {
    const stored = window.localStorage.getItem(LANDING_THEME_STORAGE_KEY);
    if (stored === "night" || stored === "day") return stored;
  } catch {
    // ignore storage access issues
  }
  return "night";
}

function readInitialSoundEnabled(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const stored = window.localStorage.getItem(LANDING_SOUND_STORAGE_KEY);
    if (stored === "off") return false;
  } catch {
    // ignore storage access issues
  }
  return true;
}

const FEATURES = [
  {
    to: "/map",
    icon: MapIcon,
    title: "The Marauder Map",
    desc: "See the honest distance between your skills today and your dream career — milestone by milestone.",
  },
  {
    to: "/potion-lab",
    icon: FlaskConical,
    title: "Potion Lab",
    desc: "A weekly learning plan brewed around your real schedule. Hands-on tasks, not endless videos.",
  },
  {
    to: "/opportunities",
    icon: Compass,
    title: "Accio Opportunities",
    desc: "Internships and entry-level roles matched to the skills you can already demonstrate.",
  },
  {
    to: "/professor",
    icon: MessageCircle,
    title: "Professor Who?",
    desc: "A study and career companion for planning projects, understanding gaps and interview prep.",
  },
];

const STEPS = [
  { n: "1", title: "Choose your destination", desc: "Pick the career you're aiming for — AI/ML engineer, frontend developer, data analyst and more." },
  { n: "2", title: "Reveal your map", desc: "Tell Alohomora! what you can already do. Your Marauder Map shows what's proven, what's growing and what's missing." },
  { n: "3", title: "Complete real quests", desc: "Short, practical quests that build evidence — projects, deployments and practice you can point employers to." },
];

function Landing() {
  const { signOut } = useApp();
  const [currentUser, setCurrentUser] = useState<AuthUser | null | undefined>(undefined);
  const [signingOut, setSigningOut] = useState(false);
  const [landingMode, setLandingMode] = useState<LandingTimeMode>("night");
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [soundHydrated, setSoundHydrated] = useState<boolean>(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    setLandingMode(readInitialLandingMode());
    setSoundEnabled(readInitialSoundEnabled());
    setSoundHydrated(true);
  }, []);

  // Landing-page-only ambient soundtrack: starts automatically by default (or on first gesture if browser blocks unmuted autoplay)
  useEffect(() => {
    if (!soundHydrated) return;
    const audio = audioRef.current;
    if (!audio) return;

    audio.volume = 0.45;
    audio.loop = true;

    if (!soundEnabled) {
      audio.pause();
      return;
    }

    let cancelled = false;
    let resumeOnGesture: (() => void) | null = null;

    const detachGestureListeners = () => {
      if (!resumeOnGesture) return;
      window.removeEventListener("pointerdown", resumeOnGesture);
      window.removeEventListener("keydown", resumeOnGesture);
      resumeOnGesture = null;
    };

    const tryPlay = () => {
      if (cancelled || document.hidden) return;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {
          // Browser blocked unmuted autoplay before user interaction — resume automatically on first click/tap/key
          if (cancelled || resumeOnGesture) return;
          resumeOnGesture = () => {
            detachGestureListeners();
            if (!cancelled && !document.hidden) {
              audio.play().catch(() => {});
            }
          };
          window.addEventListener("pointerdown", resumeOnGesture, { once: true, passive: true });
          window.addEventListener("keydown", resumeOnGesture, { once: true, passive: true });
        });
      }
    };

    const handleVisibility = () => {
      if (document.hidden) {
        audio.pause();
      } else {
        tryPlay();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    tryPlay();

    return () => {
      cancelled = true;
      detachGestureListeners();
      document.removeEventListener("visibilitychange", handleVisibility);
      audio.pause();
    };
  }, [soundEnabled, soundHydrated]);

  useEffect(() => {
    let mounted = true;
    api.auth
      .getCurrentUser()
      .then((user) => {
        if (mounted) setCurrentUser(user);
      })
      .catch(() => {
        if (mounted) setCurrentUser(null);
      });
    return () => {
      mounted = false;
    };
  }, []);

  async function handleLandingSignOut() {
    setSigningOut(true);
    try {
      await signOut();
      setCurrentUser(null);
      toast.success("Signed out successfully. See you soon in the Great Hall!");
    } finally {
      setSigningOut(false);
    }
  }

  function toggleLandingMode() {
    setLandingMode((prev) => {
      const next: LandingTimeMode = prev === "day" ? "night" : "day";
      try {
        window.localStorage.setItem(LANDING_THEME_STORAGE_KEY, next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }

  function toggleSound() {
    setSoundEnabled((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(LANDING_SOUND_STORAGE_KEY, next ? "on" : "off");
      } catch {
        // ignore storage errors
      }
      const audio = audioRef.current;
      if (audio) {
        if (next) {
          audio.volume = 0.45;
          audio.play().catch(() => {});
        } else {
          audio.pause();
        }
      }
      return next;
    });
  }

  const isLoggedIn = Boolean(currentUser);
  const isNight = !isLoggedIn && landingMode === "night";

  return (
    <div
      className={cn(
        "relative min-h-screen",
        isNight && "text-[#f6ecd2]",
      )}
    >
      <audio ref={audioRef} src={landingThemeAudio} loop preload="auto" aria-hidden="true" />
      {!isLoggedIn && <LandingMagicCanvas mode={landingMode} />}

      <header
        className={cn(
          "sticky top-0 z-30 border-b backdrop-blur-md transition-colors",
          isNight
            ? "border-[#e9c46a]/25 bg-[#070918]/85 text-[#f6ecd2]"
            : "border-gold-muted/25 bg-parchment/88 text-foreground",
        )}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
          <Link to="/" aria-label="Alohomora! home">
            <LogoLockup size={38} {...(isNight ? { wordmarkClassName: "text-[#ffe3a1]" } : {})} />
          </Link>
          <nav className="flex items-center gap-2 sm:gap-3">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={toggleSound}
              aria-pressed={soundEnabled}
              aria-label={soundEnabled ? "Turn landing music off" : "Turn landing music on"}
              title={soundEnabled ? "Mute landing music" : "Play landing music"}
              className={cn(
                "min-h-[40px] min-w-[40px] size-10 rounded-full",
                isNight
                  ? "border-[#e9c46a]/60 bg-[#10142e]/85 text-[#ffe3a1] hover:bg-[#1b224a]"
                  : "border-gold-muted/50 bg-card/90 text-plum hover:bg-gold/20",
              )}
            >
              {soundEnabled ? <Volume2 className="size-4" aria-hidden /> : <VolumeX className="size-4" aria-hidden />}
            </Button>

            {!isLoggedIn && (
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={toggleLandingMode}
                aria-label={isNight ? "Switch landing page to day mode" : "Switch landing page to night mode"}
                title={isNight ? "Switch to day mode" : "Switch to night mode"}
                className={cn(
                  "min-h-[40px] min-w-[40px] size-10 rounded-full",
                  isNight
                    ? "border-[#e9c46a]/60 bg-[#10142e]/85 text-[#ffe3a1] hover:bg-[#1b224a]"
                    : "border-gold-muted/50 bg-card/90 text-plum hover:bg-gold/20",
                )}
              >
                {isNight ? <Sun className="size-4" aria-hidden /> : <Moon className="size-4" aria-hidden />}
              </Button>
            )}

            {isLoggedIn ? (
              <>
                <Link
                  to="/onboarding"
                  className="hidden text-sm font-medium text-plum underline-offset-4 hover:underline sm:inline"
                >
                  Take the tour
                </Link>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={signingOut}
                  onClick={handleLandingSignOut}
                  className="min-h-[40px] border-plum/30 bg-card font-semibold text-plum hover:bg-plum/10"
                >
                  <LogOut className="size-4 mr-1.5" />
                  {signingOut ? "Signing out…" : "Sign out"}
                </Button>
                <Button asChild className="btn-sparkle glow-magic font-semibold">
                  <Link to="/dashboard">
                    Enter the Great Hall <ArrowRight className="size-4" />
                  </Link>
                </Button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  search={{ redirect: undefined }}
                  className={cn(
                    "text-sm font-medium underline-offset-4 hover:underline px-2 py-1",
                    isNight ? "text-[#ffe3a1]" : "text-plum",
                  )}
                >
                  Log in
                </Link>
                <Button asChild className="btn-sparkle glow-magic font-semibold">
                  <Link to="/register">
                    Register <ArrowRight className="size-4" />
                  </Link>
                </Button>
              </>
            )}
          </nav>
        </div>
      </header>

      <div className="relative z-10">
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 pt-10 pb-14 sm:px-6 sm:pt-16">
          {isLoggedIn ? (
            <div className="grid items-center gap-10 lg:grid-cols-2">
              <div className="animate-rise-in">
                <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-gold-muted/40 bg-gold/15 px-3 py-1 text-xs font-semibold tracking-wide text-gold-muted uppercase">
                  <Sparkles className="size-3.5" aria-hidden /> A magical career academy for students
                </p>
                <h1 className="font-display text-4xl leading-tight font-bold tracking-wide text-foreground sm:text-5xl">
                  Unlock your potential.
                  <span className="text-goldgrad block">Build your proof.</span>
                </h1>
                <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                  Your degree tells the world what you studied. <strong className="text-foreground">Alohomora! helps you prove what you can do</strong> — for university students in Bangladesh ready to bridge the gap between lectures and industry.
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Button asChild size="lg" className="btn-sparkle glow-magic animate-pulse-soft font-semibold">
                    <Link to="/dashboard">Enter the Great Hall</Link>
                  </Button>
                  <Button asChild size="lg" variant="outline" className="gold-frame bg-card font-semibold">
                    <Link to="/onboarding">Take the 2-minute tour</Link>
                  </Button>
                </div>
                <p className="mt-4 font-lore text-sm text-plum/80 italic">
                  "Every expert was once a student with a wand and a deadline." — The Keykeeper Owl
                </p>
              </div>
              <div className="relative animate-rise-in delay-1">
                <div className="gold-frame overflow-hidden rounded-3xl shadow-[0_24px_60px_-20px_var(--plum-deep)]">
                  <img
                    src={heroImg}
                    alt="A candlelit enchanted library with ancient spellbooks and scrolls"
                    className="aspect-[16/10] w-full object-cover"
                    width={1600}
                    height={1000}
                  />
                </div>
                <div className="absolute -bottom-6 -left-4 flex items-center gap-3 rounded-2xl border border-gold-muted/40 bg-card px-4 py-3 shadow-magic sm:-left-8">
                  <Owl size={52} alt="" />
                  <div>
                    <p className="font-display text-sm font-semibold text-foreground">The Keykeeper Owl</p>
                    <p className="text-xs text-muted-foreground">"Your first quest is waiting."</p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="animate-rise-in mx-auto max-w-3xl">
              <div
                className={cn(
                  "rounded-3xl p-6 sm:p-10 backdrop-blur-md transition-colors",
                  isNight
                    ? "border border-[#e9c46a]/30 bg-[#070918]/75 text-[#f6ecd2] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.75)]"
                    : "border border-gold-muted/35 bg-parchment/88 text-foreground shadow-magic",
                )}
              >
                <p
                  className={cn(
                    "mb-3 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold tracking-wide uppercase",
                    isNight
                      ? "border-[#e9c46a]/45 bg-[#151a45]/80 text-[#ffe3a1]"
                      : "border-gold-muted/50 bg-gold/25 text-[#5c3608]",
                  )}
                >
                  <Sparkles className="size-3.5" aria-hidden /> A magical career academy for students
                </p>
                <h1
                  className={cn(
                    "font-display text-4xl leading-tight font-bold tracking-wide sm:text-5xl",
                    isNight ? "text-[#ffe3a1]" : "text-[#211631]",
                  )}
                >
                  Unlock your potential.
                  <span className={cn("block", isNight ? "text-[#ffd27a]" : "text-[#854d0e]")}>
                    Build your proof.
                  </span>
                </h1>
                <p
                  className={cn(
                    "mt-5 max-w-xl text-base leading-relaxed sm:text-lg",
                    isNight ? "text-[#f6ecd2]/90" : "text-[#322444]",
                  )}
                >
                  Your degree tells the world what you studied.{" "}
                  <strong className={isNight ? "text-[#ffe3a1]" : "text-[#1a0f28]"}>
                    Alohomora! helps you prove what you can do
                  </strong>{" "}
                  — for university students in Bangladesh ready to bridge the gap between lectures and industry.
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Button asChild size="lg" className="btn-sparkle glow-magic animate-pulse-soft font-semibold">
                    <Link to="/register">Create an account to start</Link>
                  </Button>
                  <Button
                    asChild
                    size="lg"
                    variant="outline"
                    className={cn(
                      "font-semibold",
                      isNight
                        ? "border-[#e9c46a] bg-[#0e1230]/80 text-[#ffe3a1] hover:bg-[#19204d]"
                        : "gold-frame bg-card text-foreground",
                    )}
                  >
                    <Link to="/login" search={{ redirect: undefined }}>
                      Sign in with Student ID
                    </Link>
                  </Button>
                </div>
                <p
                  className={cn(
                    "mt-4 font-lore text-sm italic",
                    isNight ? "text-[#ffe3a1]/85" : "text-plum",
                  )}
                >
                  "Every expert was once a student with a wand and a deadline." — The Keykeeper Owl
                </p>
              </div>
            </div>
          )}
        </section>

        {/* Features */}
        <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <h2
            className={cn(
              "inline-block rounded-2xl px-4 py-2 font-display text-2xl font-semibold tracking-wide backdrop-blur-sm",
              isNight
                ? "bg-[#070918]/70 text-[#ffe3a1]"
                : !isLoggedIn
                  ? "bg-parchment/88 text-foreground shadow-xs"
                  : "text-foreground px-0 py-0 bg-transparent backdrop-blur-none",
            )}
          >
            Everything a student needs to become hireable
          </h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f) => (
              <Link
                key={f.to}
                to={f.to}
                className={cn(
                  "card-magic group rounded-2xl border p-5 backdrop-blur-sm",
                  isNight
                    ? "border-[#e9c46a]/30 bg-[#0b0f26]/85 text-[#f6ecd2]"
                    : "border-border bg-card/95 text-card-foreground",
                )}
              >
                <f.icon className={cn("size-8 transition-transform group-hover:scale-110", isNight ? "text-[#ffe3a1]" : "text-[#854d0e]")} aria-hidden />
                <h3 className={cn("mt-3 font-display text-lg font-semibold", isNight ? "text-[#ffe3a1]" : "text-[#211631]")}>{f.title}</h3>
                <p className={cn("mt-1.5 text-sm leading-relaxed", isNight ? "text-[#f6ecd2]/85" : "text-[#38294a]")}>{f.desc}</p>
                <span className={cn("mt-3 inline-flex items-center gap-1 text-sm font-semibold", isNight ? "text-[#ffd27a]" : "text-[#7a4406]")}>
                  Explore <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div
            className={cn(
              "rounded-3xl p-6 sm:p-10 backdrop-blur-md",
              isNight
                ? "border border-[#e9c46a]/30 bg-[#0b0f26]/88 text-[#f6ecd2]"
                : "parchment bg-parchment/92",
            )}
          >
            <h2 className={cn("font-display text-2xl font-semibold tracking-wide", isNight ? "text-[#ffe3a1]" : "text-[#211631]")}>
              How the magic works
            </h2>
            <div className="mt-6 grid gap-6 sm:grid-cols-3">
              {STEPS.map((s) => (
                <div key={s.n} className="relative">
                  <span className={cn("font-display text-4xl font-bold", isNight ? "text-[#e9c46a]/70" : "text-[#854d0e]/75")}>{s.n}</span>
                  <h3 className={cn("mt-1 font-display text-lg font-semibold", isNight ? "text-[#ffe3a1]" : "text-[#211631]")}>{s.title}</h3>
                  <p className={cn("mt-1.5 text-sm leading-relaxed", isNight ? "text-[#f6ecd2]/85" : "text-[#38294a]")}>{s.desc}</p>
                </div>
              ))}
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button asChild className="btn-sparkle glow-magic font-semibold">
                <Link to={isLoggedIn ? "/onboarding" : "/register"}>
                  {isLoggedIn ? "Begin your first chapter" : "Create your account to start"}
                </Link>
              </Button>
              {USE_MOCK_API && (
                <span className={cn("text-xs", isNight ? "text-[#f6ecd2]/75" : "text-muted-foreground")}>
                  Demo mode active · Sample opportunities and courses labeled inline
                </span>
              )}
            </div>
          </div>
        </section>

        <SiteFooter variant="landing" night={isNight} />
      </div>
    </div>
  );
}
