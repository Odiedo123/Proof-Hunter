// Finding problems: contest references -> AoPS, statement text -> MathNet.
const HF = "https://datasets-server.huggingface.co";

function topicOf(list) {
  const s = [].concat(list || []).join(" | ");
  const first = [
    ["Geometry", /^Geometry/], ["Number Theory", /^Number Theory/],
    ["Algebra", /^Algebra/], ["Combinatorics", /Combinatorics|^Discrete/]
  ];
  for (const t of [].concat(list || [])) {
    const hit = first.find(([, re]) => re.test(t));
    if (hit) return hit[0];
  }
  return /Combinatorics/.test(s) ? "Combinatorics" : null;
}

function tierOfCompetition(name) {
  const xp = COMP_XP[family(name)] || 20;
  return xp >= 60 ? "boss" : xp >= 35 ? "elite" : "challenger";
}

// Competitions: one short name per contest, and the XP each solve is worth.
const COMP_XP = { "Warm-up": 5, "Training": 10, "AMC 8": 10, "AMC 10": 10, "AMC 12": 10, "AIME": 20, "JBMO": 20,
  "USAJMO": 35, "USAMO": 35, "APMO": 35, "EGMO": 35, "BMO": 35, "RMM": 35, "IMO Shortlist": 60, "IMO": 60 };

function family(name) {
  const s = String(name || "").trim();
  const known = [["IMO Shortlist", /shortlist|\bISL\b/i], ["IMO", /International Mathematical Olympiad|^IMO\b/i],
    ["RMM", /Romanian Master|\bRMM\b/i], ["EGMO", /European Girls|\bEGMO\b/i], ["APMO", /Asia.?Pacific|\bAPMO\b/i],
    ["JBMO", /Junior Balkan|\bJBMO\b/i], ["BMO", /Balkan|^BMO\b/i], ["USAJMO", /USAJMO/i], ["USAMO", /USAMO/i], ["AIME", /\bAIME\b/i]];
  const hit = known.find(([, re]) => re.test(s));
  if (hit) return hit[0];
  const amc = s.match(/\bAMC ?(8|10|12)/i);
  if (amc) return "AMC " + amc[1];
  return s.replace(/\b\d+(st|nd|rd|th)?\b/gi, "").replace(/\s+/g, " ").trim() || "Other";
}

const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function makeRef(year, contest, num) {
  const page = `${year}_${contest.replace(/ /g, "_")}_Problems/Problem_${num}`;
  const title = `${contest} ${year} Problem ${num}`;
  const onWiki = /^(IMO$|AMC|AIME|USAMO|USAJMO)/.test(contest);
  const comp = family(contest);
  return {
    key: "ref:" + slug(`${contest} ${year} ${num}`), title, comp, num: +num,
    url: onWiki ? "https://artofproblemsolving.com/wiki/index.php/" + page
      : "https://artofproblemsolving.com/wiki/index.php?search=" + encodeURIComponent(title),
    tier: tierOfCompetition(comp), topic: contest === "IMO" ? imoTopic(year, num) : null
  };
}

function imoTopic(year, num) {
  return TOPICS.find(t => IMO_LIST[t].includes(`${year}-${num}`)) || null;
}

// Understands "IMO 2019 P4", "2020 AMC 12A #15", "AIME I 2015 problem 7", AoPS wiki links.
function parseRef(input) {
  let s = input.trim();
  const wiki = s.match(/artofproblemsolving\.com\/wiki\/index\.php[\/?](?:title=)?(\d{4})_(.+?)_Problems\/Problem_(\d+)/i);
  if (wiki) return makeRef(wiki[1], decodeURIComponent(wiki[2]).replace(/_/g, " "), wiki[3]);
  if (s.length > 60) return null;
  const year = s.match(/\b(19[5-9]\d|20\d\d)\b/);
  const contest = s.match(/\b(AMC ?(?:8|10[AB]?|12[AB]?)|AIME(?: (?:II|I))?|USAJMO|USAMO|IMO(?! ?shortlist)|APMO|EGMO|RMM|JBMO|BMO)(?![A-Za-z0-9])/i);
  if (!year || !contest) return null;
  const rest = s.replace(year[0], " ").replace(contest[0], " ");
  const num = rest.match(/(?:problem|prob|p|#|q)?\s*\.?\s*(?<!\d)(\d{1,2})(?!\d)/i);
  if (!num) return null;
  const name = contest[0].toUpperCase().replace(/^AMC ?/, "AMC ");
  return makeRef(year[0], name, num[1]);
}

async function hf(path, params) {
  const url = `${HF}/${path}?` + new URLSearchParams({ dataset: "ShadenA/MathNet", split: "train", ...params });
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 30000);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(`/${path} (${params.config}) answered ${res.status}${body.error ? ": " + body.error : ""}`);
    }
    return await res.json();
  } catch (e) {
    const why = e.name === "AbortError" ? `/${path} (${params.config}) timed out after 30 seconds`
      : e instanceof TypeError ? `the browser could not connect to /${path} (${e.message})` : e.message;
    console.error("MathNet:", why, url);
    throw new Error(why);
  } finally { clearTimeout(timer); }
}

