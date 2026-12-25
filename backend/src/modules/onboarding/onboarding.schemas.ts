import { z } from "zod";
import { HOGWARTS_HOUSES } from "../auth/auth.schemas";

export const saveOnboardingSchema = z.object({
  step: z.number().int().min(0).max(5).optional(),
  house: z.enum(HOGWARTS_HOUSES).optional(),
  name: z.string().trim().optional(),
  studentId: z.string().trim().optional(),
  university: z.string().trim().optional(),
  degree: z.string().trim().optional(),
  phone: z.string().trim().max(30).optional(),
  academicYear: z.string().trim().optional(),
  semester: z.string().trim().optional(),
  weeklyHours: z.coerce.number().min(1).max(80).optional(),
  targetRole: z.string().trim().optional(),
  links: z.string().trim().optional(),
  targetCgpa: z.coerce.number().min(0).max(4.0).optional(),
  upcomingCredits: z.coerce.number().min(0).max(200).optional(),
  courses: z
    .array(
      z.object({
        code: z.string().trim().min(2),
        name: z.string().trim().min(1),
        credits: z.coerce.number().min(0).max(12),
        status: z.enum(["completed", "not_completed"]).default("completed"),
        grade: z.string().trim().max(5).default(""),
        semester: z.string().trim().optional(),
        rating: z.coerce.number().int().min(1).max(5).nullable().optional(),
        confidence: z.coerce.number().int().min(1).max(5).optional(),
      }),
    )
    .optional(),
  skills: z
    .record(
      z.object({
        level: z.coerce.number().int().min(0).max(4),
        status: z.enum(["demonstrated", "developing", "missing"]).optional(),
        confidence: z.coerce.number().int().min(0).max(5).optional(),
        evidence: z.string().optional(),
        evidences: z
          .array(
            z.object({
              type: z.enum(["project", "coursework", "assessment", "certificate", "other"]).default("project"),
              title: z.string().trim().max(120).optional(),
              url: z.string().trim().optional(),
              notes: z.string().trim().max(1000).optional(),
            }),
          )
          .optional(),
      }),
    )
    .optional(),
  finish: z.boolean().optional(),
});

export type SaveOnboardingInput = z.infer<typeof saveOnboardingSchema>;

