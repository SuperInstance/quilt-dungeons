// Compare greedy-loot with fog-memory loot on seeds 1-8.
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { runGame } from '../../src/runner.mjs';
import greedyLoot from '../../scripts/greedy-loot.js';
import memoryLoot from './memory-loot.js';
import crypto from 'node:crypto';

const here = dirname(fileURLToPath(import.meta.url));
const seeds = [1, 2, 3, 4, 5, 6, 7, 8];

function census(factory) {
  const rows = [];
  for (const seed of seeds) {
    const run = runGame(factory, seed);
    rows.push({
      seed,
      score: run.score.score,
      loot: run.score.loot,
      turns: run.trajectory.length,
      won: run.finalState.status === 'won',
    });
  }
  const avg = rows.reduce((a, r) => a + r.score, 0) / rows.length;
  return { rows, avg, wins: rows.filter((r) => r.won).length };
}

const greedy = census(greedyLoot);
const memory = census(memoryLoot);
const body = {
  experiment: 'fog_memory',
  seeds,
  greedy,
  memory,
  verdict: {
    memory_beats_greedy: memory.avg > greedy.avg,
    either_wins: greedy.wins + memory.wins > 0,
  },
};
const tip = crypto.createHash('sha256').update(JSON.stringify(body)).digest('hex');
mkdirSync(join(here, 'receipts'), { recursive: true });
writeFileSync(join(here, 'receipts', 'fog_memory.json'), JSON.stringify({ body, tip }, null, 2));
console.log(JSON.stringify({ greedy_avg: greedy.avg, memory_avg: memory.avg, greedy_wins: greedy.wins, memory_wins: memory.wins, verdict: body.verdict, tip }, null, 2));