function toProblem(r) {
  const row = r.row;
  const config = row.competition || row.country || "Olympiad";
  const n = (row.problem_markdown || "").match(/^\W*Problem\s+(\d{1,2})\b/i);
  return {
    comp: family(config), num: n ? +n[1] : null,
    key: "mathnet:" + (row.country || "") + ":" + row.id,
    title: `${config} · #${row.id}`,
    text: row.problem_markdown || "",
    images: (row.images || []).map(i => i && i.src).filter(Boolean),
    topic: topicOf(row.topics_flat),
    tier: tierOfCompetition(config),
    url: "https://huggingface.co/datasets/ShadenA/MathNet"
  };
}

const words = s => new Set((s.toLowerCase().replace(/\\[a-z]+/g, " ").match(/[a-z]{3,}|\d+/g) || []));
const COMPETITIONS = [...new Set(TIERS.flatMap(t => t.configs || []))];
const memory = {};
const cacheKey = config => "proofhunter:pool:" + config;

// Problems saved on this site by get_problems.py (bank.js), if you ran it.
const banked = config => ((window.MATHNET_BANK || {})[config] || []).map(row => toProblem({ row }));

// Read one page of rows. This does not need MathNet's search index.
async function page(config, offset) {
  try { return await hf("rows", { config, offset, length: 100 }); }
  catch { return await hf("rows", { config, offset, length: 20 }); }
}

// A pool of problems for one competition: saved copy, then live rows, then what this browser saw before.
async function loadPool(config) {
  const saved = banked(config);
  if (saved.length) return saved;
  if (memory[config]) return memory[config];
  try {
    let data = await page(config, 0);
    const total = data.num_rows_total || 0;
    if (total > 100) {
      try { data = await page(config, Math.floor(Math.random() * (total - 100))); } catch {}
    }
    const pool = (data.rows || []).map(toProblem);
    try { localStorage.setItem(cacheKey(config), JSON.stringify(pool.map(p => ({ ...p, images: [] })).filter(p => !p.text.includes("![")))); } catch {}
    return memory[config] = pool;
  } catch (e) {
    let old = [];
    try { old = JSON.parse(localStorage.getItem(cacheKey(config))) || []; } catch {}
    if (old.length) return old;
    throw e;
  }
}

// Match a pasted statement. Returns candidates with a 0..1 word-overlap score.
async function matchStatement(text) {
  const mine = words(text);
  const seen = new Map();
  const add = list => list.forEach(p => {
    const theirs = words(p.text);
    const both = [...mine].filter(w => theirs.has(w)).length;
    p.score = both / (mine.size + theirs.size - both || 1);
    seen.set(p.key, p);
  });
  const best = () => [...seen.values()].sort((a, b) => b.score - a.score).slice(0, 4);
  const good = () => best().some(p => p.score > .5);

  COMPETITIONS.forEach(c => add(banked(c)));
  if (good()) return best();

  const stop = /^(the|and|that|for|all|let|with|are|each|such|prove|find|show|there|exists|positive|integers?|numbers?|given|any)$/;
  const query = [...mine].filter(w => !stop.test(w)).sort((a, b) => b.length - a.length).slice(0, 6).join(" ");
  if (!query) return best();
  try {
    add(((await hf("search", { config: "IMO", query, offset: 0, length: 20 })).rows || []).map(toProblem));
    add(((await hf("search", { config: "all", query, offset: 0, length: 20 })).rows || []).map(toProblem));
    return best();
  } catch (searchError) {
    // Search is unavailable, so read through the competitions page by page.
    let failed = 0;
    for (const config of COMPETITIONS) {
      if (banked(config).length) continue;
      try {
        for (let offset = 0, total = 1; offset < Math.min(total, 500) && !good(); offset += 100) {
          const data = await hf("rows", { config, offset, length: 100 });
          total = data.num_rows_total || 0;
          add((data.rows || []).map(toProblem));
        }
      } catch { if (++failed >= 3) break; }
      if (good()) break;
    }
    if (!seen.size) throw searchError;
    return best();
  }
}

// True when a statement reads as English. Other languages lack these words.
function isEnglish(text) {
  const plain = String(text).replace(/\$\$[\s\S]*?\$\$|\$[^$]*\$|\\[a-z]+/gi, " ").toLowerCase();
  const letters = plain.match(/\p{L}/gu) || [];
  const foreign = plain.match(/[^\u0000-\u024f\P{L}]/gu) || [];
  if (foreign.length > letters.length * .2) return false;
  const found = new Set(plain.match(/\b(the|and|that|find|prove|show|determine|such|there|each|with|let|which|what|how|are|can|for)\b/g));
  return found.size >= 2;
}

// A random real AMC 10 or 12 problem from the first 15, read on AoPS.
function randomAMC() {
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const year = 2002 + Math.floor(Math.random() * 24), num = 1 + Math.floor(Math.random() * 15);
  return { ...makeRef(year, pick(["AMC 10A", "AMC 10B", "AMC 12A", "AMC 12B"]), num), tier: "warmup" };
}

// Random problems of one topic from one tier.
async function fetchFromTier(tier, topic, count, exclude) {
  let error = null;
  for (const config of [...tier.configs].sort(() => Math.random() - .5)) {
    try {
      const found = (await loadPool(config))
        .filter(p => p.topic === topic && !exclude.has(p.key) && p.text && isEnglish(p.text))
        .sort(() => Math.random() - .5).slice(0, count)
        .map(p => ({ ...p, tier: tier.id }));
      if (found.length) return found;
    } catch (e) { error = e; }
  }
  if (error) throw error;
  return [];
}
