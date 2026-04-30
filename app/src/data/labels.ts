export const humanLabel: Record<string, string> = {
  Periklean_5C_BCE: "Periklean (5th c. BCE)",
  Late_Classical_4C_BCE: "Late Classical (4th c. BCE)",
  Classical: "Classical",
  Archaic: "Archaic",
  Hellenistic: "Hellenistic",
  Roman: "Roman",
  high: "High (excavated or multiply attested)",
  medium: "Medium (located with reasonable certainty)",
  low: "Low (position approximate or disputed)",
  working: "Working (rough placeholder)",
  identified: "Identified (structure confirmed)",
  located: "Located (position established)",
  conjectural: "Conjectural (no direct evidence)",
  approximate: "Approximate (general area known)",
  attested: "Attested (directly documented)",
};

export function label(raw: string): string {
  return humanLabel[raw] ?? raw;
}
