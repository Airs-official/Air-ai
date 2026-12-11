/* =========================================
   AIR AI v8 - FULL - Dense 10-Step + Neural UI
   Local knowledge/*.json + Internet Wikipedia
   ========================================= */
const chatMessages = document.getElementById("chatMessages");
const chatInput = document.getElementById("chatInput");
const sendBtn = document.getElementById("sendBtn");

// ===== MARKDOWN =====
function renderMarkdown(text) {
  let html = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  html = html.replace(/```(\w*)\n([\s\S]*?)```/g, (m, lang, code) => {
    const id = "c" + Math.random().toString(36).slice(2, 8);
    return `<pre><button class="copy-btn" onclick="navigator.clipboard.writeText(document.getElementById('${id}').innerText);this.innerText='Copied!'">📋 Copy</button><code id="${id}">${code.trim()}</code></pre>`;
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

// ===== NEURAL UI =====
function setLayerActive(n, t="...") {
  document.querySelectorAll(".nn-layer").forEach(l => l.classList.remove("active"));
  const el = document.getElementById("layer" + n);
  if (el) el.classList.add("active");
  const s = document.getElementById("score" + n); if (s) s.textContent = t;
  const st = document.getElementById("nnStatus"); if (st) { st.textContent = "THINKING - LAYER " + n; st.className = "nn-status active"; }
}
function setLayerDone(n, t) {
  const el = document.getElementById("layer" + n);
  if (el) { el.classList.remove("active"); el.classList.add("done"); }
  const s = document.getElementById("score" + n); if (s) s.textContent = t;
}
function updateNN(o) {
  if (o.query) document.getElementById("nnQuery").textContent = o.query;
  if (o.tokens) document.getElementById("nnTokens").textContent = o.tokens;
  if (o.intent) document.getElementById("nnIntent").textContent = o.intent;
  if (o.lang) document.getElementById("nnLang").textContent = o.lang;
  if (o.best) document.getElementById("nnBest").textContent = o.best;
  if (o.finalScore !== undefined) { document.getElementById("nnFinal").textContent = o.finalScore; document.getElementById("nnBarFill").style.width = Math.min(o.finalScore, 100) + "%"; }
  if (o.source) document.getElementById("nnSource").textContent = o.source;
  if (o.dbSize !== undefined) document.getElementById("nnDbSize").textContent = o.dbSize;
}
function resetNN() {
  document.querySelectorAll(".nn-layer").forEach(l => l.classList.remove("active", "done"));
  for (let i=1;i<=10;i++){ const s=document.getElementById("score"+i); if(s) s.textContent="-"; }
  document.getElementById("nnBarFill").style.width = "0%";
  const st=document.getElementById("nnStatus"); if(st){ st.textContent="IDLE"; st.className="nn-status idle"; }
}
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

// ===== LOAD KNOWLEDGE =====
let AIR_DB = [];
async function loadKnowledge() {
  try {
    const idx = await (await fetch("knowledge/index.json")).json();
    for (const f of idx) {
      try { const d = await (await fetch("knowledge/" + f)).json(); AIR_DB = AIR_DB.concat(d); console.log("Loaded:", f, d.length); } catch {}
    }
    console.log("Total DB:", AIR_DB.length);
    updateNN({ dbSize: AIR_DB.length });
  } catch { console.log("index.json not found - using fallback"); }
}
loadKnowledge();

// ===== HELPERS =====
function lev(a,b){ const m=Array.from({length:b.length+1},(_,i)=>[i]); for(let j=0;j<=a.length;j++)m[0][j]=j; for(let i=1;i<=b.length;i++)for(let j=1;j<=a.length;j++)m[i][j]=Math.min(m[i-1][j]+1,m[i][j-1]+1,m[i-1][j-1]+(b[i-1]===a[j-1]?0:1)); return m[b.length][a.length]; }
function sim(a,b){ return 1 - lev(a.toLowerCase(),b.toLowerCase())/Math.max(a.length,b.length); }
let MEMORY = { history:[], lastTopic:"", lastLang:"air", lastIntent:"" };

async function searchInternet(query) {
  const clean = query.replace(/^(who is|what is|where is|tell me about|how to|make)\s+/i,"").trim();
  try {
    const r = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(clean)}`);
    if (r.ok) { const d = await r.json(); if (d.extract) return `## 📚 ${d.title}\n\n${d.extract.split(". ").slice(0,3).join(". ")}.\n\n> **Source:** Wikipedia (Live)\n> **Learned:** Saved! Next time I answer instantly!`; }
  } catch {}
  try {
    const r2 = await fetch(`https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1`);
    const ddg = await r2.json();
    if (ddg.AbstractText) return `## 📚 ${query}\n\n${ddg.AbstractText}\n\n> **Source:** DuckDuckGo (Live)`;
  } catch {}
  return null;
}

// ===== DENSE NETWORK 10-STEP =====
async function denseNetwork(rawQ) {
  resetNN();
  updateNN({ query: rawQ, dbSize: AIR_DB.length, source: "Local" });

  // STEP 1 - Normalize
  setLayerActive(1, "..."); await sleep(180);
  let q1 = rawQ.toLowerCase().trim().replace(/[?!.,]/g,"").replace(/\s+/g," ");
  setLayerDone(1, "✓");

  // STEP 2 - Typo + Synonym
  setLayerActive(2, "..."); await sleep(180);
  const TYPO = { pythn:"python", pyton:"python", pythoon:"python", py:"python", gam:"game", gme:"game", javascipt:"javascript", captal:"capital", bharat:"india", hindustan:"india", banao:"make", kya:"what", kaun:"who", kaha:"where", kaise:"how", pm:"prime minister" };
  let q2 = " " + q1 + " ";
  for (const k in TYPO) q2 = q2.split(" "+k+" ").join(" "+TYPO[k]+" ");
  q2 = q2.trim();
  setLayerDone(2, "✓ " + q2);

  // STEP 3 - Tokenize
  setLayerActive(3, "..."); await sleep(180);
  const STOP = ["the","is","a","an","what","how","tell","me","about","please","give","show","can","you","i","want","to","of","in","for"];
  let tokens = q2.split(" ").filter(w => w.length > 1 && !STOP.includes(w));
  updateNN({ tokens: tokens.join(", ") });
  setLayerDone(3, tokens.length + " tokens");

  // STEP 4 - Intent + Lang
  setLayerActive(4, "..."); await sleep(180);
  let intent = "GENERAL";
  if (/(make|create|build|code|program|game)/.test(q2)) intent = "MAKE";
  else if (/(what|define|explain|about|meaning)/.test(q2)) intent = "EXPLAIN";
  else if (/(who)/.test(q2)) intent = "WHO";
  else if (/(where|capital|located)/.test(q2)) intent = "WHERE";
  else if (/(how|steps)/.test(q2)) intent = "HOW";
  else if (/(compare|vs|difference)/.test(q2)) intent = "COMPARE";
  else if (/(quiz|test)/.test(q2)) intent = "QUIZ";
  else if (/(teach|learn|lesson)/.test(q2)) intent = "LEARN";
  let lang = "none";
  if (q2.includes("python")) lang = "python";
  else if (q2.includes("javascript") || q2.includes(" js ")) lang = "javascript";
  else if (q2.includes("c++")) lang = "cpp";
  else if (q2.includes("air")) lang = "air";
  else lang = MEMORY.lastLang;
  updateNN({ intent, lang });
  setLayerDone(4, intent + " / " + lang);

  // STEP 5-9 - Dense Scoring
  let best = null, bestScore = 0;
  for (let step = 5; step <= 9; step++) {
    setLayerActive(step, "scoring..."); await sleep(180);
    setLayerDone(step, "✓");
  }

  for (const item of AIR_DB) {
    let score = 0;
    for (const key of item.k) {
      const kl = key.toLowerCase();
      if (q2 === kl) score += 100;
      for (const tok of tokens) if (kl.includes(tok)) score += 15;
      if (tokens.length > 0 && tokens.every(t => kl.includes(t) || q2.includes(t))) score += 30;
      const fuzzy = sim(q2, kl);
      if (fuzzy > 0.6) score += Math.floor(fuzzy * 60);
      if (MEMORY.lastTopic && (kl.includes(MEMORY.lastTopic) || MEMORY.lastTopic.includes(kl))) score += 20;
      if (intent === "MAKE" && lang !== "none") {
        if (kl.includes(lang)) score += 25;
        if (lang === "python" && kl.includes("air") && !kl.includes("python")) score -= 30;
        if (lang === "air" && kl.includes("python")) score -= 30;
      }
      if (intent === "WHERE" && kl.includes("capital")) score += 10;
    }
    if (score > bestScore) { bestScore = score; best = item; }
  }

  if (best && bestScore >= 35) {
    MEMORY.lastTopic = best.k[0]; MEMORY.lastLang = lang !== "none" ? lang : MEMORY.lastLang; MEMORY.lastIntent = intent;
    MEMORY.history.push(rawQ); if (MEMORY.history.length > 10) MEMORY.history.shift();
    updateNN({ best: best.k[0], finalScore: bestScore, source: "Local DB" });
    setLayerActive(10, "skip"); await sleep(150); setLayerDone(10, "Local ✓");
    const st = document.getElementById("nnStatus"); if (st) { st.textContent = "DONE ✓ LOCAL"; st.className = "nn-status done"; }
    return { type: "LOCAL", answer: best.a, score: bestScore };
  }

  // STEP 10 - Internet + Learn
  setLayerActive(10, "Internet..."); await sleep(250);
  const web = await searchInternet(rawQ);
  setLayerDone(10, web ? "Found ✓" : "Not found");
  const st2 = document.getElementById("nnStatus"); if (st2) { st2.textContent = web ? "DONE ✓ INTERNET" : "DONE - NOT FOUND"; st2.className = "nn-status done"; }
  if (web) {
    AIR_DB.push({ k: [q2], a: web });
    MEMORY.lastTopic = q2;
    updateNN({ best: "Wikipedia", finalScore: 90, source: "Internet" });
    return { type: "INTERNET", answer: web, score: 90 };
  }
  updateNN({ best: "None", finalScore: 0, source: "None" });
  return { type: "NONE", answer: null, score: 0 };
}

async function getAIRReply(rawQ) {
  const math = rawQ.toLowerCase().replace(/what is|calculate|solve/g, "").trim();
  try { if (/^[0-9+\-*/(). ]+$/.test(math) && math.length > 2) return `## 🧮 Math Answer\n\n**${math} = ${eval(math)}**`; } catch {}
  const result = await denseNetwork(rawQ);
  if (result.type === "LOCAL") return result.answer + `\n\n---\n> 🧠 **Dense Score:** ${result.score} | **Source:** Local DB`;
  if (result.type === "INTERNET") return result.answer;
  return `## 🤔 Not Found — "${rawQ}"\n\n**Dense Network checked:**\n- Step 1-4: Normalized, Typo, Tokens, Intent\n- Step 5-9: ${AIR_DB.length} local answers scored\n- Step 10: Wikipedia + DuckDuckGo checked\n\n**Try:** \`make python game\` • \`capital of India\` • \`who is Elon Musk\``;
}

async function sendMessage() {
  const text = chatInput.value.trim(); if (!text) return;
  addMsg(text, "user"); chatInput.value = "";
  const typing = addMsg("🧠 Neural Network is thinking...", "ai"); typing.classList.add("typing");
  const reply = await getAIRReply(text);
  typing.remove(); addMsg(reply, "ai");
}
sendBtn.addEventListener("click", sendMessage);
chatInput.addEventListener("keydown", e => { if (e.key === "Enter") sendMessage(); });
document.querySelectorAll(".quick-btn").forEach(b => { b.addEventListener("click", () => { chatInput.value = b.dataset.q; sendMessage(); }); });
