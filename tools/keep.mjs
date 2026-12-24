// Shared by the relay scripts: a feed that fails keeps its last good file (read from out/, which
// relay-cycle.sh seeds from the data branch), marked stale:true with the error, and keeps that file's own
// `at`, so the studio's age checks (FAA NOT CURRENT, UPDATED times) show how old the data really is.
// After a day the old data is dropped and the error is written instead.
import fs from 'node:fs';
export const KEEP_MS = 24 * 3600e3;
export function readPrev(file) { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return null; } }
export const young = (at, ms = KEEP_MS) => { const t = Date.parse(at); return isFinite(t) && Date.now() - t < ms; };
// Write `prev` back marked stale when it is good (ok(prev)) and young enough; returns true if it did.
export function keepLast(file, prev, error, ok = p => p && p.status === 'ok', ms = KEEP_MS) {
  if (!ok(prev) || !young(prev.at, ms)) return false;
  fs.writeFileSync(file, JSON.stringify(Object.assign({}, prev, { stale: true, error: String(error).slice(0, 200), tried: new Date().toISOString() })));
  return true;
}
