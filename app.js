// =========================================
// AIR AI v8.1 - FINAL app.js
// Stage 1: DB -> Internet -> Store (Silent)
// No Personal Info, No Project Data Leak
// =========================================
console.log("AIR AI v8.1 LOADED");

const chatMessages = document.getElementById("chatMessages");
const chatInput = document.getElementById("chatInput");
const sendBtn = document.getElementById("sendBtn");

// ===== MARKDOWN RENDERER =====
function renderMarkdown(text) {
  try {
    let html = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    html = html.replace(/```(\w*)\n([\s\S]*?)```/g, (m, lang, code) => {
      const id = "c" + Math.random().toString(36).slice(2, 8);
      return `<pre><button class="copy-btn" onclick="navigator.clipboard.writeText(document.getElementById('${id}').innerText);this.innerText='Copied!'">Copy</button><code id="${id}">${code.trim()}</code></pre>`;
    });
    html = html.replace(/^### (.*$)/gim, "<h3>$1</h3>").replace(/^## (.*$)/gim, "<h2>$1</h2>").replace(/^# (.*$)/gim, "<h1>$1</h1>");
    html = html.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>").replace(/`([^`]+)`/g, "<code>$1</code>");
    html = html.replace(/((?:\|.*\|\n)+)/g, (block) => {
      const rows = block.trim().split("\n").filter(r => !r.includes("---"));
      let out = "<table>";
      rows.forEach((row, i) => {
        const cells = row.split("|").filter(c => c.trim());
        out += i === 0 ? "<tr>" + cells.map(c => `<th>${c.trim()}</th>`).join("") + "</tr>" : "<tr>" + cells.map(c => `<td>${c.trim()}</td>`).join("") + "</tr>";
      });
      return out + "</table>";
    });
    html = html.replace(/^[•\-] (.*$)/gim, "<li>$1</li>");
    html = html.replace(/(<li>.*<\/li>)/s, "<ul>$1</ul>");
    return html.replace(/\n/g, "<br>");
  } catch { return text; }
}

function addMsg(text, who) {
  const div = document.createElement("div");
  div.className = "msg " + who;
  if (who === "ai") div.innerHTML = renderMarkdown(text);
  else div.textContent = text;
  chatMessages.appendChild(div);
  chatMessages.scrollTop = chatMessages.scrollHeight;
  return div;
}

// ===== DB SYSTEM - STAGE 1 =====
// AIR_DB = knowledge/ folder (you make it)
// LEARNED_DB = General knowledge learned from Internet (browser only, no personal info)
let AIR_DB = [];
let LEARNED_DB = [];
try { LEARNED_DB = JSON.parse(localStorage.getItem("air_learned_db") || "[]"); } catch { LEARNED_DB = []; }
let KNOWLEDGE_FOUND = false;

function saveLearnedDB() {
  try { localStorage.setItem("air_learned_db", JSON.stringify(LEARNED_DB)); } catch {}
  console.log("Saved Learned DB:", LEARNED_DB.length);
}

async function loadKnowledge() {
  try {
    console.log("Checking knowledge/ folder...");
    const res = await fetch("knowledge/index.json");
    if (!res.ok) throw new Error("No folder " + res.status);
    const idx = await res.json();
    console.log("knowledge/ FOUND:", idx);
    for (const f of idx) {
      try {
        const d = await (await fetch("knowledge/" + f)).json();
        AIR_DB = AIR_DB.concat(d);
        console.log("Loaded:", f, d.length);
      } catch {}
    }
    KNOWLEDGE_FOUND = true;
    console.log("Total Local DB:", AIR_DB.length);
  } catch (e) {
    KNOWLEDGE_FOUND = false;
    console.log("No knowledge/ folder - Internet + Learned DB mode:", e.message);
  }
  const el = document.getElementById("nnDbSize");
  if (el) el.textContent = "Ready";
  const src = document.getElementById("nnSource");
  if (src) src.textContent = "Ready";
  console.log("Total DB:", AIR_DB.length + LEARNED_DB.length);
}
loadKnowledge();

// ===== NEURAL UI =====
function setLayer(n, mode, txt) {
  const el = document.getElementById("layer" + n);
  if (!el) return;
  if (mode === "active") { document.querySelectorAll(".nn-layer").forEach(l => l.classList.remove("active")); el.classList.add("active"); }
  if (mode === "done") { el.classList.remove("active"); el.classList.add("done"); }
  const s = document.getElementById("score" + n); if (s && txt) s.textContent = txt;
  const st = document.getElementById("nnStatus"); if (st) { st.textContent = mode === "active" ? "THINKING - LAYER " + n : st.textContent; st.className = "nn-status " + (mode === "active" ? "active" : "done"); }
}
function updateNN(o) {
  const set = (id, v) => { const e = document.getElementById(id); if (e && v !== undefined) e.textContent = v; };
  if (o.query) set("nnQuery", o.query);
  if (o.tokens) set("nnTokens", o.tokens);
  if (o.intent) set("nnIntent", o.intent);
  if (o.lang) set("nnLang", o.lang);
  if (o.best) set("nnBest", o.best);
  if (o.finalScore !== undefined) { set("nnFinal", o.finalScore); const b = document.getElementById("nnBarFill"); if (b) b.style.width = Math.min(o.finalScore, 100) + "%"; }
  if (o.source) set("nnSource", o.source);
}
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
function lev(a,b){ const m=Array.from({length:b.length+1},(_,i)=>[i]); for(let j=0;j<=a.length;j++)m[0][j]=j; for(let i=1;i<=b.length;i++)for(let j=1;j<=a.length;j++)m[i][j]=Math.min(m[i-1][j]+1,m[i][j-1]+1,m[i-1][j-1]+(b[i-1]===a[j-1]?0:1)); return m[b.length][a.length]; }
function sim(a,b){ return 1 - lev(a.toLowerCase(),b.toLowerCase())/Math.max(a.length,b.length); }

// ===== PRIVACY - NO PERSONAL INFO STORAGE =====
// AIR AI NEVER saves name, age, location, phone, school, personal chats.
// It ONLY saves GENERAL knowledge from Wikipedia (like Elon Musk, Black Hole).
function handlePersonalQuestion(rawQ) {
  const lower = rawQ.toLowerCase().trim();
  if (lower.includes("who are you") || lower.includes("are you human") || lower.includes("are you robot") || lower.includes("are u human")) {
    return `## 🤖 I am AIR AI\n\nI am **not human**. I am **AIR AI**, an AI program made by **AIRS Official**.\n\nI don't save your personal info.`;
  }
  if (lower.startsWith("i am ") || lower.startsWith("my name is ") || lower.startsWith("i'm ") || lower.startsWith("im ")) {
    return `## 👋 Hello!\n\nNice to meet you! 😊\n\nI don't save personal info like name, so I won't remember it — for your privacy.\n\nAsk me anything general — try \`make python game\` or \`who is Elon Musk\``;
  }
  if (lower.includes("who am i") || lower === "my name" || lower.includes("mera naam kya")) {
    return `## 🔒 Privacy\n\nI don't store your name or personal info.\n\nI only remember general knowledge, not who you are.`;
  }
  return null;
}

// ===== INTERNET =====
async function searchInternet(query) {
  const clean = query.replace(/^(who is|what is|where is|tell me about|how to|make)\s+/i,"").trim();
  try {
    const r = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(clean)}`);
    if (r.ok) {
      const d = await r.json();
      if (d.extract) return { title: d.title, answer: `## 📚 ${d.title}\n\n${d.extract.split(". ").slice(0,4).join(". ")}.`, raw: d.extract };
    }
  } catch {}
  try {
    const r2 = await fetch(`https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1`);
    const ddg = await r2.json();
    if (ddg.AbstractText) return { title: query, answer: `## 📚 ${query}\n\n${ddg.AbstractText}`, raw: ddg.AbstractText };
  } catch {}
  return null;
}

