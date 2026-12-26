import type { Metadata } from "next";
import ProjectsIndex from "@/components/projects/ProjectsIndex";

export const metadata: Metadata = {
  title: "Work",
  description:
    "Yihan's personal projects: AI agents, reinforcement learning, and the infrastructure underneath them.",
  alternates: { canonical: "/work" },
};

/** a server component only so it can export metadata; ProjectsIndex is the client part */
export default function ProjectsPage() {
  return (
    <ProjectsIndex />
  );
}
