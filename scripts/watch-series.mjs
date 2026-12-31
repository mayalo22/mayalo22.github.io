// מביא את כל הפרקים של הסא״לית מהערוץ של הסדרה ב־V1, ומוסיף פרקים חדשים ל־data.json.
// node scripts/watch-series.mjs        עדכון
// node scripts/watch-series.mjs --dry  בדיקה בלי לשמור
import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const DATA = new URL("../data.json", import.meta.url);
const EPISODE = /^https:\/\/www\.v-1\.co\.il\/[\w-]+\/[\w-]+\/shorts-\w+\.htm$/;
const clean = s => String(s || "").replace(/["'״׳“”„\uFEFF]/g, "").replace(/\s+/g, " ").trim();

// רק פרקים של הסדרה עצמה: V1 מוסיפים לערוץ גם פרקי היכרות של סדרות אחרות
export function parseEpisodes(shorts, name) {
  const found = new Map();
  for (const x of shorts || []) {
    if (x?.type !== "series" || clean(x.author) !== name || !EPISODE.test(x.shareUrl || "")) continue;
    const m = String(x.title).replace(/\uFEFF/g, "").match(/(?:פרק\s*|לית["״]?\s+)(\d+)\s*(?:[:\-–|]\s*(.*))?$/);
    if (m && !found.has(+m[1])) found.set(+m[1], { number: +m[1], title: (m[2] || "").trim() || `פרק ${m[1]}`, url: x.shareUrl });
  }
  return [...found.values()];
}

// פרק שכבר באתר לא נמחק, גם אם V1 לא החזירו אותו הפעם
export function merge(old, fresh) {
  const all = new Map((old || []).map(e => [Number(e.number), e]));
  for (const e of fresh) all.set(e.number, { ...all.get(e.number), ...e });
  return [...all.values()].sort((a, b) => a.number - b.number);
}

async function main(dry) {
  const data = JSON.parse(await readFile(DATA, "utf8")), s = data.series, shorts = [];
  for (const page of [1, 2, 3]) {
    const r = await fetch(`https://www.v-1.co.il/ajp?type=v1_feed&platform=responsive&channelId=${s.channelId}&page=${page}`,
      { headers: { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140 Safari/537.36" }, signal: AbortSignal.timeout(25000) });
    if (!r.ok) { if (page === 1) throw new Error(`V1 החזיר ${r.status}`); break; }
    const batch = JSON.parse(await r.text()).shorts || [];
    shorts.push(...batch);
    if (!batch.some(x => x.type === "series")) break;
  }
  const fresh = parseEpisodes(shorts, clean(s.title));
  if (!fresh.length) throw new Error("לא נמצאו פרקים בערוץ של הסדרה");
  const next = merge(s.episodes, fresh), changed = JSON.stringify(next) !== JSON.stringify(s.episodes);
  console.log(`${next.length} פרקים, ${changed ? "יש עדכון" : "אין חדש"}`);
  if (dry || !changed) return;
  s.status = "live"; s.episodes = next;
  await writeFile(DATA, JSON.stringify(data, null, 2) + "\n");
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) await main(process.argv.includes("--dry"));
