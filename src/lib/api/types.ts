// Shared types for the Alohomora! API layer.
// Prepared for Node.js + MySQL backend with HttpOnly session cookies.
// Components never call fetch directly — everything routes through typed API clients.

import type { CourseRecord, CGPAResult } from "@/lib/cgpa";
import type { CareerDef, SkillDef, SkillStatus } from "@/data/skills";
import type { DemoDeadline } from "@/data/academic";
import type { Opportunity } from "@/data/opportunities";
import type { Resource } from "@/data/resources";

export type HogwartsHouse = "gryffindor" | "slytherin" | "hufflepuff" | "ravenclaw";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  university: string;
  studentId: string;
  emailVerified: boolean;
  avatarUrl?: string | null;
  house?: HogwartsHouse | null;
}

export interface UserProfile extends AuthUser {
  house?: HogwartsHouse | null;
  avatarUrl?: string | null;
  degree: string;
  phone?: string;
  academicYear: string;
  semester: string;
  weeklyHours: number;
  targetRole: string;
  links: string;
  targetCgpa?: number;
  upcomingCredits?: number;
  onboarded: boolean;
  gradeScale?: Record<string, number>;
}

export interface UniversityInfo {
  id: string;
  name: string;
  shortName: string;
  domain?: string | null;
  gradingScale: Record<string, number>;
}

export interface CurriculumCoursePayload {
  code: string;
  name: string;
  credits: number;
  semester: number;
  description?: string | null;
  topics?: string | null;
  projects?: string | null;
  co1?: string | null;
  co2?: string | null;
  co3?: string | null;
  co4?: string | null;
  co5?: string | null;
  program?: string;
  curriculumVersion?: string;
}

export interface RegisterInput {
  fullName: string;
  university: string;
  email: string;
  studentId: string;
  password: string;
  house: HogwartsHouse;
  avatarUrl?: string;
}

export type AuthErrorCode =
  | "invalid_credentials"
  | "email_taken"
  | "unverified"
  | "rate_limited"
  | "invalid_code"
  | "validation"
  | "network"
  | "unauthorized"
  | "not_found"
  | "unknown";

export class ApiError extends Error {
  code: AuthErrorCode;
  status?: number;
  details?: unknown;

