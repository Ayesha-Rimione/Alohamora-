import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { LogoLockup } from "@/components/Brand";
import { USE_MOCK_API } from "@/lib/api";
import { cn } from "@/lib/utils";

const GITHUB_REPO_URL = "https://github.com/Ayesha-Rimione/Alohomora-";

function GitHubIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
    </svg>
  );
}

interface SiteFooterProps {
  variant?: "landing" | "app";
  night?: boolean;
  className?: string;
}

export function SiteFooter({ variant = "landing", night = false, className }: SiteFooterProps) {
  const year = new Date().getFullYear();

  if (variant === "app") {
    return (
      <footer
        className={cn(
          "border-t border-gold-muted/25 bg-card/75 backdrop-blur-sm",
          className,
        )}
      >
        <div className="mx-auto flex max-w-[1440px] flex-col gap-4 px-4 py-6 sm:px-6 lg:flex-row lg:items-center lg:justify-between xl:px-8">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
            <LogoLockup size={28} wordmarkClassName="text-base" />
            <span className="hidden text-gold-muted/50 sm:inline" aria-hidden>
              |
            </span>
            <p className="text-sm text-muted-foreground">
              Career readiness, skill verification & academic planning for university students.
            </p>
          </div>

          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            <Link to="/dashboard" className="font-medium text-foreground/80 hover:text-plum hover:underline">
              Great Hall
            </Link>
            <Link to="/map" className="font-medium text-foreground/80 hover:text-plum hover:underline">
              Marauder Map
            </Link>
            <Link to="/opportunities" className="font-medium text-foreground/80 hover:text-plum hover:underline">
              Opportunities
            </Link>
            <Link to="/professor" className="font-medium text-foreground/80 hover:text-plum hover:underline">
              Professor Who?
            </Link>
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-medium text-plum hover:underline"
            >
              <GitHubIcon className="size-4" />
              GitHub
              <ArrowUpRight className="size-3.5" aria-hidden />
            </a>
            <span className="text-xs text-muted-foreground">
              © {year} Alohomora!
            </span>
          </nav>
        </div>
      </footer>
    );
  }

  return (
    <footer
      className={cn(
        "border-t backdrop-blur-sm",
        night
          ? "border-[#e9c46a]/25 bg-[#070918]/90 text-[#f6ecd2]"
          : "border-gold-muted/30 bg-card/85",
        className,
      )}
    >
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 md:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,0.75fr))]">
          <div className="space-y-3">
            <LogoLockup size={34} wordmarkClassName={night ? "text-lg text-[#ffe3a1]" : "text-lg"} />
            <p className={cn("max-w-sm text-sm leading-relaxed", night ? "text-[#f6ecd2]/80" : "text-muted-foreground")}>
              Career readiness, skill verification, and academic planning built to help university students bridge lectures and industry.
            </p>
            <div className="pt-1">
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  "inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-semibold transition-colors",
                  night
                    ? "border-[#e9c46a]/45 bg-[#10142e] text-[#ffe3a1] hover:border-[#e9c46a]"
                    : "border-border bg-background text-foreground hover:border-gold-muted hover:text-plum",
                )}
              >
                <GitHubIcon className="size-4" />
                <span>View Source on GitHub</span>
                <ArrowUpRight className={cn("size-3.5", night ? "text-[#e9c46a]" : "text-muted-foreground")} aria-hidden />
              </a>
            </div>
          </div>

          <div className="space-y-3">
            <h2 className={cn("font-display text-sm font-bold uppercase tracking-wider", night ? "text-[#ffe3a1]" : "text-foreground")}>
              Career Portals
            </h2>
            <ul className={cn("space-y-2 text-sm", night ? "text-[#f6ecd2]/80 [&>li>a:hover]:text-[#ffe3a1]" : "text-muted-foreground [&>li>a:hover]:text-plum")}>
              <li>
                <Link to="/map" className="hover:underline">
                  The Marauder Map
                </Link>
              </li>
              <li>
                <Link to="/potion-lab" className="hover:underline">
                  Potion Lab
                </Link>
              </li>
              <li>
                <Link to="/opportunities" className="hover:underline">
                  Accio Opportunities
                </Link>
              </li>
              <li>
                <Link to="/restricted-section" className="hover:underline">
                  The Restricted Section
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h2 className={cn("font-display text-sm font-bold uppercase tracking-wider", night ? "text-[#ffe3a1]" : "text-foreground")}>
              Academic Suite
            </h2>
            <ul className={cn("space-y-2 text-sm", night ? "text-[#f6ecd2]/80 [&>li>a:hover]:text-[#ffe3a1]" : "text-muted-foreground [&>li>a:hover]:text-plum")}>
              <li>
                <Link to="/spellbook" className="hover:underline">
                  Spellbook
                </Link>
              </li>
              <li>
                <Link to="/grades" className="hover:underline">
                  Accio Grades
                </Link>
              </li>
              <li>
                <Link to="/marauder-mode" className="hover:underline">
                  Marauder Mode
                </Link>
              </li>
              <li>
                <Link to="/professor" className="hover:underline">
                  Professor Who?
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h2 className={cn("font-display text-sm font-bold uppercase tracking-wider", night ? "text-[#ffe3a1]" : "text-foreground")}>
              Account
            </h2>
            <ul className={cn("space-y-2 text-sm", night ? "text-[#f6ecd2]/80 [&>li>a:hover]:text-[#ffe3a1]" : "text-muted-foreground [&>li>a:hover]:text-plum")}>
              <li>
                <Link to="/dashboard" className="hover:underline">
                  The Great Hall
                </Link>
              </li>
              <li>
                <Link to="/onboarding" className="hover:underline">
                  Student Onboarding
                </Link>
              </li>
              <li>
                <Link to="/login" search={{ redirect: undefined }} className="hover:underline">
                  Sign In
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:underline">
                  Create Account
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className={cn("mt-8 flex flex-col gap-2 border-t pt-6 text-sm sm:flex-row sm:items-center sm:justify-between", night ? "border-[#e9c46a]/20 text-[#f6ecd2]/75" : "border-border/70 text-muted-foreground")}>
          <p>© {year} Alohomora! · All rights reserved.</p>
          <p className="text-xs sm:text-sm">
            {USE_MOCK_API
              ? "Interactive demo mode enabled · Sample job listings and sponsor cards are marked inline."
              : "Academic records, skills, and roadmaps sync with your student account."}
          </p>
        </div>
      </div>
    </footer>
  );
}
