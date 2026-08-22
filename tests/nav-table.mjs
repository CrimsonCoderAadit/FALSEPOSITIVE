/* Renders a nav-audit JSON dump as the audit table. */
import { readFileSync } from 'fs';
const d = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const CUT = new Set(['cold', 'agent', 'interstitial', 'mbeki', 'back', 'brief', 'cliff', 'recap', 'season2']);

// Reachability: which screens can reach hub / select, following exits transitively.
const edges = {};
for (const [s, v] of Object.entries(d)) {
  edges[s] = v.exits.map((e) => e.to).filter((t) => t && d[t]);
  if (v.esc && d[v.esc]) edges[s].push(v.esc);
}
const reaches = (from, goal, seen = new Set()) => {
  if (from === goal) return true;
  if (seen.has(from)) return false;
  seen.add(from);
  return (edges[from] || []).some((n) => reaches(n, goal, seen));
};

const pad = (s, w) => String(s).padEnd(w);
console.log(pad('SCREEN', 13) + pad('KIND', 9) + pad('CAN LEAVE', 11) + pad('HOW', 34) +
            pad('WHERE IT GOES', 15) + pad('ESC', 13) + 'BACK TO HUB');
console.log('─'.repeat(115));
const dead = [];
for (const [s, v] of Object.entries(d)) {
  const real = v.exits.filter((e) => e.to && e.to !== '(stays)' && !String(e.to).startsWith('overlay:'));
  const hub = reaches(s, 'hub');
  const sel = reaches(s, 'select');
  const rows = real.length ? real : [{ label: '—', to: '—' }];
  rows.forEach((e, i) => {
    console.log(
      pad(i ? '' : s, 13) + pad(i ? '' : (CUT.has(s) ? 'cutscene' : 'gameplay'), 9) +
      pad(i ? '' : (real.length ? 'yes' : 'NO'), 11) +
      pad(e.label, 34) + pad(e.to, 15) +
      pad(i ? '' : v.esc, 13) + (i ? '' : (hub ? 'yes' : 'NO') + (sel ? '' : ' · no dash'))
    );
  });
  if (!real.length || !hub) dead.push(s + (real.length ? '' : ' (no exit)') + (hub ? '' : ' (hub unreachable)'));
}
console.log('');
console.log(dead.length ? 'DEAD ENDS: ' + dead.join(', ') : 'DEAD ENDS: none');
