import { EDUCATION, ROLES, formatMonth, type Role } from "@/lib/experience";

// read by /llms.txt and the schema.org Person; every fact here is already on a public page

/** no locations, on purpose */
export const SEEKING = "Spring 2027 software engineering and AI internships";

/** undefined between roles: never fall back to the newest one, which may have ended */
export const CURRENT_ROLE: Role | undefined = ROLES.find((r) => r.to === null);

/** The newest role, ongoing or not: what "most recently" points at. */
export const LATEST_ROLE: Role = CURRENT_ROLE ?? ROLES[0];

export const STUDYING = `${EDUCATION.title}, USC · graduating ${EDUCATION.to ? formatMonth(EDUCATION.to) : ""}`.trim();

/** a short pick from SKILLS in experience.ts, in priority order */
export const STRENGTHS = [
  "TypeScript",
  "Python",
  "React / Next.js",
  "FastAPI",
  "AI agents",
  "LLM evaluation",
  "RAG",
  "Reinforcement learning",
  "PostgreSQL",
  "AWS",
];
