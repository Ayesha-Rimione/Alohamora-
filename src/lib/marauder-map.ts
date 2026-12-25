import { COMPETITIONS, type CompetitionDef } from "@/data/competitions";
import { IUBAT_CSE_B231_CURRICULUM } from "@/data/iubat-curriculum";
import { OPPORTUNITIES, type OpportunityDef } from "@/data/opportunities";
import { RESOURCES, type ResourceDef } from "@/data/resources";
import {
  CAREERS,
  computeCoverage,
  getCareer,
  getSkill,
  SKILLS,
  type CareerDef,
  type SkillStatus,
} from "@/data/skills";
import type { EvidenceItem, MapPayload } from "@/lib/api/types";
import { calculateCGPA, type CourseRecord } from "@/lib/cgpa";
import type { Profile, SkillEntry } from "@/state/app-state";

export type MapRegionKey =
  | "career"
  | "skills"
  | "competitions"
  | "opportunities"
  | "courses"
  | "projects"
  | "resources";

export type LandmarkVisualType =
  | "castle" // STRICTLY reserved for the single Central Career Goal Castle
  | "pavilion" // Competitions & Hackathons tournament tent
  | "guildhall" // Jobs & Internships trade hall
  | "obelisk" // Skills Hub stone plaza
  | "academy" // Courses & Learning university hall
  | "workshop" // Projects & Portfolio workshop cottage
  | "library"; // Learning Resources gabled manor

export type MapWaypointKind =
  | "career_castle"
  | "region_hub"
  | "skill"
  | "competition"
  | "opportunity"
  | "course"
  | "project"
  | "resource";

export interface MapRegionDef {
  id: MapRegionKey;
  label: string;
  subtitle: string;
  hubX: number;
  hubY: number;
  landmark: LandmarkVisualType;
  radiusX: number;
  radiusY: number;
}

export interface MapWaypoint {
  id: string;
  region: MapRegionKey;
  kind: MapWaypointKind;
  landmark?: LandmarkVisualType;
  x: number;
  y: number;
  title: string;
  subtitle: string;
  statusText: string;
  statusTone: "completed" | "developing" | "missing" | "info";
  description: string;
  isRequiredForRole?: boolean;
  isDemoData?: boolean;
  // Detailed structured payloads for NodeInspector
  skillDetail?: {
    skillId: string;
    name: string;
    category: string;
    level: number; // 0-4
    status: SkillStatus;
    why: string;
    quest: string;
    evidences: Array<{ title: string; url: string; verified: boolean; type?: string }>;
    matchedCourses: Array<{ code: string; name: string; grade: string; credits: number; status: string }>;
    recommendedResource?: { title: string; url: string; price: string } | undefined;
  };
  courseDetail?: {
    code: string;
    name: string;
    credits: number;
    semester: string;
    status: "completed" | "not_completed" | "catalog";
    grade?: string;
    rating?: number;
    topics?: string;
  };
  projectDetail?: {
    kind: "evidence" | "portfolio_link" | "quest";
    skillId?: string;
    skillName?: string;
    url?: string;
    verified: boolean;
    prompt?: string;
  };
  opportunityDetail?: {
    opp: OpportunityDef;
    matchedSkills: string[];
    missingSkills: string[];
  };
  competitionDetail?: {
    comp: CompetitionDef;
    matchedSkills: string[];
    missingSkills: string[];
  };
  resourceDetail?: {
    res: ResourceDef;
    skillName: string;
    closesGap: boolean;
  };
  careerDetail?: {
    role: CareerDef;
    coveragePercent: number;
    evidencePercent: number;
    demonstratedCount: number;
    developingCount: number;
    missingCount: number;
    evidenceCount: number;
    cgpa: number;
    earnedCredits: number;
    isOnboarded: boolean;
  };
}

export interface MapRoad {
  id: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  curveOffset: number;
  tier: "primary" | "secondary" | "spur";
  region: MapRegionKey;
  hasBridgeDot?: boolean;
}

export interface MapDecorFeature {
  id: string;
  kind: "compass" | "mountains" | "forest" | "river" | "pond" | "bridge";
  x: number;
  y: number;
  scale?: number;
  rotation?: number;
}

export interface MarauderMapGraph {
  role: CareerDef;
  coveragePercent: number;
  evidencePercent: number;
  demonstratedCount: number;
  developingCount: number;
  missingCount: number;
  evidenceCount: number;
  regions: MapRegionDef[];
  waypoints: MapWaypoint[];
  roads: MapRoad[];
  decor: MapDecorFeature[];
}

export const WORLD_BOUNDS = {
  minX: -1000,
  minY: -680,
  maxX: 1000,
  maxY: 680,
  width: 2000,
  height: 1360,
} as const;

