import { cn } from "@/lib/utils";

/**
 * Consistent technology and competency icons for every skill across Alohomora!
 * Renders crisp inline brand/domain vectors inside a harmonized container.
 */

interface SkillBadgeStyle {
  bg: string;
  fg: string;
  border: string;
}

const STYLE_BY_ID: Record<string, SkillBadgeStyle> = {
  python: { bg: "bg-[#3776AB]/12", fg: "text-[#2B5B84]", border: "border-[#3776AB]/30" },
  "js-fundamentals": { bg: "bg-[#F7DF1E]/25", fg: "text-[#6A5700]", border: "border-[#D9BC00]/45" },
  react: { bg: "bg-[#087EA4]/12", fg: "text-[#087EA4]", border: "border-[#087EA4]/30" },
  "css-design": { bg: "bg-[#264DE4]/12", fg: "text-[#1D40AF]", border: "border-[#264DE4]/30" },
  "node-backend": { bg: "bg-[#3C873A]/12", fg: "text-[#2B6E29]", border: "border-[#3C873A]/30" },
  "mobile-flutter": { bg: "bg-[#02569B]/12", fg: "text-[#02569B]", border: "border-[#02569B]/30" },
  sql: { bg: "bg-[#00648B]/12", fg: "text-[#00587A]", border: "border-[#00648B]/30" },
  "data-handling": { bg: "bg-[#150458]/10", fg: "text-[#39228C]", border: "border-[#39228C]/25" },
  statistics: { bg: "bg-[#0F766E]/12", fg: "text-[#0F766E]", border: "border-[#0F766E]/30" },
  "data-viz": { bg: "bg-[#D97706]/12", fg: "text-[#92400E]", border: "border-[#D97706]/30" },
  "ml-fundamentals": { bg: "bg-[#7C3AED]/12", fg: "text-[#5B21B6]", border: "border-[#7C3AED]/30" },
  "model-evaluation": { bg: "bg-[#9333EA]/12", fg: "text-[#6B21A8]", border: "border-[#9333EA]/30" },
  "apis-deployment": { bg: "bg-[#0284C7]/12", fg: "text-[#0369A1]", border: "border-[#0284C7]/30" },
  "system-design": { bg: "bg-[#4338CA]/12", fg: "text-[#3730A3]", border: "border-[#4338CA]/30" },
  testing: { bg: "bg-[#15803D]/12", fg: "text-[#166534]", border: "border-[#15803D]/30" },
  "git-collab": { bg: "bg-[#F05032]/12", fg: "text-[#B93820]", border: "border-[#F05032]/30" },
  figma: { bg: "bg-[#A259FF]/12", fg: "text-[#7A2CE0]", border: "border-[#A259FF]/30" },
  prototyping: { bg: "bg-[#EC4899]/12", fg: "text-[#9D174D]", border: "border-[#EC4899]/30" },
  "ux-research": { bg: "bg-[#0D9488]/12", fg: "text-[#115E59]", border: "border-[#0D9488]/30" },
  "portfolio-projects": { bg: "bg-[#B45309]/12", fg: "text-[#92400E]", border: "border-[#B45309]/30" },
  "problem-solving": { bg: "bg-[#1E40AF]/12", fg: "text-[#1E3A8A]", border: "border-[#1E40AF]/30" },
  communication: { bg: "bg-[#475569]/12", fg: "text-[#334155]", border: "border-[#475569]/30" },
};

const DEFAULT_STYLE: SkillBadgeStyle = {
  bg: "bg-gold/15",
  fg: "text-plum",
  border: "border-gold-muted/35",
};

