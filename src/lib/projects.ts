export interface ProjectLink {
  label: string;
  href: string;
}

export interface Project {
  slug: string;
  title: string;
  line: string;         // one line for cards and rows; `tagline` is too long for them
  pageLine?: string;    // the line under the title on its own page, when it differs
  made?: string;        // when it was made, for the page's left rail
  madeFor?: string;     // the class, lab, club or event it was made for
  tagline: string;
  tags: string[];
  image?: string;       // path relative to /public, e.g. "/images/projects/trove.jpg"
  color: string;        // the colour of its page's opening band
  still: string;        // a still of that opening, for the /work rows and the share card
  wide?: string;        // a wider cut of the still, when the share card needs one
  links?: ProjectLink[];
}

export const projects: Project[] = [
  {
    slug: "halo-scrubber",
    title: "Halo Scrubber",
    line: "A small model that takes the private details out of a document before you share it.",
    made: "December 2026,\nwith Melody Yin",
    madeFor: "White Circle Halo Competition",
    tagline:
      "A small model that takes the private details out of a document before it goes to a colleague or a cloud AI, and leaves the rest readable. Trained with Melody Yin for the White Circle Halo Competition.",
    tags: ["Python", "Post-Training", "Fine-Tuning", "LoRA", "Qwen3", "Modal", "Evaluation"],
    image: "/images/projects/halo-launch.jpg",
    color: "#000000",
    still: "/images/projects/stills/halo-scrubber.jpg",
    wide: "/images/projects/stills/halo-scrubber-wide.jpg",
    links: [
      { label: "GitHub", href: "https://github.com/yih0nk/halo" },
      { label: "Writeup", href: "https://yihanhon-halo-scrubber.static.hf.space" },
      { label: "Model", href: "https://huggingface.co/yihanhon/halo-scrubber-4b" },
      { label: "Data", href: "https://huggingface.co/datasets/yihanhon/halo-scrubber-data" },
    ],
  },
  {
    slug: "fast-mafft",
    title: "fast-mafft",
    line: "A DNA and protein alignment tool, 10.1–43.9× faster with the same output.",
    made: "Since September 2026",
    madeFor: "CSCI 270 bonus project, USC",
    tagline:
      "A drop-in replacement for MAFFT, the standard multiple sequence aligner, that runs 10.1–43.9× faster on 32 cores with byte-identical output. Now maintained as NuMAFFT.",
    tags: [
      "C",
      "AVX2 SIMD",
      "pthreads",
      "Dynamic Programming",
      "Performance Engineering",
      "Bioinformatics",
      "HPC",
      "Slurm",
    ],
    image: "/images/projects/fast-mafft.jpg",
    color: "#07090c",
    still: "/images/projects/stills/fast-mafft.jpg",
    links: [
      { label: "GitHub", href: "https://github.com/yih0nk/fast-mafft" },
      { label: "NuMAFFT", href: "https://github.com/BioCode-Commons/NuMAFFT" },
    ],
  },
  {
    slug: "universe",
    title: "Universe",
    line: "A benchmark where models get a sky of unlabeled lights and have to find the planets.",
    made: "In progress",
    madeFor: "FORTIS Lab, USC",
    tagline:
      "A benchmark for scientific discovery by AI agents. The agent sees only unlabeled points of light and has to work out the planetary system behind them, then predict its future sky. Research in progress at USC's FORTIS Lab.",
    tags: [
      "Python",
      "AI Agents",
      "Benchmark",
      "Evaluation Harness",
      "Sandboxing",
      "Physics Simulation",
    ],
    image: "/images/projects/universe.jpg",
    color: "#030409",
    still: "/images/projects/stills/universe.jpg",
  },
  {
    slug: "rewardsmith",
    title: "Rewardsmith",
    line: "Type a robot behavior in plain English, get a trained policy.",
    made: "October 2026",
    madeFor: "Cal Hacks 13.0",
    tagline:
      "Describe a robot behavior in plain English and get a trained policy: Claude writes the scene, the test, and the reward, and a GPU trains it in minutes. Built at Cal Hacks 13.0.",
    tags: [
      "Python",
      "JAX",
      "brax PPO",
      "MuJoCo Playground",
      "Reinforcement Learning",
      "Claude",
      "FastAPI",
      "React",
    ],
    image: "/images/projects/rewardsmith.jpg",
    color: "#101411",
    still: "/images/projects/stills/rewardsmith.jpg",
    links: [{ label: "GitHub", href: "https://github.com/yih0nk/rewardsmith" }],
  },
  {
    slug: "trove",
    title: "Trove",
    line: "Stock tracking, ordering and demand forecasts for 5+ cafes.",
    made: "March to May 2026",
    madeFor: "LavaLab, USC",
    tagline:
      "An all-in-one cafe operations platform that pulls in POS sales, forecasts demand, and fills in vendor orders for a person to approve. Used by 5+ cafes, and winner of the LavaLab Best Traction Award.",
    tags: [
      "Next.js",
      "TypeScript",
      "React",
      "Supabase",
      "PostgreSQL",
      "Python",
      "XGBoost",
      "Playwright",
      "Azure OpenAI",
      "Clover POS",
      "Browser Agent",
      "Demand Forecasting",
    ],
    image: "/images/projects/trove.jpg",
    color: "#1e270d",
    still: "/images/projects/stills/trove.jpg",
    links: [{ label: "Website", href: "https://usetrove.org" }],
  },
  {
    slug: "claude-code-wrapped",
    title: "Claude Code Wrapped",
    line: "Your year in Claude Code, as an animated story and three cards to post.",
    made: "December 2026",
    madeFor: "An unofficial fan project",
    tagline:
      "Your year in Claude Code, as an animated story and three cards you can post. One command, and nothing leaves your machine.",
    tags: ["JavaScript", "Node.js", "npm", "CLI", "Claude Code Plugin"],
    image: "/images/projects/wrapped-cover.jpg",
    color: "#351b12",
    still: "/images/projects/stills/claude-code-wrapped.jpg",
    wide: "/images/projects/stills/claude-code-wrapped-wide.jpg",
    links: [
      { label: "GitHub", href: "https://github.com/yih0nk/claude-code-wrapped" },
      { label: "npm", href: "https://www.npmjs.com/package/wrapped-cc" },
    ],
  },
  {
    slug: "holobench",
    title: "HoloBench",
    line: "Build LEGO in 3D with your bare hands and a camera.",
    pageLine: "Build real LEGO sets in 3D with your bare hands.",
    made: "October to December 2026",
    madeFor: "USC Makers",
    tagline: "Build LEGO in 3D with your bare hands and a camera. A USC Makers team project.",
    tags: ["TypeScript", "Three.js", "MediaPipe", "Computer Vision", "ESP32"],
    image: "/images/projects/holobench.jpg",
    color: "#14191f",
    still: "/images/projects/stills/holobench.jpg",
    links: [{ label: "GitHub", href: "https://github.com/uscmakers/HoloBench" }],
  },
  {
    slug: "robotaxi-simulation",
    title: "Multi Agent RL Simulation",
    line: "Two ride-hailing fleets learn pricing across 70 Manhattan taxi zones.",
    made: "February to April 2026",
    madeFor: "SIAS Lab, USC",
    tagline:
      "Simulating competitive ride-hailing across Manhattan's taxi zones, where two companies learn to set prices through multi-agent RL.",
    tags: [
      "Python",
      "PyTorch",
      "IPPO",
      "SUMO",
      "TraCI",
      "Multi-Agent RL",
      "Traffic Simulation",
    ],
    image: "/images/projects/robotaxi-simulation.jpg",
    color: "#07090f",
    still: "/images/projects/stills/robotaxi-simulation.jpg",
    links: [
      { label: "GitHub", href: "https://github.com/yih0nk/sias-project" },
    ],
  },
  {
    slug: "rocket-robot",
    title: "Rocket the Robot",
    line: "A balancing robot built from scratch, with policies trained in simulation.",
    made: "January to April 2026",
    madeFor: "USC Makers",
    tagline:
      "A 6-DOF balancing robot built from scratch with USC Makers, with PPO balancing policies trained across up to 1,024 parallel simulations.",
    tags: [
      "Python",
      "Isaac Lab",
      "PPO",
      "HPC",
      "ATmega",
      "Jetson",
      "I2C",
      "Reinforcement Learning",
    ],
    image: "/images/projects/rocket.png",
    color: "#16181b",
    still: "/images/projects/stills/rocket-robot.jpg",
    links: [
      { label: "GitHub", href: "https://github.com/uscmakers/Rocket" },
    ],
  },
];

