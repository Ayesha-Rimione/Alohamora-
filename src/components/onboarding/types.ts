import type { EvidenceType } from "@/lib/api/types";

export const ONBOARDING_STEPS = [
  { title: "Meet Your Owl", short: "Welcome" },
  { title: "About You", short: "Profile" },
  { title: "Academic Record", short: "Courses" },
  { title: "Your Skills", short: "Skills" },
  { title: "Choose Destination", short: "Goal" },
  { title: "Reveal Your Map", short: "Summary" },
] as const;

export const SEMESTER_OPTIONS = [
  "1st Semester",
  "2nd Semester",
  "3rd Semester",
  "4th Semester",
  "5th Semester",
  "6th Semester",
  "7th Semester",
  "8th Semester",
  "9th Semester",
  "10th Semester",
  "11th Semester",
  "12th Semester",
] as const;

export const DEGREE_PRESETS = [
  "B.Sc. in Computer Science and Engineering",
  "B.Sc. in Software Engineering",
  "B.Sc. in Electrical and Electronic Engineering",
  "B.Sc. in Data Science",
  "BBA / Business Administration",
] as const;

/**
 * Canonical 1-4 proficiency scale matching backend schema & coverage engine (0 = Not assessed, 1-4 = Assessed).
 */
export const PROFICIENCY_LEVELS = [
  {
    level: 1,
    name: "Exploring",
    shortDesc: "Learning basics",
    fullDesc: "Understand core concepts or syntax from lectures, reading, or guided tutorials.",
  },
  {
    level: 2,
    name: "Developing",
    shortDesc: "Guided practice",
    fullDesc: "Can build small exercises or lab tasks with documentation or starter examples.",
  },
  {
    level: 3,
    name: "Practising",
    shortDesc: "Independent work",
    fullDesc: "Can build features, assignments, or scripts independently without step-by-step guides.",
  },
  {
    level: 4,
    name: "Demonstrated",
    shortDesc: "Proven in projects",
    fullDesc: "Applied in completed projects, real deployments, or evaluated coursework.",
  },
] as const;

export const EVIDENCE_TYPE_OPTIONS: { value: EvidenceType; label: string }[] = [
  { value: "project", label: "Project / Repository" },
  { value: "coursework", label: "University Coursework / Lab" },
  { value: "assessment", label: "Assessment / Exam / Contest" },
  { value: "certificate", label: "Course Certificate" },
  { value: "other", label: "Other Artifact" },
];

export interface EvidenceDraftItem {
  id: string;
  skillId: string;
  type: EvidenceType;
  title: string;
  url: string;
  notes: string;
  verified: boolean;
  submittedAt: string;
}

export interface SelectedSkillState {
  level: number; // 1 to 4
  confidence: number; // 1 to 5
  evidences: EvidenceDraftItem[];
}

export function ordinalSemester(sem: number): string {
  const mod100 = sem % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${sem}th Semester`;
  switch (sem % 10) {
    case 1:
      return `${sem}st Semester`;
    case 2:
      return `${sem}nd Semester`;
    case 3:
      return `${sem}rd Semester`;
    default:
      return `${sem}th Semester`;
  }
}

export function parseCurriculumItems(raw?: string | null): string[] {
  if (!raw) return [];
  return raw
    .split(/\n|•/)
    .map((s) => s.trim())
    .filter(Boolean);
}
