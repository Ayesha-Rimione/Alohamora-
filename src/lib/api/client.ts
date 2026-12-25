// Real HTTP client for the Node.js + MySQL backend (built separately).
// Authenticates with an httpOnly session cookie, so every request sends
// credentials: "include" — never tokens in localStorage.

import {
  ApiError,
  type AlohomoraApi,
  type AuthApi,
  type AuthUser,
  type RegisterInput,
  type UserProfile,
  type UniversityInfo,
  type CurriculumCoursePayload,
  type SkillEntryPayload,
  type EvidenceItem,
  type EvidenceType,
  type MapPayload,
  type OnboardingState,
  type SaveOnboardingPayload,
  type PlanResponse,
  type DeadlineRecord,
  type ActivityResponse,
} from "./types";
import type { CourseRecord, CGPAResult } from "@/lib/cgpa";
import type { CareerDef } from "@/data/skills";
import type { Opportunity } from "@/data/opportunities";
import type { Resource } from "@/data/resources";
import type { DemoDeadline } from "@/data/academic";

const API_URL = import.meta.env.VITE_API_URL ?? "/api";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      credentials: "include",
      headers: init?.body ? { "Content-Type": "application/json" } : undefined,
      ...init,
    });
  } catch {
    throw new ApiError("network", "Can't reach the server. Check your connection and try again.");
  }
  if (!res.ok) {
    let code: ApiError["code"] = "unknown";
    let message = "Something went wrong. Please try again.";
    try {
      const body = (await res.json()) as { code?: string; message?: string };
      if (body.code) code = body.code as ApiError["code"];
      if (body.message) message = body.message;
    } catch {
      // Non-JSON error body
    }
    throw new ApiError(code, message, res.status);
  }
  if (res.status === 204) return undefined as T;
  const json = (await res.json()) as any;
  if (json && typeof json === "object" && "data" in json && Array.isArray(json.data)) {
    return json.data as T;
  }
  return json as T;
}

let cachedUser: AuthUser | null | undefined;

const auth: AuthApi = {
  async register(input: RegisterInput) {
    await request<void>("/auth/register", { method: "POST", body: JSON.stringify(input) });
  },
  async verifyEmail(email: string, code: string) {
    const user = await request<AuthUser>("/auth/verify-email", {
      method: "POST",
      body: JSON.stringify({ email, code }),
    });
    cachedUser = user;
    return user;
  },
  async resendCode(email: string) {
    await request<void>("/auth/resend-code", { method: "POST", body: JSON.stringify({ email }) });
  },
  async login(identifier: string, password: string) {
    const user = await request<AuthUser>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ identifier, password }),
    });
    cachedUser = user;
    return user;
  },
  async logout() {
    await request<void>("/auth/logout", { method: "POST" });
    cachedUser = undefined;
  },
  async requestPasswordReset(email: string) {
    await request<void>("/auth/forgot-password", { method: "POST", body: JSON.stringify({ email }) });
  },
  async resetPassword(token: string, newPassword: string) {
    await request<void>("/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ token, newPassword }),
    });
  },
  async getCurrentUser() {
    if (cachedUser !== undefined) return cachedUser;
    try {
      cachedUser = await request<AuthUser | null>("/auth/me");
    } catch {
      cachedUser = null;
    }
    return cachedUser;
  },
};

