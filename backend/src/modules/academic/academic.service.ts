import { prisma } from "../../config/prisma";
import { AppError } from "../../middleware/error";
import { calculateCGPA, calculateRequiredGpa, UGC_GRADE_SCALE } from "../../utils/cgpa";
import type {
  CourseInput,
  UpdateCourseInput,
  SemesterInput,
  ProfileUpdateInput,
} from "./academic.schemas";

export async function findUniversityIdByName(universityName?: string): Promise<string | null> {
  if (!universityName || !universityName.trim()) return null;
  const trimmed = universityName.trim();
  const universities = await prisma.university.findMany({
    where: { active: true },
    select: { id: true, name: true, shortName: true, domain: true },
  });

  const lower = trimmed.toLowerCase();
  const exact = universities.find(
    (u) =>
      u.name.toLowerCase() === lower ||
      u.shortName.toLowerCase() === lower ||
      lower.includes(u.shortName.toLowerCase()),
  );
  if (exact) return exact.id;

  const prefix = lower.slice(0, 12);
  const partial = universities.find(
    (u) => u.name.toLowerCase().includes(prefix) || lower.includes(u.name.toLowerCase().slice(0, 12)),
  );
  return partial?.id ?? null;
}

export class AcademicService {
  async getStudentGradeScale(userId: string): Promise<Record<string, number>> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { university: true },
    });

    if (user?.university?.gradingScaleJson) {
      try {
        const parsed = JSON.parse(user.university.gradingScaleJson);
        if (typeof parsed === "object" && parsed !== null) {
          return parsed as Record<string, number>;
        }
      } catch {
        // Fallback to UGC scale if JSON invalid
      }
    }
    return UGC_GRADE_SCALE;
  }

  async getUniversities() {
    const list = await prisma.university.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
    });
    return list.map((u) => {
      let gradingScale = UGC_GRADE_SCALE;
      if (u.gradingScaleJson) {
        try {
          gradingScale = JSON.parse(u.gradingScaleJson) as Record<string, number>;
        } catch {
          // keep default
        }
      }
      return {
        id: u.id,
        name: u.name,
        shortName: u.shortName,
        domain: u.domain,
        gradingScale,
      };
    });
  }

  async getCourses(userId: string) {
    const courses = await prisma.course.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
    });

    return courses.map((c) => ({
      id: c.id,
      code: c.code,
      name: c.name,
      credits: c.credits,
      status: (c.status === "not_completed" ? "not_completed" : "completed") as "completed" | "not_completed",
      grade: c.grade,
      semester: c.semesterName,
      rating: c.rating ?? undefined,
      confidence: c.confidence,
    }));
  }

  async addCourse(userId: string, input: CourseInput) {
    const normalizedCode = input.code.trim().toUpperCase();
    const existing = await prisma.course.findUnique({
      where: { userId_code: { userId, code: normalizedCode } },
    });
    if (existing) {
      throw new AppError(
        "conflict",
        `Course '${normalizedCode}' is already in your academic record. Edit the existing record instead.`,
        409,
      );
    }

    const status = input.status ?? "completed";
    const normalizedGrade = status === "completed" ? input.grade.trim().toUpperCase() : "";
    const normalizedRating = input.rating ?? null;

    const course = await prisma.course.create({
      data: {
        userId,
        code: normalizedCode,
        name: input.name.trim(),
        credits: input.credits,
        status,
        grade: normalizedGrade,
        semesterName: input.semester.trim(),
        rating: normalizedRating,
        confidence: normalizedRating ?? input.confidence ?? 3,
      },
    });

    return {
      id: course.id,
      code: course.code,
      name: course.name,
      credits: course.credits,
      status: (course.status === "not_completed" ? "not_completed" : "completed") as "completed" | "not_completed",
      grade: course.grade,
      semester: course.semesterName,
      rating: course.rating ?? undefined,
      confidence: course.confidence,
    };
  }

  async updateCourse(userId: string, courseId: string, patch: UpdateCourseInput) {
    const course = await prisma.course.findUnique({ where: { id: courseId } });
    if (!course) {
      throw new AppError("not_found", "Course not found", 404);
    }
    if (course.userId !== userId) {
      throw new AppError("forbidden", "You do not have permission to modify this course record", 403);
    }

    const nextStatus = patch.status ?? (course.status === "not_completed" ? "not_completed" : "completed");
    const nextCode = patch.code ? patch.code.trim().toUpperCase() : course.code;

    if (nextCode !== course.code) {
      const collision = await prisma.course.findUnique({
        where: { userId_code: { userId, code: nextCode } },
      });
      if (collision) {
        throw new AppError("conflict", `Course '${nextCode}' already exists in your record.`, 409);
      }
    }

    let nextGrade = course.grade;
    if (nextStatus === "not_completed") {
      nextGrade = "";
    } else if (patch.grade !== undefined) {
      nextGrade = patch.grade.trim().toUpperCase();
    }

    if (nextStatus === "completed" && !nextGrade) {
      throw new AppError("validation", "Grade letter is required when marking a course as completed.", 400);
    }

    const nextRating = patch.rating !== undefined ? patch.rating : course.rating;

    const updated = await prisma.course.update({
      where: { id: courseId },
      data: {
        code: nextCode,
        ...(patch.name ? { name: patch.name.trim() } : {}),
        ...(patch.credits !== undefined ? { credits: patch.credits } : {}),
        status: nextStatus,
        grade: nextGrade,
        ...(patch.semester ? { semesterName: patch.semester.trim() } : {}),
        ...(patch.rating !== undefined ? { rating: nextRating } : {}),
        ...(patch.confidence !== undefined
          ? { confidence: patch.confidence }
          : nextRating !== null && patch.rating !== undefined
            ? { confidence: nextRating }
            : {}),
      },
    });

    return {
      id: updated.id,
      code: updated.code,
      name: updated.name,
      credits: updated.credits,
      status: (updated.status === "not_completed" ? "not_completed" : "completed") as "completed" | "not_completed",
      grade: updated.grade,
      semester: updated.semesterName,
      rating: updated.rating ?? undefined,
      confidence: updated.confidence,
    };
  }

  async deleteCourse(userId: string, courseId: string) {
    const course = await prisma.course.findUnique({ where: { id: courseId } });
    if (!course) {
      throw new AppError("not_found", "Course not found", 404);
    }
    if (course.userId !== userId) {
      throw new AppError("forbidden", "You do not have permission to delete this course record", 403);
    }

    await prisma.course.delete({ where: { id: courseId } });
  }

  async getSemesters(userId: string) {
    return prisma.semester.findMany({
      where: { userId },
      orderBy: { orderIndex: "asc" },
      include: { courses: true },
    });
  }

  async createSemester(userId: string, input: SemesterInput) {
    return prisma.semester.create({
      data: {
        userId,
        name: input.name,
        term: input.term,
        year: input.year,
        orderIndex: input.orderIndex,
      },
    });
  }

  async getCgpa(userId: string) {
    const courses = await prisma.course.findMany({ where: { userId } });
    const scale = await this.getStudentGradeScale(userId);

    const result = calculateCGPA(
      courses.map((c) => ({
        code: c.code,
        name: c.name,
        credits: c.credits,
        status: c.status,
        grade: c.grade,
        semester: c.semesterName,
        rating: c.rating,
      })),
      scale,
    );

    const profile = await prisma.academicProfile.findUnique({ where: { userId } });
    const targetCgpa = profile?.targetCgpa ?? 3.65;
    const upcomingCredits = profile?.upcomingCredits ?? 15;

    const requiredCalc = calculateRequiredGpa(
      result.cgpa,
      result.totalCredits,
      upcomingCredits,
      targetCgpa,
    );

    return {
      ...result,
      gradeScale: scale,
      targetCgpa,
      upcomingCredits,
      requiredGpaCalculation: requiredCalc,
    };
  }

  async calculateRequiredForStudent(
    userId: string,
    targetCgpa: number,
    upcomingCredits: number,
  ) {
    const cgpaResult = await this.getCgpa(userId);
    return calculateRequiredGpa(
      cgpaResult.cgpa,
      cgpaResult.totalCredits,
      upcomingCredits,
      targetCgpa,
    );
  }

  async getProfile(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { academicProfile: true, onboardingProgress: true },
    });

    if (!user) {
      throw new AppError("not_found", "User not found", 404);
    }

    const p = user.academicProfile;
    const gradeScale = await this.getStudentGradeScale(userId);

    return {
      id: user.id,
      name: user.fullName,
      email: user.email,
      university: user.universityName,
      studentId: user.studentId,
      avatarUrl: user.avatarUrl ?? null,
      house: p?.house ?? null,
      degree: p?.degree ?? "",
      phone: p?.phone ?? "",
      academicYear: p?.academicYear ?? "",
      semester: p?.semester ?? "",
      weeklyHours: p?.weeklyHours ?? 8,
      targetRole: p?.targetRole ?? "",
      links: p?.links ?? "",
      targetCgpa: p?.targetCgpa ?? 0,
      upcomingCredits: p?.upcomingCredits ?? 0,
      onboarded: Boolean(p?.onboarded || user.onboardingProgress?.completedAt),
      emailVerified: user.emailVerified,
      gradeScale,
    };
  }

  async updateProfile(userId: string, patch: ProfileUpdateInput) {
    if (patch.name || patch.university) {
      const uniId = patch.university ? await findUniversityIdByName(patch.university) : undefined;
      await prisma.user.update({
        where: { id: userId },
        data: {
          ...(patch.name ? { fullName: patch.name } : {}),
          ...(patch.university ? { universityName: patch.university, universityId: uniId } : {}),
        },
      });
    }

    const updatedProfile = await prisma.academicProfile.upsert({
      where: { userId },
      create: {
        userId,
        house: patch.house ?? null,
        degree: patch.degree ?? "",
        phone: patch.phone ?? null,
        academicYear: patch.academicYear ?? "",
        semester: patch.semester ?? "",
        weeklyHours: patch.weeklyHours ?? 8,
        targetRole: patch.targetRole ?? "",
        links: patch.links ?? "",
        targetCgpa: patch.targetCgpa ?? 0,
        upcomingCredits: patch.upcomingCredits ?? 0,
        onboarded: patch.onboarded ?? false,
      },
      update: {
        ...(patch.house !== undefined ? { house: patch.house } : {}),
        ...(patch.degree !== undefined ? { degree: patch.degree } : {}),
        ...(patch.phone !== undefined ? { phone: patch.phone || null } : {}),
        ...(patch.academicYear !== undefined ? { academicYear: patch.academicYear } : {}),
        ...(patch.semester !== undefined ? { semester: patch.semester } : {}),
        ...(patch.weeklyHours !== undefined ? { weeklyHours: patch.weeklyHours } : {}),
        ...(patch.targetRole !== undefined ? { targetRole: patch.targetRole } : {}),
        ...(patch.links !== undefined ? { links: patch.links } : {}),
        ...(patch.targetCgpa !== undefined ? { targetCgpa: patch.targetCgpa } : {}),
        ...(patch.upcomingCredits !== undefined ? { upcomingCredits: patch.upcomingCredits } : {}),
        ...(patch.onboarded !== undefined ? { onboarded: patch.onboarded } : {}),
      },
    });

    const user = await prisma.user.findUnique({ where: { id: userId } });
    const gradeScale = await this.getStudentGradeScale(userId);

    return {
      id: userId,
      name: user?.fullName ?? "",
      email: user?.email ?? "",
      university: user?.universityName ?? "",
      studentId: user?.studentId ?? "",
      avatarUrl: user?.avatarUrl ?? null,
      house: updatedProfile.house ?? null,
      degree: updatedProfile.degree,
      phone: updatedProfile.phone ?? "",
      academicYear: updatedProfile.academicYear,
      semester: updatedProfile.semester,
      weeklyHours: updatedProfile.weeklyHours,
      targetRole: updatedProfile.targetRole,
      links: updatedProfile.links ?? "",
      targetCgpa: updatedProfile.targetCgpa,
      upcomingCredits: updatedProfile.upcomingCredits,
      onboarded: updatedProfile.onboarded,
      emailVerified: user?.emailVerified ?? false,
      gradeScale,
    };
  }

  async updateAvatar(userId: string, avatarUrl: string | null) {
    const updated = await prisma.user.update({
      where: { id: userId },
      data: { avatarUrl },
      select: { avatarUrl: true },
    });
    return { avatarUrl: updated.avatarUrl ?? null };
  }

  async getCurriculum(query: { semesterLt?: number; semester?: number; q?: string }) {
    const where: any = {};
    if (query.semesterLt) {
      where.semester = { lt: Number(query.semesterLt) };
    } else if (query.semester) {
      where.semester = Number(query.semester);
    }
    if (query.q) {
      where.OR = [
        { code: { contains: query.q } },
        { name: { contains: query.q } },
      ];
    }
    return prisma.curriculumCourse.findMany({
      where,
      orderBy: [{ semester: "asc" }, { code: "asc" }],
    });
  }
}

export const academicService = new AcademicService();

