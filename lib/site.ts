export const site = {
  name: "Josh Heng",
  statement: ["I build products end to end,", "from the first query to the last pixel."],
  now: "Software engineer, currently at Lyra",
  email: "josherheng@gmail.com",
  /** A file in `public/`. Leave empty to hide the Résumé link. */
  resume: "/Josh-Heng-Resume.docx",
  github: "https://github.com/yuzejosh",
  linkedin: "https://www.linkedin.com/in/josh-heng/",
} as const;

/** The earlier portfolio, which covers the client work in more depth. */
const caseStudies = "https://joshheng-portfolio.vercel.app";

export const skills = [
  {
    id: "backend",
    name: "Backend and data",
    body: "Durable task queues, permission models, and a transaction client for complex SQL that replaced RPC functions in three core endpoints.",
    tools: "Python, FastAPI, Node.js, PostgreSQL, Supabase",
  },
  {
    id: "authentication",
    name: "Authentication",
    body: "Multi-factor sign-in for more than 4,000 students, and a full provider migration that kept existing users.",
    tools: "Supabase Auth, WorkOS AuthKit, Clerk",
  },
  {
    id: "ai",
    name: "Applied AI",
    body: "A research system that costs 55% less for each correct result, and live computer vision that won FoundersHack.",
    tools: "LLM APIs, agent frameworks, LangSmith, OpenCV",
  },
  {
    id: "interfaces",
    name: "Interfaces",
    body: "Document sharing, access requests and approvals, built from reusable components.",
    tools: "TypeScript, React, Next.js, Tailwind CSS",
  },
  {
    id: "reliability",
    name: "Reliability",
    body: "Error reporting that cut platform errors by 70%, and a test setup with no flaky tests and shorter CI runs.",
    tools: "Sentry, PostHog, Vitest, GitHub Actions, Docker",
  },
] as const;

export type SkillId = (typeof skills)[number]["id"];

export type Project = {
  id: string;
  name: string;
  line: readonly [string, string];
  details: { title: string; text: string }[];
  /** Lit up in the index alongside the project. */
  skills: readonly SkillId[];
  /** What pressing the object does, and what that shows. */
  play: { label: string; note: string };
  stack?: string;
  links?: { label: string; href: string }[];
};

/** In the order they are scrolled through. The object for each one is in lib/scenes.ts, in the same order. */
export const projects: Project[] = [
  {
    id: "benchmarking",
    name: "Benchmarking",
    line: ["A research tool where every cell", "in the table is its own job."],
    details: [
      { title: "Recovery", text: "A durable task queue holds the work, so the system recovers better when something fails." },
      { title: "Result", text: "Each correct result costs 55% less than it did before the rebuild." },
    ],
    skills: ["backend", "ai", "reliability"],
    play: { label: "Fail a cell", note: "Only that one runs again." },
  },
  {
    id: "monitoring",
    name: "Monitoring",
    line: ["Bug detection and error reporting", "that runs on its own."],
    details: [
      { title: "Approach", text: "Bugs are detected and reported automatically, across the platform." },
      { title: "Result", text: "Cut platform errors by 70% within one month." },
    ],
    skills: ["reliability"],
    play: { label: "Cause an error", note: "It gets noticed and reported." },
    stack: "Sentry, PostHog, LangSmith, Slack",
  },
  {
    id: "counterpunch",
    name: "CounterPunch",
    line: ["Computer vision that tracks punches", "in a boxing match, in real time."],
    details: [
      { title: "Why", text: "I had been boxing for two years, and was tired of seeing poor judging decisions." },
      { title: "Approach", text: "OpenCV captures the frames and a trained vision model reads them, with 80% precision." },
      { title: "Result", text: "First place at FoundersHack, among more than 200 participants." },
      { title: "Made by hand", text: "Coded with no AI tools. We also labelled over 1,000 training images ourselves." },
    ],
    skills: ["backend", "ai", "interfaces"],
    play: { label: "Throw a punch", note: "The frame keeps up with it." },
    stack: "React, Flask, OpenCV, Roboflow, Azure",
    links: [
      { label: "Watch the demo", href: "https://youtu.be/NMSXPtNEJII" },
      { label: "Devpost", href: "https://devpost.com/software/counterpunch" },
    ],
  },
  {
    id: "vault",
    name: "Vault",
    line: ["Document sharing, from the data model", "to the approval email."],
    details: [
      { title: "Underneath", text: "Data models and permission enforcement that decide who can open what." },
      { title: "On screen", text: "Access requests, email approvals, and frontend components built to be reused." },
    ],
    skills: ["backend", "interfaces"],
    play: { label: "Ask for access", note: "Once approved, it opens." },
    stack: "PostgreSQL, React",
    links: [{ label: "Read the full case study", href: `${caseStudies}/#vault` }],
  },
  {
    id: "signin",
    name: "Sign-in",
    line: ["Sign-in for thousands of students,", "and a migration that kept existing users."],
    details: [
      { title: "Built", text: "Multi-factor authentication serving more than 4,000 students." },
      { title: "Migrated", text: "In-house auth moved to a managed provider, with secure sessions, token refresh and existing users carried over." },
    ],
    skills: ["authentication", "backend"],
    play: { label: "Enter a code", note: "Six digits, and you are in." },
    stack: "Supabase Auth, WorkOS AuthKit, Next.js, FastAPI",
  },
];

export const roles: { role: string; place: string; dates: string; note?: string; link?: { label: string; href: string } }[] = [
  { role: "Forward Deployed Engineer", place: "Lyra", dates: "Feb 2026 to now", link: { label: "See my client work", href: caseStudies } },
  { role: "Software Engineer", place: "Contour Education", dates: "May 2025 to Jan 2026" },
  {
    role: "President",
    place: "CISSA, University of Melbourne",
    dates: "Sep 2024 to Sep 2025",
    note: "Led 80 committee members and a club of more than 2,300. Raised over $30,000 from company partners.",
  },
  { role: "Student Representative", place: "Industry Advisory Group, University of Melbourne", dates: "Apr 2024 to Jul 2025" },
  { role: "BSc, Computing and Software Systems", place: "University of Melbourne, Distinction average", dates: "Jul 2023 to Jul 2025" },
];
