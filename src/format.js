// Small helpers for turning numbers into page text.
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const clock = ms => `${Math.floor(Math.round(ms / 1000) / 60)}:${String(Math.round(ms / 1000) % 60).padStart(2, '0')}`;
export const secs = ms => (ms < 60000 ? `${(ms / 1000).toFixed(1)} s` : clock(ms));
export const num = n => `${n.toFixed(1)}%`;
export const outcome = f => (f.kill ? '<span class="kill">Kill</span>' : `<span class="wipe">Wipe${f.fightPercentage != null ? ` ${Math.round(f.fightPercentage)}%` : ''}</span>`);
export const colour = (p, l) => (p >= l.green ? 'good' : p >= l.yellow ? 'mid' : 'bad');
const CLASSES = ['druid', 'hunter', 'mage', 'paladin', 'priest', 'rogue', 'shaman', 'warlock', 'warrior'];
// A CSS class for the player's class colour.
export const classOf = p => { const c = String(p?.subType).toLowerCase(); return CLASSES.includes(c) ? ` c-${c}` : ''; };

// The small print under a table, folded away.
export const help = html => `<details class="help"><summary>How this is worked out</summary>${html}</details>`;
