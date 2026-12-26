import fs from "fs";
import path from "path";

/** A write-up from src/content/work/<slug>.md: "## label | title" sections, {fig:name}, code fences, tables, "^ caption". */
export type WriteupBlock =
  | { kind: "text"; text: string }
  | { kind: "figure"; name: string }
  | { kind: "code"; code: string; caption: string }
  | { kind: "table"; head: string[]; rows: string[][]; caption: string };

export interface WriteupSection {
  label?: string;
  title?: string;
  blocks: WriteupBlock[];
}

const DIR = path.join(process.cwd(), "src/content/work");

export function parseWriteup(source: string): WriteupSection[] {
  const sections: WriteupSection[] = [{ blocks: [] }];
  for (const raw of source.trim().split(/\n\s*\n/)) {
    const block = raw.trim();
    const lines = block.split("\n");
    const caption = lines[lines.length - 1].startsWith("^ ") ? lines.pop()!.slice(2) : "";
    const blocks = sections[sections.length - 1].blocks;
    const figure = block.match(/^\{fig:(\w+)\}$/);
    if (block.startsWith("## ")) {
      const [label, title] = block.slice(3).split("|").map((part) => part.trim());
      sections.push({ label, title: title || label, blocks: [] });
    } else if (figure) {
      blocks.push({ kind: "figure", name: figure[1] });
    } else if (block.startsWith("```")) {
      blocks.push({ kind: "code", code: lines.slice(1, -1).join("\n"), caption });
    } else if (block.startsWith("|")) {
      const [head, ...rows] = lines.map((line) =>
        line.trim().replace(/^\||\|$/g, "").split("|").map((cell) => cell.trim()),
      );
      blocks.push({ kind: "table", head, rows, caption });
    } else {
      blocks.push({ kind: "text", text: lines.join(" ") });
    }
  }
  return sections;
}

export function getWriteup(slug: string): WriteupSection[] {
  return parseWriteup(fs.readFileSync(path.join(DIR, `${slug}.md`), "utf8"));
}

/** A write-up as plain markdown for /llms.txt; figures are pictures, so they are left out. */
export function writeupText(slug: string): string {
  const row = (cells: string[]) => `| ${cells.join(" | ")} |`;
  return getWriteup(slug)
    .flatMap((section) => [
      section.title ? `#### ${section.title}` : "",
      ...section.blocks.flatMap((block) => {
        if (block.kind === "text") return [block.text];
        if (block.kind === "code") return [["```", block.code, "```"].join("\n"), block.caption];
        if (block.kind === "table") {
          const lines = [row(block.head), row(block.head.map(() => "---")), ...block.rows.map(row)];
          return [lines.join("\n"), block.caption];
        }
        return [];
      }),
    ])
    .filter(Boolean)
    .join("\n\n");
}
