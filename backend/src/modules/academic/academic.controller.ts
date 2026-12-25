import type { Request, Response, NextFunction } from "express";
import { academicService } from "./academic.service";
import { avatarDataUrlSchema } from "../auth/auth.schemas";
import { AppError } from "../../middleware/error";

function hasValidImageSignature(buf: Buffer, mime: string): boolean {
  if (buf.length < 12) return false;
  if (mime === "image/jpeg" || mime === "image/jpg") {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mime === "image/png") {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (mime === "image/webp") {
    return (
      buf.toString("ascii", 0, 4) === "RIFF" &&
      buf.toString("ascii", 8, 12) === "WEBP"
    );
  }
  return false;
}

export class AcademicController {
  async getProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const profile = await academicService.getProfile(req.user!.id);
      return res.status(200).json(profile);
    } catch (error) {
      next(error);
    }
  }

  async updateProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const updated = await academicService.updateProfile(req.user!.id, req.body);
      return res.status(200).json(updated);
    } catch (error) {
      next(error);
    }
  }

  async getCourses(req: Request, res: Response, next: NextFunction) {
    try {
      const courses = await academicService.getCourses(req.user!.id);
      return res.status(200).json(courses);
    } catch (error) {
      next(error);
    }
  }

  async addCourse(req: Request, res: Response, next: NextFunction) {
    try {
      const created = await academicService.addCourse(req.user!.id, req.body);
      return res.status(201).json(created);
    } catch (error) {
      next(error);
    }
  }

  async updateCourse(req: Request, res: Response, next: NextFunction) {
    try {
      const updated = await academicService.updateCourse(
        req.user!.id,
        req.params.id as string,
        req.body,
      );
      return res.status(200).json(updated);
    } catch (error) {
      next(error);
    }
  }

  async deleteCourse(req: Request, res: Response, next: NextFunction) {
    try {
      await academicService.deleteCourse(req.user!.id, req.params.id as string);
      return res.status(204).send();
    } catch (error) {
      next(error);
    }
  }

  async getCgpa(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await academicService.getCgpa(req.user!.id);
      return res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  async getSemesters(req: Request, res: Response, next: NextFunction) {
    try {
      const semesters = await academicService.getSemesters(req.user!.id);
      return res.status(200).json(semesters);
    } catch (error) {
      next(error);
    }
  }

  async createSemester(req: Request, res: Response, next: NextFunction) {
    try {
      const semester = await academicService.createSemester(req.user!.id, req.body);
      return res.status(201).json(semester);
    } catch (error) {
      next(error);
    }
  }

  async calculateRequiredGpa(req: Request, res: Response, next: NextFunction) {
    try {
      const { targetCgpa, upcomingCredits } = req.body;
      const result = await academicService.calculateRequiredForStudent(
        req.user!.id,
        Number(targetCgpa),
        Number(upcomingCredits),
      );
      return res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  async getUniversities(_req: Request, res: Response, next: NextFunction) {
    try {
      const universities = await academicService.getUniversities();
      return res.status(200).json(universities);
    } catch (error) {
      next(error);
    }
  }

  async updateAvatar(req: Request, res: Response, next: NextFunction) {
    try {
      if (req.file) {
        const mime = req.file.mimetype.toLowerCase();
        if (!["image/jpeg", "image/jpg", "image/png", "image/webp"].includes(mime)) {
          throw new AppError("validation", "Only JPG, PNG, and WebP images are supported.", 400);
        }
        if (req.file.size > 2 * 1024 * 1024) {
          throw new AppError("validation", "Profile picture must be 2 MB or smaller.", 400);
        }
        if (!hasValidImageSignature(req.file.buffer, mime)) {
          throw new AppError("validation", "Uploaded file does not match a valid image header.", 400);
        }
        const normalizedMime = mime === "image/jpg" ? "image/jpeg" : mime;
        const dataUrl = `data:${normalizedMime};base64,${req.file.buffer.toString("base64")}`;
        const result = await academicService.updateAvatar(req.user!.id, dataUrl);
        return res.status(200).json(result);
      }

      const parsed = avatarDataUrlSchema.safeParse(req.body?.avatarUrl);
      if (!parsed.success) {
        throw new AppError(
          "validation",
          parsed.error.issues[0]?.message || "Please provide a valid JPG, PNG, or WebP profile image.",
          400,
        );
      }
      const result = await academicService.updateAvatar(req.user!.id, parsed.data);
      return res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  async deleteAvatar(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await academicService.updateAvatar(req.user!.id, null);
      return res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  async getCurriculum(req: Request, res: Response, next: NextFunction) {
    try {
      const { semesterLt, semester, q } = req.query;
      const list = await academicService.getCurriculum({
        semesterLt: semesterLt ? Number(semesterLt) : undefined,
        semester: semester ? Number(semester) : undefined,
        q: q ? String(q) : undefined,
      });
      return res.status(200).json(list);
    } catch (error) {
      next(error);
    }
  }
}

export const academicController = new AcademicController();

