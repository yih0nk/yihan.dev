import type { Metadata } from "next";
import ProjectsIndex from "@/components/projects/ProjectsIndex";

export const metadata: Metadata = {
  title: "Work",
  description:
    "Yihan's personal projects: AI agents, reinforcement learning, and the infrastructure underneath them.",
  alternates: { canonical: "/work" },
};

/** ProjectsIndex is a client component, so the metadata is exported from this server file. */
export default function ProjectsPage() {
  return (
    <ProjectsIndex />
  );
}
