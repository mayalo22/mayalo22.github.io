// מחפש את פרק 1 של הסא״לית ב־V1, וברגע שהוא עולה מוסיף אותו ל־data.json.
// node scripts/watch-series.mjs            בדיקה אחת
// node scripts/watch-series.mjs --dry      בדיקה בלי לשמור
// node scripts/watch-series.mjs --watch 60 בדיקה כל 60 שניות עד שנמצא
import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const DATA = new URL("../data.json", import.meta.url), V1 = "https://www.v-1.co.il/";
const FEED = p => `${V1}ajp?type=v1_feed&platform=responsive&page=${p}`;
const EPISODE = /https:\/\/www\.v-1\.co\.il\/[\w-]+\/[\w-]+\/shorts-\w+\.htm/g;
const clean = s => String(s || "").replace(/["'״׳“”„]/g, "").replace(/\s+/g, " ").trim();

const get = async url => {
  const r = await fetch(url, { headers: { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140 Safari/537.36" }, signal: AbortSignal.timeout(25000) });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.text();
};
const quiet = p => p.catch(e => { console.error("  !", e.message); return null; });
const pageProps = html => { const m = html?.match(/id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s); return m ? JSON.parse(m[1]).props.pageProps : {}; };

// פרק 1 בלבד: סוג "סדרה", שם הסדרה, והמספר 1 בכותרת. פרומו, טריילר ופרקים אחרים לא נחשבים
export function isFirst(x, name) {
  if (x?.type !== "series" || !clean(`${x.author} ${x.title}`).includes(name)) return false;
  const title = clean(x.title);
  if (/פרומו|טריילר|הצצה|מאחורי הקלעים/.test(title)) return false;
  return /(^|\D)0?1(\D|$)/.test(title.match(/(?:פרק\s*)?\d+/)?.[0] || "") || (!/\d/.test(title) && /פרק (ה?ראשון|הבכורה|א)( |:|$)/.test(title));
}

export async function findFirst(name) {
  const [home, ...feeds] = await Promise.all([quiet(get(V1)), quiet(get(FEED(1))), quiet(get(FEED(2)))]);
  if (!home && !feeds.some(Boolean)) throw new Error("V1 לא זמין");
  const shorts = [...(pageProps(home).shorts || []), ...feeds.flatMap(f => { try { return JSON.parse(f)?.shorts || []; } catch { return []; } })];
  const direct = shorts.find(x => isFirst(x, name)); if (direct) return direct;
  const mine = shorts.filter(x => clean(`${x.author} ${x.title} ${x.description}`).includes(name));

  // עמודים שיכולים להוביל לסדרה: פרקים אחרים שלה, קישורים מצורפים, וכתבות ב־mako
  const pages = new Set(mine.flatMap(x => [x.type === "series" && x.shareUrl, x.externalUrl]).filter(u => typeof u === "string" && u.startsWith("https://www.v-1.co.il/")));
  const articles = new Set(mine.map(x => x.externalUrl).filter(u => typeof u === "string" && u.startsWith("https://www.mako.co.il/")));
  for (const html of await Promise.all(["https://www.mako.co.il/", "https://www.mako.co.il/tvbee"].map(u => quiet(get(u)))))
    for (const [, href, text] of (html || "").matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/gs)) if (clean(text).includes(name)) { const u = new URL(href, "https://www.mako.co.il/"); if (u.hostname === "www.mako.co.il") articles.add(u.href); }
  for (const html of await Promise.all([...articles].slice(0, 8).map(u => quiet(get(u))))) for (const u of html?.match(EPISODE) || []) pages.add(u);

  for (const html of await Promise.all([...pages].slice(0, 20).map(u => quiet(get(u))))) {
    const p = pageProps(html), hit = [p.data?.short, ...(p.feedShorts || [])].find(x => isFirst(x, name));
    if (hit) return hit;
  }
  return null;
}

async function check(dry) {
  const raw = await readFile(DATA, "utf8"), data = JSON.parse(raw), s = data.series;
  if (s.episodes?.some(e => Number(e.number) === 1 && e.url)) { console.log("פרק 1 כבר באתר"); return true; }
  const x = await findFirst(clean(s.title));
  console.log(new Date().toLocaleTimeString("he-IL", { timeZone: "Asia/Jerusalem" }), x ? `נמצא: ${x.title} ${x.shareUrl}` : "עוד לא עלה");
  if (!x) return false;
  if (!x.shareUrl?.match(EPISODE)) throw new Error(`קישור לא מוכר: ${x.shareUrl}`);
  await get(x.shareUrl);
  if (dry) return true;
  s.status = "live"; s.episodes = [{ number: 1, title: x.title.trim(), url: x.shareUrl }];
  await writeFile(DATA, JSON.stringify(data, null, 2) + "\n");
  return true;
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  const i = process.argv.indexOf("--watch"), every = i > 0 ? Number(process.argv[i + 1]) || 60 : 0, dry = process.argv.includes("--dry");
  for (;;) {
    let done = false; try { done = await check(dry); } catch (e) { console.error(e.message); if (!every) process.exitCode = 1; }
    if (done || !every) break;
    await new Promise(r => setTimeout(r, every * 1000));
  }
}