export const REGION_LAYOUT: Record<MapRegionKey, MapRegionDef> = {
  career: {
    id: "career",
    label: "Your Career Goal",
    subtitle: "Central Destination",
    hubX: 0,
    hubY: -255,
    landmark: "castle",
    radiusX: 200,
    radiusY: 160,
  },
  competitions: {
    id: "competitions",
    label: "Competitions & Hackathons",
    subtitle: "Tournaments & Sprints",
    hubX: -560,
    hubY: -280,
    landmark: "pavilion",
    radiusX: 260,
    radiusY: 190,
  },
  opportunities: {
    id: "opportunities",
    label: "Jobs & Internships",
    subtitle: "Guild & Career Postings",
    hubX: -630,
    hubY: 145,
    landmark: "guildhall",
    radiusX: 270,
    radiusY: 200,
  },
  skills: {
    id: "skills",
    label: "Skills Hub",
    subtitle: "Core Abilities & Proof",
    hubX: 0,
    hubY: 345,
    landmark: "obelisk",
    radiusX: 300,
    radiusY: 215,
  },
  courses: {
    id: "courses",
    label: "Courses & Learning",
    subtitle: "University Curriculum",
    hubX: 560,
    hubY: -275,
    landmark: "academy",
    radiusX: 280,
    radiusY: 195,
  },
  projects: {
    id: "projects",
    label: "Projects & Portfolio",
    subtitle: "Built & Planned Work",
    hubX: 650,
    hubY: 120,
    landmark: "workshop",
    radiusX: 260,
    radiusY: 195,
  },
  resources: {
    id: "resources",
    label: "Learning Resources",
    subtitle: "Curated Guides & Docs",
    hubX: 485,
    hubY: 430,
    landmark: "library",
    radiusX: 265,
    radiusY: 185,
  },
};

export const MAP_DECOR_FEATURES: MapDecorFeature[] = [
  { id: "compass-nw", kind: "compass", x: -835, y: -515, scale: 1.05 },
  // Northern horizon mountains
  { id: "mtn-nw", kind: "mountains", x: -585, y: -545, scale: 1.1 },
  { id: "mtn-nc1", kind: "mountains", x: -240, y: -560, scale: 1.0 },
  { id: "mtn-nc2", kind: "mountains", x: 245, y: -555, scale: 1.05 },
  { id: "mtn-ne", kind: "mountains", x: 640, y: -535, scale: 1.15 },
  { id: "mtn-e", kind: "mountains", x: 875, y: -175, scale: 0.85 },
  // Forests framing paths
  { id: "for-1", kind: "forest", x: -845, y: -115, scale: 0.9 },
  { id: "for-2", kind: "forest", x: -315, y: -395, scale: 0.85 },
  { id: "for-3", kind: "forest", x: -305, y: -45, scale: 0.85 },
  { id: "for-4", kind: "forest", x: 295, y: -390, scale: 0.85 },
  { id: "for-5", kind: "forest", x: 330, y: -45, scale: 0.8 },
  { id: "for-6", kind: "forest", x: -790, y: 455, scale: 0.95 },
  { id: "for-7", kind: "forest", x: 195, y: 545, scale: 0.85 },
  { id: "for-8", kind: "forest", x: 840, y: 390, scale: 0.9 },
  // Winding river & pond & footbridges
  { id: "river-main", kind: "river", x: 0, y: 0, scale: 1 },
  { id: "pond-sw", kind: "pond", x: -265, y: 385, scale: 1 },
  { id: "bridge-south", kind: "bridge", x: -18, y: 120, scale: 1, rotation: -8 },
  { id: "bridge-east", kind: "bridge", x: 242, y: 82, scale: 1, rotation: 22 },
];

const COURSE_SKILL_KEYWORDS: Array<{ skillId: string; keywords: string[] }> = [
  { skillId: "python", keywords: ["python", "programming", "software", "scripting"] },
  { skillId: "data-handling", keywords: ["data", "statistics", "analytics", "mining"] },
  { skillId: "ml-fundamentals", keywords: ["machine learning", "artificial intelligence", "neural", "pattern"] },
  { skillId: "model-evaluation", keywords: ["machine learning", "artificial intelligence", "evaluation"] },
  { skillId: "sql", keywords: ["database", "dbms", "sql", "information system"] },
  { skillId: "apis-deployment", keywords: ["web", "software engineering", "network", "distributed", "cloud"] },
  { skillId: "js-fundamentals", keywords: ["web", "javascript", "internet"] },
  { skillId: "react", keywords: ["web", "frontend", "interface", "human computer"] },
  { skillId: "problem-solving", keywords: ["algorithm", "data structure", "discrete", "programming c", "c++"] },
  { skillId: "statistics", keywords: ["statistic", "probability", "calculus", "linear algebra", "numerical"] },
  { skillId: "system-design", keywords: ["operating system", "architecture", "software engineering", "system"] },
  { skillId: "communication", keywords: ["english", "communication", "ethics", "technical writing"] },
];

