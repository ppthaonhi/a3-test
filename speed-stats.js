"use strict";

// A resumed attempt keeps its id. A deletion must also win over an older
// copy on another device or an imported guest profile.
function mergeSpeedHistory(...lists) {
  const byId = new Map();
  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const row of list) {
      if (!row?.id) continue;
      if (row.deleted) {
        byId.set(row.id, {id:row.id, deleted:true});
        continue;
      }
      if (![row.at, row.ms, row.best].every(Number.isFinite)) continue;
      const before = byId.get(row.id);
      if (!before || (!before.deleted && (row.updatedAt ?? row.at) > (before.updatedAt ?? before.at))) {
        byId.set(row.id, row);
      }
    }
  }
  const rows = [...byId.values()].filter(row => !row.deleted).sort((a,b) => b.at - a.at);
  const best = bestSpeedEntry(rows);
  const recent = rows.slice(0,100);
  if (best && !recent.includes(best)) recent.push(best);
  return recent.concat([...byId.values()].filter(row => row.deleted));
}

function bestSpeedEntry(rows) {
  return rows.reduce((best, row) => row.best && row.best >= (best?.best || 0) ? row : best, null);
}

function storedSpeedRows() {
  return mergeSpeedHistory(preferences.read(profileKey("speed-history"), []));
}
function speedHistory() {
  return storedSpeedRows().filter(row => !row.deleted);
}

function saveSpeedAttempt(result) {
  const rows = storedSpeedRows();
  const previous = bestSpeedEntry(rows)?.best || 0;
  const old = rows.find(row => row.id === result.id);
  if (old?.deleted) return;
  result.newBest = result.best > previous;
  if (result.newBest) result.previous = previous;
  else if (old) result.previous = old.previous;

  // Only the duration and best full bar are needed in Settings → Stats.
  const entry = {
    id:result.id, at:Date.now(), ms:Math.round(result.elapsed),
    best:result.best, previous:result.previous
  };
  preferences.save(profileKey("speed-history"), mergeSpeedHistory([entry], rows));
}
