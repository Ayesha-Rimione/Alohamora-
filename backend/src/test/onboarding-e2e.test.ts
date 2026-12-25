import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { PrismaClient } from "@prisma/client";
import app from "../app";

const prisma = new PrismaClient();

describe("Onboarding E2E Integration (Two Separate Student Accounts)", () => {
  const student1Email = "onboard_e2e_s1@iubat.edu";
  const student2Email = "onboard_e2e_s2@g.bracu.ac.bd";
  const student1Sid = "24109901";
  const student2Sid = "24109902";

  const agent1 = request.agent(app);
  const agent2 = request.agent(app);

  let s1CourseId = "";

  beforeAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: [student1Email, student2Email] } },
    });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: [student1Email, student2Email] } },
    });
    await prisma.$disconnect();
  });

  it("registers, verifies, and logs in two distinct student accounts", async () => {
    // Missing house must be rejected during registration
    const missingHouse = await agent1.post("/api/v1/auth/register").send({
      fullName: "No House Student",
      university: "IUBAT",
      email: "nohouse@iubat.edu",
      studentId: "24109900",
      password: "StrongPassword123!",
    });
    expect(missingHouse.status).toBe(400);

    // Student 1 (IUBAT, Gryffindor)
    const reg1 = await agent1.post("/api/v1/auth/register").send({
      fullName: "Test Student One",
      university: "IUBAT — International University of Business Agriculture and Technology",
      email: student1Email,
      studentId: student1Sid,
      password: "StrongPassword123!",
      house: "gryffindor",
    });
    expect(reg1.status).toBe(201);

    const u1 = await prisma.user.findUnique({ where: { email: student1Email } });
    expect(u1?.verificationCode).toBeTruthy();

    const ver1 = await agent1.post("/api/v1/auth/verify-email").send({
      email: student1Email,
      code: u1!.verificationCode,
    });
    expect(ver1.status).toBe(200);
    expect(ver1.body.house).toBe("gryffindor");

    // Student 2 (BRAC University — different grade scale: A- = 3.70, Slytherin)
    const reg2 = await agent2.post("/api/v1/auth/register").send({
      fullName: "Test Student Two",
      university: "BRAC University",
      email: student2Email,
      studentId: student2Sid,
      password: "StrongPassword123!",
      house: "slytherin",
    });
    expect(reg2.status).toBe(201);

    const u2 = await prisma.user.findUnique({ where: { email: student2Email } });
    const ver2 = await agent2.post("/api/v1/auth/verify-email").send({
      email: student2Email,
      code: u2!.verificationCode,
    });
    expect(ver2.status).toBe(200);
    expect(ver2.body.house).toBe("slytherin");
  });

  it("loads the real 59 IUBAT B231 CSE curriculum courses and university list", async () => {
    const currRes = await agent1.get("/api/v1/curriculum");
    expect(currRes.status).toBe(200);
    expect(Array.isArray(currRes.body)).toBe(true);
    expect(currRes.body.length).toBe(59);

    const art103 = currRes.body.find((c: { code: string }) => c.code === "ART 103");
    expect(art103).toBeTruthy();
    expect(art103.credits).toBe(0);

    const uniRes = await agent1.get("/api/v1/universities");
    expect(uniRes.status).toBe(200);
    expect(uniRes.body.length).toBeGreaterThanOrEqual(5);
  });

  it("persists About You, prevents duplicate courses, supports zero-credit/not_completed courses, and isolates accounts", async () => {
    // Save Step 2 About You for Student 1
    const step2 = await agent1.post("/api/v1/onboarding").send({
      step: 1,
      degree: "B.Sc. in Computer Science and Engineering",
      phone: "+8801711000001",
      academicYear: "2nd year",
      semester: "4th Semester",
      weeklyHours: 10,
      links: "https://github.com/student-one",
      finish: false,
    });
    expect(step2.status).toBe(200);
    expect(step2.body.profile.phone).toBe("+8801711000001");
    expect(step2.body.onboarded).toBe(false);

    // Reject completed course with missing grade
    const badCourse = await agent1.post("/api/v1/courses").send({
      code: "CSC 183",
      name: "Programming C",
      credits: 3,
      status: "completed",
      grade: "",
      semester: "2nd Semester",
    });
    expect(badCourse.status).toBe(400);

    // Add valid completed course
    const c1 = await agent1.post("/api/v1/courses").send({
      code: "CSC 183",
      name: "Programming C",
      credits: 3,
      status: "completed",
      grade: "A",
      semester: "2nd Semester",
      rating: 5,
    });
    expect(c1.status).toBe(201);
    s1CourseId = c1.body.id;

    // Duplicate code for same student must be rejected (409 Conflict)
    const dup = await agent1.post("/api/v1/courses").send({
      code: "CSC 183",
      name: "Programming C",
      credits: 3,
      status: "completed",
      grade: "B",
      semester: "2nd Semester",
    });
    expect(dup.status).toBe(409);

    // Update existing course grade & rating
    const upd = await agent1.put(`/api/v1/courses/${s1CourseId}`).send({
      status: "completed",
      grade: "A-",
      rating: 4,
    });
    expect(upd.status).toBe(200);
    expect(upd.body.grade).toBe("A-");
    expect(upd.body.rating).toBe(4);

    // Zero-credit course accepted & excluded from CGPA
    const zeroCr = await agent1.post("/api/v1/courses").send({
      code: "ART 103",
      name: "Professional Etiquette and Grooming",
      credits: 0,
      status: "completed",
      grade: "A",
      semester: "3rd Semester",
    });
    expect(zeroCr.status).toBe(201);

    // Not-completed course accepted & excluded from CGPA
    const pending = await agent1.post("/api/v1/courses").send({
      code: "CSC 283",
      name: "Database Management Systems",
      credits: 3,
      status: "not_completed",
      grade: "",
      semester: "4th Semester",
      rating: 2,
    });
    expect(pending.status).toBe(201);
    expect(pending.body.grade).toBe("");

    // Verify IUBAT CGPA (A- = 3.75, 3 credits total — ART 103 and CSC 283 excluded)
    const cgpa1 = await agent1.get("/api/v1/me/cgpa");
    expect(cgpa1.status).toBe(200);
    expect(cgpa1.body.totalCredits).toBe(3);
    expect(cgpa1.body.cgpa).toBe(3.75);

    // Student 2 cannot edit or delete Student 1's course (403)
    const forbidden = await agent2.put(`/api/v1/courses/${s1CourseId}`).send({ grade: "F" });
    expect(forbidden.status).toBe(403);

    // Student 2 adds A- at BRACU (A- = 3.70 per BRACU grading scale!)
    const c2 = await agent2.post("/api/v1/courses").send({
      code: "CSC 183",
      name: "Programming C",
      credits: 3,
      status: "completed",
      grade: "A-",
      semester: "2nd Semester",
    });
    expect(c2.status).toBe(201);
    const cgpa2 = await agent2.get("/api/v1/me/cgpa");
    expect(cgpa2.status).toBe(200);
    expect(cgpa2.body.cgpa).toBe(3.7);
  });

  it("persists skills, coursework/project evidence, destination, completion, and reloads cleanly after re-login", async () => {
    // Save skill level 1-4
    const skRes = await agent1.put("/api/v1/me/skills/python").send({
      level: 3,
      status: "developing",
      confidence: 3,
    });
    expect(skRes.status).toBe(200);

    // Attach coursework evidence (title/notes without URL)
    const evRes = await agent1.post("/api/v1/me/skills/python/evidence").send({
      type: "coursework",
      title: "CSC 183 CLI Calculator",
      notes: "Completed lab project",
    });
    expect(evRes.status).toBe(201);
    expect(evRes.body.type).toBe("coursework");

    // Finish onboarding
    const fin = await agent1.post("/api/v1/onboarding").send({
      step: 5,
      targetRole: "aiml",
      finish: true,
    });
    expect(fin.status).toBe(200);
    expect(fin.body.onboarded).toBe(true);
    expect(fin.body.completedAt).toBeTruthy();

    // Switch House in Profile Settings and verify persistence across logout/login
    const houseUpd = await agent1.put("/api/v1/me/profile").send({
      house: "ravenclaw",
    });
    expect(houseUpd.status).toBe(200);
    expect(houseUpd.body.house).toBe("ravenclaw");

    // Simulate logout + fresh login in a new agent
    await agent1.post("/api/v1/auth/logout");
    const freshAgent = request.agent(app);
    const loginRes = await freshAgent.post("/api/v1/auth/login").send({
      identifier: student1Email,
      password: "StrongPassword123!",
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.house).toBe("ravenclaw");

    const stateRes = await freshAgent.get("/api/v1/onboarding");
    expect(stateRes.status).toBe(200);
    expect(stateRes.body.onboarded).toBe(true);
    expect(stateRes.body.profile.house).toBe("ravenclaw");
    expect(stateRes.body.profile.degree).toBe("B.Sc. in Computer Science and Engineering");
    expect(stateRes.body.profile.phone).toBe("+8801711000001");
    expect(stateRes.body.profile.targetRole).toBe("aiml");
    expect(stateRes.body.courses.length).toBe(3);
    expect(stateRes.body.skills.python.level).toBe(3);
    expect(stateRes.body.skills.python.evidences.length).toBe(1);

    // Marauder Map sees isOnboarded = true and Student 2 still sees its own empty skills
    const map1 = await freshAgent.get("/api/v1/me/map");
    expect(map1.status).toBe(200);
    expect(map1.body.isOnboarded).toBe(true);

    const state2 = await agent2.get("/api/v1/onboarding");
    expect(state2.status).toBe(200);
    expect(Object.keys(state2.body.skills).length).toBe(0);
    expect(state2.body.courses.length).toBe(1);
    expect(state2.body.onboarded).toBe(false);
  });
});