function findCoursesForSkill(skillId: string, courses: CourseRecord[]) {
  const mapping = COURSE_SKILL_KEYWORDS.find((m) => m.skillId === skillId);
  if (!mapping) return [];
  return courses
    .filter((c) => {
      const hay = `${c.code} ${c.name}`.toLowerCase();
      return mapping.keywords.some((kw) => hay.includes(kw));
    })
    .map((c) => ({
      code: c.code,
      name: c.name,
      grade: c.grade || "In progress",
      credits: c.credits,
      status: c.status ?? "completed",
    }));
}

function fanPositions(
  cx: number,
  cy: number,
  count: number,
  rx: number,
  ry: number,
  startDeg: number,
  endDeg: number,
): Array<{ x: number; y: number }> {
  if (count <= 0) return [];
  if (count === 1) {
    const rad = (((startDeg + endDeg) / 2) * Math.PI) / 180;
    return [{ x: Math.round(cx + Math.cos(rad) * rx), y: Math.round(cy + Math.sin(rad) * ry) }];
  }
  const out: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const deg = startDeg + (endDeg - startDeg) * t;
    const rad = (deg * Math.PI) / 180;
    out.push({
      x: Math.round(cx + Math.cos(rad) * rx),
      y: Math.round(cy + Math.sin(rad) * ry),
    });
  }
  return out;
}

export interface BuildMapInput {
  roleId?: string;
  roles?: CareerDef[];
  profile: Profile;
  skills: Record<string, SkillEntry>;
  courses: CourseRecord[];
  onboarded: boolean;
  liveMap?: MapPayload | null;
  skillEvidences?: Record<string, EvidenceItem[]>;
}

