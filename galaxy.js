/**
 * SIR ENGLISH AI — Galaxy v7 Frontend (Web App + Telegram Mini App)
 * Connected to Cloudflare Worker: https://sir-english-bot.somadhan-hub.workers.dev
 * Every button, tab, lesson, quiz, voice practice, Coach Maya chat, Study Plan,
 * Mistake Notebook, SRS Vocab, CEFR Placement, and Portfolio works out of the box!
 */
(function () {
  const API = (window.SIR_API_URL || "https://sir-english-bot.somadhan-hub.workers.dev").replace(/\/+$/, "");
  const TG = window.Telegram && window.Telegram.WebApp;
  if (TG) { try { TG.ready(); TG.expand(); } catch (_) {} }

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];

  // ---------- 10 Core Interactive Course Topics (Matches Mockup Exactly) ----------
  const TOPICS = [
    {
      id: 1, icon: "👋", title: "Greetings", bn: "শুভেচ্ছা ও অভিবাদন", cat: "Daily English", level: "A1", min: 12,
      lessonEn: "Use 'Good morning' before noon, 'Good afternoon' until 5 PM, and 'Nice to meet you' when meeting someone for the first time.",
      lessonBn: "দুপুরের আগে 'Good morning', বিকাল ৫টা পর্যন্ত 'Good afternoon', এবং প্রথম দেখা হলে 'Nice to meet you' ব্যবহার করুন।",
      speak: "Hello! Good morning. Nice to meet you. How are you doing today?",
      quiz: [
        { q: "What do you say when meeting someone for the first time?", opts: ["Nice to meet you.", "Go away.", "Good night.", "See you yesterday."], ans: 0 },
        { q: "Which greeting fits at 9:00 AM?", opts: ["Good night", "Good morning", "Goodbye", "Good evening"], ans: 1 },
      ],
    },
    {
      id: 2, icon: "🧑‍💼", title: "Introduce Yourself", bn: "নিজের পরিচয় দিন", cat: "Speaking", level: "A1", min: 12,
      lessonEn: "Structure a clear introduction: Name → Where you live → What you do → Your goal. Example: 'Hi, I am Rahim from Dhaka. I study business and I am improving my English.'",
      lessonBn: "পরিচয়ের সহজ কাঠামো: নাম → শহর → পেশা/পড়াশোনা → লক্ষ্য।",
      speak: "Hi, I am practicing my English introduction. I love learning new skills every day.",
      quiz: [
        { q: "Choose the natural self-introduction:", opts: ["My name Rahim is.", "Hi, I am Rahim from Bangladesh.", "I am call Rahim.", "Name me Rahim."], ans: 1 },
      ],
    },
    {
      id: 3, icon: "🏡", title: "Family and Daily Life", bn: "পরিবার ও দৈনন্দিন জীবন", cat: "Daily English", level: "A1", min: 15,
      lessonEn: "Describe habits using Present Simple: 'I wake up at 7 AM. My sister works in a bank. We have dinner together at night.'",
      lessonBn: "প্রতিদিনের অভ্যাস বলতে Present Simple ব্যবহার করুন: 'I wake up at 7 AM.'",
      speak: "I wake up early every morning and spend time with my family.",
      quiz: [
        { q: "She ___ in a hospital.", opts: ["work", "works", "working", "worked"], ans: 1 },
      ],
    },
    {
      id: 4, icon: "🕒", title: "Present Simple", bn: "বর্তমান কাল", cat: "Grammar", level: "A1", min: 14,
      lessonEn: "Use base verb with I/You/We/They ('They play') and add -s/-es with He/She/It ('She plays').",
      lessonBn: "I/You/We/They এর সাথে মূল verb, আর He/She/It এর সাথে -s/-es যোগ হয়।",
      speak: "He studies English every evening and speaks with confidence.",
      quiz: [
        { q: "My brother ___ tea every morning.", opts: ["drink", "drinks", "drinking", "drank"], ans: 1 },
      ],
    },
    {
      id: 5, icon: "❓", title: "Questions and Answers", bn: "প্রশ্ন ও উত্তর", cat: "Speaking", level: "A1", min: 13,
      lessonEn: "Start Wh-questions with What, Where, When, Why, Who, How. Example: 'Where do you work?' → 'I work in Dhaka.'",
      lessonBn: "Wh-word (What, Where, When, Why, How) দিয়ে প্রশ্ন করুন।",
      speak: "Where do you live? What kind of work do you enjoy doing?",
      quiz: [
        { q: "___ do you live?", opts: ["What", "Where", "Who", "When"], ans: 1 },
      ],
    },
    {
      id: 6, icon: "🛒", title: "Food and Shopping", bn: "খাবার ও কেনাকাটা", cat: "Daily English", level: "A1", min: 15,
      lessonEn: "Use polite requests: 'Could I have a cup of tea, please?' and 'How much does this cost?'",
      lessonBn: "ভদ্রভাবে অর্ডার বা দাম জানতে বলুন: 'How much does this cost?'",
      speak: "Excuse me, how much does this cost? Could I have a glass of water, please?",
      quiz: [
        { q: "How do you politely ask the price?", opts: ["Give price!", "How much does this cost?", "Money what?", "Cost tell me."], ans: 1 },
      ],
    },
    {
      id: 7, icon: "📅", title: "Past Tense", bn: "অতীত কাল", cat: "Grammar", level: "A1", min: 14,
      lessonEn: "Talk about finished actions with past verbs: 'go → went', 'buy → bought', 'visit → visited'.",
      lessonBn: "অতীতের কাজ বলতে verb-এর Past form ব্যবহার করুন: go → went, buy → bought।",
      speak: "Yesterday I visited my friend and we practiced English together.",
      quiz: [
        { q: "Yesterday I ___ a new book.", opts: ["buy", "buys", "bought", "buying"], ans: 2 },
      ],
    },
    {
      id: 8, icon: "🚀", title: "Future Plans", bn: "ভবিষ্যৎ পরিকল্পনা", cat: "Speaking", level: "A1", min: 13,
      lessonEn: "Use 'going to' for plans ('I am going to learn English') and 'will' for quick promises ('I will call you soon').",
      lessonBn: "পরিকল্পনার জন্য 'going to' এবং তাৎক্ষণিক সিদ্ধান্তের জন্য 'will' ব্যবহার করুন।",
      speak: "Next month I am going to improve my speaking fluency and confidence.",
      quiz: [
        { q: "I am ___ start a new course next week.", opts: ["go to", "going to", "went to", "goes to"], ans: 1 },
      ],
    },
    {
      id: 9, icon: "✈️", title: "Travel", bn: "ভ্রমণ", cat: "Vocabulary", level: "A1", min: 16,
      lessonEn: "Essential phrases: 'Where is the boarding gate?', 'I have a hotel reservation', 'Could you show me the way?'",
      lessonBn: "ভ্রমণের জরুরি বাক্য: 'Where is the boarding gate?' ও 'I have a reservation.'",
      speak: "Excuse me, could you please tell me the way to the train station?",
      quiz: [
        { q: "Where do you wait for a flight?", opts: ["Kitchen", "Boarding gate", "Library", "Garage"], ans: 1 },
      ],
    },
    {
      id: 10, icon: "💼", title: "Work and Interview", bn: "কাজ ও সাক্ষাৎকার", cat: "Career", level: "A1", min: 16,
      lessonEn: "Strong interview opener: 'Thank you for this opportunity. I am a fast learner with strong communication skills.'",
      lessonBn: "ইন্টারভিউতে আত্মবিশ্বাসী উত্তর দিন: 'Thank you for this opportunity.'",
      speak: "Thank you for this opportunity. I am excited to contribute to your team.",
      quiz: [
        { q: "Which phrase sounds professional in an interview?", opts: ["Give me job.", "Thank you for this opportunity.", "I don't know anything.", "Whatever."], ans: 1 },
      ],
    },
  ];

  // ---------- Local Persistent State (Synced to Cloudflare KV when online) ----------
  const LS_KEY = "sir_galaxy_v7_state";
  const defaultState = {
    lang: "bn",
    cefr: "A1",
    xp: 0,
    streak: 0,
    minutes: 0,
    dailyGoal: 15,
    doneTopics: [],
    mistakes: [],
    vocab: [
      { id: 1, word: "Curious", bn: "কৌতূহলী", meaning: "Eager to learn or know more", example: "Stay curious and keep asking questions.", interval_days: 1 },
      { id: 2, word: "Confident", bn: "আত্মবিশ্বাসী", meaning: "Feeling sure about your ability", example: "She spoke in a confident voice.", interval_days: 1 },
    ],
    portfolio: [],
    session: "",
  };
  let S = loadLocal();
  let activeCat = "all";
  let chatMsgs = [];
  let recognition = null;
  let lastTranscript = "";

  function loadLocal() {
    try { return { ...defaultState, ...JSON.parse(localStorage.getItem(LS_KEY) || "{}") }; }
    catch { return { ...defaultState }; }
  }
  function saveLocal() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(S)); } catch (_) {}
  }

  function toast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function speakText(text) {
    if (!text) return;
    if (!window.speechSynthesis) { toast("Voice playback unavailable on this browser."); return; }
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = /[\u0980-\u09ff]/.test(text) ? "bn-BD" : "en-US";
      u.rate = 0.95;
      speechSynthesis.speak(u);
    } catch (_) {}
  }

  function esc(s) {
    return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  // ---------- Backend API Client (Graceful Offline Fallback) ----------
  async function ensureSession() {
    if (S.session) return S.session;
    try {
      const r = await fetch(API + "/api/session", { method: "POST" });
      if (r.ok) {
        const d = await r.json();
        if (d.session) { S.session = d.session; saveLocal(); }
      }
    } catch (_) {}
    return S.session;
  }

  async function api(path, opts = {}) {
    await ensureSession();
    const headers = { "X-NL": S.lang, ...(opts.headers || {}) };
    if (TG?.initData) headers["X-Init-Data"] = TG.initData;
    if (S.session) headers["X-Session"] = S.session;
    if (opts.body && !(opts.body instanceof FormData)) headers["Content-Type"] = "application/json";
    const r = await fetch(API + path, { ...opts, headers });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.detail || data.error || `HTTP ${r.status}`);
    return data;
  }

  // ---------- Navigation ----------
  function showScreen(name) {
    $$(".screen").forEach((s) => s.classList.remove("active"));
    const target = $(`#scr-${name}`);
    if (target) target.classList.add("active");
    $$(".nav-item[data-nav]").forEach((b) => b.classList.toggle("active", b.dataset.nav === name));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ---------- Rendering ----------
  function renderStats() {
    const done = S.doneTopics.length;
    const pct = Math.min(100, Math.round((done / TOPICS.length) * 100));
    const goalPct = Math.min(100, Math.round((S.minutes / Math.max(1, S.dailyGoal)) * 100));
    const hr = new Date().getHours();
    $("#greetTime").textContent = hr < 12 ? "Good Morning ☀️" : hr < 17 ? "Good Afternoon 🌤️" : "Good Evening 👋✨";
    $("#hCefr").textContent = S.cefr;
    $("#cCefr").textContent = S.cefr;
    $("#homeLvlChip").textContent = `🔥 Level ${S.cefr} • Learner`;
    $("#pLevelTitle").textContent = `${S.cefr} Foundation`;
    $("#hStreak").textContent = S.streak;
    $("#cStreak").textContent = S.streak;
    $("#hXp").textContent = S.xp;
    $("#cXp").textContent = S.xp;
    $("#hMin").textContent = S.minutes;
    $("#hMinGoal").textContent = S.minutes;
    $("#hGoalTarget").textContent = S.dailyGoal;
    $("#hGoalBar").style.width = Math.max(6, goalPct) + "%";
    $("#hRing").style.setProperty("--pct", goalPct);
    $("#hPct").textContent = goalPct + "%";
    $("#hDonePill").textContent = `${done} of ${TOPICS.length} topics completed`;
    $("#pBar").style.width = Math.max(5, pct) + "%";
    $("#pRing").style.setProperty("--pct", pct);
    $("#pPct").textContent = pct + "%";
    $("#pCount").textContent = `${done} of ${TOPICS.length} topics completed`;
    const next = TOPICS.find((t) => !S.doneTopics.includes(t.id)) || TOPICS[0];
    $("#continueSub").textContent = `${next.title} • ${next.bn}`;
  }

  function renderHomeTopics() {
    $("#homeTopicsGrid").innerHTML = TOPICS.slice(0, 8).map((t) => {
      const done = S.doneTopics.includes(t.id);
      return `<button class="t-mini" data-open-topic="${t.id}" type="button">
        <span class="tm-ico">${t.icon}</span>
        <span class="tm-txt"><strong>${esc(t.title)}</strong><small>${esc(t.bn)}</small></span>
        <span class="tm-badge">${done ? "✓" : t.level}</span>
      </button>`;
    }).join("");
    $$("[data-open-topic]").forEach((b) => b.onclick = () => openTopicModal(Number(b.dataset.openTopic)));
  }

  function renderPath() {
    const list = activeCat === "all" ? TOPICS : TOPICS.filter((t) => t.cat === activeCat);
    $("#topicsList").innerHTML = list.map((t, idx) => {
      const done = S.doneTopics.includes(t.id);
      return `<div class="topic-row ${idx === 0 ? "active-card" : ""}">
        <div class="tr-top">
          <div class="tr-num">${String(t.id).padStart(2, "0")}</div>
          <div class="tr-ico">${t.icon}</div>
          <div class="tr-main">
            <h3>${esc(t.title)}</h3>
            <div class="tr-bn">${esc(t.bn)}</div>
            <div class="tr-meta">📘 4 Lessons • ⏱ ${t.min} min • ${t.level} • ${t.cat}</div>
          </div>
          ${done ? `<span class="status-pill">✓ Done</span>` : idx === 0 ? `<span class="status-pill">● In Progress</span>` : ""}
        </div>
        <div class="tr-actions">
          <button class="ta-btn" data-listen="${t.id}" type="button">🔊 Listen</button>
          <button class="ta-btn" data-speak-t="${t.id}" type="button">🎙️ Speak</button>
          <button class="ta-btn" data-quiz="${t.id}" type="button">❓ Quiz</button>
          <button class="ta-btn primary" data-lesson="${t.id}" type="button">Start Lesson →</button>
        </div>
      </div>`;
    }).join("");

    $$("[data-listen]").forEach((b) => b.onclick = () => {
      const t = TOPICS.find((x) => x.id === Number(b.dataset.listen));
      if (t) { speakText(t.speak); toast(`🔊 Playing: ${t.title}`); }
    });
    $$("[data-speak-t]").forEach((b) => b.onclick = () => {
      const t = TOPICS.find((x) => x.id === Number(b.dataset.speakT));
      if (t) { showScreen("studio"); $("#studioCap").textContent = `Say aloud: "${t.speak}"`; }
    });
    $$("[data-quiz]").forEach((b) => b.onclick = () => openQuizModal(Number(b.dataset.quiz)));
    $$("[data-lesson]").forEach((b) => b.onclick = () => openTopicModal(Number(b.dataset.lesson)));
  }

  // ---------- Modal Engine ----------
  function openModal(title, html) {
    $("#modalTitle").textContent = title;
    $("#modalBody").innerHTML = html;
    $("#modal").hidden = false;
  }
  function closeModal() { $("#modal").hidden = true; }

  function openTopicModal(id) {
    const t = TOPICS.find((x) => x.id === id);
    if (!t) return;
    openModal(`${t.icon} ${t.title}`, `
      <p style="font-size:14px;margin-bottom:8px"><strong>English Lesson:</strong><br>${esc(t.lessonEn)}</p>
      <p style="color:#bae6fd;margin-bottom:10px"><strong>বাংলা ব্যাখ্যা:</strong><br>${esc(t.lessonBn)}</p>
      <div class="m-item">
        <strong>Practice Sentence:</strong>
        <p style="margin:6px 0;color:#6ee7b7">“${esc(t.speak)}”</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="pill-btn" id="mListenBtn" type="button">🔊 Listen</button>
          <button class="btn-grad" id="mDoneBtn" type="button">✅ Complete Lesson (+10 XP)</button>
          <button class="pill-btn" id="mQuizBtn" type="button">❓ Take Quiz</button>
        </div>
      </div>
    `);
    $("#mListenBtn").onclick = () => speakText(t.speak);
    $("#mQuizBtn").onclick = () => openQuizModal(t.id);
    $("#mDoneBtn").onclick = () => {
      if (!S.doneTopics.includes(t.id)) {
        S.doneTopics.push(t.id);
        S.xp += 10;
        S.minutes += 5;
        if (!S.streak) S.streak = 1;
        saveLocal();
        renderStats(); renderHomeTopics(); renderPath();
        toast(`🎉 +10 XP! "${t.title}" completed!`);
      } else {
        toast("Lesson already completed!");
      }
      closeModal();
    };
  }

  function openQuizModal(id) {
    const t = TOPICS.find((x) => x.id === id);
    if (!t) return;
    openModal(`❓ Quiz — ${t.title}`, t.quiz.map((q, qi) => `
      <div class="m-item">
        <strong>${qi + 1}. ${esc(q.q)}</strong>
        <select class="m-field" data-qq="${qi}" style="margin-top:6px">
          <option value="">-- Choose answer --</option>
          ${q.opts.map((o, oi) => `<option value="${oi}">${esc(o)}</option>`).join("")}
        </select>
      </div>
    `).join("") + `<button class="btn-grad" id="mSubmitQuiz" type="button">Submit Quiz (+20 XP)</button><p id="mQuizRes" style="margin-top:8px;color:#6ee7b7"></p>`);
    $("#mSubmitQuiz").onclick = () => {
      let ok = 0;
      t.quiz.forEach((q, qi) => {
        if (Number($(`[data-qq="${qi}"]`).value) === q.ans) ok++;
      });
      if (ok === t.quiz.length) {
        if (!S.doneTopics.includes(t.id)) { S.doneTopics.push(t.id); S.xp += 20; S.minutes += 5; if (!S.streak) S.streak = 1; }
        saveLocal(); renderStats(); renderHomeTopics(); renderPath();
        $("#mQuizRes").textContent = `🎉 Perfect! ${ok}/${t.quiz.length} correct! (+20 XP)`;
      } else {
        $("#mQuizRes").textContent = `Score: ${ok}/${t.quiz.length}. Try again to unlock full XP!`;
      }
    };
  }

  // ---------- Coach Maya Chat ----------
  function appendMsg(role, text, fix = "", bn = "") {
    const d = document.createElement("div");
    d.className = "msg " + (role === "user" ? "me" : "ai");
    d.innerHTML = role === "user"
      ? `<div class="m-body">${esc(text)}</div>`
      : `<div class="m-av">M</div><div class="m-body"><div>${esc(text)}</div>${fix ? `<div class="m-tip">✏️ ${esc(fix)}</div>` : ""}${bn ? `<div class="m-bn">💡 ${esc(bn)}</div>` : ""}<button class="speak-mini" type="button">🔊 Listen</button></div>`;
    if (role !== "user") d.querySelector(".speak-mini").onclick = () => speakText(text);
    $("#chatFeed").appendChild(d);
    $("#chatFeed").scrollTop = 99999;
  }

  async function sendChat(text) {
    const msg = String(text || "").trim();
    if (!msg) return;
    $("#chatInput").value = "";
    appendMsg("user", msg);
    chatMsgs.push({ role: "user", content: msg });
    const thinking = document.createElement("div");
    thinking.className = "msg ai";
    thinking.innerHTML = `<div class="m-av">M</div><div class="m-body">✨ Maya is thinking...</div>`;
    $("#chatFeed").appendChild(thinking);
    $("#chatFeed").scrollTop = 99999;
    try {
      const r = await api("/api/ai/chat", {
        method: "POST",
        body: JSON.stringify({ messages: chatMsgs.slice(-10), level: S.cefr, persona: "communication" }),
      });
      thinking.remove();
      const reply = r.reply || "Great job! Keep practicing.";
      chatMsgs.push({ role: "assistant", content: reply });
      appendMsg("ai", reply, r.fix || "", r.bn || "");
      S.xp += 2; S.minutes += 1; if (!S.streak) S.streak = 1;
      saveLocal(); renderStats();
    } catch (e) {
      thinking.remove();
      appendMsg("ai", "Server is temporarily unreachable. Try again in a moment!", "", e.message);
    }
  }

  // ---------- Voice Recognition Helper ----------
  function startSpeech(onResult, onState) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { toast("Voice recognition not supported here — try Chrome browser!"); return false; }
    if (recognition) { try { recognition.stop(); } catch (_) {} recognition = null; onState(false); return true; }
    recognition = new SR();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.onstart = () => onState(true);
    recognition.onresult = (ev) => {
      const txt = ev.results?.[0]?.[0]?.transcript || "";
      if (txt) onResult(txt);
    };
    recognition.onerror = () => toast("Mic permission denied or unavailable. Open in Chrome if inside Telegram.");
    recognition.onend = () => { recognition = null; onState(false); };
    recognition.start();
    return true;
  }

  // ---------- Pro Hub Modal (6 Working Tabs) ----------
  function openProHub(tab = "vocab") {
    const tabs = [
      ["vocab", "📚 Vocab"],
      ["mistakes", "📝 Mistakes"],
      ["placement", "🧭 CEFR"],
      ["portfolio", "🏆 Portfolio"],
      ["academy", "🎓 36 Modules"],
      ["plan", "📊 Plan"],
    ];
    openModal("👑 Sir English AI — Pro Hub", `
      <div class="tab-row">${tabs.map(([k, l]) => `<button class="chip ${k === tab ? "active" : ""}" data-ptab="${k}" type="button">${l}</button>`).join("")}</div>
      <div id="proHubContent"></div>
    `);
    $$("[data-ptab]").forEach((b) => b.onclick = () => openProHub(b.dataset.ptab));
    const box = $("#proHubContent");

    if (tab === "vocab") {
      box.innerHTML = `
        <input class="m-field" id="pvWord" placeholder="Word (e.g. Negotiate)" />
        <input class="m-field" id="pvBn" placeholder="বাংলা অর্থ" />
        <input class="m-field" id="pvEx" placeholder="Example sentence" />
        <button class="btn-grad" id="pvAdd" type="button">+ Save Word</button>
        ${S.vocab.map((w) => `<div class="m-item"><strong>${esc(w.word)}</strong> ${w.bn ? `— ${esc(w.bn)}` : ""}<div style="color:#9eb1d4;font-size:12px">${esc(w.example || "")}</div></div>`).join("")}
      `;
      $("#pvAdd").onclick = () => {
        const w = $("#pvWord").value.trim();
        if (!w) return;
        S.vocab.unshift({ id: Date.now(), word: w, bn: $("#pvBn").value.trim(), example: $("#pvEx").value.trim(), interval_days: 1 });
        saveLocal(); toast("📚 Word saved!"); openProHub("vocab");
      };
    } else if (tab === "mistakes") {
      box.innerHTML = `
        <input class="m-field" id="pmOrig" placeholder="Wrong sentence" />
        <input class="m-field" id="pmFix" placeholder="Correct sentence" />
        <button class="btn-grad" id="pmAdd" type="button">+ Save Mistake</button>
        ${S.mistakes.length ? S.mistakes.map((m) => `<div class="m-item">❌ ${esc(m.o)}<br>✅ ${esc(m.c)}</div>`).join("") : `<p class="m-item" style="color:#9eb1d4">No mistakes logged yet.</p>`}
      `;
      $("#pmAdd").onclick = () => {
        const o = $("#pmOrig").value.trim();
        if (!o) return;
        S.mistakes.unshift({ id: Date.now(), o, c: $("#pmFix").value.trim() });
        saveLocal(); toast("📝 Saved to Mistake Notebook!"); openProHub("mistakes");
      };
    } else if (tab === "placement") {
      const qs = [
        { q: "She ___ to work every day.", opts: ["go", "goes", "going"], a: 1 },
        { q: "I haven't finished ___.", opts: ["already", "yet", "since"], a: 1 },
        { q: "If it rains, we ___ online.", opts: ["will meet", "met", "meeting"], a: 0 },
        { q: "Despite ___ tired, she presented well.", opts: ["be", "being", "been"], a: 1 },
      ];
      box.innerHTML = qs.map((q, i) => `<div class="m-item"><b>${i + 1}. ${q.q}</b><select class="m-field" data-pl="${i}" style="margin-top:6px"><option value="">Select...</option>${q.opts.map((o, oi) => `<option value="${oi}">${o}</option>`).join("")}</select></div>`).join("") + `<button class="btn-grad" id="plGo" type="button">Check My CEFR Level</button>`;
      $("#plGo").onclick = () => {
        let s = 0; qs.forEach((q, i) => { if (Number($(`[data-pl="${i}"]`).value) === q.a) s++; });
        S.cefr = s <= 1 ? "A1" : s === 2 ? "A2" : s === 3 ? "B1" : "B2";
        saveLocal(); renderStats(); toast(`🎯 Your CEFR Level: ${S.cefr} (${s}/${qs.length})`); closeModal();
      };
    } else if (tab === "portfolio") {
      box.innerHTML = `
        <input class="m-field" id="pfT" placeholder="Title (e.g. My 60-Second Pitch)" />
        <textarea class="m-field" id="pfC" rows="3" placeholder="Paste your writing, pitch, or capstone work..."></textarea>
        <button class="btn-grad" id="pfAdd" type="button">+ Save to Portfolio</button>
        ${S.portfolio.length ? S.portfolio.map((p) => `<div class="m-item"><strong>${esc(p.title)}</strong><p style="color:#bae6fd;margin-top:4px">${esc(p.content)}</p></div>`).join("") : `<p class="m-item" style="color:#9eb1d4">No portfolio items yet.</p>`}
      `;
      $("#pfAdd").onclick = () => {
        const title = $("#pfT").value.trim(), content = $("#pfC").value.trim();
        if (!title || !content) return;
        S.portfolio.unshift({ id: Date.now(), title, content });
        saveLocal(); toast("🏆 Saved to Portfolio!"); openProHub("portfolio");
      };
    } else if (tab === "academy") {
      box.innerHTML = `<p style="color:#9eb1d4;margin-bottom:8px">Connected to Cloudflare Worker — 36 Pro Mastery Modules:</p>
        <div class="m-item">🗣️ <strong>Communication Mastery</strong> — 12 Modules • 96 Lessons • 240 Quizzes</div>
        <div class="m-item">🤝 <strong>Networking Mastery</strong> — 12 Modules • 96 Lessons • 240 Quizzes</div>
        <div class="m-item">📊 <strong>Industry Intelligence</strong> — 12 Modules • 96 Lessons • 240 Quizzes</div>
        <div class="m-item" id="acLiveStatus" style="color:#6ee7b7">Checking live server...</div>`;
      api("/api/health").then((d) => {
        $("#acLiveStatus").textContent = `🟢 Live Worker Connected (${d.modules || 36} modules ready)`;
      }).catch(() => {
        $("#acLiveStatus").textContent = "🟡 Offline preview mode — connect Worker CORS to sync live.";
      });
    } else if (tab === "plan") {
      box.innerHTML = `
        <label style="font-size:12px;color:#9eb1d4">Daily Study Goal (minutes)</label>
        <select class="m-field" id="plMins">${[5, 10, 15, 20].map((m) => `<option value="${m}" ${S.dailyGoal === m ? "selected" : ""}>${m} min / day</option>`).join("")}</select>
        <button class="btn-grad" id="plSave" type="button">Save Goal</button>
      `;
      $("#plSave").onclick = () => {
        S.dailyGoal = Number($("#plMins").value); saveLocal(); renderStats(); toast("✅ Study plan updated!"); closeModal();
      };
    }
  }

  // ---------- Wire Events ----------
  $$("[data-nav]").forEach((b) => b.onclick = () => showScreen(b.dataset.nav));
  $$("[data-pro]").forEach((b) => b.onclick = () => openProHub(b.dataset.pro));
  $$("[data-studio]").forEach((b) => b.onclick = () => { showScreen("studio"); toast(`✨ ${b.dataset.studio} mode ready!`); });
  $$("#topicFilters .chip").forEach((c) => c.onclick = () => {
    $$("#topicFilters .chip").forEach((x) => x.classList.remove("active"));
    c.classList.add("active");
    activeCat = c.dataset.cat;
    renderPath();
  });
  $$("[data-prompt]").forEach((b) => b.onclick = () => sendChat(b.dataset.prompt));
  $$(".speak-mini[data-speak]").forEach((b) => b.onclick = () => speakText(b.dataset.speak));

  $("#langBtn").onclick = () => { S.lang = S.lang === "bn" ? "en" : "bn"; $("#langLbl").textContent = S.lang.toUpperCase(); saveLocal(); toast(`Language: ${S.lang.toUpperCase()}`); };
  $("#syncBtn").onclick = async () => {
    if (typeof window.__v8SyncAll === "function") await window.__v8SyncAll(true);
  };
  $("#proBtn").onclick = () => openProHub("vocab");
  if ($("#navProBtn")) $("#navProBtn").onclick = () => openProHub("vocab");
  $("#openPlanBtn").onclick = () => openProHub("plan");
  $("#openAcademyBtn").onclick = () => openProHub("academy");
  $("#continueBtn").onclick = () => {
    const next = TOPICS.find((t) => !S.doneTopics.includes(t.id)) || TOPICS[0];
    openTopicModal(next.id);
  };
  $("#modalClose").onclick = closeModal;
  $("#modal").onclick = (e) => { if (e.target.id === "modal") closeModal(); };

  $("#sendBtn").onclick = () => sendChat($("#chatInput").value);
  $("#chatInput").onkeydown = (e) => { if (e.key === "Enter") sendChat($("#chatInput").value); };
  $("#micBtn").onclick = () => startSpeech((txt) => sendChat(txt), (on) => $("#micBtn").classList.toggle("rec", on));
  $("#coachListenBtn").onclick = () => speakText("Hello! Ready to practice English speaking with Coach Maya?");
  $("#coachSpeakBtn").onclick = () => $("#micBtn").click();

  // Studio speaking & analyzer
  $("#stStartSpeak").onclick = () => $("#studioMicBtn").scrollIntoView({ behavior: "smooth", block: "center" });
  $("#studioMicBtn").onclick = () => startSpeech(
    (txt) => { lastTranscript = txt; $("#studioCap").textContent = `“${txt}”`; },
    (on) => { $("#studioMicBtn").classList.toggle("rec", on); $("#waveform").classList.toggle("live", on); }
  );
  $("#studioListenBtn").onclick = () => speakText(lastTranscript || "Tap the microphone and speak an English sentence to practice.");
  $("#studioFeedbackBtn").onclick = async () => {
    if (!lastTranscript) { toast("Speak something first!"); return; }
    $("#studioOut").textContent = "✨ Analyzing...";
    try {
      const r = await api("/api/ai/chat", { method: "POST", body: JSON.stringify({ messages: [{ role: "user", content: `Give speaking feedback for: ${lastTranscript}` }], level: S.cefr }) });
      $("#studioOut").textContent = `${r.reply}\n${r.fix ? "✏️ " + r.fix : ""}\n${r.bn ? "💡 " + r.bn : ""}`;
    } catch (e) { $("#studioOut").textContent = "Offline preview: " + e.message; }
  };

  async function runAnalyze(task) {
    const txt = $("#anInput").value.trim();
    if (!txt) { toast("Paste a sentence first!"); return; }
    $("#anOut").textContent = "✨ Processing...";
    try {
      const r = await api("/api/ai/chat", { method: "POST", body: JSON.stringify({ messages: [{ role: "user", content: `${task}: ${txt}` }], level: S.cefr }) });
      $("#anOut").textContent = `${r.reply}\n${r.fix ? "✏️ " + r.fix : ""}\n${r.bn ? "💡 " + r.bn : ""}`;
    } catch (e) { $("#anOut").textContent = "Offline preview: " + e.message; }
  }
  $("#anFixBtn").onclick = () => runAnalyze("Fix grammar and explain clearly");
  $("#anExplainBtn").onclick = () => runAnalyze("Translate and explain in natural Bengali");
  $("#anQuizBtn").onclick = () => runAnalyze("Create 2 short quiz questions from this text");
  $("#anFile").onchange = (e) => {
    const f = e.target.files?.[0];
    if (f) { toast(`Selected: ${f.name}`); if (f.type.startsWith("text/")) f.text().then((t) => $("#anInput").value = t.slice(0, 1500)); }
  };

  // Boot
  renderStats();
  renderHomeTopics();
  renderPath();

  // ==================== GALAXY v8 FULL ENGINE ====================

  // Mobile More Drawer
  if ($("#navMoreBtn")) {
    $("#navMoreBtn").onclick = () => {
      $("#modalTitle").textContent = "🧭 All Courses & Tools";
      $("#modalBody").innerHTML = `
        <div class="more-grid">
          <button class="more-tile" data-go="academy" type="button"><span>🎓</span><div>36-Module Academy<small>288 Lessons • 720 Quizzes</small></div></button>
          <button class="more-tile" data-go="grammar" type="button"><span>✏️</span><div>Grammar Hub<small>EN/BN Rules &amp; Quizzes</small></div></button>
          <button class="more-tile" data-go="accent" type="button"><span>🗣️</span><div>Accent Lab<small>V↔B, F↔P, TH, clusters</small></div></button>
          <button class="more-tile" data-go="voice" type="button"><span>🎙️</span><div>Voice Pro<small>Whisper / Roleplay</small></div></button>
          <button class="more-tile" data-go="capstone" type="button"><span>🏆</span><div>Capstone &amp; Portfolio<small>Real Projects (KV)</small></div></button>
          <button class="more-tile" data-go="exams" type="button"><span>📝</span><div>Exams &amp; Placement<small>CEFR A1–C1 &amp; Mock</small></div></button>
          <button class="more-tile" data-go="tools" type="button"><span>🧰</span><div>Lab &amp; Toolkit<small>Translate, Vocab, Plan</small></div></button>
          <button class="more-tile" data-go="pro" type="button"><span>👑</span><div>Pro Hub<small>Quick KV Panel</small></div></button>
        </div>`;
      $("#modal").hidden = false;
      $$("[data-go]").forEach((b) => b.onclick = () => {
        closeModal();
        if (b.dataset.go === "pro") openProHub("vocab");
        else showScreen(b.dataset.go);
      });
    };
  }

  // Real KV Sync (User + Plan + Vocab + Mistakes + Portfolio)
  async function v8SyncAll(showToast = false) {
    try {
      const h = await api("/api/health");
      const kvOk = Boolean(h && h.ok);
      if ($("#acKvBadge")) {
        $("#acKvBadge").textContent = kvOk ? "● KV Connected" : "● Offline Cache";
        $("#acKvBadge").classList.toggle("off", !kvOk);
      }
      if (!kvOk) throw new Error("health check failed");
      const u = await api("/api/user/load").catch(() => null);
      if (u && u.cefr) {
        S.cefr = u.cefr;
        if (typeof u.xp === "number") S.xp = Math.max(S.xp || 0, u.xp);
        if (typeof u.streak === "number") S.streak = Math.max(S.streak || 0, u.streak);
        if (typeof u.minutes === "number") S.min = Math.max(S.min || 0, u.minutes);
        if (u.data && Array.isArray(u.data.doneTopics)) {
          S.doneTopics = [...new Set([...(S.doneTopics || []), ...u.data.doneTopics])];
        }
        saveLocal();
        renderStats();
      }
      await api("/api/user/save", {
        method: "POST",
        body: JSON.stringify({ cefr: S.cefr, minutes: S.min || 0, data: { doneTopics: S.doneTopics || [] } }),
      }).catch(() => null);
      if (showToast) toast("🟢 Synced with Cloudflare KV!");
    } catch (_) {
      if ($("#acKvBadge")) {
        $("#acKvBadge").textContent = "● Local Cache";
        $("#acKvBadge").classList.add("off");
      }
      if (showToast) toast("🟡 Saved locally (Worker offline or CORS)");
    }
  }
  window.__v8SyncAll = v8SyncAll;

  // ---------- SCREEN 5: 36-MODULE ACADEMY ----------
  let acOverview = null;
  let acCourse = "";
  async function loadAcademy(force = false) {
    if (!acOverview || force) {
      $("#acSummary").textContent = "Loading 36 modules from Cloudflare KV...";
      try {
        acOverview = await api("/api/pro/overview");
        if ($("#acKvBadge")) { $("#acKvBadge").textContent = "● KV Connected"; $("#acKvBadge").classList.remove("off"); }
      } catch (e) {
        $("#acSummary").textContent = "Could not load /api/pro/overview yet — check backend deploy & CORS.";
        $("#acModGrid").innerHTML = `<div class="feat-card"><h4>Offline / Not Connected</h4><div class="bn">ব্যাকএন্ড চালু থাকলে এখানে ৩৬টি মডিউল, ২৮৮ লেসন ও ৭২০ কুইজ সরাসরি লোড হবে।</div><button class="btn-sm pri" type="button" id="acRetryBtn">⟳ Retry</button></div>`;
        if ($("#acRetryBtn")) $("#acRetryBtn").onclick = () => loadAcademy(true);
        return;
      }
      api("/api/pro/adaptive").then((ad) => {
        if (!ad || !ad.adaptive) return;
        const txt = Object.entries(ad.adaptive).map(([c, info]) => `${c}: ${info.lessons_done} lessons done`).join(" • ");
        $("#acAdaptive").textContent = txt || "Ready to begin your adaptive path!";
      }).catch(() => {});
    }
    const courses = Object.keys(acOverview.courses || {});
    if (!acCourse || !courses.includes(acCourse)) acCourse = courses[0] || "";
    const totalMods = courses.reduce((s, c) => s + (acOverview.courses[c].modules_total || 0), 0);
    const doneMods = courses.reduce((s, c) => s + (acOverview.courses[c].modules_done || 0), 0);
    $("#acSummary").textContent = `${doneMods} / ${totalMods} Modules Completed • Pass ≥ ${acOverview.pass_percent || 70}%`;

    $("#acCourseTabs").innerHTML = courses.map((c) => {
      const info = acOverview.courses[c];
      return `<button class="chip ${c === acCourse ? "active" : ""}" data-course="${esc(c)}" type="button">${esc(info.title)} (${info.modules_done}/${info.modules_total})</button>`;
    }).join("");
    $$("[data-course]").forEach((b) => b.onclick = () => { acCourse = b.dataset.course; loadAcademy(false); });

    const mods = (acOverview.courses[acCourse] && acOverview.courses[acCourse].modules) || [];
    $("#acModGrid").innerHTML = mods.map((m) => `
      <div class="mod-card ${m.complete ? "done" : m.unlocked ? "" : "locked"}">
        <div class="mod-top">
          <div class="mod-num">${m.module}</div>
          <span class="mod-badge ${m.complete ? "ok" : m.unlocked ? "" : "lock"}">${m.complete ? "✓ Done" : m.unlocked ? "Unlocked" : "🔒 Locked"}</span>
        </div>
        <div class="mod-title">${esc(m.title)}</div>
        <div class="mod-meta">Level ${esc(m.level)} • 4 Weeks • 8 Lessons • 20 Quiz Qs</div>
        <button class="btn-sm ${m.unlocked ? "pri" : ""}" data-openmod="${m.module}" type="button" ${m.unlocked ? "" : "disabled"}>
          ${m.unlocked ? (m.complete ? "Review Module →" : "Open Module →") : "Complete previous first"}
        </button>
      </div>`).join("");
    $$("[data-openmod]").forEach((b) => b.onclick = () => openAcademyModule(acCourse, Number(b.dataset.openmod)));
  }

  async function openAcademyModule(course, modNum) {
    $("#modalTitle").textContent = `🎓 Module ${modNum} • Loading...`;
    $("#modalBody").innerHTML = `<div class="v8-out">Fetching lessons &amp; quizzes from KV...</div>`;
    $("#modal").hidden = false;
    try {
      const data = await api(`/api/pro/module?course=${encodeURIComponent(course)}&module=${modNum}`);
      $("#modalTitle").textContent = `🎓 ${data.title || "Module " + modNum}`;
      const prog = data.progress || { lessons: [], quizzes: {} };
      const weeks = data.weeks || {};
      $("#modalBody").innerHTML = Object.keys(weeks).sort((a, b) => Number(a) - Number(b)).map((wKey) => {
        const w = weeks[wKey];
        const l1 = w.lesson1 || w.lessons?.[0] || {};
        const l2 = w.lesson2 || w.lessons?.[1] || {};
        const k1 = `m${modNum}w${wKey}l1`, k2 = `m${modNum}w${wKey}l2`;
        const d1 = (prog.lessons || []).includes(k1), d2 = (prog.lessons || []).includes(k2);
        const qInfo = (prog.quizzes || {})[`m${modNum}w${wKey}`];
        const quiz = w.quiz || [];
        return `
          <div class="week-card">
            <h5>Week ${esc(wKey)} ${w.topic ? "— " + esc(w.topic) : ""} ${qInfo?.passed ? `<span class="mod-badge ok">Passed ${qInfo.best}%</span>` : ""}</h5>
            <div class="lesson-item ${d1 ? "done" : ""}">
              <div><strong>L1: ${esc(l1.title || "Lesson 1")}</strong><br><small style="color:#94a3b8">${esc(String(l1.summary || l1.body || "").slice(0, 120))}</small></div>
              <button class="btn-sm ${d1 ? "ok" : "pri"}" data-ml="${wKey}:1" type="button">${d1 ? "✓ Done" : "Complete +5 XP"}</button>
            </div>
            <div class="lesson-item ${d2 ? "done" : ""}">
              <div><strong>L2: ${esc(l2.title || "Lesson 2")}</strong><br><small style="color:#94a3b8">${esc(String(l2.summary || l2.body || "").slice(0, 120))}</small></div>
              <button class="btn-sm ${d2 ? "ok" : "pri"}" data-ml="${wKey}:2" type="button">${d2 ? "✓ Done" : "Complete +5 XP"}</button>
            </div>
            ${quiz.length ? `<div style="margin-top:8px">
              ${quiz.map((q, qi) => `<div style="margin-bottom:8px;font-size:12.5px">
                <div><b>Q${qi + 1}.</b> ${esc(q.q)}</div>
                ${(q.options || []).map((opt, oi) => `<label style="display:block;color:#cbd5e1;margin:2px 0"><input type="radio" name="mq_${wKey}_${qi}" value="${oi}" /> ${esc(opt)}</label>`).join("")}
              </div>`).join("")}
              <button class="btn-sm pri" data-mquiz="${wKey}" data-qlen="${quiz.length}" type="button">Submit Week ${esc(wKey)} Quiz</button>
              <div id="mqRes_${wKey}" style="font-size:12px;margin-top:6px;color:#6ee7b7"></div>
            </div>` : ""}
          </div>`;
      }).join("");

      $$("[data-ml]").forEach((btn) => btn.onclick = async () => {
        const [wk, ls] = btn.dataset.ml.split(":").map(Number);
        try {
          const res = await api("/api/pro/lesson", { method: "POST", body: JSON.stringify({ course, module: modNum, week: wk, lesson: ls }) });
          toast(res.xp_awarded ? `✅ Lesson done! +${res.xp_awarded} XP` : "Already completed");
          openAcademyModule(course, modNum);
        } catch (e) { toast(e.message || "Error"); }
      });

      $$("[data-mquiz]").forEach((btn) => btn.onclick = async () => {
        const wk = Number(btn.dataset.mquiz), qlen = Number(btn.dataset.qlen);
        const answers = [];
        for (let i = 0; i < qlen; i++) {
          const sel = document.querySelector(`input[name="mq_${wk}_${i}"]:checked`);
          if (!sel) { toast(`Answer Q${i + 1} first!`); return; }
          answers.push(Number(sel.value));
        }
        try {
          const res = await api("/api/pro/quiz", { method: "POST", body: JSON.stringify({ course, module: modNum, week: wk, answers }) });
          $(`#mqRes_${wk}`).textContent = res.passed
            ? `🎉 Passed! ${res.correct}/${res.total} (${res.percent}%) +${res.xp_awarded || 0} XP`
            : `Score: ${res.correct}/${res.total} (${res.percent}%). Need ≥70% — try again!`;
          if (res.passed) acOverview = null;
        } catch (e) { $(`#mqRes_${wk}`).textContent = e.message || "Complete both lessons first."; }
      });
    } catch (e) {
      $("#modalBody").innerHTML = `<div class="v8-out">${esc(e.message || "Failed to load module")}</div>`;
    }
  }
  if ($("#acRefreshBtn")) $("#acRefreshBtn").onclick = () => loadAcademy(true);

  // ---------- SCREEN 6: GRAMMAR HUB ----------
  const GRAMMAR = [
    { t: "Present Simple", bn: "সাধারণ বর্তমান কাল", rule: "S + V1 (+ s/es for he/she/it)", ex: "She works in Dhaka every day.", q: "He ___ tea every morning.", opts: ["drink", "drinks"], a: 1 },
    { t: "Present Continuous", bn: "চলমান বর্তমান কাল", rule: "S + am/is/are + V-ing", ex: "I am learning English right now.", q: "They ___ dinner now.", opts: ["are cooking", "cooks"], a: 0 },
    { t: "Past Simple", bn: "সাধারণ অতীত কাল", rule: "S + V2 (didn't + V1)", ex: "I visited Cox's Bazar last year.", q: "Yesterday I ___ a book.", opts: ["buy", "bought"], a: 1 },
    { t: "Articles (a/an/the)", bn: "আর্টিকেল ব্যবহার", rule: "an + vowel sound • a + consonant • the + specific", ex: "He is an honest engineer.", q: "I saw ___ elephant.", opts: ["a", "an"], a: 1 },
    { t: "Prepositions (in/on/at)", bn: "প্রিপোজিশন", rule: "at + exact time • on + day/date • in + month/year", ex: "The meeting is at 9 AM on Monday.", q: "See you ___ Friday.", opts: ["in", "on"], a: 1 },
    { t: "Modals (can/should/must)", bn: "মোডাল ভার্ব", rule: "Modal + base verb (V1)", ex: "You should practice speaking daily.", q: "She can ___ English well.", opts: ["speak", "speaks"], a: 0 },
  ];
  function renderGrammar() {
    $("#grammarGrid").innerHTML = GRAMMAR.map((g, idx) => `
      <div class="feat-card">
        <h4>${esc(g.t)}</h4>
        <div class="bn">${esc(g.bn)}</div>
        <div class="rule-box"><b>Rule:</b> ${esc(g.rule)}<br><b>Ex:</b> ${esc(g.ex)}</div>
        <div class="v8-row">
          <button class="btn-sm" data-gspeak="${esc(g.ex)}" type="button">🔊 Listen</button>
          <button class="btn-sm pri" data-gq="${idx}" type="button">Quick Quiz</button>
        </div>
        <div id="gOut_${idx}" style="font-size:12px;color:#cbd5e1"></div>
      </div>`).join("");
    $$("[data-gspeak]").forEach((b) => b.onclick = () => speakText(b.dataset.gspeak));
    $$("[data-gq]").forEach((b) => b.onclick = () => {
      const g = GRAMMAR[Number(b.dataset.gq)];
      const box = $(`#gOut_${b.dataset.gq}`);
      box.innerHTML = `${esc(g.q)} ` + g.opts.map((o, oi) => `<button class="pair-chip" data-ga="${b.dataset.gq}:${oi}" type="button">${esc(o)}</button>`).join(" ");
      $$(`[data-ga^="${b.dataset.gq}:"]`).forEach((ab) => ab.onclick = () => {
        const [, oi] = ab.dataset.ga.split(":").map(Number);
        box.textContent = oi === g.a ? "✅ Correct! +5 XP" : `❌ Correct answer: "${g.opts[g.a]}"`;
        if (oi === g.a) { S.xp += 5; saveLocal(); renderStats(); }
      });
    });
  }

  // ---------- SCREEN 7: ACCENT & PRONUNCIATION LAB ----------
  const ACCENTS = [
    { pair: "V ↔ B", bn: "V: নিচের ঠোঁট দাঁতে হালকা ছুঁয়ে বাতাস ছাড়ুন। B: দুই ঠোঁট বন্ধ করে বলুন।", sentence: 'I said "van", not "ban".', words: ["van", "ban", "very", "berry", "save", "safe"] },
    { pair: "F ↔ P", bn: "F: উপরের দাঁত ও নিচের ঠোঁট। P: দুই ঠোঁট দিয়ে ফাটিয়ে ছাড়ুন।", sentence: "Please pass the fresh fish.", words: ["fan", "pan", "fast", "past", "coffee", "copy"] },
    { pair: "S ↔ SH", bn: "S: শিস দিয়ে পাতলা সাউন্ড। SH: ঠোঁট গোল করে নরম 'শ'।", sentence: "She sells seashells on the seashore.", words: ["sip", "ship", "see", "she", "same", "shame"] },
    { pair: "TH (θ / ð)", bn: "জিহ্বার ডগা দুই দাঁতের মাঝে আলতো করে রেখে বলুন (ট/দ নয়)।", sentence: "I think this is the best method.", words: ["think", "thank", "three", "this", "that", "there"] },
    { pair: "W ↔ V", bn: "W: ঠোঁট গোল ('ও')। V: দাঁত ঠোঁটে ছুঁইয়ে।", sentence: "We watched the video in the village.", words: ["west", "vest", "wine", "vine", "water", "voice"] },
    { pair: "sk / sp / st", bn: "s-এর আগে 'ই/এ' যোগ করবেন না: school = স্ক্রুল/স্কুল (ইসকুল নয়)।", sentence: "I speak English at the school station.", words: ["school", "speak", "station", "small", "study", "sport"] },
  ];
  let accIdx = 0;
  function renderAccent() {
    const cur = ACCENTS[accIdx];
    $("#accPairBadge").textContent = cur.pair;
    $("#accSentence").textContent = cur.sentence;
    $("#accentGrid").innerHTML = ACCENTS.map((a) => `
      <div class="feat-card">
        <h4>${esc(a.pair)}</h4>
        <div class="bn">${esc(a.bn)}</div>
        <div class="pair-row">${a.words.map((w) => `<button class="pair-chip" data-aspeak="${esc(w)}" type="button">🔊 ${esc(w)}</button>`).join("")}</div>
      </div>`).join("");
    $$("[data-aspeak]").forEach((b) => b.onclick = () => speakText(b.dataset.aspeak));
  }
  if ($("#accListenBtn")) $("#accListenBtn").onclick = () => speakText(ACCENTS[accIdx].sentence);
  if ($("#accNextBtn")) $("#accNextBtn").onclick = () => { accIdx = (accIdx + 1) % ACCENTS.length; renderAccent(); $("#accOut").textContent = ""; };
  if ($("#accRecBtn")) $("#accRecBtn").onclick = () => startSpeech((txt) => {
    $("#accOut").textContent = `You said: "${txt}"\nTarget: ${ACCENTS[accIdx].sentence}`;
  }, (on) => $("#accRecBtn").textContent = on ? "● Listening..." : "🎙️ Check My Voice");

  // ---------- SCREEN 8: VOICE PRO (Whisper + Fallback) ----------
  let vpHistory = [];
  async function recordAudioWhisper(onText, onState) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return startSpeech(onText, onState);
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      const chunks = [];
      onState(true);
      mr.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        onState(false);
        const blob = new Blob(chunks, { type: "audio/webm" });
        const fd = new FormData();
        fd.append("file", blob, "speech.webm");
        try {
          const r = await fetch(API + "/api/ai/transcribe", {
            method: "POST",
            headers: sessionToken ? { Authorization: "Bearer " + sessionToken } : {},
            body: fd,
          });
          if (!r.ok) throw new Error("Whisper fallback");
          const out = await r.json();
          if (out.text) onText(out.text);
          else toast("No speech detected.");
        } catch (_) {
          toast("Whisper unavailable — using browser mic");
          startSpeech(onText, onState);
        }
      };
      mr.start();
      toast("🎙️ Recording 6s... speak clearly!");
      setTimeout(() => { if (mr.state === "recording") mr.stop(); }, 6000);
    } catch (_) {
      startSpeech(onText, onState);
    }
  }
  if ($("#vpMicBtn")) $("#vpMicBtn").onclick = () => recordAudioWhisper(
    (txt) => { $("#vpText").value = txt; toast("Transcribed!"); },
    (on) => $("#vpMicBtn").textContent = on ? "● Recording..." : "🎙️ Record (Whisper / Mic)"
  );
  if ($("#vpSendBtn")) $("#vpSendBtn").onclick = async () => {
    const text = $("#vpText").value.trim();
    if (!text) return toast("Type or speak first!");
    $("#vpChatOut").textContent = "Thinking...";
    try {
      const r = await api("/api/pro/voice/turn", {
        method: "POST",
        body: JSON.stringify({ course: $("#vpCourse").value, text, history: vpHistory }),
      });
      vpHistory.push({ role: "user", content: text }, { role: "assistant", content: r.reply });
      $("#vpChatOut").textContent = `Maya (${$("#vpCourse").value}):\n${r.reply}`;
      speakText(r.reply);
    } catch (e) { $("#vpChatOut").textContent = "Error: " + e.message; }
  };
  if ($("#vpAssessBtn")) $("#vpAssessBtn").onclick = async () => {
    const transcript = vpHistory.map((m) => `${m.role}: ${m.content}`).join("\n") || $("#vpText").value.trim();
    if (!transcript) return toast("Have a conversation first!");
    $("#vpHistOut").textContent = "Grading session...";
    try {
      const r = await api("/api/pro/voice/assess", {
        method: "POST",
        body: JSON.stringify({ course: $("#vpCourse").value, scenario: $("#vpScenario").value, level: $("#vpLevel").value, transcript }),
      });
      $("#vpHistOut").textContent = r.feedback || "Assessed!";
    } catch (e) { $("#vpHistOut").textContent = "Error: " + e.message; }
  };

  // ---------- SCREEN 9: CAPSTONE & PORTFOLIO ----------
  async function loadCapstoneAndPortfolio() {
    try {
      const cp = await api("/api/capstone");
      const projs = cp.projects || [];
      $("#cpList").innerHTML = projs.length ? projs.map((p) => `<div class="lesson-item"><div><strong>${esc(p.company)}</strong><br><small style="color:#94a3b8">${esc(p.industry || "General")}</small></div><span class="mod-badge ok">Active</span></div>`).join("") : `<small style="color:#94a3b8">No capstone projects yet.</small>`;
    } catch (_) { $("#cpList").innerHTML = `<small style="color:#94a3b8">Connect Worker to load KV capstone projects.</small>`; }
    try {
      const pf = await api("/api/portfolio");
      const items = pf.items || [];
      $("#pfList").innerHTML = items.length ? items.map((it) => `<div class="lesson-item"><div><strong>${esc(it.title)}</strong><br><small style="color:#94a3b8">${esc(String(it.content).slice(0, 70))}...</small></div><button class="btn-sm" data-delpf="${it.id}" type="button">✕</button></div>`).join("") : `<small style="color:#94a3b8">No portfolio items yet.</small>`;
      $$("[data-delpf]").forEach((b) => b.onclick = async () => {
        await api("/api/portfolio/delete", { method: "POST", body: JSON.stringify({ id: Number(b.dataset.delpf) }) });
        loadCapstoneAndPortfolio();
      });
    } catch (_) { $("#pfList").innerHTML = `<small style="color:#94a3b8">Connect Worker to sync portfolio.</small>`; }
  }
  if ($("#cpCreateBtn")) $("#cpCreateBtn").onclick = async () => {
    const company = $("#cpCompany").value.trim(), industry = $("#cpIndustry").value.trim();
    if (!company) return toast("Enter company/project name!");
    try {
      await api("/api/capstone/project", { method: "POST", body: JSON.stringify({ company, industry }) });
      $("#cpCompany").value = ""; $("#cpIndustry").value = "";
      toast("🏆 Capstone project created in KV!");
      loadCapstoneAndPortfolio();
    } catch (e) { toast(e.message || "Error"); }
  };
  if ($("#pfSaveBtn")) $("#pfSaveBtn").onclick = async () => {
    const title = $("#pfTitle").value.trim(), content = $("#pfContent").value.trim();
    if (!title || !content) return toast("Enter title and content!");
    try {
      await api("/api/portfolio", { method: "POST", body: JSON.stringify({ title, content, kind: "writing" }) });
      $("#pfTitle").value = ""; $("#pfContent").value = "";
      toast("📂 Saved to KV Portfolio!");
      loadCapstoneAndPortfolio();
    } catch (e) { toast(e.message || "Error"); }
  };

  // ---------- SCREEN 10: EXAMS & PLACEMENT ----------
  if ($("#exLoadPlaceBtn")) $("#exLoadPlaceBtn").onclick = async () => {
    try {
      const d = await api("/api/placement");
      const qs = d.questions || [];
      $("#exPlaceBox").innerHTML = qs.map((q, i) => `<div style="margin-bottom:10px;font-size:13px"><b>Q${i + 1}.</b> ${esc(q.q)}<br>${(q.options || []).map((o, oi) => `<label style="display:block;color:#cbd5e1;margin:3px 0"><input type="radio" name="pl_${i}" value="${oi}"/> ${esc(o)}</label>`).join("")}</div>`).join("") + `<button class="btn-grad" id="exSubmitPlaceBtn" type="button">Submit Placement Test</button><div id="exPlaceRes" class="v8-out" style="display:none"></div>`;
      $("#exSubmitPlaceBtn").onclick = async () => {
        const answers = [];
        for (let i = 0; i < qs.length; i++) {
          const sel = document.querySelector(`input[name="pl_${i}"]:checked`);
          if (!sel) return toast(`Answer Q${i + 1}!`);
          answers.push(Number(sel.value));
        }
        const res = await api("/api/placement/submit", { method: "POST", body: JSON.stringify({ answers }) });
        S.cefr = res.cefr; saveLocal(); renderStats();
        $("#exPlaceRes").style.display = "block";
        $("#exPlaceRes").textContent = `🎉 Your Level: ${res.cefr} (${res.score}/${res.total} correct) — saved to KV!`;
      };
    } catch (e) { toast(e.message || "Could not load placement test"); }
  };
  if ($("#exMockBtn")) $("#exMockBtn").onclick = async () => {
    const txt = $("#exMockInput").value.trim();
    if (!txt) return toast("Write your answer first!");
    $("#exMockOut").style.display = "block";
    $("#exMockOut").textContent = "Grading...";
    try {
      const r = await api("/api/ai/chat", { method: "POST", body: JSON.stringify({ messages: [{ role: "user", content: `Grade this IELTS/career English answer out of 9, fix grammar, and explain in Bengali: ${txt}` }], level: S.cefr }) });
      $("#exMockOut").textContent = `${r.reply}\n${r.fix ? "✏️ " + r.fix : ""}\n${r.bn ? "💡 " + r.bn : ""}`;
    } catch (e) { $("#exMockOut").textContent = e.message; }
  };

  // ---------- SCREEN 11: TOOLS, VOCAB, MISTAKES, PLAN & LEADERBOARD ----------
  let activeTool = "translate";
  async function renderTools(tab = activeTool) {
    activeTool = tab;
    $$("#toolsTabs .chip").forEach((c) => c.classList.toggle("active", c.dataset.tool === tab));
    const box = $("#toolsBody");
    if (tab === "translate" || tab === "correct" || tab === "writer") {
      const lbl = tab === "translate" ? "🌐 Instant EN ↔ BN Translator" : tab === "correct" ? "✅ Grammar & Sentence Corrector" : "✉️ Professional Email / CV Writer";
      const ph = tab === "translate" ? "Type English or বাংলা to translate..." : tab === "correct" ? "Paste a sentence to fix & explain..." : "Describe the email or CV summary you need...";
      box.innerHTML = `<h4 style="margin:0 0 8px">${lbl}</h4><textarea id="tIn" class="v8-textarea" placeholder="${ph}"></textarea><button class="btn-grad" id="tGoBtn" style="margin-top:10px" type="button">✨ Run AI</button><div id="tOut" class="v8-out" style="display:none"></div>`;
      $("#tGoBtn").onclick = async () => {
        const txt = $("#tIn").value.trim();
        if (!txt) return toast("Enter text first!");
        $("#tOut").style.display = "block"; $("#tOut").textContent = "✨ Working...";
        const prompt = tab === "translate" ? `Translate naturally between English and Bengali and add pronunciation tip: ${txt}` : tab === "correct" ? `Correct grammar, give natural version, and explain in Bengali: ${txt}` : `Write a polished professional English email/CV draft based on: ${txt}`;
        try {
          const r = await api("/api/ai/chat", { method: "POST", body: JSON.stringify({ messages: [{ role: "user", content: prompt }], level: S.cefr }) });
          $("#tOut").textContent = `${r.reply}\n${r.fix ? "✏️ " + r.fix : ""}\n${r.bn ? "💡 " + r.bn : ""}`;
        } catch (e) { $("#tOut").textContent = e.message; }
      };
    } else if (tab === "vocab") {
      box.innerHTML = `<h4 style="margin:0 0 8px">📚 Spaced-Repetition Vocab (KV)</h4><div class="v8-row"><input id="vbW" class="v8-input" style="flex:1" placeholder="Word (e.g., Resilient)"/><input id="vbB" class="v8-input" style="flex:1" placeholder="বাংলা অর্থ"/><button class="btn-grad" id="vbAdd" type="button">+ Add</button></div><div id="vbList" style="margin-top:10px">Loading...</div>`;
      const load = async () => {
        try {
          const d = await api("/api/vocab");
          const items = d.items || [];
          $("#vbList").innerHTML = items.length ? items.map((w) => `<div class="lesson-item"><div><strong>${esc(w.word)}</strong> — <small>${esc(w.bn || w.meaning)}</small></div><div style="display:flex;gap:4px"><button class="btn-sm" data-vr="${w.id}:good" type="button">Good</button><button class="btn-sm ok" data-vr="${w.id}:easy" type="button">Easy</button></div></div>`).join("") : `<small style="color:#94a3b8">No saved words yet.</small>`;
          $$("[data-vr]").forEach((b) => b.onclick = async () => {
            const [id, q] = b.dataset.vr.split(":");
            await api("/api/vocab/review", { method: "POST", body: JSON.stringify({ id: Number(id), quality: q }) });
            toast("SRS interval updated!"); load();
          });
        } catch (_) { $("#vbList").innerHTML = `<small style="color:#94a3b8">Connect Worker to sync KV vocab.</small>`; }
      };
      $("#vbAdd").onclick = async () => {
        const word = $("#vbW").value.trim(), bn = $("#vbB").value.trim();
        if (!word) return toast("Enter word!");
        await api("/api/vocab", { method: "POST", body: JSON.stringify({ word, bn }) });
        toast("Saved to KV!"); load();
      };
      load();
    } else if (tab === "mistakes") {
      box.innerHTML = `<h4 style="margin:0 0 8px">📝 Mistake Notebook (KV)</h4><input id="mkO" class="v8-input" placeholder="Wrong sentence"/><input id="mkC" class="v8-input" style="margin-top:6px" placeholder="Corrected sentence"/><button class="btn-grad" id="mkAdd" style="margin-top:8px" type="button">+ Save Mistake</button><div id="mkList" style="margin-top:10px">Loading...</div>`;
      const load = async () => {
        try {
          const d = await api("/api/mistakes");
          const items = d.items || [];
          $("#mkList").innerHTML = items.length ? items.map((m) => `<div class="lesson-item ${m.status === "improved" ? "done" : ""}"><div><small style="color:#fca5a5">${esc(m.original)}</small><br><strong style="color:#6ee7b7">${esc(m.corrected)}</strong></div><button class="btn-sm ok" data-mr="${m.id}" type="button">${m.status === "improved" ? "✓" : "Resolve"}</button></div>`).join("") : `<small style="color:#94a3b8">No mistakes logged yet.</small>`;
          $$("[data-mr]").forEach((b) => b.onclick = async () => {
            await api("/api/mistakes/resolve", { method: "POST", body: JSON.stringify({ id: Number(b.dataset.mr) }) });
            load();
          });
        } catch (_) { $("#mkList").innerHTML = `<small style="color:#94a3b8">Connect Worker to sync mistakes.</small>`; }
      };
      $("#mkAdd").onclick = async () => {
        const original = $("#mkO").value.trim(), corrected = $("#mkC").value.trim();
        if (!original) return toast("Enter sentence!");
        await api("/api/mistakes", { method: "POST", body: JSON.stringify({ original, corrected }) });
        load();
      };
      load();
    } else if (tab === "plan") {
      box.innerHTML = `<h4 style="margin:0 0 8px">🎯 Daily Study Plan (KV)</h4><select id="plMin" class="v8-select"><option value="5">5 min / day</option><option value="10">10 min / day</option><option value="15" selected>15 min / day</option><option value="20">20 min / day</option></select><input id="plGoal" class="v8-input" style="margin-top:8px" placeholder="Main goal (e.g., Fluent Job Interviews)"/><button class="btn-grad" id="plSave" style="margin-top:8px" type="button">Save Plan</button><div id="plOut" class="file-chip"></div>`;
      api("/api/plan").then((d) => {
        if (d.plan) { $("#plMin").value = d.plan.daily_minutes; $("#plGoal").value = d.plan.goal; }
      }).catch(() => {});
      $("#plSave").onclick = async () => {
        await api("/api/plan", { method: "POST", body: JSON.stringify({ daily_minutes: Number($("#plMin").value), goal: $("#plGoal").value.trim() }) });
        $("#plOut").textContent = "✓ Saved to Cloudflare KV!";
      };
    } else if (tab === "leader") {
      box.innerHTML = `<h4 style="margin:0 0 8px">🏅 Global Leaderboard</h4><div class="lb-list" id="lbList">Loading...</div>`;
      try {
        const d = await api("/api/leaderboard");
        const rows = d.leaders || d.items || [];
        $("#lbList").innerHTML = rows.length ? rows.map((u, i) => `<div class="lb-row"><div class="lb-rank ${i < 3 ? "top" + (i + 1) : ""}">${i + 1}</div><div class="lb-info"><strong>${esc(u.name || "Learner")}</strong><small>CEFR ${esc(u.cefr || "A1")} • 🔥 ${u.streak || 0} streak</small></div><div class="lb-xp">⚡ ${u.xp || 0} XP</div></div>`).join("") : `<small style="color:#94a3b8">No leaderboard entries yet — earn XP to claim #1!</small>`;
      } catch (_) { $("#lbList").innerHTML = `<small style="color:#94a3b8">Connect Worker to load leaderboard.</small>`; }
    }
  }
  $$("#toolsTabs .chip").forEach((c) => c.onclick = () => renderTools(c.dataset.tool));

  // Lazy-load heavy screens on navigation
  window.__v8OnScreen = (id) => {
    if (id === "academy") loadAcademy(false);
    else if (id === "grammar") renderGrammar();
    else if (id === "accent") renderAccent();
    else if (id === "capstone") loadCapstoneAndPortfolio();
    else if (id === "tools") renderTools(activeTool);
  };

  // Auto KV sync silently on boot
  setTimeout(() => v8SyncAll(false), 600);


  // --- FINAL: Real Photo OCR (/api/ai/vision) in Practice Studio ---
  let selectedImageDataUrl = "";
  const origAnFile = $("#anFile");
  if (origAnFile) {
    origAnFile.onchange = (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      if (f.type.startsWith("image/")) {
        const reader = new FileReader();
        reader.onload = () => {
          selectedImageDataUrl = String(reader.result || "");
          $("#anOut").textContent = `📸 Photo ready: ${f.name}. Tap Fix, বাংলা, or Quiz to run AI Vision OCR!`;
          toast("📸 Photo loaded for AI Vision OCR!");
        };
        reader.readAsDataURL(f);
      } else if (f.type.startsWith("text/")) {
        selectedImageDataUrl = "";
        f.text().then((t) => { $("#anInput").value = t.slice(0, 1500); toast(`Loaded: ${f.name}`); });
      } else {
        selectedImageDataUrl = "";
        toast(`Selected: ${f.name} (paste text for PDF)`);
      }
    };
  }
  const origRunAnalyze = async (task) => {
    const txt = $("#anInput").value.trim();
    if (selectedImageDataUrl) {
      $("#anOut").textContent = "📸 Running AI Vision OCR...";
      try {
        const vr = await api("/api/ai/vision", {
          method: "POST",
          body: JSON.stringify({ image: selectedImageDataUrl, prompt: `${task}. ${txt ? "Extra note: " + txt : "Extract all visible text and explain clearly in Bengali."}` }),
        });
        $("#anOut").textContent = vr.reply || vr.result || "Done!";
      } catch (e) {
        $("#anOut").textContent = "Vision API error: " + (e.message || "Check GROQ_API_KEY & v5/FINAL backend");
      }
      return;
    }
    if (!txt) { toast("Paste text or choose a photo first!"); return; }
    $("#anOut").textContent = "✨ Processing...";
    try {
      const r = await api("/api/ai/chat", { method: "POST", body: JSON.stringify({ messages: [{ role: "user", content: `${task}: ${txt}` }], level: S.cefr }) });
      $("#anOut").textContent = `${r.reply}\n${r.fix ? "✏️ " + r.fix : ""}\n${r.bn ? "💡 " + r.bn : ""}`;
    } catch (e) { $("#anOut").textContent = "Offline preview: " + e.message; }
  };
  if ($("#anFixBtn")) $("#anFixBtn").onclick = () => origRunAnalyze("Extract text, fix grammar, and explain clearly");
  if ($("#anExplainBtn")) $("#anExplainBtn").onclick = () => origRunAnalyze("Extract text, translate, and explain in natural Bengali");
  if ($("#anQuizBtn")) $("#anQuizBtn").onclick = () => origRunAnalyze("Extract text and create 2 short quiz questions with answers");

})();
