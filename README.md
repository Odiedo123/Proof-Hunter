<div align="center">

# ⚔️ PROOF HUNTER ⚔️

### Olympiad maths, for geeks.

**Ever wanted to do problems. I got you.**

[**▶ LIVE SITE**](https://proof-hunter-db05c.web.app)

![HTML](https://img.shields.io/badge/HTML-CSS-JS-6366f1?style=for-the-badge)
![Firebase](https://img.shields.io/badge/Firebase-live-f59e0b?style=for-the-badge)
![Build step](https://img.shields.io/badge/build_step-none-10b981?style=for-the-badge)

</div>

---

## 🔥 What it does

| | |
|---|---|
| 🗡️ **Quests** | Problem sets that climb from warm-ups(around AMC) to IMO . Pick a topic or take a mixture. |
| ✅ **Solve log** | Tick off a problem by reference (`IMO 2019 P4`) or by pasting its statement. |
| 🧠 **Journal** | Record what you learnt and a rough idea of your solution. LaTeX works. |
| ⏱️ **Times** | Estimate how long each solve took and see your averages. |
| 📊 **Dashboard** | Topic power chart, competition × problem number grid, 52-week activity map and a daily quest. |
| ☁️ **Sync** | Sign in with Google to sync data across devices(works on mobile for whatever reason) |

## 🏹 Hunter ranks

Every solve earns XP. Levels follow the Minecraft XP curve.

| Rank | E | D | C | B | A | S |
|---|:-:|:-:|:-:|:-:|:-:|:-:|
| **Level** | 0 | 7 | 14 | 22 | 30 | 40 |

| Solve | XP |
|---|--:|
| Warm-up | 5 |
| Training, AMC 10 / 12 | 10 |
| AIME, JBMO | 20 |
| EGMO, APMO, BMO, RMM, USA(J)MO | 35 |
| **IMO and IMO Shortlist** | **60** |

## 🚪 Quest sizes

`Short (6)` · `Standard (9)` · `Long (12)` · `Warm-up drill (10)`

## 📚 The problem vault

- **Warm-ups and training:** original problems, including 60 AMC-style multiple-choice questions with hints and answers.
- **Competition problems:** JBMO, EGMO, APMO, Balkan, RMM and IMO from [MathNet](https://huggingface.co/datasets/ShadenA/MathNet), filtered to English.
- **Real AMC:** mixed sets link out to [AoPS](https://artofproblemsolving.com/wiki).
- **Weekly refresh:** a GitHub Action updates the saved copy every Monday and redeploys.

## 🛠️ Run it locally

```bash
python3 get_problems.py        # optional: save a copy of the problems
python3 -m http.server 8000    # then open http://localhost:8000
```

## 🚀 Ship it

```bash
git pull --rebase              # get the weekly updates first
bash publish_github.sh         # save to GitHub
firebase deploy --only hosting # update the live site
```

## 🗺️ Map of the dungeon

| File | Job |
|---|---|
| `index.html`, `styles.css` | Layout and frosted glass |
| `app.js` | Dashboard, quests, journal, XP |
| `source.js` | Finds problems (MathNet and AoPS) |
| `store.js` | Saves to the browser and Firestore |
| `data.js`, `warmups.js` | Built-in problems |
| `get_problems.py`, `bank.js` | Downloader and the saved copy |
| `firestore.rules` | Keeps each hunter's log private |

## 🔐 Security

The Firebase web config is public by design.I didn't put private API keys here do not worry or try to hack me.**

## 🙏 Credits

- Competition problems: **MathNet** (Alshammari et al., ICLR 2026), tagged CC BY 4.0. Contest organisers keep any rights they claim.
- Maths rendering: [KaTeX](https://katex.org).

---

<div align="center">

**The gate is open. GO do some math.** ⚔️

</div>
