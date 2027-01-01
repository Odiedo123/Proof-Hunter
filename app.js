const $ = s => document.querySelector(s);
const el = (tag, props = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids.filter(k => k !== null && k !== undefined && k !== false));
  return n;
};
// Competition and problem number of any saved or quest problem, including ones logged by the first version.
function meta(p) {
  if (p.comp) return { comp: p.comp, num: p.num || null };
  const key = p.key || "", title = p.title || "";
  if (key.startsWith("local:")) {
    const local = LOCAL_PROBLEMS.find(x => x.key === key);
    return { comp: local && local.tier === "warmup" ? "Warm-up" : "Training", num: null };
  }
  const n = title.match(/Problem (\d{1,2})$/);
  if (key.startsWith("ref:")) return { comp: family(title.replace(/\b(19|20)\d\d\b.*$/, "")), num: n ? +n[1] : null };
  if (key.startsWith("mathnet:")) return { comp: family(title.split(" · ")[0]), num: null };
  const ref = parseRef(title);
  return ref ? { comp: ref.comp, num: ref.num } : { comp: "Other", num: null };
}
const xpFor = p => COMP_XP[meta(p).comp] || 20;
const groupName = m => m.num ? `${m.comp} · Problem ${m.num}` : m.comp;
const average = list => {
  const t = list.map(s => +s.minutes).filter(n => n > 0);
  return t.length ? Math.round(t.reduce((a, b) => a + b, 0) / t.length) : null;
};
const duration = m => m === null ? "–" : m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${m % 60}m`;
const compOrder = (a, b) => (COMP_XP[a] || 20) - (COMP_XP[b] || 20) || a.localeCompare(b);
const math = node => window.renderMathInElement && renderMathInElement(node, {
  throwOnError: false,
  delimiters: [{ left: "$$", right: "$$", display: true }, { left: "$", right: "$", display: false },
    { left: "\\[", right: "\\]", display: true }, { left: "\\(", right: "\\)", display: false }]
});
const day = d => { const x = new Date(d); return `${x.getFullYear()}-${x.getMonth() + 1}-${x.getDate()}`; };
const daysAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); return d; };

/* ---------- levels: the Minecraft XP curve ---------- */
const need = L => L <= 15 ? 2 * L + 7 : L <= 30 ? 5 * L - 38 : 9 * L - 158;
function levelOf(xp) {
  let L = 0;
  while (xp >= need(L)) xp -= need(L++);
  return { level: L, into: xp, next: need(L) };
}
const totalXP = () => Store.solves.reduce((a, s) => a + xpFor(s), 0);
const rankOf = L => L >= 40 ? "S" : L >= 30 ? "A" : L >= 22 ? "B" : L >= 14 ? "C" : L >= 7 ? "D" : "E";

function toast(msg) {
  const t = $("#toast");
  t.textContent = msg; t.classList.add("show");
  clearTimeout(t.timer); t.timer = setTimeout(() => t.classList.remove("show"), 2800);
}

/* ---------- dashboard ---------- */
const COLORS = { "Algebra": "#7dd3fc", "Combinatorics": "#c4b5fd", "Geometry": "#6ee7b7", "Number Theory": "#fda4af" };

function radar(counts) {
  const max = Math.max(4, ...counts), cx = 210, cy = 150, R = 100;
  const pt = (i, r) => { const a = -Math.PI / 2 + i * Math.PI / 2; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
  const poly = rs => rs.map((r, i) => pt(i, r).join(",")).join(" ");
  const values = counts.map(c => c ? Math.max(8, R * c / max) : 0);
  const rings = [.25, .5, .75, 1].map(f => `<polygon class="ring" points="${poly([R * f, R * f, R * f, R * f])}"/>`).join("");
  const axes = TOPICS.map((_, i) => `<line class="ring" x1="${cx}" y1="${cy}" x2="${pt(i, R)[0]}" y2="${pt(i, R)[1]}"/>`).join("");
  const marks = TOPICS.map((t, i) => {
    const [x, y] = pt(i, values[i]);
    const [lx, ly] = [[cx, 22], [cx + R + 12, cy - 2], [cx, cy + R + 22], [cx - R - 12, cy - 2]][i];
    const anchor = ["middle", "start", "middle", "end"][i];
    return `<circle cx="${x}" cy="${y}" r="4.5" fill="${COLORS[t]}" stroke="#0d1024" stroke-width="2"/>
      <text x="${lx}" y="${ly}" text-anchor="${anchor}">${t}</text>
      <text x="${lx}" y="${ly + 16}" text-anchor="${anchor}" class="count" fill="${COLORS[t]}">${counts[i]}</text>`;
  }).join("");
  $("#radar").innerHTML = `<svg viewBox="0 0 420 300" role="img" aria-label="Solves per topic: ${TOPICS.map((t, i) => t + " " + counts[i]).join(", ")}">
    <defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7dd3fc" stop-opacity=".55"/><stop offset="1" stop-color="#a78bfa" stop-opacity=".45"/></linearGradient>
    <filter id="glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    ${rings}${axes}<polygon points="${poly(values)}" fill="url(#rg)" stroke="#bae6fd" stroke-width="2" stroke-linejoin="round" filter="url(#glow)"/>${marks}</svg>`;
}

