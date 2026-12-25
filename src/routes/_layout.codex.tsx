import { createFileRoute, redirect } from "@tanstack/react-router";

// Achievements, learning streaks, and progress milestones now live directly inside The Great Hall (/dashboard).
export const Route = createFileRoute("/_layout/codex")({
  beforeLoad: () => {
    throw redirect({ to: "/dashboard" });
  },
  component: () => null,
});
