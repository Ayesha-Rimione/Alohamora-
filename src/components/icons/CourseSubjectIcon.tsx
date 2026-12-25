import {
  Atom,
  BarChart3,
  Binary,
  Blocks,
  BookOpenText,
  BrainCircuit,
  Briefcase,
  CircuitBoard,
  Code2,
  Compass,
  Cpu,
  Database,
  Eye,
  Feather,
  FlaskConical,
  GitFork,
  Globe,
  Laptop,
  Leaf,
  Mic,
  Network,
  Scale,
  ScrollText,
  ServerCog,
  Sigma,
  Terminal,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface CourseSubjectMeta {
  label: string;
  Icon: LucideIcon;
  badgeClass: string;
}

/**
 * Resolves a distinct, recognizable subject icon and color tint from course code & title.
 */
export function getCourseSubjectMeta(code: string, name: string): CourseSubjectMeta {
  const c = code.trim().toUpperCase();
  const n = name.trim().toLowerCase();

  if (n.includes("vision") || n.includes("image processing")) {
    return {
      label: "Computer Vision",
      Icon: Eye,
      badgeClass: "bg-indigo-500/12 text-indigo-800 border-indigo-600/25",
    };
  }
  if (n.includes("machine learning") || n.includes("artificial intelligence") || n.includes("neural") || n.includes("expert system")) {
    return {
      label: "AI & Machine Learning",
      Icon: BrainCircuit,
      badgeClass: "bg-purple-500/12 text-purple-800 border-purple-600/25",
    };
  }
  if (n.includes("data science") || n.includes("statistic") || c.startsWith("STA")) {
    return {
      label: "Data Science & Statistics",
      Icon: BarChart3,
      badgeClass: "bg-teal-500/12 text-teal-800 border-teal-600/25",
    };
  }
  if (n.includes("database") || n.includes("dbms") || n.includes("sql")) {
    return {
      label: "Databases",
      Icon: Database,
      badgeClass: "bg-sky-500/12 text-sky-800 border-sky-600/25",
    };
  }
  if (n.includes("network") || n.includes("data communication")) {
    return {
      label: "Networking",
      Icon: Network,
      badgeClass: "bg-cyan-500/12 text-cyan-800 border-cyan-600/25",
    };
  }
  if (n.includes("web engineering") || n.includes("web development")) {
    return {
      label: "Web Engineering",
      Icon: Globe,
      badgeClass: "bg-blue-500/12 text-blue-800 border-blue-600/25",
    };
  }
  if (n.includes("data structures") || n.includes("algorithm")) {
    return {
      label: "Algorithms & DSA",
      Icon: GitFork,
      badgeClass: "bg-emerald-500/12 text-emerald-800 border-emerald-600/25",
    };
  }
  if (n.includes("software engineering") || n.includes("system analysis")) {
    return {
      label: "Software Engineering",
      Icon: Blocks,
      badgeClass: "bg-violet-500/12 text-violet-800 border-violet-600/25",
    };
  }
  if (n.includes("operating system")) {
    return {
      label: "Operating Systems",
      Icon: ServerCog,
      badgeClass: "bg-slate-500/12 text-slate-800 border-slate-600/25",
    };
  }
  if (n.includes("compiler") || n.includes("theory of computation") || n.includes("assembly")) {
    return {
      label: "Systems & Theory",
      Icon: Binary,
      badgeClass: "bg-zinc-500/12 text-zinc-800 border-zinc-600/25",
    };
  }
  if (n.includes("programming") && n.includes("lab")) {
    return {
      label: "Programming Lab",
      Icon: Terminal,
      badgeClass: "bg-amber-500/12 text-amber-800 border-amber-600/25",
    };
  }
  if (n.includes("programming")) {
    return {
      label: "Programming",
      Icon: Code2,
      badgeClass: "bg-amber-500/12 text-amber-900 border-amber-600/25",
    };
  }
  if (n.includes("microprocessor") || n.includes("architecture") || n.includes("hardware")) {
    return {
      label: "Hardware & Architecture",
      Icon: Cpu,
      badgeClass: "bg-orange-500/12 text-orange-800 border-orange-600/25",
    };
  }
  if (n.includes("circuit") || n.includes("electronics") || n.includes("logic") || c.startsWith("EEN")) {
    return {
      label: "Electronics & Logic",
      Icon: CircuitBoard,
      badgeClass: "bg-rose-500/12 text-rose-800 border-rose-600/25",
    };
  }
  if (c.startsWith("MAT") || n.includes("calculus") || n.includes("algebra") || n.includes("numerical") || n.includes("discrete")) {
    return {
      label: "Mathematics",
      Icon: Sigma,
      badgeClass: "bg-fuchsia-500/12 text-fuchsia-800 border-fuchsia-600/25",
    };
  }
  if (c.startsWith("PHY") || n.includes("physics")) {
    return {
      label: "Physics",
      Icon: Atom,
      badgeClass: "bg-blue-500/12 text-blue-800 border-blue-600/25",
    };
  }
  if (c.startsWith("CHM") || n.includes("chemistry")) {
    return {
      label: "Chemistry",
      Icon: FlaskConical,
      badgeClass: "bg-lime-500/15 text-lime-800 border-lime-600/25",
    };
  }
  if (c.startsWith("ENV") || n.includes("environmental")) {
    return {
      label: "Environmental Science",
      Icon: Leaf,
      badgeClass: "bg-green-500/12 text-green-800 border-green-600/25",
    };
  }
  if (n.includes("thesis") || n.includes("capstone")) {
    return {
      label: "Research & Thesis",
      Icon: ScrollText,
      badgeClass: "bg-gold/25 text-foreground border-gold-muted/40",
    };
  }
  if (n.includes("public speaking") || n.includes("speaking")) {
    return {
      label: "Communication",
      Icon: Mic,
      badgeClass: "bg-pink-500/12 text-pink-800 border-pink-600/25",
    };
  }
  if (c.startsWith("ENG") || c.startsWith("ELP") || n.includes("english")) {
    return {
      label: "English & Writing",
      Icon: Feather,
      badgeClass: "bg-stone-500/12 text-stone-800 border-stone-600/25",
    };
  }
  if (n.includes("ethics") || c.startsWith("PHI")) {
    return {
      label: "Ethics & Philosophy",
      Icon: Scale,
      badgeClass: "bg-amber-500/12 text-amber-900 border-amber-600/25",
    };
  }
  if (c.startsWith("BUS") || n.includes("business")) {
    return {
      label: "Business",
      Icon: Briefcase,
      badgeClass: "bg-emerald-500/12 text-emerald-800 border-emerald-600/25",
    };
  }
  if (c.startsWith("ART") || n.includes("planning")) {
    return {
      label: "Career & Studies",
      Icon: Compass,
      badgeClass: "bg-gold/20 text-foreground border-gold-muted/35",
    };
  }
  if (c.startsWith("CSC") || c.startsWith("CSE")) {
    return {
      label: "Computer Science",
      Icon: Laptop,
      badgeClass: "bg-sky-500/12 text-sky-800 border-sky-600/25",
    };
  }
  return {
    label: "Coursework",
    Icon: BookOpenText,
    badgeClass: "bg-muted text-foreground border-border",
  };
}

interface CourseSubjectIconProps {
  code: string;
  name: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function CourseSubjectIcon({
  code,
  name,
  size = "md",
  className,
}: CourseSubjectIconProps) {
  const { Icon, badgeClass, label } = getCourseSubjectMeta(code, name);
  const boxSize =
    size === "sm" ? "size-8 rounded-lg" : size === "lg" ? "size-12 rounded-2xl" : "size-10 rounded-xl";
  const iconSize = size === "sm" ? "size-4" : size === "lg" ? "size-6" : "size-5";

  return (
    <span
      title={label}
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center border",
        boxSize,
        badgeClass,
        className,
      )}
    >
      <Icon className={iconSize} />
    </span>
  );
}
