import { z } from "zod";

export const updateSkillSchema = z.object({
  level: z.coerce.number().min(0).max(4).optional(),
  status: z.enum(["demonstrated", "developing", "missing"]).optional(),
  confidence: z.coerce.number().min(0).max(5).optional(),
  evidence: z.string().optional(),
});

export const addEvidenceSchema = z
  .object({
    type: z.enum(["project", "coursework", "assessment", "certificate", "other"]).default("project"),
    title: z.string().trim().max(120).optional(),
    url: z.string().trim().url("Please provide a valid URL for your evidence artifact").optional().or(z.literal("")),
    notes: z.string().trim().max(1000).optional(),
  })
  .refine((data) => Boolean(data.url?.trim() || data.title?.trim() || data.notes?.trim()), {
    message: "Provide a project title, description, or URL for your evidence.",
  });

export type UpdateSkillInput = z.infer<typeof updateSkillSchema>;
export type AddEvidenceInput = z.input<typeof addEvidenceSchema>;

