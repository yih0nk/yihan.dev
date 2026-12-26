/** The id a section is linked by: its label, lower-cased, with dashes. */
export function sectionId(label: string): string {
  return label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
