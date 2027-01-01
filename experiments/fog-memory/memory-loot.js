// Fog-memory player: greedy-loot plus a remembered loot heading after the
// shiny leaves the lamp. Same passable rule as the published baseline.

export default function memoryLoot(seed) {
  const ORDER = ['right', 'down', 'left', 'up'];
  const VEC = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const dirOf = (dx, dy) => (dy < 0 ? 'up' : dy > 0 ? 'down' : dx < 0 ? 'left' : 'right');

  return {
    name: 'memory-loot',
    step(percept, memory) {
      const r = (percept.local.length - 1) / 2;
      const cell = (dx, dy) => percept.local[r + dy][r + dx];
      const passable = (dx, dy) => {
        const c = cell(dx, dy);
        return c !== '#' && c !== 'm' && c !== 'r';
      };

      memory.loot = memory.loot || [];
      for (const it of percept.items) {
        if (it.kind !== '$' && it.kind !== '+') continue;
        const key = `${it.dx},${it.dy},${it.kind}`;
        if (!memory.loot.some((x) => x.key === key && x.age === 0)) {
          memory.loot.push({ key, dx: it.dx, dy: it.dy, kind: it.kind, age: 0 });
        }
      }
      // Age remembered offsets by the last action, so a remembered shiny
      // stays in player-relative coordinates after the lamp moves.
      if (memory.last) {
        const [ax, ay] = VEC[memory.last] || [0, 0];
        for (const it of memory.loot) {
          it.dx -= ax;
          it.dy -= ay;
          it.age += 1;
        }
      }
      memory.loot = memory.loot.filter((it) => it.age < 40 && !(it.dx === 0 && it.dy === 0));

      let best = null;
      const pool = percept.items.length ? percept.items : memory.loot;
      for (const it of pool) {
        const d = Math.abs(it.dx) + Math.abs(it.dy);
        if (!best || d < best.d) best = { ...it, d };
      }
      let target = null;
      let why = '';
      if (best) {
        target = best;
        why = `${best.kind} at (${best.dx},${best.dy})${percept.items.length ? '' : ' remembered'}`;
      } else if (percept.exitSeen) {
        target = percept.exitSeen;
        why = 'stairs seen';
      }

      if (target) {
        const horizontal = [Math.sign(target.dx), 0];
        const vertical = [0, Math.sign(target.dy)];
        const order = Math.abs(target.dx) >= Math.abs(target.dy) ? [horizontal, vertical] : [vertical, horizontal];
        for (const [dx, dy] of order) {
          if ((dx !== 0 || dy !== 0) && passable(dx, dy)) {
            memory.last = dirOf(dx, dy);
            return { action: memory.last, thought: why };
          }
        }
      }

      if (!memory.dir) memory.dir = 'right';
      const start = ORDER.indexOf(memory.dir);
      for (let i = 0; i < 4; i++) {
        const d = ORDER[(start + i) % 4];
        const [dx, dy] = VEC[d];
        if (passable(dx, dy)) {
          memory.dir = d;
          memory.last = d;
          return { action: d, thought: `wander ${d}` };
        }
      }
      memory.last = 'wait';
      return { action: 'wait', thought: 'walled in' };
    },
  };
}
