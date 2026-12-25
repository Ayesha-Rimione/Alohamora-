import { prisma } from "../../config/prisma";
import { AppError } from "../../middleware/error";
import type {
  OpportunityFilter,
  ResourceFilter,
  AddBookmarkInput,
  DeadlineInput,
  UpdateDeadlineInput,
  PlanSettingsInput,
} from "./extras.schemas";

// ============================================================
// Opportunities
// ============================================================
export async function getOpportunities(filters: OpportunityFilter) {
  const { type, q, role, location, page, limit } = filters;
  const skip = (page - 1) * limit;

  const where: Record<string, unknown> = {};
  if (type && type !== "all") where.type = type;
  if (role) where.role = role;
  if (location) where.location = { contains: location };
  if (q) {
    where.OR = [
      { title: { contains: q } },
      { company: { contains: q } },
      { description: { contains: q } },
    ];
  }

  const [opportunities, total] = await Promise.all([
    prisma.opportunity.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
    }),
    prisma.opportunity.count({ where }),
  ]);

  return {
    items: opportunities.map((o) => ({
      id: o.id,
      title: o.title,
      company: o.company,
      role: o.role,
      type: o.type,
      location: o.location,
      stipend: o.stipend,
      deadline: o.deadline,
      isDemo: o.isDemo, // Always transparently labelled
      description: o.description,
      tags: o.tagsJson ? JSON.parse(o.tagsJson) : [],
      link: o.link,
    })),
    total,
    page,
    limit,
  };
}

// ============================================================
// Learning Resources
// ============================================================
export async function getResources(filters: ResourceFilter) {
  const { tag, price, type, page, limit } = filters;
  const skip = (page - 1) * limit;

  const where: Record<string, unknown> = {};
  if (price && price !== "all") where.price = price;
  if (type) where.type = type;

  let resources = await prisma.learningResource.findMany({
    where,
    skip,
    take: limit + 50, // over-fetch for tag filtering
    orderBy: { createdAt: "desc" },
  });

  if (tag) {
    resources = resources.filter((r) => {
      if (!r.tagsJson) return false;
      const tags: string[] = JSON.parse(r.tagsJson);
      return tags.some((t) => t.toLowerCase().includes(tag.toLowerCase()));
    });
  }

  return resources.slice(0, limit).map((r) => ({
    id: r.id,
    title: r.title,
    url: r.url,
    provider: r.provider,
    type: r.type,
    price: r.price,
    isSponsored: r.isSponsored, // Transparently labelled
    sponsorName: r.sponsorName,
    tags: r.tagsJson ? JSON.parse(r.tagsJson) : [],
  }));
}

// ============================================================
// Bookmarks
// ============================================================
export async function addBookmark(userId: string, input: AddBookmarkInput) {
  return prisma.bookmark.upsert({
    where: { userId_itemId: { userId, itemId: input.itemId } },
    create: { userId, itemId: input.itemId, itemType: input.itemType },
    update: { itemType: input.itemType },
  });
}

export async function removeBookmark(userId: string, itemId: string) {
  const bm = await prisma.bookmark.findUnique({
    where: { userId_itemId: { userId, itemId } },
  });
  if (!bm) throw new AppError("not_found", "Bookmark not found", 404);

  await prisma.bookmark.delete({ where: { userId_itemId: { userId, itemId } } });
}

export async function getUserBookmarks(userId: string) {
  return prisma.bookmark.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
}

// ============================================================
// Deadlines
// ============================================================
export async function getDeadlines(userId: string) {
  const deadlines = await prisma.deadline.findMany({
    where: { userId },
    orderBy: { date: "asc" },
  });
  return deadlines;
}

export async function addDeadline(userId: string, input: DeadlineInput) {
  return prisma.deadline.create({
    data: { userId, ...input },
  });
}

export async function updateDeadline(
  userId: string,
  id: string,
  patch: UpdateDeadlineInput,
) {
  const dl = await prisma.deadline.findUnique({ where: { id } });
  if (!dl) throw new AppError("not_found", "Deadline not found", 404);
  if (dl.userId !== userId)
    throw new AppError("forbidden", "Not your deadline", 403);

  return prisma.deadline.update({ where: { id }, data: patch });
}

