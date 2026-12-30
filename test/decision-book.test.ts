import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { readDecisionBook, recordDecision, validateDecision } from "../src/lib/decision-book.js";

const valid = {
  keputusan: "Fokus satu produk harian",
  alasan: "Bukti pemakaian nyata mengalahkan banyak proyek kecil",
  bukti_dicari: "Pengguna aktif harian selama tujuh hari",
  tanggal_review: "2027-01-05",
};

test("validateDecision accepts a complete record", () => {
  assert.equal(validateDecision(valid), null);
});

test("validateDecision rejects missing fields and bad dates", () => {
  assert.match(validateDecision({ ...valid, alasan: " " }) ?? "", /alasan/);
  assert.match(validateDecision({ ...valid, tanggal_review: "5 Jan" }) ?? "", /YYYY-MM-DD/);
});

test("recordDecision appends to the book and reads back", () => {
  const path = join(mkdtempSync(join(tmpdir(), "buku-")), "decision-book.json");
  const first = recordDecision(valid, path, new Date("2026-12-29T01:40:00Z"));
  assert.equal(first.ok, true);
  const second = recordDecision({ ...valid, keputusan: "Keputusan kedua" }, path);
  assert.equal(second.ok && second.count, 2);
  const book = readDecisionBook(path);
  assert.equal(book.length, 2);
  assert.equal(book[0].keputusan, valid.keputusan);
  assert.equal(book[0].dicatat_pada, "2026-12-29T01:40:00.000Z");
  assert.match(readFileSync(path, "utf8"), /tanggal_review/);
});
