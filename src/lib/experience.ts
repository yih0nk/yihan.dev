// months are integers, not Dates: new Date() differs between build and client and breaks hydration

export interface Role {
  org: string;
  title: string;
  location: string;
  /** Inclusive start, [year, month] with month 1-12. */
  from: [number, number];
  /** Inclusive end, or null for ongoing. */
  to: [number, number] | null;
  line: string;
  /** a small square mark for the org, shown beside its name */
  logo?: string;
  honours?: string[];
  courses?: string[];
}

export const ROLES: Role[] = [
  {
    org: "FORTIS Lab, USC",
    logo: "/images/orgs/fortis-lab.svg",
    title: "Research Project Lead",
    location: "Los Angeles, CA",
    from: [2026, 11],
    to: null,
    line: "Leading research on scientific discovery by AI agents: shown only unlabeled points of light, an agent has to work out the planetary system behind them and predict its future sky.",
  },
  {
    org: "July AI",
    logo: "/images/orgs/july-ai.svg",
    title: "Software Engineering Intern",
    location: "San Francisco, CA",
    from: [2026, 5],
    to: [2026, 11],
    line: "Built internal AI-quality tooling for a $2M ARR contract with frontier AI labs, and the agents that turn designs and live sites into editable code.",
  },
  {
    org: "AI for Health & Biomedicine Lab, USC",
    logo: "/images/orgs/usc.png",
    title: "Research Assistant",
    location: "Los Angeles, CA",
    from: [2026, 4],
    to: [2026, 9],
    line: "Built a RAG system over 267K past clinical trials that drafts trial eligibility criteria in seconds.",
  },
  {
    org: "SIAS Lab, USC",
    logo: "/images/orgs/usc.png",
    title: "Research Assistant",
    location: "Los Angeles, CA",
    from: [2026, 1],
    to: [2026, 4],
    line: "Trained competing robotaxi fleets with PPO to set prices against each other across 70 Manhattan zones.",
  },
  {
    org: "Triple J Canada Consulting",
    title: "Software Engineer Intern",
    location: "Toronto, Canada",
    from: [2025, 6],
    to: [2025, 8],
    line: "Built a tax case-management platform that accountants use to track 14,000+ cases for 2,000+ clients.",
  },
];

export const EDUCATION: Role = {
  org: "University of Southern California",
  title: "B.S. Computer Engineering and Computer Science",
  location: "Viterbi School of Engineering · Los Angeles, CA",
  from: [2025, 8],
  to: [2028, 5],
  line: "",
  honours: ["Viterbi Scholar Award", "Director's Scholarship", "2× Dean's List"],
  courses: [
    "Algorithms",
    "Data Structures",
    "Discrete Mathematics",
    "Linear Algebra",
    "Calculus III",
    "Object-Oriented Programming",
    "Principles of Software Development",
    "Embedded Systems",
  ],
};

export const SKILLS: { category: string; items: string[] }[] = [
  {
    category: "Languages",
    items: ["JavaScript/TypeScript", "Python", "C/C++", "Go", "Ruby", "Java", "C#", "SQL", "HTML/CSS"],
  },
  {
    category: "Frameworks",
    items: ["React", "Next.js", "Node.js", "FastAPI", "Flask", "Rails", "GraphQL", "Electron", "PyTorch", "Pandas", "NumPy"],
  },
  {
    category: "AI/ML",
    items: ["LoRA Fine-Tuning", "Reinforcement Learning (PPO/MARL)", "RAG", "LLM-as-Judge Evaluation", "Agentic AI", "LangGraph", "JAX", "Hugging Face", "SciNCL", "XGBoost", "ChromaDB", "Prompt Caching"],
  },
  {
    category: "Tools",
    items: ["AWS", "Azure", "SLURM", "PostgreSQL", "Docker", "Kubernetes", "Redis", "Sidekiq", "Supabase", "Vercel", "Git", "GitHub Actions", "Playwright"],
  },
  {
    category: "Full-Stack",
    items: ["REST APIs", "SSE", "OAuth/JWT", "IPC", "CI/CD"],
  },
];

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

export const formatMonth = ([y, m]: [number, number]) => `${MONTHS[m - 1]} ${y}`;

export const formatSpan = (r: Role) =>
  `${formatMonth(r.from)} — ${r.to ? formatMonth(r.to) : "Present"}`;