export async function deleteDeadline(userId: string, id: string) {
  const dl = await prisma.deadline.findUnique({ where: { id } });
  if (!dl) throw new AppError("not_found", "Deadline not found", 404);
  if (dl.userId !== userId)
    throw new AppError("forbidden", "Not your deadline", 403);

  await prisma.deadline.delete({ where: { id } });
}

// ============================================================
// Activity & Honest Achievements (Great Hall integration)
// ============================================================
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

function toUtcDayKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function computeGenuineStreakDays(dates: Date[]): number {
  if (dates.length === 0) return 0;
  const activeDays = new Set(dates.map(toUtcDayKey));
  const now = new Date();
  const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const todayKey = toUtcDayKey(todayUtc);
  const yesterdayUtc = new Date(todayUtc.getTime() - 86_400_000);
  const yesterdayKey = toUtcDayKey(yesterdayUtc);

  let cursor = activeDays.has(todayKey)
    ? todayUtc
    : activeDays.has(yesterdayKey)
      ? yesterdayUtc
      : null;
  if (!cursor) return 0;

  let streak = 0;
  while (cursor && activeDays.has(toUtcDayKey(cursor))) {
    streak += 1;
    cursor = new Date(cursor.getTime() - 86_400_000);
  }
  return streak;
}

export async function getActivity(userId: string) {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [courses, userSkills, evidences, completedTasks, totalTasksCount, deadlines, chatMessages] =
    await Promise.all([
      prisma.course.findMany({ where: { userId }, orderBy: { updatedAt: "desc" } }),
      prisma.userSkill.findMany({
        where: { userId },
        include: { skill: true },
        orderBy: { updatedAt: "desc" },
      }),
      prisma.skillEvidence.findMany({ where: { userId }, orderBy: { submittedAt: "desc" } }),
      prisma.learningTask.findMany({
        where: { done: true, plan: { userId } },
        orderBy: { updatedAt: "desc" },
      }),
      prisma.learningTask.count({ where: { plan: { userId } } }),
      prisma.deadline.findMany({ where: { userId }, orderBy: { updatedAt: "desc" } }),
      prisma.chatMessage.findMany({
        where: { role: "user", session: { userId } },
        orderBy: { createdAt: "desc" },
        take: 40,
      }),
    ]);

  const completedCoursesCount = courses.filter((c) => c.status !== "not_completed").length;
  const completedDeadlinesCount = deadlines.filter((d) => d.status === "completed").length;
  const skillsCount = userSkills.length;
  const evidenceCount = evidences.length;
  const completedQuests = completedTasks.length;

  const recentTaskMinutes = completedTasks
    .filter((t) => t.updatedAt >= sevenDaysAgo)
    .reduce((sum, t) => sum + (t.minutes || 45), 0);
  const weeklyHours = Number((recentTaskMinutes / 60).toFixed(1));

  const activityDates: Date[] = [
    ...courses.map((c) => c.updatedAt),
    ...userSkills.map((s) => s.updatedAt),
    ...evidences.map((e) => e.submittedAt),
    ...completedTasks.map((t) => t.updatedAt),
    ...deadlines.filter((d) => d.status === "completed").map((d) => d.updatedAt),
    ...chatMessages.map((m) => m.createdAt),
  ];

  const streakDays = computeGenuineStreakDays(activityDates);

  const achievements: ActivityAchievement[] = [
    {
      id: "academic_record",
      title: "Academic Chronicler",
      description: "Recorded at least 1 course in your Academic Record.",
      earned: courses.length >= 1,
      progressLabel: `${courses.length} / 1 course`,
    },
    {
      id: "skill_inventoried",
      title: "Spellcaster's Toolkit",
      description: "Added at least 3 skills to your Skills profile.",
      earned: skillsCount >= 3,
      progressLabel: `${Math.min(skillsCount, 3)} / 3 skills`,
    },
    {
      id: "proof_builder",
      title: "Proof Over Promises",
      description: "Attached project, lab, or assessment proof to a skill.",
      earned: evidenceCount >= 1,
      progressLabel: `${evidenceCount} / 1 artifact`,
    },
    {
      id: "potion_brewer",
      title: "First Brew Complete",
      description: "Finished a scheduled Potion Lab learning session.",
      earned: completedQuests >= 1,
      progressLabel: `${completedQuests} / 1 session`,
    },
    {
      id: "deadline_keeper",
      title: "Time-Turner Focus",
      description: "Completed an academic deadline in Marauder Mode.",
      earned: completedDeadlinesCount >= 1,
      progressLabel: `${completedDeadlinesCount} / 1 deadline`,
    },
    {
      id: "owl_scholar",
      title: "Council with Professor Who?",
      description: "Asked a study or career question to Professor Who?.",
      earned: chatMessages.length >= 1,
      progressLabel: `${Math.min(chatMessages.length, 1)} / 1 question`,
    },
  ];

  const feed: ActivityFeedItem[] = [
    ...evidences.slice(0, 4).map((ev) => ({
      id: `ev-${ev.id}`,
      kind: "evidence" as const,
      title: ev.title || `Attached ${ev.type} proof`,
      detail: `Skill evidence · ${ev.skillId}`,
      at: ev.submittedAt.toISOString(),
    })),
    ...completedTasks.slice(0, 4).map((t) => ({
      id: `task-${t.id}`,
      kind: "session" as const,
      title: t.title,
      detail: `Potion Lab · Week ${t.week} (${t.minutes} min)`,
      at: t.updatedAt.toISOString(),
    })),
    ...courses.slice(0, 4).map((c) => ({
      id: `course-${c.id}`,
      kind: "course" as const,
      title: `${c.code} · ${c.name}`,
      detail: c.status === "not_completed" ? "Marked Not Completed" : `Completed · Grade ${c.grade}`,
      at: c.updatedAt.toISOString(),
    })),
    ...deadlines
      .filter((d) => d.status === "completed")
      .slice(0, 3)
      .map((d) => ({
        id: `dl-${d.id}`,
        kind: "deadline" as const,
        title: d.title,
        detail: `${d.course} · Completed`,
        at: d.updatedAt.toISOString(),
      })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 8);

  return {
    weeklyHours,
    streakDays,
    completedQuests,
    totalPlanTasksCount: totalTasksCount,
    completedCoursesCount,
    totalCoursesCount: courses.length,
    skillsCount,
    evidenceCount,
    completedDeadlinesCount,
    badgesEarnedCount: achievements.filter((a) => a.earned).length,
    totalBadgesCount: achievements.length,
    achievements,
    recentActivity: feed,
  };
}

// ============================================================
// Learning Plans (Personalized Potion Lab)
// ============================================================
const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function computeSessionMinutes(hoursPerWeek: number, dayIndex: number): number {
  const activeDays = hoursPerWeek >= 8 ? 6 : 5;
  const perDay = (hoursPerWeek * 60) / activeDays;
  const weekendBoost = dayIndex >= 4 ? 1.25 : 1;
  return Math.max(25, Math.min(180, Math.round((perDay * weekendBoost) / 5) * 5));
}

export async function getPlan(
  userId: string,
  roleId: string,
  hoursPerWeek: number,
  forceRegenerate = false,
) {
  let plan = await prisma.learningPlan.findFirst({
    where: { userId, roleId },
    orderBy: { updatedAt: "desc" },
    include: { tasks: { orderBy: [{ week: "asc" }, { orderIndex: "asc" }] } },
  });

  if (!plan || forceRegenerate) {
    if (plan && forceRegenerate) {
      await prisma.learningPlan.delete({ where: { id: plan.id } });
    }
    plan = await generatePersonalizedPlan(userId, roleId, hoursPerWeek);
  }

  return {
    planId: plan.id,
    roleId: plan.roleId,
    hoursPerWeek: plan.hoursPerWeek,
    tasks: plan.tasks.map((t) => ({
      id: t.id,
      week: t.week,
      day: t.day,
      kind: t.kind as "Learn" | "Practice" | "Build" | "Share",
      title: t.title,
      skill: t.skillId || "",
      hours: t.hours,
      minutes: t.minutes,
      url: t.url ?? undefined,
      reason: t.reason ?? undefined,
      done: t.done,
    })),
  };
}

async function generatePersonalizedPlan(userId: string, roleId: string, hoursPerWeek: number) {
  const [role, userSkills, userCourses, resources] = await Promise.all([
    prisma.careerRole.findUnique({
      where: { id: roleId },
      include: { requirements: { include: { skill: true } } },
    }),
    prisma.userSkill.findMany({ where: { userId }, include: { evidences: true } }),
    prisma.course.findMany({ where: { userId } }),
    prisma.learningResource.findMany(),
  ]);

  const effectiveRole =
    role ??
    (await prisma.careerRole.findFirst({
      include: { requirements: { include: { skill: true } } },
    }));
  if (!effectiveRole) throw new AppError("not_found", "No career role catalog found", 404);

  const skillById = new Map(userSkills.map((s) => [s.skillId, s]));

  // Detect any relevant university coursework to tailor recommendations
  const courseSignalForSkill = (skillName: string) => {
    const words = skillName.toLowerCase().split(/[\s/&]+/).filter((w) => w.length >= 3);
    const matched = userCourses.find((c) => {
      const name = c.name.toLowerCase();
      return words.some((w) => name.includes(w));
    });
    if (!matched) return null;
    return matched;
  };

  // Prioritize skills by need: missing/low-level first, then low-rated or incomplete related coursework, then developing
  const prioritized = [...effectiveRole.requirements].sort((a, b) => {
    const skA = skillById.get(a.skillId);
    const skB = skillById.get(b.skillId);
    const lvlA = skA?.level ?? 0;
    const lvlB = skB?.level ?? 0;
    const proofA = (skA?.evidences.length ?? 0) > 0 ? 1 : 0;
    const proofB = (skB?.evidences.length ?? 0) > 0 ? 1 : 0;
    const courseA = courseSignalForSkill(a.skill.name);
    const courseB = courseSignalForSkill(b.skill.name);
    const penaltyA = courseA && (courseA.status === "not_completed" || (courseA.rating ?? 5) <= 3) ? -0.5 : 0;
    const penaltyB = courseB && (courseB.status === "not_completed" || (courseB.rating ?? 5) <= 3) ? -0.5 : 0;
    const scoreA = lvlA + proofA * 0.5 + penaltyA;
    const scoreB = lvlB + proofB * 0.5 + penaltyB;
    return scoreA - scoreB;
  });

  const focusSkills = prioritized.slice(0, 3);
  const plan = await prisma.learningPlan.create({
    data: { userId, roleId: effectiveRole.id, hoursPerWeek },
  });

  const findResourceUrl = (skillName: string, skillId: string): string | undefined => {
    const needle = skillName.toLowerCase();
    const match = resources.find((r) => {
      const hay = `${r.title} ${r.tagsJson ?? ""}`.toLowerCase();
      return hay.includes(skillId) || needle.split(/\s+/).some((tok) => tok.length >= 3 && hay.includes(tok));
    });
    return match?.url;
  };

  const daySchedule: Array<{ day: string; kind: "Learn" | "Practice" | "Build" | "Share" }> =
    hoursPerWeek >= 8
      ? [
          { day: "Monday", kind: "Learn" },
          { day: "Tuesday", kind: "Practice" },
          { day: "Wednesday", kind: "Practice" },
          { day: "Thursday", kind: "Build" },
          { day: "Saturday", kind: "Build" },
          { day: "Sunday", kind: "Share" },
        ]
      : [
          { day: "Monday", kind: "Learn" },
          { day: "Wednesday", kind: "Practice" },
          { day: "Friday", kind: "Build" },
          { day: "Saturday", kind: "Share" },
        ];

  const tasks: Array<{
    planId: string;
    week: number;
    day: string;
    kind: string;
    title: string;
    skillId: string;
    hours: number;
    minutes: number;
    url: string | null;
    reason: string;
    orderIndex: number;
  }> = [];

  focusSkills.forEach((req, weekIdx) => {
    const skill = req.skill;
    const userSkill = skillById.get(skill.id);
    const level = userSkill?.level ?? 0;
    const hasProof = (userSkill?.evidences.length ?? 0) > 0;
    const relatedCourse = courseSignalForSkill(skill.name);
    const resourceUrl = findResourceUrl(skill.name, skill.id);

    const reasonParts: string[] = [];
    if (level === 0) reasonParts.push(`Required gap for ${effectiveRole.title}`);
    else if (!hasProof) reasonParts.push(`Currently L${level}/4 self-assessed without project proof`);
    else reasonParts.push(`Advance L${level}/4 to mastery`);
    if (relatedCourse) {
      reasonParts.push(
        relatedCourse.status === "not_completed"
          ? `supports ongoing ${relatedCourse.code}`
          : `builds on ${relatedCourse.code} (${relatedCourse.grade})`,
      );
    }
    const reasonText = reasonParts.join(" · ");

    daySchedule.forEach((slot, idx) => {
      const minutes = computeSessionMinutes(hoursPerWeek, idx);
      let title = "";
      if (slot.kind === "Learn") title = `Learn ${skill.name} core concepts`;
      else if (slot.kind === "Practice") title = idx === 1 ? `Practice: guided ${skill.name} drill` : `Practice: solve 2 applied problems`;
      else if (slot.kind === "Build") title = `Build: apply ${skill.name} to mini-project`;
      else title = `Share: document milestone & attach proof`;

      tasks.push({
        planId: plan.id,
        week: weekIdx + 1,
        day: slot.day,
        kind: slot.kind,
        title,
        skillId: skill.id,
        hours: Math.max(1, Math.round(minutes / 60)),
        minutes,
        url: slot.kind === "Learn" && resourceUrl ? resourceUrl : null,
        reason: reasonText,
        orderIndex: idx,
      });
    });
  });

  await prisma.learningTask.createMany({ data: tasks });

  return prisma.learningPlan.findUniqueOrThrow({
    where: { id: plan.id },
    include: { tasks: { orderBy: [{ week: "asc" }, { orderIndex: "asc" }] } },
  });
}

export async function toggleTask(
  userId: string,
  taskId: string,
  patch: { done?: boolean; day?: string; minutes?: number; week?: number },
) {
  const task = await prisma.learningTask.findUnique({
    where: { id: taskId },
    include: { plan: true },
  });
  if (!task) throw new AppError("not_found", "Task not found", 404);
  if (task.plan.userId !== userId)
    throw new AppError("forbidden", "Not your task", 403);

  const updated = await prisma.learningTask.update({
    where: { id: taskId },
    data: {
      ...(patch.done !== undefined ? { done: patch.done } : {}),
      ...(patch.day !== undefined ? { day: patch.day } : {}),
      ...(patch.minutes !== undefined ? { minutes: patch.minutes } : {}),
      ...(patch.week !== undefined ? { week: patch.week } : {}),
    },
  });
  return {
    id: updated.id,
    done: updated.done,
    day: updated.day,
    minutes: updated.minutes,
    week: updated.week,
  };
}

export async function updatePlanSettings(
  userId: string,
  input: PlanSettingsInput,
) {
  await prisma.academicProfile.upsert({
    where: { userId },
    create: { userId, weeklyHours: input.hoursPerWeek },
    update: { weeklyHours: input.hoursPerWeek },
  });

  if (input.roleId) {
    await getPlan(userId, input.roleId, input.hoursPerWeek, true);
  } else {
    const plan = await prisma.learningPlan.findFirst({
      where: { userId },
      orderBy: { updatedAt: "desc" },
    });
    if (plan) {
      await getPlan(userId, plan.roleId, input.hoursPerWeek, true);
    }
  }

  return { success: true };
}

