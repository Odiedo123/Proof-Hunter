# Proof Hunter

A quest-style tracker for Olympiad maths. Plain HTML, CSS and JavaScript, no build step.

## Try it now
Unzip and open `index.html` in a browser. Everything except Google sign-in works,
and your log is saved in that browser. Use Journal > Download backup now and then.

## Publish with Google sign-in (Firebase free "Spark" plan)
1. Go to https://console.firebase.google.com and create a project.
2. Build > Authentication > Get started > enable **Google**.
3. Build > Firestore Database > Create database (production mode).
4. Firestore > Rules: paste the contents of `firestore.rules`, then Publish.
5. Project settings > Your apps > Web (`</>`). Copy the config into `firebase-config.js`.
6. In this folder, with Node.js installed:

       npm install -g firebase-tools
       firebase login
       firebase use --add
       firebase deploy

Your site is then live at `https://YOUR-PROJECT.web.app`.
If you host elsewhere, add that domain under Authentication > Settings > Authorized domains.

The Firebase config is meant to be public. The rules file is what keeps each person's log private.

## Where problems come from
- Warm-up and Training: 20 built-in problems (`data.js`; add your own there).
- Competition problems: MathNet (https://huggingface.co/datasets/ShadenA/MathNet),
  searched live through Hugging Face. It is tagged CC BY 4.0, but contest organisers keep
  any rights they claim, and the authors ask to be cited. Keep the source link if you publish.
- Contest references (IMO, AMC, AIME, USAMO, USAJMO, APMO) link to the AoPS wiki.
- If MathNet is unreachable, sets fall back to a built-in list of IMO references.

## Levels and times
XP is set by competition: Warm-up 5, Training and AMC 10, AIME and JBMO 20,
APMO, EGMO, BMO, RMM, USAJMO and USAMO 35, IMO and IMO Shortlist 60, anything else 20.
Ranks: D at level 7, C at 14, B at 22, A at 30, S at 40.
Times are your own estimates. Averages skip solves with no time entered.

## If MathNet is slow or down
Run `python3 get_problems.py` in this folder. It saves a copy of the competition problems
to `bank.js`, which the site then uses instead of fetching them live. Deploy afterwards.
The copy skips problems that need a figure. Keep the MathNet source links.

## GitHub
`bash publish_github.sh` saves to a private repository. `bash auto_refresh.sh` sets up the weekly refresh.
