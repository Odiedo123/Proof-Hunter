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
  const timer = setTimeout(() => ctrl.abort(), 20000);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error("MathNet answered " + res.status);
    return await res.json();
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

// Match a pasted statement. Returns candidates with a 0..1 word-overlap score.
async function matchStatement(text) {
  const mine = words(text);
  const stop = /^(the|and|that|for|all|let|with|are|each|such|prove|find|show|there|exists|positive|integers?|numbers?|given|any)$/;
  const query = [...mine].filter(w => !stop.test(w)).sort((a, b) => b.length - a.length).slice(0, 6).join(" ");
  if (!query) return [];
  const calls = ["all", "IMO"].map(config => hf("search", { config, query, offset: 0, length: 20 }));
  const done = await Promise.allSettled(calls);
  const ok = done.filter(d => d.status === "fulfilled");
  if (!ok.length) throw done[0].reason;
  const seen = new Map();
  ok.flatMap(d => d.value.rows || []).map(toProblem).forEach(p => {
    const theirs = words(p.text);
    const both = [...mine].filter(w => theirs.has(w)).length;
    p.score = both / (mine.size + theirs.size - both || 1);
    seen.set(p.key, p);
  });
  return [...seen.values()].sort((a, b) => b.score - a.score).slice(0, 4);
}

// Random MathNet problems of one topic from one tier.
async function fetchFromTier(tier, topic, count, exclude) {
  const config = tier.configs[Math.floor(Math.random() * tier.configs.length)];
  const params = { config, query: topic, length: 40 };
  let data = await hf("search", { ...params, offset: 0 });
  const total = data.num_rows_total || 0;
  if (total > 40) data = await hf("search", { ...params, offset: Math.floor(Math.random() * (total - 40)) });
  return (data.rows || []).map(toProblem)
    .filter(p => p.topic === topic && !exclude.has(p.key) && p.text)
    .sort(() => Math.random() - .5).slice(0, count)
    .map(p => ({ ...p, tier: tier.id }));
}
