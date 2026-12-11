// AIR AI v8.1 - FIXED: No Fake DB, No Hi Bug, WHO -> Internet First
console.log("APP.JS LOADED v8.1");

const chatMessages = document.getElementById("chatMessages");
const chatInput = document.getElementById("chatInput");
const sendBtn = document.getElementById("sendBtn");

function renderMarkdown(text) {
  try {
    let html = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    html = html.replace(/```(\w*)\n([\s\S]*?)```/g, (m, lang, code) => {
      const id = "c" + Math.random().toString(36).slice(2, 8);
      return `<pre><button class="copy-btn" onclick="navigator.clipboard.writeText(document.getElementById('${id}').innerText);this.innerText='Copied!'">Copy</button><code id="${id}">${code.trim()}</code></pre>`;
    });
    html = html.replace(/^### (.*$)/gim, "<h3>$1</h3>").replace(/^## (.*$)/gim, "<h2>$1</h2>");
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

// ===== NO FAKE DB - Empty by default =====
// If knowledge/ folder exists, it will fill. If not, Internet only.
// NO Elon Musk fake answer here anymore!
let AIR_DB = [];
let KNOWLEDGE_FOUND = false;

async function loadKnowledge() {
  try {
    const res = await fetch("knowledge/index.json");
    if (!res.ok) throw new Error("No folder");
    const idx = await res.json();
    console.log("✅ Knowledge folder FOUND:", idx);
    for (const f of idx) {
      try { const d = await (await fetch("knowledge/" + f)).json(); AIR_DB = AIR_DB.concat(d); } catch {}
    }
    KNOWLEDGE_FOUND = true;
    console.log("Total Local:", AIR_DB.length);
    const el = document.getElementById("nnDbSize"); if (el) el.textContent = AIR_DB.length;
    const src = document.getElementById("nnSource"); if (src) src.textContent = "Local + Internet";
  } catch {
    KNOWLEDGE_FOUND = false;
    console.log("⚠️ No knowledge folder - Internet Only mode");
    const src = document.getElementById("nnSource"); if (src) src.textContent = "Internet Only";
    const el = document.getElementById("nnDbSize"); if (el) el.textContent = "0 (Internet)";
  }
}
loadKnowledge();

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

async function searchInternet(query) {
  const clean = query.replace(/^(who is|what is|where is|tell me about|how to|make)\s+/i,"").trim();
  try {
    const r = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(clean)}`);
    if (r.ok) { const d = await r.json(); if (d.extract) return `## 📚 ${d.title}\n\n${d.extract.split(". ").slice(0,4).join(". ")}.\n\n> **Source:** Wikipedia (Live Internet)`; }
  } catch {}
  try {
    const r2 = await fetch(`https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1`);
    const ddg = await r2.json();
    if (ddg.AbstractText) return `## 📚 ${query}\n\n${ddg.AbstractText}\n\n> **Source:** DuckDuckGo (Live)`;
  } catch {}
  return null;
}

async function getAIRReply(rawQ) {
  const math = rawQ.toLowerCase().replace(/what is|calculate|solve/g,"").trim();
  try { if (/^[0-9+\-*/(). ]+$/.test(math) && math.length > 2) return `## 🧮 Math Answer\n\n**${math} = ${eval(math)}**`; } catch {}

  // ===== FIX 1: Human / Robot - Check BEFORE hello =====
  const lower = rawQ.toLowerCase();
  if (lower.includes("human") || lower.includes("robot") || lower.includes("are you real") || lower.includes("are u human")) {
    return `## 🤖 Am I Human or Robot?\n\nI am **not human**. I am **AIR AI** — a robot / AI program made by **AIRS Official**.\n\n- **Human:** You (with brain, heart, feelings)\n- **Robot:** Me (with code, database, internet)\n\nBut I can talk like a friend! 😎\n\nSay **hi** if you want to say hello!`;
  }
  // If user says "say hi" -> say hi
  if (lower.includes("say hi") || lower === "say hi") return `## 👋 Hi!\n\nHi! How are you? 😊`;

  // Neural animation
  document.querySelectorAll(".nn-layer").forEach(l => l.classList.remove("active","done"));
  updateNN({ query: rawQ, source: KNOWLEDGE_FOUND ? "Local + Internet" : "Internet Only" });

  setLayer(1, "active"); await sleep(100);
  let q1 = lower.trim().replace(/[?!.,]/g,"").replace(/\s+/g," ");
  setLayer(1, "done", "✓");
  setLayer(2, "active"); await sleep(100);
  const TYPO = { pythn:"python", pyton:"python", gam:"game", captal:"capital", bharat:"india" };
  let q2 = " " + q1 + " ";
  for (const k in TYPO) q2 = q2.split(" "+k+" ").join(" "+TYPO[k]+" ");
  q2 = q2.trim(); setLayer(2, "done", "✓");
  setLayer(3, "active"); await sleep(100);
  const STOP = ["the","is","a","an","what","how","tell","me","about","please","are","you","u","or","if","say"];
  // FIX 2: Split into WORDS, not substring. "hi" only matches if whole word is "hi"
  let tokens = q2.split(" ").filter(w => w.length > 1 && !STOP.includes(w));
  updateNN({ tokens: tokens.join(", ") }); setLayer(3, "done", tokens.length + " tokens");
  setLayer(4, "active"); await sleep(100);
  let intent = "GENERAL";
  if (/(make|create|build|code|game)/.test(q2)) intent = "MAKE";
  else if (/(what|define|explain)/.test(q2)) intent = "EXPLAIN";
  else if (/(who)/.test(q2)) intent = "WHO";
  else if (/(where|capital)/.test(q2)) intent = "WHERE";
  else if (/(how)/.test(q2)) intent = "HOW";
  // FIX 3: Greeting ONLY if whole message is greeting, not if it contains "hi" inside sentence
  let isGreeting = ["hi","hello","hey","namaste","yo","hii"].includes(q2);
  if (isGreeting) {
    updateNN({ intent: "GREETING", lang: "none", best: "Greeting", finalScore: 100, source: "Built-in" });
    setLayer(4, "done", "GREETING");
    for (let s=5;s<=10;s++) setLayer(s, "done", "Skip");
    return `## 👋 Hello!\n\nI am **AIR AI**. Ask me anything:\n\n- \`make python game\`\n- \`capital of India\`\n- \`who is Elon Musk\`\n- \`are you human or robot?\``;
  }
  let lang = q2.includes("python") ? "python" : q2.includes("air") ? "air" : q2.includes("javascript") ? "javascript" : "air";
  updateNN({ intent, lang }); setLayer(4, "done", intent + " / " + lang);

  // ===== FIX 4: WHO questions -> Internet FIRST (for live people) =====
  // If question is "who is X" and X is not in local DB, don't waste time in local
  if (intent === "WHO") {
    setLayer(10, "active", "Internet (WHO)...");
    await sleep(150);
    const webFirst = await searchInternet(rawQ);
    if (webFirst) {
      setLayer(10, "done", "Found ✓");
      updateNN({ best: "Wikipedia", finalScore: 95, source: "Internet (WHO)" });
      const st=document.getElementById("nnStatus"); if(st){ st.textContent="DONE ✓ INTERNET"; st.className="nn-status done"; }
      return webFirst;
    }
    // If internet fails, fall through to local below
  }

  // ===== LOCAL SEARCH (Only if folder exists) =====
  if (KNOWLEDGE_FOUND && AIR_DB.length > 0) {
    for (let s=5;s<=9;s++){ setLayer(s, "active", "Local..."); await sleep(80); setLayer(s, "done", "✓"); }
    let best=null, bestScore=0;
    for (const item of AIR_DB) {
      let score=0;
      for (const key of item.k) {
        const kl=key.toLowerCase();
        if (q2===kl) score+=100;
        // FIX 5: Whole-word match for tokens, not substring
        // "hi" should NOT match "human", "python" should NOT match "py"
        const qWords = (" " + q2 + " ").split(" ");
        const kWords = (" " + kl + " ").split(" ");
        for (const tok of tokens) {
          if (kWords.includes(tok)) score+=20; // Whole word = high
          else if (kl.includes(tok) && tok.length > 3) score+=8; // Substring only if long word
        }
        if (tokens.length>0 && tokens.every(t=>kl.includes(t)||q2.includes(t))) score+=30;
        const f=sim(q2,kl); if (f>0.7) score+=Math.floor(f*60); // Higher threshold 0.7
        if (intent==="MAKE" && kl.includes(lang)) score+=25;
        if (lang==="python" && kl.includes("air") && !kl.includes("python")) score-=30;
      }
      if (score>bestScore){ bestScore=score; best=item; }
    }
    if (best && bestScore>=60) { // Higher threshold 60 (was 35) to avoid false matches
      updateNN({ best: best.k[0], finalScore: bestScore, source: "Local knowledge/" });
      setLayer(10, "done", "Local ✓");
      const st=document.getElementById("nnStatus"); if(st){ st.textContent="DONE ✓ LOCAL"; st.className="nn-status done"; }
      return best.a + `\n\n---\n> 🧠 **Found in knowledge/ folder** | Score: ${bestScore}`;
    }
  } else {
    for (let s=5;s<=9;s++){ setLayer(s, "done", "Skip - No folder"); }
  }

  // ===== INTERNET FALLBACK =====
  setLayer(10, "active", "Internet..."); await sleep(150);
  const web = await searchInternet(rawQ);
  setLayer(10, "done", web ? "Found ✓" : "Not found");
  if (web) { updateNN({ best: "Wikipedia", finalScore: 90, source: "Internet" }); return web; }
  return `## 🤔 Not Found — "${rawQ}"\n\nTry: \`make python game\` • \`capital of India\` • \`who is Elon Musk\``;
}

async function sendMessage() {
  const text = chatInput.value.trim();
  if (!text) return;
  addMsg(text, "user");
  chatInput.value = "";
  const typing = addMsg("🧠 Thinking...", "ai");
  typing.classList.add("typing");
  const reply = await getAIRReply(text);
  typing.remove();
  addMsg(reply, "ai");
}

if (sendBtn) sendBtn.addEventListener("click", sendMessage);
if (chatInput) chatInput.addEventListener("keydown", (e) => { if (e.key === "Enter") sendMessage(); });
document.querySelectorAll(".quick-btn").forEach(btn => {
  btn.addEventListener("click", () => { chatInput.value = btn.dataset.q; sendMessage(); });
});
console.log("✅ READY v8.1 - No Fake DB");
