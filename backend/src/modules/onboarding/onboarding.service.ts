import { prisma } from "../../config/prisma";
import { LEVEL_TO_STATUS } from "../../utils/coverage";
import { academicService, findUniversityIdByName } from "../academic/academic.service";
import type { SaveOnboardingInput } from "./onboarding.schemas";

export class OnboardingService {
  async getOnboardingState(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        academicProfile: true,
        onboardingProgress: true,
        courses: { orderBy: { createdAt: "asc" } },
        userSkills: { include: { evidences: { orderBy: { submittedAt: "desc" } } } },
      },
    });

    if (!user) return null;

    const p = user.academicProfile;
    const gradeScale = await academicService.getStudentGradeScale(userId);

    const skillsMap: Record<
      string,
      {
        level: number;
        status: string;
        confidence: number;
        evidence: string;
        evidences: Array<{
          id: string;
          skillId: string;
          type: string;
          title?: string;
          url: string;
          notes?: string;
          verified: boolean;
          submittedAt: string;
        }>;
      }
    > = {};

    for (const us of user.userSkills) {
      skillsMap[us.skillId] = {
        level: us.level,
        status: us.status,
        confidence: us.confidence,
        evidence: us.evidenceSummary || us.evidences[0]?.url || us.evidences[0]?.title || "",
        evidences: us.evidences.map((e) => ({
          id: e.id,
          skillId: e.skillId,
          type: e.type || "project",
          ...(e.title ? { title: e.title } : {}),
          url: e.url ?? "",
          ...(e.notes ? { notes: e.notes } : {}),
          verified: e.verified,
          submittedAt: e.submittedAt.toISOString(),
        })),
      };
    }

    const rawStep = user.onboardingProgress?.currentStep ?? 1;
    const currentStep = Math.max(0, Math.min(5, rawStep - 1));

    return {
      profile: {
        name: user.fullName,
        email: user.email,
        studentId: user.studentId,
        university: user.universityName,
        house: p?.house ?? null,
        degree: p?.degree ?? "",
        phone: p?.phone ?? "",
        academicYear: p?.academicYear ?? "",
        semester: p?.semester ?? "",
        weeklyHours: p?.weeklyHours ?? 8,
        targetRole: p?.targetRole ?? "",
        links: p?.links ?? "",
        gradeScale,
      },
      courses: user.courses.map((c) => ({
        id: c.id,
        code: c.code,
        name: c.name,
        credits: c.credits,
        status: (c.status === "not_completed" ? "not_completed" : "completed") as "completed" | "not_completed",
        grade: c.grade,
        semester: c.semesterName,
        rating: c.rating ?? undefined,
        confidence: c.confidence,
      })),
      skills: skillsMap,
      targetCgpa: p?.targetCgpa ?? 0,
      upcomingCredits: p?.upcomingCredits ?? 0,
      currentStep,
      onboarded: Boolean(p?.onboarded || user.onboardingProgress?.completedAt),
      completedAt: user.onboardingProgress?.completedAt?.toISOString() ?? null,
    };
  }

  async saveOnboardingState(userId: string, input: SaveOnboardingInput) {
    // 1. Update User if name or university provided, keeping universityId linked for grading scale
    if (input.name || input.university) {
      const uniId = input.university ? await findUniversityIdByName(input.university) : undefined;
      await prisma.user.update({
        where: { id: userId },
        data: {
          ...(input.name ? { fullName: input.name } : {}),
          ...(input.university ? { universityName: input.university, universityId: uniId } : {}),
        },
      });
    }

    // 2. Upsert AcademicProfile
    await prisma.academicProfile.upsert({
      where: { userId },
      create: {
        userId,
        house: input.house ?? null,
        degree: input.degree ?? "",
        phone: input.phone ?? null,
        academicYear: input.academicYear ?? "",
        semester: input.semester ?? "",
        weeklyHours: input.weeklyHours ?? 8,
        targetRole: input.targetRole ?? "",
        links: input.links ?? "",
        targetCgpa: input.targetCgpa ?? 0,
        upcomingCredits: input.upcomingCredits ?? 0,
        onboarded: Boolean(input.finish),
      },
      update: {
        ...(input.house !== undefined ? { house: input.house } : {}),
        ...(input.degree !== undefined ? { degree: input.degree } : {}),
        ...(input.phone !== undefined ? { phone: input.phone || null } : {}),
        ...(input.academicYear !== undefined ? { academicYear: input.academicYear } : {}),
        ...(input.semester !== undefined ? { semester: input.semester } : {}),
        ...(input.weeklyHours !== undefined ? { weeklyHours: input.weeklyHours } : {}),
        ...(input.targetRole !== undefined ? { targetRole: input.targetRole } : {}),
        ...(input.links !== undefined ? { links: input.links } : {}),
        ...(input.targetCgpa !== undefined ? { targetCgpa: input.targetCgpa } : {}),
        ...(input.upcomingCredits !== undefined ? { upcomingCredits: input.upcomingCredits } : {}),
        ...(input.finish === true ? { onboarded: true } : {}),
      },
    });

    // 3. Upsert OnboardingProgress
    const stepOneBased = input.step !== undefined ? input.step + 1 : undefined;
    await prisma.onboardingProgress.upsert({
      where: { userId },
      create: {
        userId,
        currentStep: stepOneBased ?? 1,
        completedAt: input.finish ? new Date() : null,
      },
      update: {
        ...(stepOneBased !== undefined ? { currentStep: stepOneBased } : {}),
        ...(input.finish === true ? { completedAt: new Date() } : {}),
      },
    });

    // 4. Upsert Courses if provided
    if (input.courses && input.courses.length > 0) {
      for (const c of input.courses) {
        const normalizedCode = c.code.trim().toUpperCase();
        const status = c.status ?? (c.grade.trim() ? "completed" : "not_completed");
        const normalizedGrade = status === "completed" ? c.grade.trim().toUpperCase() : "";
        const rating = c.rating !== undefined ? c.rating : null;

        const existing = await prisma.course.findUnique({
          where: { userId_code: { userId, code: normalizedCode } },
        });

        if (existing) {
          await prisma.course.update({
            where: { id: existing.id },
            data: {
              name: c.name.trim(),
              credits: c.credits,
              status,
              grade: normalizedGrade,
              semesterName: c.semester ?? existing.semesterName,
              ...(c.rating !== undefined ? { rating } : {}),
              confidence: rating ?? c.confidence ?? existing.confidence,
            },
          });
        } else {
          await prisma.course.create({
            data: {
              userId,
              code: normalizedCode,
              name: c.name.trim(),
              credits: c.credits,
              status,
              grade: normalizedGrade,
              semesterName: c.semester ?? "1st Semester",
              rating,
              confidence: rating ?? c.confidence ?? 3,
            },
          });
        }
      }
    }

    // 5. Upsert Skills & Evidence if provided
    if (input.skills) {
      for (const [skillId, s] of Object.entries(input.skills)) {
        const skillDef = await prisma.skill.findUnique({ where: { id: skillId } });
        if (!skillDef) continue;

        const status = s.status || LEVEL_TO_STATUS[s.level] || "missing";
        const summary =
          s.evidence?.trim() ||
          s.evidences?.[0]?.url?.trim() ||
          s.evidences?.[0]?.title?.trim() ||
          "";

        const userSkill = await prisma.userSkill.upsert({
          where: { userId_skillId: { userId, skillId } },
          create: {
            userId,
            skillId,
            level: s.level,
            status,
            confidence: s.confidence ?? s.level,
            evidenceSummary: summary,
          },
          update: {
            level: s.level,
            status,
            confidence: s.confidence ?? s.level,
            evidenceSummary: summary,
          },
        });

        if (s.evidences && s.evidences.length > 0) {
          for (const ev of s.evidences) {
            const cleanUrl = ev.url?.trim() || null;
            const cleanTitle = ev.title?.trim() || null;
            const cleanNotes = ev.notes?.trim() || null;
            if (!cleanUrl && !cleanTitle && !cleanNotes) continue;

            const existingEv = await prisma.skillEvidence.findFirst({
              where: {
                userId,
                skillId,
                ...(cleanUrl ? { url: cleanUrl } : { title: cleanTitle }),
              },
            });

            if (!existingEv) {
              await prisma.skillEvidence.create({
                data: {
                  userId,
                  skillId,
                  userSkillId: userSkill.id,
                  type: ev.type || "project",
                  title: cleanTitle,
                  url: cleanUrl,
                  notes: cleanNotes,
                  verified: false,
                },
              });
            }
          }
        } else if (s.evidence && s.evidence.trim().startsWith("http")) {
          const existingEv = await prisma.skillEvidence.findFirst({
            where: { userId, skillId, url: s.evidence.trim() },
          });
          if (!existingEv) {
            await prisma.skillEvidence.create({
              data: {
                userId,
                skillId,
                userSkillId: userSkill.id,
                type: "project",
                url: s.evidence.trim(),
                notes: "Submitted during onboarding",
                verified: false,
              },
            });
          }
        }
      }
    }

    return this.getOnboardingState(userId);
  }
}

export const onboardingService = new OnboardingService();