/** shelved: not listed anywhere; move an entry back into projects to restore it */
const shelvedProjects: (Omit<Project, "color" | "still"> & { description: string[] })[] = [
  {
    slug: "hivemind",
    title: "Hivemind",
    line: "A Prometheus alert becomes a root-caused pull request.",
    tagline:
      "A Kubernetes operator that turns a Prometheus alert into a GitHub PR with an LLM-generated root-cause report.",
    description: [
      "A Prometheus alert fires and Alertmanager POSTs it to the operator's webhook receiver, which creates an IncidentTriage custom resource in the alert's namespace. The reconciler drives that CR through a phase machine, fanning out three evidence agents concurrently with an errgroup: one fetches pod logs, one queries Prometheus for resource trends, and one matches the alert against a ConfigMap of runbooks.",
      "A synthesizer agent then combines their outputs into a root-cause summary and recommended fix, and the operator opens a GitHub PR with the full report, before anyone has opened a terminal. All LLM calls go through any OpenAI-compatible backend: a local Ollama by default, or a hosted provider like Groq.",
      "Built in Go with kubebuilder v4, and open-sourced under MIT. Stack: Go, Kubernetes, Prometheus, and Helm.",
    ],
    tags: [
      "Go",
      "Kubernetes",
      "kubebuilder",
      "Prometheus",
      "Helm",
      "LLM Agents",
      "Operator Pattern",
      "Ollama / Groq",
    ],
    image: "/images/projects/hivemind.jpg",
    links: [{ label: "GitHub", href: "https://github.com/yih0nk/hivemind" }],
  },
  {
    slug: "job-hunt-agent",
    title: "Job Hunt Agent",
    line: "Watches job sources, scores each role, tailors it, and stops at the submit button.",
    tagline:
      "A multi-agent recruiting pipeline for Claude Code that watches job sources, scores each role against your profile, tailors the application, and fills the form to the submit button for you to review.",
    description: [
      "A reproducible multi-agent pipeline built on Claude Code and orchestrated by a /recruit skill. Four agents split the work: Scout polls job-listing sources and queues the new roles, Matcher scores each one 0 to 100 on a transparent rubric and picks a résumé category, Applier resolves the real ATS link and tailors the package, and Tracker maintains the board and catches recruiter replies by email.",
      "Scoring is a weighted rubric over role type, tech-stack overlap, eligibility, level, and domain, with hard gates that flag citizenship-required, grad-only, wrong-term, or defense roles ineligible regardless of score. Above the threshold it auto-drafts, in the grey band it asks for a manual look, and below that it drops the role. It reads the source repos' own HTML to resolve links, never a private API.",
      "It fills each application up to the submit button and stops: a human reviews and submits. By design it never submits, creates accounts, types passwords, or solves CAPTCHAs. Configs, résumés, and drafted packages are gitignored and stay on the machine; only the agent and skill code is public.",
    ],
    tags: [
      "Python",
      "Claude Code",
      "Multi-Agent",
      "LLM Agents",
      "Browser Automation",
      "LaTeX",
      "YAML",
    ],
    image: "/images/projects/job-hunt-agent.jpg",
    links: [
      { label: "GitHub", href: "https://github.com/yih0nk/job-hunt-agent" },
    ],
  },
];
void shelvedProjects;

/** How many of the first projects the homepage shows. */
export const LEAD_COUNT = 3;

export function getProject(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug);
}