export function buildMarauderMapGraph(input: BuildMapInput): MarauderMapGraph {
  const roleCatalog = input.roles && input.roles.length > 0 ? input.roles : CAREERS;
  const role =
    roleCatalog.find((r) => r.id === input.roleId) ??
    getCareer(input.roleId || input.profile.targetRole || "aiml");

  // Merge local + backend skill assessment cleanly
  const mergedSkills: Record<
    string,
    Omit<SkillEntry, "level"> & { level: number; evidences: EvidenceItem[] }
  > = {};
  for (const def of SKILLS) {
    const local = input.skills[def.id];
    const liveDetail = input.liveMap?.details?.find((d) => d.skillId === def.id);
    const extraEvs = input.skillEvidences?.[def.id] ?? [];
    const level = liveDetail ? liveDetail.assessedLevel : (local?.level ?? (local?.status === "demonstrated" ? 4 : local?.status === "developing" ? 2 : 0));
    const status: SkillStatus =
      liveDetail?.status ??
      local?.status ??
      (level >= 4 ? "demonstrated" : level > 0 ? "developing" : "missing");
    const evidenceText = local?.evidence || extraEvs[0]?.url || extraEvs[0]?.title || "";
    mergedSkills[def.id] = {
      level,
      status,
      confidence: local?.confidence ?? level,
      evidence: evidenceText,
      evidences: extraEvs,
    };
  }

  const coverage = computeCoverage(role.id, mergedSkills);
  const coveragePercent = input.liveMap?.coveragePercent ?? coverage.percent;
  const evidenceCount =
    input.liveMap?.evidenceCount ??
    role.required.filter((id) => {
      const sk = mergedSkills[id];
      return Boolean(sk?.evidence?.trim() || (sk?.evidences?.length ?? 0) > 0);
    }).length;
  const evidencePercent =
    input.liveMap?.evidencePercent ??
    (role.required.length > 0 ? Math.round((evidenceCount / role.required.length) * 100) : 0);

  const cgpaResult = calculateCGPA(input.courses, input.profile.gradeScale);

  const waypoints: MapWaypoint[] = [];
  const roads: MapRoad[] = [];

  // ── 1. CENTRAL CAREER CASTLE (THE ONLY CASTLE) ────────────────────────────
  const castleRegion = REGION_LAYOUT.career;
  waypoints.push({
    id: `castle-${role.id}`,
    region: "career",
    kind: "career_castle",
    landmark: "castle",
    x: castleRegion.hubX,
    y: castleRegion.hubY,
    title: role.title,
    subtitle: "Your Career Goal",
    statusText: `${coveragePercent}% coverage · ${evidenceCount}/${role.required.length} proof`,
    statusTone: coveragePercent >= 80 ? "completed" : coveragePercent > 0 ? "developing" : "missing",
    description: role.blurb,
    careerDetail: {
      role,
      coveragePercent,
      evidencePercent,
      demonstratedCount: input.liveMap?.demonstratedCount ?? coverage.demonstrated,
      developingCount: input.liveMap?.developingCount ?? coverage.developing,
      missingCount: input.liveMap?.missingCount ?? coverage.missing,
      evidenceCount,
      cgpa: cgpaResult.cgpa,
      earnedCredits: cgpaResult.totalCredits,
      isOnboarded: input.liveMap?.isOnboarded ?? input.onboarded,
    },
  });

  // Main cartographic trunk roads from Central Castle to all 6 regions
  const trunkConfigs: Array<{ key: MapRegionKey; curveOffset: number; hasBridgeDot?: boolean }> = [
    { key: "competitions", curveOffset: -36 },
    { key: "opportunities", curveOffset: -45 },
    { key: "skills", curveOffset: 28, hasBridgeDot: true },
    { key: "courses", curveOffset: -36 },
    { key: "projects", curveOffset: -45 },
    { key: "resources", curveOffset: 42, hasBridgeDot: true },
  ];

  for (const cfg of trunkConfigs) {
    const reg = REGION_LAYOUT[cfg.key];
    roads.push({
      id: `road-castle-${cfg.key}`,
      fromX: castleRegion.hubX,
      fromY: castleRegion.hubY,
      toX: reg.hubX,
      toY: reg.hubY,
      curveOffset: cfg.curveOffset,
      tier: "primary",
      region: cfg.key,
      hasBridgeDot: cfg.hasBridgeDot ?? false,
    });
  }

  // Secondary cross-region connecting trails (Skills->Courses, Skills->Projects, Jobs->Projects)
  roads.push(
    {
      id: "road-comp-jobs",
      fromX: REGION_LAYOUT.competitions.hubX,
      fromY: REGION_LAYOUT.competitions.hubY,
      toX: REGION_LAYOUT.opportunities.hubX,
      toY: REGION_LAYOUT.opportunities.hubY,
      curveOffset: -25,
      tier: "secondary",
      region: "opportunities",
    },
    {
      id: "road-skills-jobs",
      fromX: REGION_LAYOUT.skills.hubX,
      fromY: REGION_LAYOUT.skills.hubY,
      toX: REGION_LAYOUT.opportunities.hubX,
      toY: REGION_LAYOUT.opportunities.hubY,
      curveOffset: 30,
      tier: "secondary",
      region: "skills",
    },
    {
      id: "road-courses-projects",
      fromX: REGION_LAYOUT.courses.hubX,
      fromY: REGION_LAYOUT.courses.hubY,
      toX: REGION_LAYOUT.projects.hubX,
      toY: REGION_LAYOUT.projects.hubY,
      curveOffset: 25,
      tier: "secondary",
      region: "projects",
    },
    {
      id: "road-skills-resources",
      fromX: REGION_LAYOUT.skills.hubX,
      fromY: REGION_LAYOUT.skills.hubY,
      toX: REGION_LAYOUT.resources.hubX,
      toY: REGION_LAYOUT.resources.hubY,
      curveOffset: 22,
      tier: "secondary",
      region: "resources",
    },
    {
      id: "road-projects-resources",
      fromX: REGION_LAYOUT.projects.hubX,
      fromY: REGION_LAYOUT.projects.hubY,
      toX: REGION_LAYOUT.resources.hubX,
      toY: REGION_LAYOUT.resources.hubY,
      curveOffset: 24,
      tier: "secondary",
      region: "resources",
    },
  );

  // ── 2. SKILLS HUB & INDIVIDUAL SKILL WAYPOINTS ────────────────────────────
  const skillsReg = REGION_LAYOUT.skills;
  const requiredSet = new Set(role.required);
  const extraUserSkills = SKILLS.filter(
    (s) => !requiredSet.has(s.id) && (mergedSkills[s.id]?.level ?? 0) > 0,
  );
  const skillDefsToShow = [
    ...role.required.map((id) => getSkill(id)).filter((s): s is NonNullable<typeof s> => Boolean(s)),
    ...extraUserSkills.slice(0, 4),
  ];

  const reqDoneCount = role.required.filter((id) => mergedSkills[id]?.status === "demonstrated").length;
  waypoints.push({
    id: "hub-skills",
    region: "skills",
    kind: "region_hub",
    landmark: "obelisk",
    x: skillsReg.hubX,
    y: skillsReg.hubY,
    title: "Skills",
    subtitle: "Your Power",
    statusText: `${reqDoneCount}/${role.required.length} core demonstrated`,
    statusTone: reqDoneCount === role.required.length ? "completed" : reqDoneCount > 0 ? "developing" : "missing",
    description:
      "Core competencies mapped to your selected career destination. Self-assessed ratings stay clearly separate from proof-backed evidence.",
  });

  // Position skill waypoints in an amphitheater around Skills Hub
  const upperArc = skillDefsToShow.slice(0, Math.min(6, skillDefsToShow.length));
  const lowerArc = skillDefsToShow.slice(6);
  const skillCoords = [
    ...fanPositions(skillsReg.hubX, skillsReg.hubY, upperArc.length, 210, 125, -155, -25),
    ...fanPositions(skillsReg.hubX, skillsReg.hubY, lowerArc.length, 225, 130, 22, 158),
  ];

  skillDefsToShow.forEach((sk, idx) => {
    const pos = skillCoords[idx] ?? { x: skillsReg.hubX, y: skillsReg.hubY + 90 };
    const stateEntry = mergedSkills[sk.id]!;
    const evidences: Array<{ title: string; url: string; verified: boolean; type?: string }> = [
      ...stateEntry.evidences.map((e) => ({
        title: e.title || e.url || "Submitted artifact",
        url: e.url,
        verified: Boolean(e.verified),
        ...(e.type ? { type: e.type } : {}),
      })),
    ];
    if (evidences.length === 0 && stateEntry.evidence.trim()) {
      evidences.push({
        title: "Portfolio / Evidence link",
        url: stateEntry.evidence.trim(),
        verified: false,
      });
    }
    const matchedCourses = findCoursesForSkill(sk.id, input.courses);
    const matchingResource = RESOURCES.find((r) => r.skillId === sk.id);

    const statusTone: MapWaypoint["statusTone"] =
      stateEntry.status === "demonstrated"
        ? "completed"
        : stateEntry.status === "developing"
          ? "developing"
          : "missing";

    const statusText =
      stateEntry.status === "demonstrated"
        ? `Demonstrated · L${stateEntry.level}/4${evidences.length ? " · Proof" : ""}`
        : stateEntry.status === "developing"
          ? `Developing · L${stateEntry.level}/4`
          : "Needs evidence";

    waypoints.push({
      id: `skill-${sk.id}`,
      region: "skills",
      kind: "skill",
      x: pos.x,
      y: pos.y,
      title: sk.name,
      subtitle: sk.category,
      statusText,
      statusTone,
      description: sk.why,
      isRequiredForRole: requiredSet.has(sk.id),
      skillDetail: {
        skillId: sk.id,
        name: sk.name,
        category: sk.category,
        level: stateEntry.level,
        status: stateEntry.status,
        why: sk.why,
        quest: sk.quest,
        evidences,
        matchedCourses,
        recommendedResource: matchingResource
          ? { title: matchingResource.title, url: matchingResource.url, price: matchingResource.price }
          : sk.resource,
      },
    });

    roads.push({
      id: `spur-skill-${sk.id}`,
      fromX: skillsReg.hubX,
      fromY: skillsReg.hubY,
      toX: pos.x,
      toY: pos.y,
      curveOffset: idx % 2 === 0 ? 14 : -14,
      tier: "spur",
      region: "skills",
    });
  });

  // ── 3. COURSES & LEARNING ─────────────────────────────────────────────────
  const coursesReg = REGION_LAYOUT.courses;
  const completedCourses = input.courses.filter((c) => c.status !== "not_completed");
  waypoints.push({
    id: "hub-courses",
    region: "courses",
    kind: "region_hub",
    landmark: "academy",
    x: coursesReg.hubX,
    y: coursesReg.hubY,
    title: "Courses & Learning",
    subtitle: input.courses.length > 0 ? `${completedCourses.length} Completed · ${cgpaResult.totalCredits} cr` : "Add Courses in Onboarding",
    statusText: cgpaResult.totalCredits > 0 ? `CGPA ${cgpaResult.cgpa.toFixed(2)}` : `${input.courses.length} saved`,
    statusTone: completedCourses.length > 0 ? "completed" : "info",
    description:
      input.courses.length > 0
        ? `Displaying your ${input.courses.length} recorded university courses alongside relevant IUBAT B231 CSE curriculum courses.`
        : "No courses recorded yet. Highlighting relevant courses from the IUBAT B231 CSE curriculum.",
  });

  // Prefer user's actual courses first; supplement up to 6 with role-relevant curriculum courses
  const userCodes = new Set(input.courses.map((c) => c.code.toUpperCase()));
  const roleKeywords = role.required.flatMap(
    (sid) => COURSE_SKILL_KEYWORDS.find((m) => m.skillId === sid)?.keywords ?? [],
  );
  const matchedCatalog = IUBAT_CSE_B231_CURRICULUM.filter((c) => {
    if (userCodes.has(c.code.toUpperCase())) return false;
    const hay = `${c.name} ${c.description}`.toLowerCase();
    return roleKeywords.some((kw) => hay.includes(kw));
  }).slice(0, Math.max(0, 6 - Math.min(6, input.courses.length)));

  const courseItems = [
    ...input.courses.slice(0, 6).map((c) => ({
      id: `course-${c.code.replace(/\s+/g, "-")}`,
      code: c.code,
      name: c.name,
      credits: c.credits,
      semester: c.semester,
      status: (c.status === "not_completed" ? "not_completed" : "completed") as "completed" | "not_completed",
      grade: c.grade,
      rating: c.rating,
      topics: IUBAT_CSE_B231_CURRICULUM.find((item) => item.code.toUpperCase() === c.code.toUpperCase())?.topics,
    })),
    ...matchedCatalog.map((c) => ({
      id: `catalog-${c.code.replace(/\s+/g, "-")}`,
      code: c.code,
      name: c.name,
      credits: c.credits,
      semester: `Sem ${c.semester}`,
      status: "catalog" as const,
      grade: undefined,
      rating: undefined,
      topics: c.topics,
    })),
  ];

  const courseCoords = fanPositions(coursesReg.hubX, coursesReg.hubY, courseItems.length, 215, 130, -145, 75);
  courseItems.forEach((c, idx) => {
    const pos = courseCoords[idx] ?? { x: coursesReg.hubX + 140, y: coursesReg.hubY };
    const statusText =
      c.status === "completed"
        ? `Grade ${c.grade} · ${c.credits} cr`
        : c.status === "not_completed"
          ? `In progress · ${c.credits} cr`
          : `Curriculum · Sem ${c.semester.replace(/\D+/g, "")} · ${c.credits} cr`;

    waypoints.push({
      id: c.id,
      region: "courses",
      kind: "course",
      x: pos.x,
      y: pos.y,
      title: `${c.code}: ${c.name}`,
      subtitle: c.semester,
      statusText,
      statusTone: c.status === "completed" ? "completed" : c.status === "not_completed" ? "developing" : "info",
      description:
        c.status === "catalog"
          ? `IUBAT B231 curriculum course aligned with ${role.title}.`
          : `Recorded in your academic transcript (${c.credits} credits).`,
      courseDetail: {
        code: c.code,
        name: c.name,
        credits: c.credits,
        semester: c.semester,
        status: c.status,
        ...(c.grade ? { grade: c.grade } : {}),
        ...(typeof c.rating === "number" ? { rating: c.rating } : {}),
        ...(c.topics ? { topics: c.topics } : {}),
      },
    });
    roads.push({
      id: `spur-${c.id}`,
      fromX: coursesReg.hubX,
      fromY: coursesReg.hubY,
      toX: pos.x,
      toY: pos.y,
      curveOffset: 14,
      tier: "spur",
      region: "courses",
    });
  });

  // ── 4. PROJECTS & PORTFOLIO ───────────────────────────────────────────────
  const projectsReg = REGION_LAYOUT.projects;
  const projectNodes: Array<{
    id: string;
    title: string;
    subtitle: string;
    statusText: string;
    statusTone: MapWaypoint["statusTone"];
    description: string;
    projectDetail: NonNullable<MapWaypoint["projectDetail"]>;
  }> = [];

  if (input.profile.links && input.profile.links.trim()) {
    projectNodes.push({
      id: "proj-portfolio-link",
      title: "Student Portfolio / GitHub",
      subtitle: "Profile Link",
      statusText: "Linked · Unverified",
      statusTone: "developing",
      description: "Primary portfolio or GitHub repository linked from your student profile.",
      projectDetail: {
        kind: "portfolio_link",
        url: input.profile.links.trim(),
        verified: false,
      },
    });
  }

  for (const sk of SKILLS) {
    const entry = mergedSkills[sk.id];
    if (!entry) continue;
    for (const ev of entry.evidences) {
      if (projectNodes.length >= 4) break;
      projectNodes.push({
        id: `proj-ev-${ev.id}`,
        title: ev.title || `${sk.name} Project`,
        subtitle: sk.name,
        statusText: ev.verified ? "Verified proof" : "Submitted proof",
        statusTone: "completed",
        description: ev.notes || `Student-submitted evidence demonstrating ${sk.name}.`,
        projectDetail: {
          kind: "evidence",
          skillId: sk.id,
          skillName: sk.name,
          url: ev.url,
          verified: Boolean(ev.verified),
        },
      });
    }
  }

  // Fill remaining slots with role-matched project quests for missing/developing skills
  for (const reqId of role.required) {
    if (projectNodes.length >= 5) break;
    const sk = getSkill(reqId);
    const entry = mergedSkills[reqId];
    if (!sk || !entry || entry.status === "demonstrated") continue;
    projectNodes.push({
      id: `proj-quest-${sk.id}`,
      title: `Build: ${sk.name}`,
      subtitle: "Suggested Quest",
      statusText: "Next project to build",
      statusTone: "missing",
      description: sk.quest,
      projectDetail: {
        kind: "quest",
        skillId: sk.id,
        skillName: sk.name,
        verified: false,
        prompt: sk.quest,
      },
    });
  }

  const submittedProjectsCount = projectNodes.filter((p) => p.projectDetail.kind !== "quest").length;
  waypoints.push({
    id: "hub-projects",
    region: "projects",
    kind: "region_hub",
    landmark: "workshop",
    x: projectsReg.hubX,
    y: projectsReg.hubY,
    title: "Projects & Portfolio",
    subtitle: `${submittedProjectsCount} Linked · ${projectNodes.length - submittedProjectsCount} Suggested`,
    statusText: submittedProjectsCount > 0 ? `${submittedProjectsCount} active proof` : "Build first project",
    statusTone: submittedProjectsCount > 0 ? "developing" : "missing",
    description:
      "Real portfolio artifacts and skill evidence attached to your profile, paired with hands-on quests to close remaining gaps.",
  });

  const projCoords = fanPositions(projectsReg.hubX, projectsReg.hubY, projectNodes.length, 200, 125, -70, 95);
  projectNodes.forEach((p, idx) => {
    const pos = projCoords[idx] ?? { x: projectsReg.hubX + 130, y: projectsReg.hubY };
    waypoints.push({
      id: p.id,
      region: "projects",
      kind: "project",
      x: pos.x,
      y: pos.y,
      title: p.title,
      subtitle: p.subtitle,
      statusText: p.statusText,
      statusTone: p.statusTone,
      description: p.description,
      projectDetail: p.projectDetail,
    });
    roads.push({
      id: `spur-${p.id}`,
      fromX: projectsReg.hubX,
      fromY: projectsReg.hubY,
      toX: pos.x,
      toY: pos.y,
      curveOffset: 12,
      tier: "spur",
      region: "projects",
    });
  });

  // ── 5. JOBS & INTERNSHIPS (SAMPLE / DEMO RANKED BY SKILL MATCH) ───────────
  const jobsReg = REGION_LAYOUT.opportunities;
  const scoredOpps = OPPORTUNITIES.map((opp) => {
    const matchedSkills = opp.skills.filter((sid) => {
      const st = mergedSkills[sid]?.status;
      return st === "demonstrated" || st === "developing";
    });
    const missingSkills = opp.skills.filter((sid) => !matchedSkills.includes(sid));
    const roleBoost = opp.skills.filter((sid) => requiredSet.has(sid)).length;
    return { opp, matchedSkills, missingSkills, score: matchedSkills.length * 2 + roleBoost };
  })
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  waypoints.push({
    id: "hub-opportunities",
    region: "opportunities",
    kind: "region_hub",
    landmark: "guildhall",
    x: jobsReg.hubX,
    y: jobsReg.hubY,
    title: "Jobs & Internships",
    subtitle: `${scoredOpps.length} Matched Roles (Sample)`,
    statusText: `${scoredOpps[0]?.matchedSkills.length ?? 0}/${scoredOpps[0]?.opp.skills.length ?? 0} top skill match`,
    statusTone: "info",
    isDemoData: true,
    description:
      "Sample internship and junior role listings ranked against your current skills and target career path. Sample listings only — not live job openings.",
  });

  const jobCoords = fanPositions(jobsReg.hubX, jobsReg.hubY, scoredOpps.length, 210, 140, 110, 265);
  scoredOpps.forEach(({ opp, matchedSkills, missingSkills }, idx) => {
    const pos = jobCoords[idx] ?? { x: jobsReg.hubX - 150, y: jobsReg.hubY };
    const ratio = `${matchedSkills.length}/${opp.skills.length} skills`;
    waypoints.push({
      id: `opp-${opp.id}`,
      region: "opportunities",
      kind: "opportunity",
      x: pos.x,
      y: pos.y,
      title: opp.role,
      subtitle: `${opp.company} · Sample`,
      statusText: `${ratio} · ${opp.location}`,
      statusTone: matchedSkills.length >= Math.ceil(opp.skills.length * 0.6) ? "completed" : matchedSkills.length > 0 ? "developing" : "missing",
      description: opp.why,
      isDemoData: true,
      opportunityDetail: {
        opp,
        matchedSkills,
        missingSkills,
      },
    });
    roads.push({
      id: `spur-opp-${opp.id}`,
      fromX: jobsReg.hubX,
      fromY: jobsReg.hubY,
      toX: pos.x,
      toY: pos.y,
      curveOffset: -14,
      tier: "spur",
      region: "opportunities",
    });
  });

  // ── 6. COMPETITIONS & HACKATHONS ──────────────────────────────────────────
  const compReg = REGION_LAYOUT.competitions;
  const scoredComps = COMPETITIONS.map((comp) => {
    const matchedSkills = comp.skills.filter((sid) => {
      const st = mergedSkills[sid]?.status;
      return st === "demonstrated" || st === "developing";
    });
    const missingSkills = comp.skills.filter((sid) => !matchedSkills.includes(sid));
    const roleMatch = comp.roles.includes(role.id) ? 3 : 0;
    return { comp, matchedSkills, missingSkills, score: roleMatch + matchedSkills.length };
  })
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  waypoints.push({
    id: "hub-competitions",
    region: "competitions",
    kind: "region_hub",
    landmark: "pavilion",
    x: compReg.hubX,
    y: compReg.hubY,
    title: "Competitions & Hackathons",
    subtitle: `${scoredComps.length} Events for ${role.title}`,
    statusText: `${scoredComps.filter((c) => c.comp.roles.includes(role.id)).length} role-aligned`,
    statusTone: "info",
    isDemoData: true,
    description:
      "Programming contests, AI datathons, and hackathons aligned with your target career path to help build real team experience and portfolio proof.",
  });

  const compCoords = fanPositions(compReg.hubX, compReg.hubY, scoredComps.length, 215, 130, 120, 250);
  scoredComps.forEach(({ comp, matchedSkills, missingSkills }, idx) => {
    const pos = compCoords[idx] ?? { x: compReg.hubX - 140, y: compReg.hubY - 70 };
    waypoints.push({
      id: comp.id,
      region: "competitions",
      kind: "competition",
      x: pos.x,
      y: pos.y,
      title: comp.title,
      subtitle: `${comp.kind} · ${comp.scope}`,
      statusText: `${matchedSkills.length}/${comp.skills.length} skills ready`,
      statusTone: matchedSkills.length > 0 ? "developing" : "info",
      description: comp.summary,
      isDemoData: comp.isSampleSchedule,
      competitionDetail: {
        comp,
        matchedSkills,
        missingSkills,
      },
    });
    roads.push({
      id: `spur-${comp.id}`,
      fromX: compReg.hubX,
      fromY: compReg.hubY,
      toX: pos.x,
      toY: pos.y,
      curveOffset: 14,
      tier: "spur",
      region: "competitions",
    });
  });

  // ── 7. LEARNING RESOURCES (FREE-FIRST, MATCHED TO GAPS) ───────────────────
  const resReg = REGION_LAYOUT.resources;
  const scoredRes = RESOURCES.map((res) => {
    const skillEntry = mergedSkills[res.skillId];
    const inRole = requiredSet.has(res.skillId);
    const closesGap = inRole && skillEntry?.status !== "demonstrated";
    const freeBonus = res.price === "Free" ? 2 : 0;
    const score = (closesGap ? 6 : inRole ? 3 : 0) + freeBonus;
    return { res, closesGap, score };
  })
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  waypoints.push({
    id: "hub-resources",
    region: "resources",
    kind: "region_hub",
    landmark: "library",
    x: resReg.hubX,
    y: resReg.hubY,
    title: "Resources & Guides",
    subtitle: `${scoredRes.filter((r) => r.res.price === "Free").length} Free · ${scoredRes.filter((r) => r.closesGap).length} Gap Picks`,
    statusText: "Matched to missing skills",
    statusTone: "info",
    description:
      "Curated courses and official documentation prioritized to close your open skill gaps—never ranking paid offers above free guides.",
  });

  const resCoords = fanPositions(resReg.hubX, resReg.hubY, scoredRes.length, 210, 115, -35, 130);
  scoredRes.forEach(({ res, closesGap }, idx) => {
    const pos = resCoords[idx] ?? { x: resReg.hubX + 120, y: resReg.hubY + 40 };
    const skDef = getSkill(res.skillId);
    waypoints.push({
      id: `res-${res.id}`,
      region: "resources",
      kind: "resource",
      x: pos.x,
      y: pos.y,
      title: res.title,
      subtitle: `${res.provider} · ${res.price}`,
      statusText: closesGap ? `Closes gap: ${skDef?.name ?? res.skillId}` : `${res.difficulty} · ~${res.hours}h`,
      statusTone: closesGap ? "developing" : "completed",
      description: res.why,
      resourceDetail: {
        res,
        skillName: skDef?.name ?? res.skillId,
        closesGap,
      },
    });
    roads.push({
      id: `spur-${res.id}`,
      fromX: resReg.hubX,
      fromY: resReg.hubY,
      toX: pos.x,
      toY: pos.y,
      curveOffset: -12,
      tier: "spur",
      region: "resources",
    });
  });

  return {
    role,
    coveragePercent,
    evidencePercent,
    demonstratedCount: input.liveMap?.demonstratedCount ?? coverage.demonstrated,
    developingCount: input.liveMap?.developingCount ?? coverage.developing,
    missingCount: input.liveMap?.missingCount ?? coverage.missing,
    evidenceCount,
    regions: Object.values(REGION_LAYOUT),
    waypoints,
    roads,
    decor: MAP_DECOR_FEATURES,
  };
}
