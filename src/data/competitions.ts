// Curated student competitions & hackathons for The Marauder Map.
// Marked with sample/reference flags so students know external event dates vary by year.

export interface CompetitionDef {
  id: string;
  title: string;
  organizer: string;
  kind: "Hackathon" | "Programming Contest" | "AI / Data Challenge" | "Design Challenge";
  scope: "National (Bangladesh)" | "Global";
  skills: string[]; // skill ids from data/skills.ts
  roles: string[]; // relevant career ids from data/skills.ts
  summary: string;
  prepTip: string;
  url: string;
  isSampleSchedule: boolean;
}

export const COMPETITIONS: CompetitionDef[] = [
  {
    id: "comp-icpc-bd",
    title: "ICPC Asia Dhaka Regional",
    organizer: "ICPC / Bangladeshi Host Universities",
    kind: "Programming Contest",
    scope: "National (Bangladesh)",
    skills: ["problem-solving", "python", "git-collab"],
    roles: ["swe", "backend", "aiml"],
    summary: "Team-based algorithmic programming contest testing data structures, graph algorithms, and speed.",
    prepTip: "Form a 3-student team and practice timed 5-hour problem sets in C++ or Python.",
    url: "https://icpc.global/",
    isSampleSchedule: true,
  },
  {
    id: "comp-kaggle",
    title: "Kaggle Tabular & Vision Challenges",
    organizer: "Kaggle",
    kind: "AI / Data Challenge",
    scope: "Global",
    skills: ["python", "data-handling", "ml-fundamentals", "model-evaluation"],
    roles: ["aiml", "data-analyst"],
    summary: "Practical predictive modeling competitions where reproducible validation beats leaderboard luck.",
    prepTip: "Start with a Playground series competition and publish a clean EDA + baseline notebook.",
    url: "https://www.kaggle.com/competitions",
    isSampleSchedule: true,
  },
  {
    id: "comp-space-apps",
    title: "NASA Space Apps Challenge Bangladesh",
    organizer: "BASIS / NASA",
    kind: "Hackathon",
    scope: "National (Bangladesh)",
    skills: ["apis-deployment", "portfolio-projects", "git-collab", "prototyping", "communication"],
    roles: ["aiml", "swe", "frontend", "backend", "data-analyst", "uiux"],
    summary: "48-hour collaborative sprint building open-data prototypes across earth science, AI, and web apps.",
    prepTip: "Ship a small working demo with a 2-minute pitch video rather than an unfinished slide deck.",
    url: "https://www.spaceappschallenge.org/",
    isSampleSchedule: true,
  },
  {
    id: "comp-frontend-mentor",
    title: "Frontend Mentor Real-World Sprints",
    organizer: "Frontend Mentor",
    kind: "Design Challenge",
    scope: "Global",
    skills: ["js-fundamentals", "react", "css-design", "figma"],
    roles: ["frontend", "uiux", "swe"],
    summary: "Production-grade UI implementation and accessibility challenges you can deploy directly as portfolio pieces.",
    prepTip: "Focus on responsive keyboard navigation and clean semantic HTML alongside visual polish.",
    url: "https://www.frontendmentor.io/challenges",
    isSampleSchedule: true,
  },
  {
    id: "comp-datathon-bd",
    title: "University Datathon & Analytics Cup",
    organizer: "Bangladesh Tech Clubs (Sample Event)",
    kind: "AI / Data Challenge",
    scope: "National (Bangladesh)",
    skills: ["sql", "statistics", "data-viz", "data-handling", "communication"],
    roles: ["data-analyst", "aiml"],
    summary: "Analyze real-world datasets, design KPI dashboards, and defend business insights to judges.",
    prepTip: "Check data leakage carefully and highlight 3 clear decisions your charts support.",
    url: "https://www.kaggle.com/",
    isSampleSchedule: true,
  },
  {
    id: "comp-designathon",
    title: "UX Case Study & Designathon",
    organizer: "Product Design Community (Sample Event)",
    kind: "Design Challenge",
    scope: "National (Bangladesh)",
    skills: ["ux-research", "figma", "prototyping", "communication"],
    roles: ["uiux", "frontend"],
    summary: "48-hour product discovery and clickable Figma prototype challenge judged on user empathy.",
    prepTip: "Include real user interviews or usability test findings before jumping to high-fidelity screens.",
    url: "https://www.figma.com/",
    isSampleSchedule: true,
  },
];