// Competition rows against problem number columns.
function compTable() {
  const s = Store.solves;
  if (!s.length) return $("#comps").replaceChildren(el("p", { className: "muted", textContent: "Log a solve and it appears here, grouped by competition and problem number." }));
  const comps = [...new Set(s.map(x => meta(x).comp))].sort(compOrder);
  const nums = [...new Set(s.map(x => meta(x).num).filter(Boolean))].sort((a, b) => a - b);
  const loose = s.some(x => !meta(x).num);
  const cols = [...nums, ...(loose ? [null] : [])];
  const cell = (comp, num) => {
    const list = s.filter(x => meta(x).comp === comp && meta(x).num === num);
    if (!list.length) return el("td", {}, el("span", { className: "none", textContent: "·" }));
    return el("td", {}, el("button", { className: "cell", title: `Open ${groupName({ comp, num })} in the journal`, onclick: () => openGroup(groupName({ comp, num })) },
      el("b", { textContent: list.length }), el("small", { textContent: duration(average(list)) })));
  };
  $("#comps").replaceChildren(el("table", {},
    el("thead", {}, el("tr", {}, el("th", { textContent: "Competition" }), ...cols.map(n => el("th", { textContent: n ? "P" + n : "No number" })), el("th", { textContent: "Solved" }), el("th", { textContent: "Avg time" }))),
    el("tbody", {}, ...comps.map(c => {
      const all = s.filter(x => meta(x).comp === c);
      return el("tr", {}, el("th", { textContent: c }), ...cols.map(n => cell(c, n)), el("td", { className: "total", textContent: all.length }), el("td", { className: "total", textContent: duration(average(all)) }));
    }))));
}

function renderStatus() {
  const s = Store.solves, xp = totalXP(), L = levelOf(xp);
  $("#lvl").textContent = L.level;
  $("#rank").textContent = rankOf(L.level) + "-rank";
  $("#xpfill").style.width = (100 * L.into / L.next) + "%";
  $("#xptext").textContent = `${L.into} / ${L.next} XP`;
  $("#solved").textContent = s.length;
  const counts = TOPICS.map(t => s.filter(x => x.topic === t).length);
  radar(counts);
  compTable();
  const per = {}; s.forEach(x => per[day(x.solvedAt)] = (per[day(x.solvedAt)] || 0) + 1);
  const span = 51 * 7 + new Date().getDay();
  $("#heat").replaceChildren(...Array.from({ length: span + 1 }, (_, i) => {
    const d = daysAgo(span - i), n = per[day(d)] || 0;
    return el("i", { className: n ? "h" + Math.min(n, 3) : "", title: `${d.toDateString()}: ${n} solved` });
  }));
  const today = s.filter(x => day(x.solvedAt) === day(new Date()));
  const goals = [["Solve 3 problems", today.length, 3], ["Solve 1 competition problem", today.filter(x => !["Warm-up", "Training", "Other"].includes(meta(x).comp)).length, 1], ["Write down what you learnt", today.filter(x => x.learnt).length, 1]];
  $("#daily").replaceChildren(...goals.map(([g, n, of]) =>
    el("div", { className: "goal" + (n >= of ? " met" : "") }, el("span", { textContent: g }), el("span", { textContent: `${Math.min(n, of)}/${of}` }))));
}

