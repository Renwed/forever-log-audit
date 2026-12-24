// Spell names without their rank, so every rank of a spell matches.
export const baseName = n => (n || '').replace(/\s*\(Rank \d+\)\s*$/i, '').trim().toLowerCase();
