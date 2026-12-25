import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { PrismaClient } from "@prisma/client";
import app from "../app";

const prisma = new PrismaClient();

// Minimal valid 1x1 PNG bytes (89 50 4E 47 0D 0A 1A 0A...)
const VALID_PNG_BUFFER = Buffer.from(
  "89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082",
  "hex",
);

describe("Cross-Module Integration, Avatar Upload, Potion Lab & Honest Activity", () => {
  const user1Email = "cross_mod_u1@iubat.edu";
  const user2Email = "cross_mod_u2@iubat.edu";
  const agent1 = request.agent(app);
  const agent2 = request.agent(app);

  let taskId = "";
  let deadlineId = "";

  beforeAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: [user1Email, user2Email] } },
    });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: [user1Email, user2Email] } },
    });
    await prisma.$disconnect();
  });

  it("registers & verifies users, starts with zero fabricated stats, and manages avatar uploads", async () => {
    await agent1.post("/api/v1/auth/register").send({
      fullName: "Nadia Karim",
      university: "IUBAT",
      email: user1Email,
      studentId: "2499001",
      password: "StrongPassword123!",
      house: "slytherin",
    });
    const u1 = await prisma.user.findUniqueOrThrow({ where: { email: user1Email } });
    await agent1.post("/api/v1/auth/verify-email").send({
      email: user1Email,
      code: u1.verificationCode,
    });

    await agent2.post("/api/v1/auth/register").send({
      fullName: "Tariq Hasan",
      university: "IUBAT",
      email: user2Email,
      studentId: "2499002",
      password: "StrongPassword123!",
      house: "gryffindor",
    });
    const u2 = await prisma.user.findUniqueOrThrow({ where: { email: user2Email } });
    await agent2.post("/api/v1/auth/verify-email").send({
      email: user2Email,
      code: u2.verificationCode,
    });

    // Empty activity check — zero fabricated streaks/quests/badges
    const emptyAct = await agent1.get("/api/v1/me/activity");
    expect(emptyAct.status).toBe(200);
    expect(emptyAct.body.completedQuests).toBe(0);
    expect(emptyAct.body.streakDays).toBe(0);
    expect(emptyAct.body.badgesEarnedCount).toBe(0);

    // Reject spoofed non-PNG upload
    const badAvatar = await agent1
      .post("/api/v1/me/avatar")
      .attach("avatar", Buffer.from("not-an-image"), { filename: "fake.png", contentType: "image/png" });
    expect(badAvatar.status).toBe(400);

    // Valid PNG upload persists across logout & login
    const goodAvatar = await agent1
      .post("/api/v1/me/avatar")
      .attach("avatar", VALID_PNG_BUFFER, { filename: "avatar.png", contentType: "image/png" });
    expect(goodAvatar.status).toBe(200);
    expect(goodAvatar.body.avatarUrl).toMatch(/^data:image\/png;base64,/);

    await agent1.post("/api/v1/auth/logout");
    const relogin = await agent1.post("/api/v1/auth/login").send({
      identifier: user1Email,
      password: "StrongPassword123!",
    });
    expect(relogin.status).toBe(200);
    expect(relogin.body.avatarUrl).toMatch(/^data:image\/png;base64,/);

    // Remove avatar
    const delAvatar = await agent1.delete("/api/v1/me/avatar");
    expect(delAvatar.status).toBe(200);
    expect(delAvatar.body.avatarUrl).toBeNull();
  });

  it("syncs courses, skills, deadlines, and personalized Potion Lab sessions with strict ownership", async () => {
    // Save 1 completed course & 1 ongoing course
    await agent1.post("/api/v1/courses").send({
      code: "CSC 183",
      name: "Programming C",
      credits: 3,
      status: "completed",
      grade: "A",
      semester: "2nd Semester",
    });
    await agent1.post("/api/v1/courses").send({
      code: "CSC 433",
      name: "Database Management Systems",
      credits: 3,
      status: "not_completed",
      grade: "",
      semester: "5th Semester",
      rating: 2,
    });

    // Save skill + proof
    await agent1.put("/api/v1/me/skills/python").send({ level: 4, status: "demonstrated", confidence: 4 });
    await agent1.post("/api/v1/me/skills/python/evidence").send({
      type: "project",
      title: "Data Pipeline CLI",
    });

    // Personalized Potion Lab plan prioritizes missing skills ahead of L4 demonstrated python
    const planRes = await agent1.get("/api/v1/me/plan?roleId=aiml&hours=10");
    expect(planRes.status).toBe(200);
    expect(Array.isArray(planRes.body.tasks)).toBe(true);
    expect(planRes.body.tasks.length).toBeGreaterThan(0);
    taskId = planRes.body.tasks[0].id;
    expect(planRes.body.tasks[0].day).toBeTruthy();

    // Reschedule & complete session
    const patchRes = await agent1
      .patch(`/api/v1/me/plan/tasks/${taskId}`)
      .send({ day: "Friday", done: true });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.day).toBe("Friday");
    expect(patchRes.body.done).toBe(true);

    // Deadlines CRUD
    const dlRes = await agent1.post("/api/v1/me/deadlines").send({
      title: "DBMS ER Schema",
      course: "CSC 433",
      date: "2026-12-30",
      type: "assignment",
    });
    expect(dlRes.status).toBe(201);
    deadlineId = dlRes.body.id;

    await agent1.patch(`/api/v1/me/deadlines/${deadlineId}`).send({ status: "completed" });

    // User 2 cannot mutate user 1's deadline or learning session
    const dlForbidden = await agent2.delete(`/api/v1/me/deadlines/${deadlineId}`);
    expect(dlForbidden.status).toBe(403);
    const taskForbidden = await agent2.patch(`/api/v1/me/plan/tasks/${taskId}`).send({ done: false });
    expect(taskForbidden.status).toBe(403);

    // Honest activity reflects genuine recorded actions
    const actRes = await agent1.get("/api/v1/me/activity");
    expect(actRes.status).toBe(200);
    expect(actRes.body.completedCoursesCount).toBe(1);
    expect(actRes.body.totalCoursesCount).toBe(2);
    expect(actRes.body.evidenceCount).toBe(1);
    expect(actRes.body.completedQuests).toBe(1);
    expect(actRes.body.completedDeadlinesCount).toBe(1);
    expect(actRes.body.streakDays).toBeGreaterThanOrEqual(1);
    expect(actRes.body.badgesEarnedCount).toBeGreaterThanOrEqual(4);
  });
});
