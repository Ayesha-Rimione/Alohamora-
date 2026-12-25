import { describe, expect, it } from "vitest";
import { buildMarauderMapGraph } from "@/lib/marauder-map";
import type { Profile } from "@/state/app-state";

const baseProfile: Profile = {
  name: "Ayesha Rahman",
  studentId: "23101234",
  university: "IUBAT",
  degree: "B.Sc. in Computer Science and Engineering",
  academicYear: "3rd year",
  semester: "5th Semester",
  weeklyHours: 10,
  targetRole: "aiml",
  links: "https://github.com/ayesha-demo",
};

describe("buildMarauderMapGraph", () => {
  it("renders strictly ONE castle for the selected career goal and non-castle landmarks for all 6 regions", () => {
    const graph = buildMarauderMapGraph({
      roleId: "aiml",
      profile: baseProfile,
      skills: {
        python: { level: 4, status: "demonstrated", confidence: 4, evidence: "https://github.com/ayesha-demo/csv-cli" },
        "data-handling": { level: 2, status: "developing", confidence: 3, evidence: "" },
      },
      courses: [
        { id: "c1", code: "CSC 183", name: "Programming C", credits: 3, status: "completed", grade: "A", semester: "2nd Semester", rating: 5 },
      ],
      onboarded: true,
    });

    const castleWaypoints = graph.waypoints.filter((w) => w.landmark === "castle");
    expect(castleWaypoints).toHaveLength(1);
    expect(castleWaypoints[0]?.kind).toBe("career_castle");
    expect(castleWaypoints[0]?.title).toBe("AI/ML Engineer");

    const hubs = graph.waypoints.filter((w) => w.kind === "region_hub");
    expect(hubs.map((h) => h.region).sort()).toEqual([
      "competitions",
      "courses",
      "opportunities",
      "projects",
      "resources",
      "skills",
    ]);
    for (const hub of hubs) {
      expect(hub.landmark).not.toBe("castle");
    }

    // Main trunk roads connect the castle to all 6 regions
    const trunkRoads = graph.roads.filter((r) => r.tier === "primary");
    expect(trunkRoads).toHaveLength(6);
  });

  it("populates courses, skills, projects, jobs, competitions, and resources dynamically from user state", () => {
    const graph = buildMarauderMapGraph({
      roleId: "frontend",
      profile: { ...baseProfile, targetRole: "frontend" },
      skills: {
        react: { level: 4, status: "demonstrated", confidence: 5, evidence: "https://github.com/ayesha-demo/ui" },
      },
      courses: [
        { id: "c1", code: "CSC 311", name: "Database Management", credits: 3, status: "completed", grade: "A-", semester: "4th Semester", rating: 4 },
      ],
      onboarded: true,
    });

    expect(graph.role.id).toBe("frontend");
    expect(graph.waypoints.some((w) => w.kind === "course" && w.courseDetail?.code === "CSC 311")).toBe(true);
    expect(graph.waypoints.some((w) => w.kind === "skill" && w.skillDetail?.skillId === "react" && w.statusTone === "completed")).toBe(true);
    expect(graph.waypoints.some((w) => w.kind === "project" && w.projectDetail?.kind === "portfolio_link")).toBe(true);
    expect(graph.waypoints.some((w) => w.kind === "opportunity" && w.isDemoData === true)).toBe(true);
    expect(graph.waypoints.some((w) => w.kind === "competition")).toBe(true);
    expect(graph.waypoints.some((w) => w.kind === "resource" && w.resourceDetail?.closesGap === true)).toBe(true);
  });
});
