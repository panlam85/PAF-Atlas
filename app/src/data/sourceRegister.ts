import Papa from "papaparse";
import type { SourceRegisterRow } from "./types";

export async function loadSourceRegister(): Promise<Map<string, SourceRegisterRow>> {
  const response = await fetch("/data/source_register.csv");
  if (!response.ok) {
    throw new Error(`Failed loading source_register.csv: ${response.status}`);
  }

  const csv = (await response.text()).replace(/\r\n?/g, "\n");
  const parsed = Papa.parse<SourceRegisterRow>(csv, {
    header: true,
    skipEmptyLines: "greedy",
    newline: "\n"
  });

  if (parsed.errors.length > 0) {
    const details = parsed.errors.map((error) => error.message).join("; ");
    throw new Error(`Failed parsing source_register.csv: ${details}`);
  }

  const rows = (parsed.data || []).filter((row) => row.source_id);
  return new Map(rows.map((row) => [row.source_id, row]));
}
