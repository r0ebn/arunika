// Arunika's Buku Keputusan: the catat_keputusan tool writes here.
// Every record keeps the decision, the reason, the evidence still being
// sought, and an explicit review date, so a decision can only be reversed
// with new evidence or when its review date arrives.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

export const DECISION_BOOK_PATH = "data/decision-book.json";

export type DecisionRecord = {
  keputusan: string;
  alasan: string;
  bukti_dicari: string;
  tanggal_review: string;
  dicatat_pada: string;
};

export type DecisionInput = {
  keputusan?: string;
  alasan?: string;
  bukti_dicari?: string;
  tanggal_review?: string;
};

export function validateDecision(input: DecisionInput): string | null {
  if (!input.keputusan?.trim()) return "keputusan is required";
  if (!input.alasan?.trim()) return "alasan is required";
  if (!input.bukti_dicari?.trim()) return "bukti_dicari is required";
  if (!input.tanggal_review?.trim()) return "tanggal_review is required";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.tanggal_review.trim())) {
    return "tanggal_review must be YYYY-MM-DD";
  }
  return null;
}

export function readDecisionBook(path = DECISION_BOOK_PATH): DecisionRecord[] {
  if (!existsSync(path)) return [];
  const parsed = JSON.parse(readFileSync(path, "utf8")) as unknown;
  return Array.isArray(parsed) ? (parsed as DecisionRecord[]) : [];
}

/** One numbered line per decision, oldest first, for the model to quote. */
export function formatDecisionBook(book: DecisionRecord[]): string {
  if (!book.length) return "Buku Keputusan masih kosong.";
  return book
    .map(
      (d, i) =>
        `${i + 1}. [${d.dicatat_pada.slice(0, 10)}] ${d.keputusan} | Alasan: ${d.alasan} | ` +
        `Bukti dicari: ${d.bukti_dicari} | Review: ${d.tanggal_review}`,
    )
    .join("\n");
}

export function recordDecision(
  input: DecisionInput,
  path = DECISION_BOOK_PATH,
  now = new Date(),
): { ok: true; record: DecisionRecord; count: number } | { ok: false; error: string } {
  const error = validateDecision(input);
  if (error) return { ok: false, error };
  const record: DecisionRecord = {
    keputusan: input.keputusan!.trim(),
    alasan: input.alasan!.trim(),
    bukti_dicari: input.bukti_dicari!.trim(),
    tanggal_review: input.tanggal_review!.trim(),
    dicatat_pada: now.toISOString(),
  };
  const book = readDecisionBook(path);
  book.push(record);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(book, null, 2) + "\n");
  return { ok: true, record, count: book.length };
}