/* ---------- solve dialog ---------- */
let pending = null;
function openSolve(problem) {
  const old = Store.solves.find(s => s.key === problem.key);
  pending = { ...problem, ...old };
  const m = meta(pending);
  $("#stitle").textContent = pending.title || "";
  $("#stopic").value = pending.topic || "";
  $("#scomp").value = m.comp === "Other" ? "" : m.comp;
  $("#snum").value = m.num || "";
  $("#stime").value = pending.minutes || "";
  $("#slearn").value = pending.learnt || "";
  $("#sidea").value = pending.idea || "";
  $("#solve").showModal();
}
$("#solveform").addEventListener("submit", () => {
  const before = levelOf(totalXP()).level;
  const isNew = !Store.has(pending.key);
  const entry = {
    key: pending.key, title: pending.title, text: pending.text || "", url: pending.url || "",
    topic: $("#stopic").value, comp: $("#scomp").value.trim() ? family($("#scomp").value) : "Other",
    num: +$("#snum").value || null, minutes: +$("#stime").value || null,
    learnt: $("#slearn").value.trim(), idea: $("#sidea").value.trim(),
    solvedAt: pending.solvedAt || new Date().toISOString()
  };
  Store.save(entry);
  const after = levelOf(totalXP()).level;
  toast(after > before ? `Level up. You are level ${after}` : isNew ? `+${xpFor(entry)} XP` : "Notes updated");
});
$("#cancel").onclick = () => $("#solve").close();

/* ---------- problem cards ---------- */
function card(p, extra) {
  const done = Store.has(p.key), m = meta(Store.solves.find(s => s.key === p.key) || p);
  const body = el("div", { className: "problem", textContent: (p.text || "").replace(/!\[[^\]]*\]\([^)]*\)/g, "[figure]") });
  (p.images || []).forEach(src => body.append(el("img", { src, alt: "Figure for this problem" })));
  math(body);
  return el("article", { className: "glass" + (done ? " done" : "") },
    el("div", { className: "row" }, el("span", { className: "tag comp", textContent: groupName(m) }),
      p.topic && el("span", { className: "tag", textContent: p.topic }), el("span", { className: "ptitle", textContent: p.title })),
    p.text ? body : null,
    p.hint && el("details", {}, el("summary", { textContent: "Hint" }), p.hint),
    p.answer && answer(p.answer),
    el("div", { className: "row" },
      el("button", { className: "primary", textContent: done ? "✔ Solved · edit notes" : extra || "I solved it", onclick: () => openSolve(p) }),
      p.url && el("a", { href: p.url, target: "_blank", rel: "noopener", textContent: p.url.includes("huggingface") ? "Source: MathNet" : "Open on AoPS" })));
}

function answer(text) {
  const box = el("details", {}, el("summary", { textContent: "Answer" }), text);
  math(box);
  return box;
}

/* ---------- quests ---------- */
let quest = [];
try { quest = JSON.parse(localStorage.getItem("proofhunter:quest")) || []; } catch {}
const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);

