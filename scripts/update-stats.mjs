// Updates commits, dates and duration in projects.json from GitHub.
// Milestones are never touched: those you edit by hand.
// Private projects: set PRIVATE_REPOS (JSON {"Project name":"owner/repo"}) and
// PORTFOLIO_TOKEN (read-only access to those repos) as repository secrets.
import { readFileSync, writeFileSync } from "node:fs";

const OWNER = "lowkeydawg-cee";
const token = process.env.PORTFOLIO_TOKEN || process.env.GITHUB_TOKEN;
const priv = JSON.parse(process.env.PRIVATE_REPOS || "{}");
const api = globalThis.__fetch || fetch;
const H = { Accept: "application/vnd.github+json", "User-Agent": "portfolio-stats", ...(token ? { Authorization: "Bearer " + token } : {}) };
const M = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

async function get(url) {
  const r = await api(url, { headers: H });
  if (!r.ok) throw new Error(url + " -> " + r.status);
  return r;
}
async function stats(full) {
  const base = `https://api.github.com/repos/${full}/commits?per_page=1`;
  const first = await get(base);
  const latest = (await first.json())[0];
  if (!latest) return null;
  const link = first.headers.get("link") || "";
  const m = link.match(/[?&]page=(\d+)>; rel="last"/);
  const count = m ? +m[1] : 1;
  let oldest = latest;
  if (m) oldest = (await (await get(base + "&page=" + m[1])).json())[0];
  return { count, from: oldest.commit.committer.date.slice(0, 10), to: latest.commit.committer.date.slice(0, 10) };
}
const d = s => new Date(s + "T00:00:00Z");
function span(a, b) {
  const A = d(a), B = d(b), ya = A.getUTCFullYear(), yb = B.getUTCFullYear();
  const f = (x, y) => x.getUTCDate() + " " + M[x.getUTCMonth()] + (y ? " " + x.getUTCFullYear() : "");
  if (a === b) return f(B, 1);
  if (ya !== yb) return f(A, 1) + " to " + f(B, 1);
  if (A.getUTCMonth() === B.getUTCMonth()) return A.getUTCDate() + " to " + f(B, 1);
  return f(A) + " to " + f(B, 1);
}
function built(a, b) {
  const days = Math.round((d(b) - d(a)) / 864e5) + 1;
  if (days < 14) return days + (days === 1 ? " day" : " days");
  const w = Math.round(days / 7);
  return w + " weeks";
}

const path = "projects.json";
const P = JSON.parse(readFileSync(path, "utf8"));
let changed = 0;
for (const p of P) {
  const full = p.repo ? `${OWNER}/${p.repo}` : priv[p.name];
  if (!full) { console.log("skip", p.name, "(no repo access configured)"); continue; }
  try {
    const s = await stats(full);
    if (!s) continue;
    const to = s.to === s.from ? new Date(d(s.from).getTime() + 864e5).toISOString().slice(0, 10) : s.to;
    const next = { commits: s.count, from: s.from, to, span: span(s.from, s.to), built: built(s.from, s.to) };
    for (const k in next) if (p[k] !== next[k]) { console.log(p.name, k, p[k], "->", next[k]); p[k] = next[k]; changed++; }
  } catch (e) { console.log("failed", p.name, String(e.message || e)); }
}
if (changed) {
  writeFileSync(path, JSON.stringify(P, null, 1) + "\n");
  const t = new Date(), stamp = t.getUTCDate() + " " + ["January","February","March","April","May","June","July","August","September","October","November","December"][t.getUTCMonth()] + " " + t.getUTCFullYear();
  const h = readFileSync("index.html", "utf8");
  writeFileSync("index.html", h.replace(/Last updated \d{1,2} [A-Za-z]+ \d{4}/, "Last updated " + stamp));
}
console.log(changed ? "updated " + changed + " fields" : "no changes");