// ===== MAIN BRAIN - STAGE 1: DB -> INTERNET -> STORE (Silent) =====
async function getAIRReply(rawQ) {
  // 1. Privacy check - No storage
  const personal = handlePersonalQuestion(rawQ);
  if (personal) return personal;

  // 2. Greeting - ONLY if whole message is greeting (Fixes "I am Ishant" bug)
  const qClean = rawQ.toLowerCase().trim().replace(/[?!.,]/g, "");
  if (["hi","hello","hey","namaste","yo","hii"].includes(qClean)) {
    return `## 👋 Hello!\n\nI am **AIR AI**. Ask me anything:\n\n- \`make python game\`\n- \`capital of India\`\n- \`who is Elon Musk\``;
  }

  // 3. Math - Auto
  const math = rawQ.toLowerCase().replace(/what is|calculate|solve/g,"").trim();
  try { if (/^[0-9+\-*/(). ]+$/.test(math) && math.length > 2) return `## 🧮 Math Answer\n\n**${math} = ${eval(math)}**`; } catch {}

  // 4. Normalize
  let q2 = rawQ.toLowerCase().trim().replace(/[?!.,]/g,"").replace(/\s+/g," ");
  const TYPO = { pythn:"python", pyton:"python", pythoon:"python", gam:"game", gme:"game", javascipt:"javascript", captal:"capital", bharat:"india", banao:"make" };
  let tmp = " " + q2 + " ";
  for (const k in TYPO) tmp = tmp.split(" "+k+" ").join(" "+TYPO[k]+" ");
  q2 = tmp.trim();
  const STOP = ["the","is","a","an","what","how","tell","me","about","please","are","you","u","or","if","say"];
  const tokens = q2.split(" ").filter(w => w.length > 1 && !STOP.includes(w));

  // Neural UI
  document.querySelectorAll(".nn-layer").forEach(l => l.classList.remove("active","done"));
  updateNN({ query: rawQ, source: "Ready" });
  setLayer(1, "active"); await sleep(80); setLayer(1, "done", "✓");
  setLayer(2, "active"); await sleep(80); setLayer(2, "done", "✓");
  setLayer(3, "active"); await sleep(80); updateNN({ tokens: tokens.join(", ") }); setLayer(3, "done", tokens.length + " tokens");
  setLayer(4, "active"); await sleep(80);
  let intent = "GENERAL";
  if (/(make|create|build|code|program|game)/.test(q2)) intent = "MAKE";
  else if (/(what|define|explain|about|meaning)/.test(q2)) intent = "EXPLAIN";
  else if (/(who)/.test(q2)) intent = "WHO";
  else if (/(where|capital|located)/.test(q2)) intent = "WHERE";
  else if (/(how|steps)/.test(q2)) intent = "HOW";
  else if (/(compare|vs|difference)/.test(q2)) intent = "COMPARE";
  else if (/(quiz|test)/.test(q2)) intent = "QUIZ";
  else if (/(teach|learn|lesson)/.test(q2)) intent = "LEARN";
  let lang = q2.includes("python") ? "python" : q2.includes("javascript") ? "javascript" : q2.includes("air") ? "air" : "air";
  updateNN({ intent, lang }); setLayer(4, "done", intent + " / " + lang);

  // ===== STAGE 1: SEARCH IN DB (knowledge/ + Learned) =====
  console.log("STAGE 1: Searching DB - knowledge:", AIR_DB.length, "Learned:", LEARNED_DB.length);
  const FULL_DB = [...AIR_DB, ...LEARNED_DB];
  for (let s=5;s<=9;s++){ setLayer(s, "active", "Checking..."); await sleep(70); setLayer(s, "done", "✓"); }

  let best = null, bestScore = 0;
  for (const item of FULL_DB) {
    let score = 0;
    for (const key of item.k) {
      const kl = key.toLowerCase();
      if (q2 === kl) score += 100;
      // Whole-word match for tokens (Fixes "hi" in "human" bug)
      const kWords = (" " + kl + " ").split(" ");
      for (const tok of tokens) {
        if (kWords.includes(tok)) score += 20;
        else if (kl.includes(tok) && tok.length > 3) score += 8;
      }
      if (tokens.length > 0 && tokens.every(t => kl.includes(t))) score += 30;
      const f = sim(q2, kl);
      if (f > 0.7) score += Math.floor(f * 60);
      if (intent === "MAKE" && kl.includes(lang)) score += 25;
      if (lang === "python" && kl.includes("air") && !kl.includes("python")) score -= 30;
      if (lang === "air" && kl.includes("python") && intent === "MAKE" && !q2.includes("python")) score -= 10;
    }
    if (score > bestScore) { bestScore = score; best = item; }
  }

  if (best && bestScore >= 60) {
    console.log("STAGE 1 FOUND:", best.k[0], "Score:", bestScore);
    updateNN({ best: best.k[0], finalScore: bestScore, source: "Ready" });
    setLayer(10, "done", "✓");
    const st = document.getElementById("nnStatus"); if (st) { st.textContent = "DONE"; st.className = "nn-status done"; }
    // CLEAN ANSWER ONLY - No source, no score, no folder name leak
    return best.a;
  }

  console.log("STAGE 1 NOT FOUND, going to Internet...");

  // ===== STAGE 2: INTERNET =====
  setLayer(10, "active", "Internet..."); await sleep(150);
  const web = await searchInternet(rawQ);
  if (web) {
    console.log("STAGE 2 FOUND on Internet:", web.title);
    setLayer(10, "done", "✓");
    updateNN({ best: web.title, finalScore: 90, source: "Ready" });
    const st = document.getElementById("nnStatus"); if (st) { st.textContent = "DONE"; st.className = "nn-status done"; }

    // ===== STAGE 3: STORE IN DB - SILENT, PRIVACY FILTER =====
    // NEVER store personal info. Only general knowledge.
    const personalWords = ["i am", "my name", "i live", "my age", "my phone", "my address", "my school", "my password", "i love you", "i like"];
    const isPersonal = personalWords.some(w => rawQ.toLowerCase().includes(w));
    if (!isPersonal) {
      const already = LEARNED_DB.some(item => item.k.includes(q2));
      if (!already) {
        const newEntry = { k: [q2, web.title.toLowerCase()], a: web.answer, learnedAt: new Date().toISOString().split("T")[0] };
        LEARNED_DB.push(newEntry);
        saveLearnedDB();
        console.log("Stored general knowledge silently");
      }
    } else {
      console.log("Personal question - NOT stored for privacy");
    }

    // CLEAN ANSWER ONLY - No "Saved to DB" leak
    return web.answer;
  }

  // ===== NOT FOUND =====
  setLayer(10, "done", "Not found");
  return `## 🤔 Sorry, I don't know that yet.\n\nTry:\n- \`make python game\`\n- \`capital of India\`\n- \`who is Elon Musk\``;
}

// ===== BUTTONS - GUARANTEED =====
async function sendMessage() {
  const text = chatInput.value.trim();
  if (!text) return;
  addMsg(text, "user");
  chatInput.value = "";
  const typing = addMsg("🧠 Thinking...", "ai");
  typing.classList.add("typing");
  try {
    const reply = await getAIRReply(text);
    typing.remove();
    addMsg(reply, "ai");
  } catch (e) {
    typing.remove();
    addMsg("## ❌ Error\n\nPlease try again.", "ai");
    console.error(e);
  }
}

if (sendBtn) sendBtn.addEventListener("click", sendMessage);
if (chatInput) chatInput.addEventListener("keydown", (e) => { if (e.key === "Enter") sendMessage(); });
document.querySelectorAll(".quick-btn").forEach(btn => {
  btn.addEventListener("click", () => { chatInput.value = btn.dataset.q; sendMessage(); });
});

console.log("✅ READY - Stage 1 DB -> Internet -> Store (Silent)");