async function generate() {
  const btn = $("#generate"), choice = $("#qtopic").value, size = +$("#qsize").value;
  btn.disabled = true; btn.textContent = "Opening gate…";
  const perTier = { 6: [2, 1, 1, 1, 1], 9: [3, 1, 2, 2, 1], 12: [4, 2, 2, 2, 2], 10: [10, 0, 0, 0, 0] }[size];
  const order = shuffle(TOPICS);
  let turn = 0, failures = 0, problem = "";
  const used = new Set(Store.solves.map(s => s.key));
  const out = [];
  for (const [i, tier] of TIERS.entries()) {
    for (let k = 0; k < perTier[i]; k++) {
      const topic = choice === "Mixture" ? order[turn++ % 4] : choice;
      let p = null;
      if (tier.configs && failures < 3) {
        try { [p] = await fetchFromTier(tier, topic, 1, used); failures = 0; }
        catch (e) { failures++; problem = e.message; }
      }
      // In mixtures, one warm-up is a real AMC problem on AoPS (its topic is chosen when you log it).
      if (tier.id === "warmup" && choice === "Mixture" && k === 0) {
        const amc = randomAMC();
        if (!used.has(amc.key)) p = amc;
      }
      if (!p && !tier.configs) {
        const pool = LOCAL_PROBLEMS.filter(x => x.topic === topic && x.tier === tier.id && !used.has(x.key));
        p = shuffle(pool)[0];
      }
      if (!p && tier.configs) {
        const [ref] = shuffle(IMO_LIST[topic]).map(r => { const [y, n] = r.split("-"); return makeRef(y, "IMO", n); }).filter(x => !used.has(x.key));
        if (ref) p = { ...ref, topic, tier: "boss" };
      }
      if (p) { used.add(p.key); out.push(p); }
    }
  }
  const rank = p => TIERS.findIndex(t => t.id === p.tier);
  quest = out.sort((a, b) => rank(a) - rank(b));
  try { localStorage.setItem("proofhunter:quest", JSON.stringify(quest)); } catch {}
  const notes = [];
  if (problem) notes.push(`MathNet could not be reached for some slots, so they use IMO problems from the built-in list. Reason: ${problem}`);
  if (quest.length < perTier.reduce((x, y) => x + y)) notes.push("You have cleared most of the built-in problems for this choice, so this set is shorter.");
  $("#qnote").textContent = notes.join(" "); $("#qnote").hidden = !notes.length;
  btn.disabled = false; btn.textContent = "Generate problem set";
  renderQuest();
}
function renderQuest() {
  $("#questlist").replaceChildren(...quest.map(p => card(p)));
}

/* ---------- logging ---------- */
function manualEntry() {
  const text = $("#input").value.trim();
  if (!text) return toast("Type a name or statement first");
  let h = 0; for (const c of text.toLowerCase().replace(/\s+/g, "")) h = (h * 31 + c.charCodeAt(0)) | 0;
  const url = /^https?:\/\/\S+$/.test(text) ? text : "";
  openSolve({ key: "own:" + h, title: text.slice(0, 70), text: text.length > 70 ? text : "", url });
}
$("#manual").onclick = manualEntry;
$("#find").onclick = async () => {
  const text = $("#input").value.trim(), box = $("#results"), btn = $("#find");
  if (!text) return toast("Type a reference or paste a statement");
  const ref = parseRef(text);
  if (ref) return box.replaceChildren(card(ref, "Tick as solved"));
  const search = el("a", { target: "_blank", rel: "noopener", textContent: "Search AoPS for it",
    href: "https://artofproblemsolving.com/wiki/index.php?search=" + encodeURIComponent(text.slice(0, 200)) });
  if (text.length < 25) return box.replaceChildren(el("p", {}, "I need a contest reference or a longer statement. ", search));
  btn.disabled = true; box.replaceChildren(el("p", { textContent: "Scanning MathNet…" }));
  try {
    const found = (await matchStatement(text)).filter(p => p.score > .12);
    box.replaceChildren(el("p", {}, found.length ? "Pick the matching problem. " : "No close match. Use “Log without searching”. ", search),
      ...found.map(p => { const c = card(p, "This one, tick it"); c.querySelector(".row").append(el("span", { className: "muted", textContent: Math.round(p.score * 100) + "% word overlap" })); return c; }));
  } catch (e) {
    box.replaceChildren(el("p", {}, `MathNet could not be reached (${e.message}). Use “Log without searching”, or try again. `, search));
  }
  btn.disabled = false;
};

