# Arunika — a coding agent that remembers why

Arunika (cahaya pagi pertama, "first morning light") is a decision book
agent built by [r0ebn](https://github.com/r0ebn) on
[0GM-2.0](https://pc.0g.ai/models/0gm-2.0) during
[Advent of 0G](https://advent.0g.ai). She earned a Golden Stamp, one of
twenty awarded, and stamped Doors I to VI before this final launch.

## The problem

Decisions get made with strong reasons today. Weeks later the reasons
evaporate, and the decision gets reversed on a bad mood instead of new
evidence. Notes apps store what was decided. Almost nothing stores why,
what evidence would change it, and when it is fair to reopen it.

Arunika closes that gap. Every answer ends with one structured line:

```text
Catatan keputusan: <keputusan> | Alasan: <alasan> | Bukti dicari: <bukti>.
```

The chat collects those lines, `/buku` prints the decision book so far,
and two tools make recording happen at the moment of decision:

- `catat_keputusan` records a decision with its reason, the evidence
  still being sought, and an explicit review date, validated and
  timestamped into `data/decision-book.json`.
- `baca_buku_keputusan` reads the book back, so the agent quotes the
  original words and dates instead of summarizing from vibes.

A decision recorded this way can only be reversed with new evidence or
when its review date arrives.

## Why 0GM-2.0

0GM-2.0 keeps account bound long term memory inside the model. A multi
turn call above 65,536 tokens writes memory; later fresh calls with no
supplied history recall it and quote the original messages with dates.
That is the guardrail Arunika needs: the reason, in the original words,
not a summary of a summary.

Proven during Advent of 0G, December 2026:

| Door | What happened | Proof |
| --- | --- | --- |
| I The Mailroom | Arunika named, Christmas wish letter sent | [gist](https://gist.github.com/r0ebn/5ae763ab8f4bcb5613bc14ac7fc699bc) |
| II The Toy Factory | Became Buku Keputusan, five real conversation turns | [gist](https://gist.github.com/r0ebn/c956695283f0f683addb45b117250a18) |
| III The Library | 97,455 memory write tokens in one multi turn save | [gist](https://gist.github.com/r0ebn/5e56d3a117090a74014a32dc9e0dc283) |
| IV The Whispering Gallery | Wish and three facts recalled verbatim, dated 24 Dec, fresh calls | [gist](https://gist.github.com/r0ebn/6e7211fa61b4b52d368f670793126e7f) |
| V The Workbench | 0gm-memory installed, past sessions saved, old decision quoted verbatim | [gist](https://gist.github.com/r0ebn/2fe07c6b68950cde42ae4c2df34d62b8) |
| VI The Reindeer Stables | `catat_keputusan` and `baca_buku_keputusan` tools, model called both itself | [gist](https://gist.github.com/r0ebn/bf2b6fc2d57e6bb92f6353bb79fbf8ed) |
| VII The Sleigh Launch | This repo, and the Door IV question asked one more time | this page |

Golden Stamp: $50 compute credit, awarded 27 December 2026. Six doors
stamped, 3,800 of 5,000 points before Door VII.

## Run it

TypeScript, Node 22 or newer, the official `openai` package.

```sh
npm install
cp .env.example .env   # then set ZG_API_KEY to your pc.0g.ai key
npm run chat           # talk to Arunika, /buku prints the decision book
npm run tool           # decision tools: catat_keputusan, baca_buku_keputusan
npm run save           # write long term memory with one large multi turn call
npm run ask            # fresh recall, no supplied history
npm test               # 22 tests
npm run typecheck
```

Create your API key at [pc.0g.ai](https://pc.0g.ai/dashboard/api-keys).
The key lives only in your local `.env`, which is gitignored along with
`data/`. Never commit either: one API key means one shared account
memory, so treat the key like the memory itself.

## Architecture

- `agent.config.json` holds the name, the Buku Keputusan system prompt,
  and `sourceId: advent-of-0g`. Every request sends the campaign header
  `X-0G-Source-Id: advent-of-0g` from `src/lib/client.ts`. During the
  campaign that header is how doors get stamped. Never remove it.
- `src/chat.ts` is the conversation loop. It appends every turn to
  `data/log.jsonl` and harvests the `Catatan keputusan` line from each
  reply into the decision book.
- `src/lib/decision-book.ts` validates and persists decision records.
  Four fields are required: keputusan, alasan, bukti_dicari,
  tanggal_review. Invalid records are rejected, not silently stored.
- `src/tool.ts` registers the tools with the model and executes the
  calls it makes, returning results so the model closes the loop.
- `src/save.ts` builds one large multi turn call from the log and
  documents so long term memory is written. `src/ask.ts` recalls fresh.

## Honest limits

- Recall is strong but not perfect. Ask one specific question at a
  time, and check the quoted date before trusting a memory.
- Small sessions wait in the 0gm-memory local buffer until roughly
  70,000 tokens accumulate, because the server only saves calls above
  65,536 tokens. The heavy write at Door III is what made verbatim
  recall possible.
- Memory is account bound and shared by anyone holding the key. Send
  no secrets to the agent.
- Arunika answers in Bahasa Indonesia by design. The decision format
  is language agnostic; change the system prompt to make her yours.

## The wish she remembers

Written at Door I, 24 December 2026, quoted back verbatim at Door IV:

> Aku ingin membangun satu produk yang benar benar dipakai orang setiap
> hari karena menyelesaikan masalah mereka, dan Arunika mengingat setiap
> umpan balik dan keputusan supaya produk itu tumbuh dari bukti, bukan
> dari tebakan.

Build one product people genuinely use every day because it solves
their problem, and let Arunika remember every feedback and decision so
it grows from evidence, not guesses. That is the whole design.

## License

MIT. Built from the official
[Advent of 0G starter kit](https://github.com/0gfoundation/advent-of-0g-starter)
by the 0G Foundation, extended by r0ebn.

#Adventof0G