export const realApi: AlohomoraApi = {
  auth,

  user: {
    async getProfile() {
      return request<UserProfile | null>("/me");
    },
    async updateProfile(patch: Partial<UserProfile>) {
      const updated = await request<UserProfile>("/me/profile", {
        method: "PUT",
        body: JSON.stringify(patch),
      });
      cachedUser = updated;
      return updated;
    },
    async uploadAvatar(input: File | string) {
      if (typeof input === "string") {
        const res = await request<{ avatarUrl: string | null }>("/me/avatar", {
          method: "POST",
          body: JSON.stringify({ avatarUrl: input }),
        });
        cachedUser = undefined;
        return res;
      }
      const form = new FormData();
      form.append("avatar", input);
      let res: Response;
      try {
        res = await fetch(`${API_URL}/me/avatar`, {
          method: "POST",
          credentials: "include",
          body: form,
        });
      } catch {
        throw new ApiError("network", "Can't reach the server. Check your connection and try again.");
      }
      if (!res.ok) {
        let message = "Could not upload profile photo.";
        try {
          const body = (await res.json()) as { message?: string };
          if (body.message) message = body.message;
        } catch {
          // ignore
        }
        throw new ApiError("validation", message, res.status);
      }
      const data = (await res.json()) as { avatarUrl: string | null };
      cachedUser = undefined;
      return data;
    },
    async deleteAvatar() {
      const res = await request<{ avatarUrl: string | null }>("/me/avatar", {
        method: "DELETE",
      });
      cachedUser = undefined;
      return res;
    },
    async getUniversities() {
      return request<UniversityInfo[]>("/universities");
    },
  },

  courses: {
    async getCourses() {
      return request<CourseRecord[]>("/courses");
    },
    async addCourse(course: Omit<CourseRecord, "id">) {
      return request<CourseRecord>("/courses", {
        method: "POST",
        body: JSON.stringify(course),
      });
    },
    async updateCourse(id: string, patch: Partial<CourseRecord>) {
      return request<CourseRecord>(`/courses/${id}`, {
        method: "PUT",
        body: JSON.stringify(patch),
      });
    },
    async deleteCourse(id: string) {
      return request<void>(`/courses/${id}`, { method: "DELETE" });
    },
    async getCurriculum(params?: { semester?: number; q?: string }) {
      const q = new URLSearchParams();
      if (params?.semester !== undefined) q.set("semester", String(params.semester));
      if (params?.q) q.set("q", params.q);
      const qs = q.toString() ? `?${q.toString()}` : "";
      return request<CurriculumCoursePayload[]>(`/curriculum${qs}`);
    },
  },

  cgpa: {
    async getCgpa() {
      return request<CGPAResult>("/me/cgpa");
    },
  },

  roles: {
    async getRoles() {
      return request<CareerDef[]>("/roles");
    },
    async getRole(id: string) {
      return request<CareerDef>(`/roles/${id}`);
    },
  },

  skills: {
    async getSkills() {
      return request<Record<string, SkillEntryPayload>>("/me/skills");
    },
    async updateSkill(skillId: string, entry: Partial<SkillEntryPayload>) {
      return request<SkillEntryPayload>(`/me/skills/${skillId}`, {
        method: "PUT",
        body: JSON.stringify(entry),
      });
    },
    async deleteSkill(skillId: string) {
      return request<void>(`/me/skills/${skillId}`, { method: "DELETE" });
    },
    async addEvidence(
      skillId: string,
      ev: { type?: EvidenceType; title?: string; url?: string; notes?: string },
    ) {
      return request<EvidenceItem>(`/me/skills/${skillId}/evidence`, {
        method: "POST",
        body: JSON.stringify(ev),
      });
    },
    async deleteEvidence(id: string) {
      return request<void>(`/evidence/${id}`, { method: "DELETE" });
    },
  },

  map: {
    async getMap(roleId?: string) {
      const qs = roleId ? `?roleId=${encodeURIComponent(roleId)}` : "";
      return request<MapPayload>(`/me/map${qs}`);
    },
  },

  plan: {
    async getPlan(roleId: string, hoursPerWeek: number, regenerate = false) {
      const qs = `roleId=${encodeURIComponent(roleId)}&hours=${hoursPerWeek}${regenerate ? "&regenerate=true" : ""}`;
      return request<PlanResponse>(`/me/plan?${qs}`);
    },
    async regeneratePlan(roleId: string, hoursPerWeek: number) {
      return request<PlanResponse>("/me/plan/regenerate", {
        method: "POST",
        body: JSON.stringify({ roleId, hoursPerWeek }),
      });
    },
    async updateSettings(settings: { hoursPerWeek: number; roleId?: string }) {
      return request<void>("/me/plan/settings", {
        method: "PUT",
        body: JSON.stringify(settings),
      });
    },
    async toggleTask(
      taskId: string,
      patch: boolean | { done?: boolean; day?: string; minutes?: number; week?: number },
    ) {
      const body = typeof patch === "boolean" ? { done: patch } : patch;
      return request<void>(`/me/plan/tasks/${taskId}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      });
    },
  },

  opportunities: {
    async getOpportunities(filters) {
      const q = new URLSearchParams();
      if (filters?.type) q.set("type", filters.type);
      if (filters?.query) q.set("q", filters.query);
      const qs = q.toString() ? `?${q.toString()}` : "";
      return request<Opportunity[]>(`/opportunities${qs}`);
    },
    async getResources(filters) {
      const q = new URLSearchParams();
      if (filters?.tag) q.set("tag", filters.tag);
      if (filters?.price) q.set("price", filters.price);
      const qs = q.toString() ? `?${q.toString()}` : "";
      return request<Resource[]>(`/resources${qs}`);
    },
    async addBookmark(itemId: string, itemType: "opportunity" | "resource") {
      return request<void>("/bookmarks", {
        method: "POST",
        body: JSON.stringify({ itemId, itemType }),
      });
    },
    async removeBookmark(itemId: string) {
      return request<void>(`/bookmarks/${itemId}`, { method: "DELETE" });
    },
  },

  deadlines: {
    async getDeadlines() {
      return request<DeadlineRecord[]>("/me/deadlines");
    },
    async addDeadline(deadline: Omit<DeadlineRecord, "id" | "status">) {
      return request<DeadlineRecord>("/me/deadlines", {
        method: "POST",
        body: JSON.stringify(deadline),
      });
    },
    async updateDeadline(id: string, patch: Partial<DeadlineRecord>) {
      return request<DeadlineRecord>(`/me/deadlines/${id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
    },
    async deleteDeadline(id: string) {
      return request<void>(`/me/deadlines/${id}`, { method: "DELETE" });
    },
  },

  activity: {
    async getActivity() {
      return request<ActivityResponse>("/me/activity");
    },
  },

  chat: {
    async sendMessage(message: string, context?: { course?: string; role?: string }) {
      return request<{ reply: string; sources?: string[] }>("/chat", {
        method: "POST",
        body: JSON.stringify({ message, ...context }),
      });
    },
  },

  onboarding: {
    async getState() {
      return request<OnboardingState | null>("/onboarding");
    },
    async saveState(input: SaveOnboardingPayload) {
      return request<{ success: boolean }>("/onboarding", {
        method: "POST",
        body: JSON.stringify(input),
      });
    },
  },

  // Backwards-compatible shortcuts
  register: auth.register,
  verifyEmail: auth.verifyEmail,
  resendCode: auth.resendCode,
  login: auth.login,
  logout: auth.logout,
  requestPasswordReset: auth.requestPasswordReset,
  getCurrentUser: auth.getCurrentUser,
};