/* ---------- journal ---------- */
let group = "";
function openGroup(name) {
  group = name; $("#jsearch").value = "";
  document.querySelector('nav button[data-tab="journal"]').click();
  renderJournal();
}
function entry(s) {
  const c = card(s);
  const notes = el("div", { className: "problem notes" },
    el("div", { className: "muted", textContent: new Date(s.solvedAt).toDateString() + (s.minutes ? ` · took about ${duration(+s.minutes)}` : "") }),
    s.learnt && el("div", {}, el("strong", { textContent: "Learnt: " }), s.learnt),
    s.idea && el("div", {}, el("strong", { textContent: "Idea: " }), s.idea));
  math(notes);
  c.lastChild.before(notes);
  c.lastChild.append(el("button", { textContent: "Delete", onclick: () => confirm("Delete this solve and its notes?") && Store.remove(s.key) }));
  return c;
}
function renderJournal() {
  const q = $("#jsearch").value.toLowerCase();
  const groups = new Map();
  [...Store.solves]
    .sort((a, b) => compOrder(meta(a).comp, meta(b).comp) || (meta(a).num || 99) - (meta(b).num || 99) || b.solvedAt.localeCompare(a.solvedAt))
    .filter(s => [s.title, groupName(meta(s)), s.topic, s.learnt, s.idea, s.text].join(" ").toLowerCase().includes(q))
    .forEach(s => { const g = groupName(meta(s)); groups.set(g, [...(groups.get(g) || []), s]); });
  if (!groups.has(group)) group = "";
  const chip = (label, value) => el("button", { className: "chip" + (group === value ? " on" : ""), textContent: label, onclick: () => { group = value; renderJournal(); } });
  $("#chips").replaceChildren(...(groups.size ? [chip("All", ""), ...[...groups].map(([g, l]) => chip(`${g} (${l.length})`, g))] : []));
  const shown = [...groups].filter(([g]) => !group || g === group);
  $("#entries").replaceChildren(...(shown.length ? shown.flatMap(([g, list]) => [
    el("div", { className: "grouphead" }, el("h2", { textContent: g }), el("span", { className: "muted", textContent: `${list.length} solved · average ${duration(average(list))}` })),
    ...list.map(entry)
  ]) : [el("p", { className: "muted", textContent: q ? "No notes match that search." : "No solves yet. Generate a set under Quests." })]));
}
$("#jsearch").oninput = renderJournal;
$("#export").onclick = () => {
  const a = el("a", { href: URL.createObjectURL(new Blob([JSON.stringify(Store.solves, null, 2)], { type: "application/json" })), download: "proof-hunter-backup.json" });
  a.click(); URL.revokeObjectURL(a.href);
};
$("#import").onchange = async e => {
  try {
    const list = JSON.parse(await e.target.files[0].text());
    const good = list.filter(s => s && typeof s.key === "string" && typeof s.solvedAt === "string");
    good.forEach(s => Store.save({ ...s, url: /^https?:\/\//.test(s.url) ? s.url : "" }));
    toast(`Restored ${good.length} solves`);
  } catch { toast("That file is not a Proof Hunter backup"); }
  e.target.value = "";
};

/* ---------- shell ---------- */
function renderAccount() {
  const box = $("#account"), u = Store.user;
  if (u) return box.replaceChildren(el("span", { className: "muted", textContent: u.displayName + " " }), el("button", { textContent: "Sign out", onclick: Store.signOut }));
  box.replaceChildren(el("button", { textContent: "Sign in with Google", onclick: () => {
    if (!Store.cloudReady) return alert("Google sign-in needs your Firebase keys in firebase-config.js (see README). Until then your log is saved in this browser.");
    Store.signIn().catch(e => alert("Sign-in failed: " + e.message));
  } }));
}
function renderAll() { renderAccount(); renderStatus(); renderQuest(); renderJournal(); }

TOPICS.forEach(t => { $("#qtopic").append(el("option", { textContent: t })); $("#stopic").append(el("option", { textContent: t })); });
Object.keys(COMP_XP).forEach(c => $("#complist").append(el("option", { value: c })));
document.querySelectorAll("nav button").forEach(b => b.onclick = () => {
  document.querySelectorAll("nav button, .tab").forEach(n => n.classList.remove("on"));
  b.classList.add("on"); $("#" + b.dataset.tab).classList.add("on");
});
$("#generate").onclick = generate;
Store.init(renderAll);