function renderSkillGlyph(id: string) {
  switch (id) {
    case "python":
      return (
        <svg viewBox="0 0 24 24" className="size-full" fill="none" aria-hidden="true">
          <path
            d="M11.9 2.5C7.9 2.5 8.2 4.2 8.2 4.2V6.1H12.1V6.8H6.5C6.5 6.8 3.5 6.5 3.5 10.6C3.5 14.7 6.1 14.5 6.1 14.5H7.7V12.5C7.7 12.5 7.6 9.8 10.4 9.8H14.2C14.2 9.8 16.5 9.8 16.5 7.5V4.6C16.5 4.6 16.8 2.5 11.9 2.5Z"
            fill="#3776AB"
          />
          <circle cx="9.8" cy="4.4" r="0.85" fill="#FFF" />
          <path
            d="M12.1 21.5C16.1 21.5 15.8 19.8 15.8 19.8V17.9H11.9V17.2H17.5C17.5 17.2 20.5 17.5 20.5 13.4C20.5 9.3 17.9 9.5 17.9 9.5H16.3V11.5C16.3 11.5 16.4 14.2 13.6 14.2H9.8C9.8 14.2 7.5 14.2 7.5 16.5V19.4C7.5 19.4 7.2 21.5 12.1 21.5Z"
            fill="#E0AE1B"
          />
          <circle cx="14.2" cy="19.6" r="0.85" fill="#FFF" />
        </svg>
      );

    case "js-fundamentals":
      return (
        <svg viewBox="0 0 24 24" className="size-full" fill="none" aria-hidden="true">
          <rect x="2.5" y="2.5" width="19" height="19" rx="3.5" fill="#F7DF1E" stroke="#C4A600" strokeWidth="1" />
          <path d="M11 16.2c0 1.4-.8 2.1-2.1 2.1-.9 0-1.5-.4-1.9-1l1.1-.7c.2.4.4.6.8.6.4 0 .6-.2.6-.9V11H11v5.2Zm2.4.1c.3.6.9 1 1.8 1 .9 0 1.4-.4 1.4-1 0-.6-.4-.9-1.3-1.2l-.5-.2c-1.3-.5-2-1.2-2-2.4 0-1.3 1-2.2 2.5-2.2 1.1 0 1.9.4 2.3 1.3l-1.2.8c-.3-.5-.6-.7-1.1-.7-.5 0-.8.3-.8.7 0 .5.3.7 1.1 1l.5.2c1.5.6 2.2 1.2 2.2 2.5 0 1.5-1.1 2.4-2.8 2.4-1.6 0-2.6-.7-3.1-1.7l1-.5Z" fill="#231F20" />
        </svg>
      );

    case "react":
      return (
        <svg viewBox="0 0 24 24" className="size-full" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="2.1" fill="#087EA4" />
          <ellipse cx="12" cy="12" rx="9.2" ry="3.7" stroke="#087EA4" strokeWidth="1.5" />
          <ellipse cx="12" cy="12" rx="9.2" ry="3.7" stroke="#087EA4" strokeWidth="1.5" transform="rotate(60 12 12)" />
          <ellipse cx="12" cy="12" rx="9.2" ry="3.7" stroke="#087EA4" strokeWidth="1.5" transform="rotate(120 12 12)" />
        </svg>
      );

    case "node-backend":
      return (
        <svg viewBox="0 0 24 24" className="size-full" fill="none" aria-hidden="true">
          <path d="M12 2.4 20.3 7.2v9.6L12 21.6 3.7 16.8V7.2L12 2.4Z" fill="#3C873A" />
          <path d="M9.3 15.3V8.7l5.4 6.6V8.7" stroke="#FFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case "css-design":
      return (
        <svg viewBox="0 0 24 24" className="size-full" fill="none" aria-hidden="true">
          <path d="M4 3.5h16l-1.5 15.2L12 20.8l-6.5-2.1L4 3.5Z" fill="#264DE4" />
          <path d="M12 5v14.3l5.1-1.6L18.3 5H12Z" fill="#2965F1" />
          <path d="M7.5 8.5h9l-.3 2.5H12l3.9 1.6-.4 3.8-3.5 1.1-3.5-1.1-.2-2h2l.1.8 1.6.5 1.6-.5.2-1.7H7.8l-.3-5Z" fill="#FFF" />
        </svg>
      );

    case "mobile-flutter":
      return (
        <svg viewBox="0 0 24 24" className="size-full" fill="none" aria-hidden="true">
          <path d="M14.3 3 5.2 12.1l2.8 2.8L19.9 3h-5.6Z" fill="#47C5FB" />
          <path d="M14.3 11.4 9.5 16.2l2.8 2.8 7.6-7.6h-5.6Z" fill="#47C5FB" />
          <path d="M12.3 19 15 21.7h4.9l-4.8-4.8-2.8 2.1Z" fill="#00569E" />
        </svg>
      );

    case "sql":
      return (
        <svg viewBox="0 0 24 24" className="size-full" fill="none" aria-hidden="true">
          <ellipse cx="12" cy="6.2" rx="7.2" ry="2.7" stroke="currentColor" strokeWidth="1.7" />
          <path d="M4.8 6.2v11.6c0 1.5 3.2 2.7 7.2 2.7s7.2-1.2 7.2-2.7V6.2" stroke="currentColor" strokeWidth="1.7" />
          <path d="M4.8 10.2c0 1.5 3.2 2.7 7.2 2.7s7.2-1.2 7.2-2.7" stroke="currentColor" strokeWidth="1.5" />
          <path d="M4.8 14.1c0 1.5 3.2 2.7 7.2 2.7s7.2-1.2 7.2-2.7" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );

    case "git-collab":
      return (
        <svg viewBox="0 0 24 24" className="size-full" fill="none" aria-hidden="true">
          <path
            d="M21.2 11.1 12.9 2.8a1.3 1.3 0 0 0-1.8 0L9.4 4.5l2.2 2.2a1.6 1.6 0 0 1 2 2l2.1 2.1a1.6 1.6 0 1 1-.9.9l-2-2v5.1a1.6 1.6 0 1 1-1.3 0V9.6a1.6 1.6 0 0 1-.9-2.1L8.4 5.4l-5.6 5.7a1.3 1.3 0 0 0 0 1.8l8.3 8.3a1.3 1.3 0 0 0 1.8 0l8.3-8.3a1.3 1.3 0 0 0 0-1.8Z"
            fill="#F05032"
          />
        </svg>
      );

    case "figma":
      return (
        <svg viewBox="0 0 24 24" className="size-full" fill="none" aria-hidden="true">
          <path d="M9 2.5h3v6H9a3 3 0 0 1 0-6Z" fill="#F24E1E" />
          <path d="M12 2.5h3a3 3 0 0 1 0 6h-3v-6Z" fill="#FF7262" />
          <path d="M9 8.5h3v6H9a3 3 0 0 1 0-6Z" fill="#A259FF" />
          <circle cx="15" cy="11.5" r="3" fill="#1ABCFE" />
          <path d="M9 14.5h3v3a3 3 0 1 1-3-3Z" fill="#0ACF83" />
        </svg>
      );

    case "ml-fundamentals":
      return (
        <svg viewBox="0 0 24 24" className="size-full" fill="none" aria-hidden="true">
          <circle cx="5.5" cy="7" r="2.1" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="5.5" cy="17" r="2.1" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="12" cy="12" r="2.3" stroke="currentColor" strokeWidth="1.7" fill="currentColor" fillOpacity="0.15" />
          <circle cx="18.5" cy="7" r="2.1" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="18.5" cy="17" r="2.1" stroke="currentColor" strokeWidth="1.6" />
          <path d="m7.3 8.1 2.8 2.4m-2.8 5.4 2.8-2.4m3.8-2.8 2.8-2.4m-2.8 5.2 2.8 2.4" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );

    case "model-evaluation":
      return (
        <svg viewBox="0 0 24 24" className="size-full" fill="none" aria-hidden="true">
          <path d="M4.5 16.5a8.5 8.5 0 1 1 15 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="m12 14 4.2-4.6" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
          <circle cx="12" cy="14.2" r="1.6" fill="currentColor" />
        </svg>
      );

    case "data-handling":
      return (
        <svg viewBox="0 0 24 24" className="size-full" fill="none" aria-hidden="true">
          <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" stroke="currentColor" strokeWidth="1.7" />
          <path d="M3.5 9.5h17M9.5 9.5v10M15 9.5v10" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );

    case "data-viz":
      return (
        <svg viewBox="0 0 24 24" className="size-full" fill="none" aria-hidden="true">
          <path d="M4 19.5h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <rect x="5.5" y="12.5" width="3" height="5" rx="0.8" fill="currentColor" fillOpacity="0.65" />
          <rect x="10.5" y="8.5" width="3" height="9" rx="0.8" fill="currentColor" fillOpacity="0.8" />
          <rect x="15.5" y="5.5" width="3" height="12" rx="0.8" fill="currentColor" />
        </svg>
      );

    case "statistics":
      return (
        <svg viewBox="0 0 24 24" className="size-full" fill="none" aria-hidden="true">
          <path d="M3.5 18.5h17" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M4.5 17C7 17 8.5 6.5 12 6.5S17 17 19.5 17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case "apis-deployment":
      return (
        <svg viewBox="0 0 24 24" className="size-full" fill="none" aria-hidden="true">
          <path d="M6.8 18.5h10.7a4 4 0 0 0 .5-7.9A5.5 5.5 0 0 0 7.2 9.4 4.2 4.2 0 0 0 6.8 18.5Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M12 10.5v5m0-5-2 2m2-2 2 2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case "system-design":
      return (
        <svg viewBox="0 0 24 24" className="size-full" fill="none" aria-hidden="true">
          <rect x="9" y="3.5" width="6" height="4.5" rx="1.2" stroke="currentColor" strokeWidth="1.6" />
          <rect x="3.5" y="15.5" width="6" height="4.5" rx="1.2" stroke="currentColor" strokeWidth="1.6" />
          <rect x="14.5" y="15.5" width="6" height="4.5" rx="1.2" stroke="currentColor" strokeWidth="1.6" />
          <path d="M12 8v3.5M6.5 15.5v-2a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v2" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      );

    case "testing":
      return (
        <svg viewBox="0 0 24 24" className="size-full" fill="none" aria-hidden="true">
          <path d="M12 3 5 6v5.5c0 4.6 3 8.4 7 9.5 4-1.1 7-4.9 7-9.5V6l-7-3Z" stroke="currentColor" strokeWidth="1.7" />
          <path d="m8.8 12 2.2 2.2 4.2-4.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case "portfolio-projects":
      return (
        <svg viewBox="0 0 24 24" className="size-full" fill="none" aria-hidden="true">
          <rect x="3.5" y="4.5" width="17" height="14.5" rx="2.5" stroke="currentColor" strokeWidth="1.7" />
          <path d="M3.5 9h17" stroke="currentColor" strokeWidth="1.5" />
          <path d="m9.5 12.2-2.2 1.8 2.2 1.8m5-3.6 2.2 1.8-2.2 1.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case "ux-research":
      return (
        <svg viewBox="0 0 24 24" className="size-full" fill="none" aria-hidden="true">
          <circle cx="10.5" cy="10.5" r="5.5" stroke="currentColor" strokeWidth="1.8" />
          <path d="m14.8 14.8 4.7 4.7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <circle cx="10.5" cy="9.5" r="1.5" fill="currentColor" />
        </svg>
      );

    case "prototyping":
      return (
        <svg viewBox="0 0 24 24" className="size-full" fill="none" aria-hidden="true">
          <rect x="4" y="4.5" width="6.5" height="6.5" rx="1.4" stroke="currentColor" strokeWidth="1.6" />
          <rect x="13.5" y="13" width="6.5" height="6.5" rx="1.4" stroke="currentColor" strokeWidth="1.6" />
          <path d="M10.5 7.8h3.5a2 2 0 0 1 2 2v3.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );

    case "communication":
      return (
        <svg viewBox="0 0 24 24" className="size-full" fill="none" aria-hidden="true">
          <path d="M4.5 6.5A2.5 2.5 0 0 1 7 4h10a2.5 2.5 0 0 1 2.5 2.5v7A2.5 2.5 0 0 1 17 16h-5.8l-4 3.5V16H7a2.5 2.5 0 0 1-2.5-2.5v-7Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M8.5 8.8h7m-7 3.2h4.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );

    default:
      // problem-solving & any fallback
      return (
        <svg viewBox="0 0 24 24" className="size-full" fill="none" aria-hidden="true">
          <path d="M9.5 4.5a2.5 2.5 0 0 1 5 0V6h3a1.5 1.5 0 0 1 1.5 1.5v3h1.5a2.5 2.5 0 0 1 0 5H19v3a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 18.5V7.5A1.5 1.5 0 0 1 6.5 6h3V4.5Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
        </svg>
      );
  }
}

interface SkillIconProps {
  skillId: string;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

export function SkillIcon({ skillId, size = "md", className }: SkillIconProps) {
  const palette = STYLE_BY_ID[skillId] ?? DEFAULT_STYLE;
  const dims =
    size === "xs"
      ? "size-5 rounded p-0.5"
      : size === "sm"
        ? "size-7 rounded-lg p-1"
        : size === "lg"
          ? "size-11 rounded-xl p-2"
          : "size-9 rounded-xl p-1.5";

  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center border",
        dims,
        palette.bg,
        palette.fg,
        palette.border,
        className,
      )}
    >
      {renderSkillGlyph(skillId)}
    </span>
  );
}
