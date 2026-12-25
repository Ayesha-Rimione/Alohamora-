import { z } from "zod";
import { HOGWARTS_HOUSES } from "../auth/auth.schemas";

export const VALID_GRADE_LETTERS = ["A+", "A", "A-", "B+", "B", "B-", "C+", "C", "D", "F"] as const;

export const courseSchema = z
  .object({
    code: z.string().trim().min(2, "Course code required").max(20),
    name: z.string().trim().min(2, "Course name required").max(120),
    credits: z.coerce.number().min(0, "Credits cannot be negative").max(12),
    status: z.enum(["completed", "not_completed"]).default("completed"),
    grade: z.string().trim().max(5).default(""),
    semester: z.string().trim().min(1).default("Current"),
    rating: z.coerce.number().int().min(1).max(5).nullable().optional(),
    confidence: z.coerce.number().int().min(1).max(5).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.status === "completed") {
      const normalized = data.grade.trim().toUpperCase();
      if (!normalized) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["grade"],
          message: "Grade letter is required for completed courses.",
        });
      } else if (!VALID_GRADE_LETTERS.includes(normalized as (typeof VALID_GRADE_LETTERS)[number])) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["grade"],
          message: `Invalid grade letter '${data.grade}'.`,
        });
      }
    }
  });

export const updateCourseSchema = z
  .object({
    code: z.string().trim().min(2).max(20).optional(),
    name: z.string().trim().min(2).max(120).optional(),
    credits: z.coerce.number().min(0).max(12).optional(),
    status: z.enum(["completed", "not_completed"]).optional(),
    grade: z.string().trim().max(5).optional(),
    semester: z.string().trim().min(1).optional(),
    rating: z.coerce.number().int().min(1).max(5).nullable().optional(),
    confidence: z.coerce.number().int().min(1).max(5).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.status === "completed" && data.grade !== undefined) {
      const normalized = data.grade.trim().toUpperCase();
      if (!normalized || !VALID_GRADE_LETTERS.includes(normalized as (typeof VALID_GRADE_LETTERS)[number])) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["grade"],
          message: "Please select a valid academic grade for a completed course.",
        });
      }
    }
  });

export const semesterSchema = z.object({
  name: z.string().trim().min(2, "Semester name required"),
  term: z.string().optional(),
  year: z.coerce.number().optional(),
  orderIndex: z.coerce.number().default(0),
});

export const targetCgpaSchema = z.object({
  targetCgpa: z.coerce.number().min(0).max(4.0),
  upcomingCredits: z.coerce.number().min(1).max(200).default(15),
});

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).optional(),
  house: z.enum(HOGWARTS_HOUSES).optional(),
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
  onboarded: z.boolean().optional(),
});

export type CourseInput = z.infer<typeof courseSchema>;
export type UpdateCourseInput = z.infer<typeof updateCourseSchema>;
export type SemesterInput = z.infer<typeof semesterSchema>;
export type TargetCgpaInput = z.infer<typeof targetCgpaSchema>;
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;

