// Doors I and II: a streamed, multi-turn chat. Every turn goes to data/log.jsonl.
// Arunika, Buku Keputusan (Door II): every reply must close with one
// "Catatan keputusan: ... | Alasan: ... | Bukti dicari: ..." line. The chat
// collects those lines and /buku prints the decision book built so far, so the
// reasons behind doom's decisions never evaporate between sessions.
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import type OpenAI from "openai";
import { MODEL, createClient, loadConfig, systemMessage } from "./lib/client.js";
import { LOG_PATH, logTurn } from "./lib/log.js";

const config = loadConfig();
const client = createClient(config);

const messages: OpenAI.ChatCompletionMessageParam[] = [{ role: "system", content: systemMessage(config) }];

const decisionBook: string[] = [];

console.log(`You are talking to ${config.name} on ${MODEL}, Buku Keputusan.`);
console.log(`Every turn is saved to ${LOG_PATH}. Type /buku for the decision book, /exit to stop.\n`);

const rl = createInterface({ input: stdin, output: stdout });
rl.on("SIGINT", () => {
  rl.close();
  process.exit(0);
});

while (true) {
  let text: string;
  try {
    text = (await rl.question("You: ")).trim();
  } catch {
    break; // input closed
  }
  if (!text) continue;
  if (text === "/exit" || text === "/quit") break;
  if (text === "/buku") {
    console.log(decisionBook.length ? decisionBook.map((note, i) => `${i + 1}. ${note}`).join("\n") : "Buku Keputusan masih kosong.");
    continue;
  }

  messages.push({ role: "user", content: text });
  logTurn("user", text);

  stdout.write(`${config.name}: `);
  let reply = "";
  try {
    const stream = await client.chat.completions.create({ model: MODEL, messages, stream: true });
    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content ?? "";
      reply += delta;
      stdout.write(delta);
    }
  } catch (err) {
    console.error(`\n[error] ${(err as Error).message}`);
    messages.pop();
    continue;
  }
  stdout.write("\n\n");

  messages.push({ role: "assistant", content: reply });
  logTurn("assistant", reply);
  const note = reply.split("\n").map((line) => line.trim()).find((line) => line.startsWith("Catatan keputusan:"));
  if (note) decisionBook.push(note);
}

rl.close();