  constructor(code: AuthErrorCode, message: string, status?: number, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export type EvidenceType = "project" | "coursework" | "assessment" | "certificate" | "other";

export interface SkillEntryPayload {
  level: number; // 0 to 4
  status: SkillStatus;
  confidence: number;
  evidence: string;
  evidences?: EvidenceItem[];
}

export interface EvidenceItem {
  id: string;
  skillId: string;
  type?: EvidenceType;
  title?: string;
  url: string;
  notes?: string;
  submittedAt: string;
  verified: boolean; // Demo/unverified until actual review workflow
}

export interface MapMilestonePayload {
  id: string;
  title: string;
  room: string;
  status: "completed" | "active" | "upcoming";
  skills: string[];
  requirementsDescription?: string;
  isSatisfied?: boolean;
}

export interface MapCoverageDetail {
  skillId: string;
  weight: number;
  targetLevel: number;
  assessedLevel: number;
  ratio: number;
  status: SkillStatus;
  hasEvidence: boolean;
}

export interface MapPayload {
  roleId: string;
  roleTitle: string;
  coveragePercent: number;
  evidencePercent?: number;
  demonstratedCount: number;
  developingCount: number;
  missingCount: number;
  evidenceCount?: number;
  isOnboarded?: boolean;
  currentMilestoneIndex: number;
  milestones: MapMilestonePayload[];
  firstQuest?: { skillId: string; name: string; quest: string } | null;
  details?: MapCoverageDetail[];
}

export interface ChatResponse {
  reply: string;
  sources?: string[];
}

export interface OnboardingState {
  profile: Partial<UserProfile>;
  courses: CourseRecord[];
  skills: Record<string, SkillEntryPayload>;
  targetCgpa: number;
  upcomingCredits: number;
  currentStep?: number;
  onboarded: boolean;
  completedAt?: string | null;
}

export interface SaveOnboardingPayload {
  step?: number;
  house?: HogwartsHouse;
  name?: string;
  studentId?: string;
  university?: string;
  degree?: string;
  phone?: string;
  academicYear?: string;
  semester?: string;
  weeklyHours?: number;
  targetRole?: string;
  links?: string;
  targetCgpa?: number;
  upcomingCredits?: number;
  courses?: Array<{
    code: string;
    name: string;
    credits: number;
    status?: "completed" | "not_completed";
    grade: string;
    semester?: string;
    rating?: number | null;
    confidence?: number;
  }>;
  skills?: Record<string, {
    level: number;
    status?: "demonstrated" | "developing" | "missing";
    confidence?: number;
    evidence?: string;
    evidences?: Array<{
      type?: EvidenceType;
      title?: string;
      url?: string;
      notes?: string;
    }>;
  }>;
  finish?: boolean;
}

export interface OnboardingApi {
  getState(): Promise<OnboardingState | null>;
  saveState(input: SaveOnboardingPayload): Promise<{ success: boolean }>;
}

export interface AuthApi {
  register(input: RegisterInput): Promise<void>;
  verifyEmail(email: string, code: string): Promise<AuthUser>;
  resendCode(email: string): Promise<void>;
  login(identifier: string, password: string): Promise<AuthUser>;
  logout(): Promise<void>;
  requestPasswordReset(email: string): Promise<void>;
  resetPassword(token: string, newPassword: string): Promise<void>;
  getCurrentUser(): Promise<AuthUser | null>;
}

export interface UserApi {
  getProfile(): Promise<UserProfile | null>;
  updateProfile(patch: Partial<UserProfile>): Promise<UserProfile>;
  uploadAvatar(input: File | string): Promise<{ avatarUrl: string | null }>;
  deleteAvatar(): Promise<{ avatarUrl: string | null }>;
  getUniversities(): Promise<UniversityInfo[]>;
}

export interface CoursesApi {
  getCourses(): Promise<CourseRecord[]>;
  addCourse(course: Omit<CourseRecord, "id">): Promise<CourseRecord>;
  updateCourse(id: string, patch: Partial<CourseRecord>): Promise<CourseRecord>;
  deleteCourse(id: string): Promise<void>;
  getCurriculum(params?: { semester?: number; q?: string }): Promise<CurriculumCoursePayload[]>;
}

export interface CgpaApi {
  getCgpa(): Promise<CGPAResult>;
}

export interface RolesApi {
  getRoles(): Promise<CareerDef[]>;
  getRole(id: string): Promise<CareerDef | undefined>;
}

export interface SkillsApi {
  getSkills(): Promise<Record<string, SkillEntryPayload>>;
  updateSkill(skillId: string, entry: Partial<SkillEntryPayload>): Promise<SkillEntryPayload>;
  deleteSkill(skillId: string): Promise<void>;
  addEvidence(skillId: string, evidence: { type?: EvidenceType; title?: string; url?: string; notes?: string }): Promise<EvidenceItem>;
  deleteEvidence(id: string): Promise<void>;
}

export interface MapApi {
  getMap(roleId?: string): Promise<MapPayload>;
}

export interface PlanTaskRecord {
  id: string;
  week: number;
  day: string;
  kind: "Learn" | "Practice" | "Build" | "Share";
  title: string;
  skill: string;
  hours: number;
  minutes: number;
  url?: string;
  reason?: string;
  done: boolean;
}

export interface PlanResponse {
  planId?: string;
  roleId?: string;
  hoursPerWeek?: number;
  tasks: PlanTaskRecord[];
}

export interface PlanApi {
  getPlan(roleId: string, hoursPerWeek: number, regenerate?: boolean): Promise<PlanResponse>;
  regeneratePlan(roleId: string, hoursPerWeek: number): Promise<PlanResponse>;
  updateSettings(settings: { hoursPerWeek: number; roleId?: string }): Promise<void>;
  toggleTask(
    taskId: string,
    patch: boolean | { done?: boolean; day?: string; minutes?: number; week?: number },
  ): Promise<void>;
}

export interface OpportunitiesApi {
  getOpportunities(filters?: { type?: string; query?: string }): Promise<Opportunity[]>;
  getResources(filters?: { tag?: string; price?: string }): Promise<Resource[]>;
  addBookmark(itemId: string, itemType: "opportunity" | "resource"): Promise<void>;
  removeBookmark(itemId: string): Promise<void>;
}

export interface DeadlineRecord {
  id: string;
  title: string;
  course: string;
  date: string;
  time?: string | null;
  type: "assignment" | "quiz" | "exam" | "project" | "lab" | "other";
  status: "pending" | "completed" | "overdue";
  notes?: string | null;
}

export interface DeadlinesApi {
  getDeadlines(): Promise<DeadlineRecord[]>;
  addDeadline(deadline: Omit<DeadlineRecord, "id" | "status">): Promise<DeadlineRecord>;
  updateDeadline(id: string, patch: Partial<DeadlineRecord>): Promise<DeadlineRecord>;
  deleteDeadline(id: string): Promise<void>;
}

export interface ActivityAchievement {
  id: string;
  title: string;
  description: string;
  earned: boolean;
  progressLabel: string;
}

export interface ActivityFeedItem {
  id: string;
  kind: "course" | "skill" | "evidence" | "session" | "deadline" | "chat";
  title: string;
  detail: string;
  at: string;
}

export interface ActivityResponse {
  weeklyHours: number;
  streakDays: number;
  completedQuests: number;
  totalPlanTasksCount?: number;
  completedCoursesCount?: number;
  totalCoursesCount?: number;
  skillsCount?: number;
  evidenceCount?: number;
  completedDeadlinesCount?: number;
  badgesEarnedCount?: number;
  totalBadgesCount?: number;
  achievements?: ActivityAchievement[];
  recentActivity?: ActivityFeedItem[];
}

export interface ActivityApi {
  getActivity(): Promise<ActivityResponse>;
}

export interface ChatApi {
  sendMessage(message: string, context?: { course?: string; role?: string }): Promise<ChatResponse>;
}

export interface AlohomoraApi {
  auth: AuthApi;
  user: UserApi;
  courses: CoursesApi;
  cgpa: CgpaApi;
  roles: RolesApi;
  skills: SkillsApi;
  map: MapApi;
  plan: PlanApi;
  opportunities: OpportunitiesApi;
  deadlines: DeadlinesApi;
  activity: ActivityApi;
  chat: ChatApi;
  onboarding: OnboardingApi;

  // Root backwards-compatibility shortcuts
  register: AuthApi["register"];
  verifyEmail: AuthApi["verifyEmail"];
  resendCode: AuthApi["resendCode"];
  login: AuthApi["login"];
  logout: AuthApi["logout"];
  requestPasswordReset: AuthApi["requestPasswordReset"];
  getCurrentUser: AuthApi["getCurrentUser"];
}
