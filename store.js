// Saves the solve log and current quest: browser storage always, Firestore when signed in.
const Store = (() => {
  const FB = "https://www.gstatic.com/firebasejs/12.12.0/";
  let user = null, fb = null, onChange = () => {};
  let solves = [];
  const storageKey = () => "proofhunter:" + (user ? user.uid : "guest");
  const read = k => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } };
  const persist = () => { try { localStorage.setItem(storageKey(), JSON.stringify(solves)); } catch {} };
  const docId = key => encodeURIComponent(key).replace(/\./g, "%2E");
  const ref = s => fb.fs.doc(fb.db, "users", user.uid, "solves", docId(s.key));

  function cloud(promise) {
    promise.catch(e => alert("Saved on this device, but the cloud save failed: " + e.message));
  }

  async function signedIn(u) {
    user = u;
    solves = read(storageKey());
    if (user) {
      try {
        const snap = await fb.fs.getDocs(fb.fs.collection(fb.db, "users", user.uid, "solves"));
        const byKey = new Map(snap.docs.map(d => [d.data().key, d.data()]));
        // Carry over anything logged before signing in.
        const guest = read("proofhunter:guest");
        const pending = [...guest, ...solves].filter(s => !byKey.has(s.key));
        for (const s of pending) { byKey.set(s.key, s); await fb.fs.setDoc(ref(s), s); }
        if (guest.length) localStorage.removeItem("proofhunter:guest");
        solves = [...byKey.values()];
        persist();
      } catch (e) { alert("Could not load your cloud log: " + e.message); }
    }
    onChange();
  }

  return {
    get solves() { return solves; },
    get user() { return user; },
    get cloudReady() { return !!fb; },
    has: key => solves.some(s => s.key === key),
    async init(cb) {
      onChange = cb;
      solves = read(storageKey());
      onChange();
      if (!window.FIREBASE_CONFIG) return;
      try {
        const [app, auth, fs] = await Promise.all(["app", "auth", "firestore"].map(n => import(FB + "firebase-" + n + ".js")));
        const a = app.initializeApp(window.FIREBASE_CONFIG);
        fb = { auth, fs, a: auth.getAuth(a), db: fs.getFirestore(a) };
        auth.onAuthStateChanged(fb.a, signedIn);
      } catch (e) { alert("Google sign-in could not start: " + e.message); }
    },
    async signIn() {
      await fb.auth.signInWithPopup(fb.a, new fb.auth.GoogleAuthProvider());
    },
    signOut: () => fb.auth.signOut(fb.a),
    save(entry) {
      const i = solves.findIndex(s => s.key === entry.key);
      if (i < 0) solves.push(entry); else solves[i] = entry;
      persist();
      if (user) cloud(fb.fs.setDoc(ref(entry), entry));
      onChange();
    },
    remove(key) {
      const s = solves.find(x => x.key === key);
      solves = solves.filter(x => x.key !== key);
      persist();
      if (user && s) cloud(fb.fs.deleteDoc(ref(s)));
      onChange();
    }
  };
})();
