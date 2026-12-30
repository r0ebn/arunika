// Door VI: function tools and the loop that runs them.
// Usage: npm run tool   (or npm run tool -- "Catat keputusan hari ini ...")
//
// The starter's example tool (add_to_gift_list) stays, and Arunika gets
// tools of her own that use what she remembers: since Door II she is
// doom's Buku Keputusan, so catat_keputusan writes a decision with its
// reason, the evidence to seek and a review date into
// data/decision-book.json, and baca_buku_keputusan reads the book back.
// A decision made in conversation now lands in a real file instead of
// evaporating with the chat window.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import type OpenAI from "openai";
import { MODEL, createClient, loadConfig, systemMessage } from "./lib/client.js";
import {
  formatDecisionBook,
  readDecisionBook,
  recordDecision,
  type DecisionInput,
} from "./lib/decision-book.js";
import { GIFTS_PATH, logTurn } from "./lib/log.js";

type Gift = { person: string; gift: string; added: string };

const tools: OpenAI.ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "add_to_gift_list",
      description: "Add a gift idea for a person to the user's gift list.",
      parameters: {
        type: "object",
        properties: {
          person: { type: "string", description: "Who the gift is for" },
          gift: { type: "string", description: "The gift idea" },
        },
        required: ["person", "gift"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "catat_keputusan",
      description:
        "Record one decision in doom's Buku Keputusan (decision book) with the reason behind it, the evidence still being sought, and an explicit review date. Use it whenever doom makes or confirms a decision worth remembering.",
      parameters: {
        type: "object",
        properties: {
          keputusan: { type: "string", description: "The decision itself, one clear sentence" },
          alasan: { type: "string", description: "Why this decision was made" },
          bukti_dicari: {
            type: "string",
            description: "The evidence that would confirm or overturn the decision",
          },
          tanggal_review: { type: "string", description: "Review date, YYYY-MM-DD" },
        },
        required: ["keputusan", "alasan", "bukti_dicari", "tanggal_review"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "baca_buku_keputusan",
      description:
        "Read back every decision recorded in the Buku Keputusan, oldest first, with dates, reasons, evidence to seek and review dates.",
      parameters: { type: "object", properties: {} },
    },
  },
];

function readGifts(): Gift[] {
  return existsSync(GIFTS_PATH) ? (JSON.parse(readFileSync(GIFTS_PATH, "utf8")) as Gift[]) : [];
}

function runTool(name: string, rawArgs: string): string {
  try {
    if (name === "add_to_gift_list") {
      const args = JSON.parse(rawArgs || "{}") as Partial<Gift>;
      if (!args.person || !args.gift) return JSON.stringify({ ok: false, error: "person and gift are required" });
      const gifts = readGifts();
      gifts.push({ person: args.person, gift: args.gift, added: new Date().toISOString() });
      mkdirSync("data", { recursive: true });
      writeFileSync(GIFTS_PATH, JSON.stringify(gifts, null, 2));
      return JSON.stringify({ ok: true, count: gifts.length, list: gifts.map((g) => `${g.person}: ${g.gift}`) });
    }
    if (name === "catat_keputusan") {
      return JSON.stringify(recordDecision(JSON.parse(rawArgs || "{}") as DecisionInput));
    }
    if (name === "baca_buku_keputusan") {
      const book = readDecisionBook();
      return JSON.stringify({ ok: true, count: book.length, book: formatDecisionBook(book) });
    }
    return JSON.stringify({ ok: false, error: `unknown tool ${name}` });
  } catch (err) {
    return JSON.stringify({ ok: false, error: (err as Error).message });
  }
}

const config = loadConfig();
const client = createClient(config);
const messages: OpenAI.ChatCompletionMessageParam[] = [
  {
    role: "system",
    content:
      `${systemMessage(config)} You keep doom's Buku Keputusan with the catat_keputusan and ` +
      `baca_buku_keputusan tools: when he makes or confirms a decision, record it with its reason ` +
      `and the evidence to seek, and read the book back when he asks what was decided. ` +
      `You can also keep a gift list with the add_to_gift_list tool.`,
  },
];

async function turn(text: string): Promise<void> {
  messages.push({ role: "user", content: text });
  logTurn("user", text);
  // The model may call tools a few times before it answers in words.
  for (let step = 0; step < 5; step++) {
    const res = await client.chat.completions.create({ model: MODEL, messages, tools });
    const msg = res.choices[0]?.message;
    if (!msg) return;
    messages.push(msg);
    const calls = msg.tool_calls ?? [];
    if (!calls.length) {
      const reply = msg.content ?? "";
      console.log(`${config.name}: ${reply}\n`);
      if (res.usage) console.log(`  [usage] ${res.usage.total_tokens} tokens`);
      logTurn("assistant", reply);
      return;
    }
    for (const call of calls) {
      if (call.type !== "function") continue;
      const result = runTool(call.function.name, call.function.arguments);
      console.log(`  [tool] ${call.function.name}(${call.function.arguments}) -> ${result}`);
      messages.push({ role: "tool", tool_call_id: call.id, content: result });
    }
  }
}

const once = process.argv.slice(2).join(" ").trim();
if (once) {
  await turn(once);
} else {
  console.log(`Ask ${config.name} to record a decision, read the Buku Keputusan, or add a gift. Type /exit to stop.`);
  console.log(`Try: Catat keputusan hari ini ke Buku Keputusan.\n`);
  const rl = createInterface({ input: stdin, output: stdout });
  while (true) {
    let text: string;
    try {
      text = (await rl.question("You: ")).trim();
    } catch {
      break;
    }
    if (!text) continue;
    if (text === "/exit" || text === "/quit") break;
    try {
      await turn(text);
    } catch (err) {
      console.error(`[error] ${(err as Error).message}`);
    }
  }
  rl.close();
}
