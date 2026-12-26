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
  description: string[];
  tags: string[];
  image?: string;       // path relative to /public, e.g. "/images/projects/trove.jpg"
  color: string;        // the colour of its page's opening band
  still: string;        // a still of that opening, for the /work rows and the share card
  wide?: string;        // a wider cut of the still, when the share card needs one
  video?: string;       // silent, shown on the project page in place of the image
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
    description: [
      "Support tickets, case files and email threads are full of things you shouldn't pass along. The scrubber rewrites a document so names, contacts, addresses and account numbers become numbered placeholders. The same person gets the same placeholder all the way through, so the text still makes sense.",
      "Tools that only tag names miss descriptions. \"The only farrier in a village of 400\" names nobody and still points at one person, so the model rewrites that as \"someone\" and keeps the amounts and deadlines a reader needs.",
      "We fine-tuned Qwen3-4B with LoRA on documents we generated with planted details, plus passages from a public benchmark of court cases. One run takes about 20 minutes on a single H100. Leaks are found by exact matching, with no AI judge.",
      "On the 592 test texts least like the training data, private details left behind dropped from 16.6% to 4.1%, and the score rose from 0.708 to 0.895. It is English only, and about a third of descriptions can still be matched to the right person.",
    ],
    tags: ["Python", "Post-Training", "Fine-Tuning", "LoRA", "Qwen3", "Modal", "Evaluation"],
    image: "/images/projects/halo-launch.jpg",
    color: "#000000",
    still: "/images/projects/stills/halo-scrubber.jpg",
    wide: "/images/projects/stills/halo-scrubber-wide.jpg",
    video: "/videos/halo-scrubber.mp4",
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
    made: "September to October 2026",
    madeFor: "CSCI 270 bonus project, USC",
    tagline:
      "A drop-in replacement for MAFFT, the standard multiple sequence aligner, that runs 10.1–43.9× faster on 32 cores with byte-identical output.",
    description: [
      "MAFFT is one of the standard tools for multiple sequence alignment: give it thousands of DNA, RNA, or protein sequences and it lines them up so related positions share a column. fast-mafft is a faster drop-in replacement for MAFFT v7.526 in its default mode (FFT-NS-2), built for the USC CSCI 270 bonus project. The constraint was that none of the speed could change the answer: for the same compiler and flags, its output is byte-identical to MAFFT's. The one exception comes from MAFFT itself: past 30,000 alignment columns with more than one thread, MAFFT's own output depends on thread timing.",
      "Every stage of MAFFT's C code was reworked. The 6-mer distance step uses a SIMD sum-of-absolute-differences identity, inverted indexes, and bit masks. The guide tree keeps MAFFT's greedy clustering but uses candidate lists to certify most nearest-neighbour rescans. The progressive passes run branch-free, AVX2-vectorized Gotoh DP rows, schedule merges along the critical path, let idle threads tile large DPs, and stay threaded above 20,000 sequences, where MAFFT goes serial. Floating-point values come from the same operations in the same order, and each new kernel has a bitwise self-check against the original code.",
      "On USC's CARC cluster (32-core AMD EPYC, 64 GB), against MAFFT built with -O3 -march=native -flto, fast-mafft ran 10.1× to 43.9× faster on average across 12 datasets of up to 93,681 sequences, and its slowest single run was still 9.98× faster. The largest RNA set went from 42 minutes to 72 seconds. Output was byte-identical in all 36 timed runs and on all 386 BAliBASE cases.",
    ],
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
    links: [{ label: "GitHub", href: "https://github.com/yih0nk/fast-mafft" }],
  },
  {
    slug: "universe",
    title: "Universe",
    line: "A benchmark where models get a sky of unlabeled lights and have to find the planets.",
    made: "In progress",
    madeFor: "FORTIS Lab, USC",
    tagline:
      "A benchmark for scientific discovery by AI agents. The agent sees only unlabeled points of light and has to work out the planetary system behind them, then predict its future sky. Research in progress at USC's FORTIS Lab.",
    description: [
      "The agent is given observations of a sky: points of light, and nothing else. Nothing is labeled. It is not told which points are planets, how many bodies there are, or how any of them move.",
      "From that it has to work out what it is looking at: the planetary system behind the lights. Then it has to predict what the sky will look like later. Every system is randomly generated, so there is no known answer for a model to recall.",
      "I lead the project at USC's FORTIS Lab. I built the sky renderer in Python, which turns a planetary system into what an observer would see: light delay, gravitational bending, Doppler shift and eclipses, in about 10 ms per observation. I built the benchmark, 50 randomly generated planetary systems, scored by how much of each system the agent recovered. And I wrote the evaluation harness: one adapter runs any model's API, and a sandbox keeps the agent's code off the network and away from the answer key.",
      "The work is unreleased, so there is no code or results here yet.",
    ],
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
    description: [
      "Rewardsmith turns a sentence like \"push the ball into the goal\" into a trained quadruped policy. Claude writes a pass/fail check for the behavior before any training starts, then drafts several candidate reward functions. Each one is compiled and smoke-tested, trained with PPO, rendered to video, and measured.",
      "A critic watches frames from each rollout and scores it, and a request only succeeds if the check passes and the score clears the bar. The best candidate can seed a second round, where an editor revises its reward using the critic's notes. Three requests passed both: a hop, a fast trot, and moving the ball to a target.",
      "I built the JAX training core around brax PPO and MuJoCo Playground: reward injection, the compile-and-rollout gate, training, rendering, and metrics, warm-started from a pretrained walker so each request does not relearn walking from scratch. The whole loop, with a FastAPI server, a worker, and a React board, runs on one GPU pod. Four of us built it at Cal Hacks 13.0.",
    ],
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
    description: [
      "Built in LavaLab, USC's premier startup incubator, Trove gives independent cafes a unified back-office: staff manage live inventory, communicate with vendors, and trigger purchase orders from a single React/Next.js/TypeScript interface backed by Supabase and PostgreSQL. Once a person approves an order, a browser agent fills in the vendor's own order form and stops at the review page.",
      "Sales come in from Clover POS every few minutes while the inventory page is open, and each sale deducts its ingredients by recipe, so stock levels stay current without anyone counting. An XGBoost model forecasts the next 7 days of demand from sales history, so reorder quantities come from data rather than guesswork. That cut over-ordering by 70%. The ordering agent is built on Playwright and Azure OpenAI.",
      "Trove won the Best Traction Award ($500) at the USC LavaLab Demo Day.",
    ],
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
    description: [
      "Run npx wrapped-cc and it reads the history Claude Code already keeps on your computer, then opens a page in your browser: how much you used it, when you work, your top tools, how many subagents you sent out, and what the bill would have been at API prices.",
      "At the end you get one of ten archetypes, from AGENT MAXXER to CASUAL ENJOYER, and three cards to save as images: a receipt, a terminal, and a player card.",
      "It makes no network requests and has no dependencies. The page and cards only hold totals, never your prompts or files, and the tests check that by planting fake secrets in a made-up history and failing if any show up.",
      "It is an unofficial fan project, not affiliated with Anthropic. The numbers in the picture are made up too.",
    ],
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
    description: [
      "A camera tracks both hands. Either hand can pick up and place bricks or turn the view, and there is nothing to wear or hold.",
      "You can build freely, or pick one of 15 sets, up to 1,065 pieces, from LDraw, a library of fan-made models of real LEGO sets. 12 of them can be put together step by step.",
      "This was a team project with USC Makers. I built most of the app: the hand tracking and gestures, the 3D scene, the building rules and the set instructions. The photo is an early prototype of the LED panels, driven by an ESP32, which display the minifigure piece you are holding.",
    ],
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
    description: [
      "A research project at USC's SIAS Lab modeling two competing ride-hailing companies, each operating a mixed fleet of human-driven and autonomous vehicles (800 vehicles in all) across 70 Manhattan taxi zones. Companies learn zone-level prices via Independent Proximal Policy Optimization (IPPO) while competing for the same customer pool.",
      "Every 15 minutes each company sets a price multiplier for every zone and each kind of car. Customers choose between the companies and car types using a logit utility model based on price, wait time, and travel time.",
      "Traffic can run on SUMO, with Python stepping a Manhattan road network of 27,935 segments one second at a time, and demand can come from New York's public taxi trip records. The one saved training run so far used a simpler traffic model and generated demand, and in it the two companies split riders about 50/50.",
    ],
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
    description: [
      "Rocket is a custom-built 6-DOF balancing robot developed with USC Makers. The hardware runs on an ATmega microcontroller and a Jetson for compute, with stepper motors and an IMU.",
      "On the learning side, I added the IMU to the simulated robot and fed its readings to the policy; they are 10 of the 18 numbers it sees. I wrote the upright measure that began as the first balance reward and now ends an attempt when the robot tips too far, and co-trained the PPO policies with two teammates in Isaac Lab, with 512 and then 1,024 parallel simulations.",
      "On the hardware, I wired the Jetson, ATmega, IMU, and stepper electronics, and wrote the Jetson-side IMU driver and the first I2C link between the two boards.",
    ],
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

/**
 * Off the site for now: not listed, no page, not in the sitemap or llms.txt.
 * Move an entry back into `projects` to restore it.
 */
const shelvedProjects: Omit<Project, "color" | "still">[] = [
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

/** How many of the first projects lead: larger on /work, and the homepage's three. */
export const LEAD_COUNT = 3;

export function getProject(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug);
}
