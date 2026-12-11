// =========================================
// AIR AI v8.3 - PART 1/3 - FRONTEND ONLY
// =========================================
console.log("AIR AI v8.3 PART 1 LOADED");
const chatMessages = document.getElementById("chatMessages");
const chatInput = document.getElementById("chatInput");
const sendBtn = document.getElementById("sendBtn");

// ===== MARKDOWN =====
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

// ===== MEMORY LIMIT 100 =====
const MAX_HISTORY = 100;
const MAX_LEARNED = 100;
const MAX_VARS = 20;
let CHAT_HISTORY = [];
let CONTEXT = { lastEntity: "", lastTopic: "", lastQuestion: "", lastAnswer: "", lastExpression: "", vars: {}, lastIntent: "" };
let AIR_DB = [];
let LEARNED_DB = [];
try { LEARNED_DB = JSON.parse(localStorage.getItem("air_learned_db") || "[]").slice(-MAX_LEARNED); } catch { LEARNED_DB = []; }
try {
  CHAT_HISTORY = JSON.parse(localStorage.getItem("air_chat_history") || "[]").slice(-MAX_HISTORY);
  const savedCtx = JSON.parse(localStorage.getItem("air_context") || "{}");
  if (savedCtx.vars) CONTEXT.vars = savedCtx.vars;
  if (savedCtx.lastEntity) CONTEXT.lastEntity = savedCtx.lastEntity;
  if (savedCtx.lastTopic) CONTEXT.lastTopic = savedCtx.lastTopic;
  if (savedCtx.lastExpression) CONTEXT.lastExpression = savedCtx.lastExpression;
  console.log(`Memory Loaded: ${CHAT_HISTORY.length}/100 chats`);
} catch { CHAT_HISTORY = []; }
function saveMemory() {
  try {
    if (CHAT_HISTORY.length > MAX_HISTORY) CHAT_HISTORY = CHAT_HISTORY.slice(-MAX_HISTORY);
    localStorage.setItem("air_chat_history", JSON.stringify(CHAT_HISTORY));
    const varKeys = Object.keys(CONTEXT.vars);
    if (varKeys.length > MAX_VARS) { varKeys.slice(0, varKeys.length - MAX_VARS).forEach(k => delete CONTEXT.vars[k]); }
    localStorage.setItem("air_context", JSON.stringify({ lastEntity: CONTEXT.lastEntity, lastTopic: CONTEXT.lastTopic, lastQuestion: CONTEXT.lastQuestion, vars: CONTEXT.vars, lastExpression: CONTEXT.lastExpression }));
    const el = document.getElementById("memCount"); if (el) el.textContent = `${CHAT_HISTORY.length}/100`;
  } catch { CHAT_HISTORY = CHAT_HISTORY.slice(-50); try { localStorage.setItem("air_chat_history", JSON.stringify(CHAT_HISTORY)); } catch {} }
}
function saveLearnedDB() {
  if (LEARNED_DB.length > MAX_LEARNED) LEARNED_DB = LEARNED_DB.slice(-MAX_LEARNED);
  try { localStorage.setItem("air_learned_db", JSON.stringify(LEARNED_DB)); } catch { LEARNED_DB = LEARNED_DB.slice(-50); try { localStorage.setItem("air_learned_db", JSON.stringify(LEARNED_DB)); } catch {} }
}
function saveToHistory(userQ, aiAnswer) {
  CHAT_HISTORY.push({ user: userQ, ai: aiAnswer, time: Date.now() });
  if (CHAT_HISTORY.length > MAX_HISTORY) CHAT_HISTORY.shift();
  CONTEXT.lastQuestion = userQ; CONTEXT.lastAnswer = aiAnswer;
  const em = aiAnswer.match(/## ✅ (.*)/); if (em) CONTEXT.lastEntity = em[1].trim().split("\n")[0];
  if (userQ.toLowerCase().includes("india")) CONTEXT.lastTopic = "India";
  if (userQ.toLowerCase().includes("python")) CONTEXT.lastTopic = "Python";
  if (userQ.toLowerCase().includes("elon musk")) CONTEXT.lastEntity = "Elon Musk";
  [...userQ.matchAll(/([a-z])\s*=\s*(\d+)/g)].forEach(m => CONTEXT.vars[m[1]] = Number(m[2]));
  if (/[\d×÷+\-*/\[\{]/.test(userQ) && /\d/.test(userQ)) CONTEXT.lastExpression = userQ;
  saveMemory();
}
function clearMemory() {
  if (confirm("Clear all memory? (100 chats + Learned + Vars)")) {
    CHAT_HISTORY = []; LEARNED_DB = []; CONTEXT = { lastEntity: "", lastTopic: "", lastQuestion: "", lastAnswer: "", lastExpression: "", vars: {}, lastIntent: "" };
    localStorage.removeItem("air_chat_history"); localStorage.removeItem("air_learned_db"); localStorage.removeItem("air_context");
    alert("✅ Memory Cleared!"); location.reload();
  }
}
function showMemoryStatus() {
  alert(`Memory: ${CHAT_HISTORY.length}/100 chats\nLearned: ${LEARNED_DB.length}/100\nVars: ${Object.keys(CONTEXT.vars).length}/20\nLast: ${CONTEXT.lastEntity || CONTEXT.lastTopic || "-"}`);
}
function updateMemoryUI() { const el = document.getElementById("memCount"); if (el) el.textContent = `${CHAT_HISTORY.length}/100`; }
updateMemoryUI();

// ===== LOAD KNOWLEDGE =====
async function loadKnowledge() {
  try {
    const res = await fetch("knowledge/index.json");
    if (!res.ok) throw new Error("No folder " + res.status);
    const idx = await res.json();
    for (const f of idx) { try { const d = await (await fetch("knowledge/" + f)).json(); AIR_DB = AIR_DB.concat(d); } catch {} }
    console.log("Total Local DB:", AIR_DB.length);
  } catch (e) { console.log("No knowledge/ folder:", e.message); }
  const el = document.getElementById("nnDbSize"); if (el) el.textContent = "Ready";
  const src = document.getElementById("nnSource"); if (src) src.textContent = "Ready";
}
loadKnowledge();

// ===== NEURAL UI =====
function setLayer(n, mode, txt) {
  const el = document.getElementById("layer" + n); if (!el) return;
  if (mode === "active") { document.querySelectorAll(".nn-layer").forEach(l => l.classList.remove("active")); el.classList.add("active"); }
  if (mode === "done") { el.classList.remove("active"); el.classList.add("done"); }
  const s = document.getElementById("score" + n); if (s && txt) s.textContent = txt;
  const st = document.getElementById("nnStatus"); if (st) { st.textContent = mode === "active" ? "THINKING - LAYER " + n : st.textContent; st.className = "nn-status " + (mode === "active" ? "active" : "done"); }
}
function updateNN(o) {
  const set = (id, v) => { const e = document.getElementById(id); if (e && v !== undefined) e.textContent = v; };
  if (o.query) set("nnQuery", o.query); if (o.tokens) set("nnTokens", o.tokens); if (o.intent) set("nnIntent", o.intent); if (o.lang) set("nnLang", o.lang); if (o.best) set("nnBest", o.best);
  if (o.finalScore !== undefined) { set("nnFinal", o.finalScore); const b = document.getElementById("nnBarFill"); if (b) b.style.width = Math.min(o.finalScore, 100) + "%"; }
  if (o.source) set("nnSource", o.source);
}
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
function lev(a,b){ const m=Array.from({length:b.length+1},(_,i)=>[i]); for(let j=0;j<=a.length;j++)m[0][j]=j; for(let i=1;i<=b.length;i++)for(let j=1;j<=a.length;j++)m[i][j]=Math.min(m[i-1][j]+1,m[i][j-1]+1,m[i-1][j-1]+(b[i-1]===a[j-1]?0:1)); return m[b.length][a.length]; }
function sim(a,b){ return 1 - lev(a.toLowerCase(),b.toLowerCase())/Math.max(a.length,b.length); }

// ===== CHE - CHAT HISTORY ENGINE =====
function rewriteQuestionWithHistory(rawQ) {
  let q = rawQ.trim(); let low = q.toLowerCase(); let rewritten = q; let wasRewritten = false; let reason = "";
  const pronouns = ["his","her","its","their","he","she","it"];
  const hasPronoun = pronouns.some(p => low.split(" ").includes(p));
  if (hasPronoun && CONTEXT.lastEntity) {
    pronouns.forEach(p => { const re = new RegExp(`\\b${p}\\b`, "gi"); if (re.test(rewritten)) { rewritten = rewritten.replace(re, CONTEXT.lastEntity); wasRewritten = true; reason = `Pronoun "${p}" -> "${CONTEXT.lastEntity}"`; } });
  }
  const shortFollowUps = ["capital","age","wife","husband","birthday","height","net worth","education","family"];
  const isShort = q.split(" ").length <= 3;
  if (isShort && CONTEXT.lastEntity) {
    const isFollow = shortFollowUps.some(w => low.includes(w)) || low === "and?" || low === "aur?" || low.includes("what about");
    if (isFollow) {
      if (low.includes("capital") && CONTEXT.lastTopic) rewritten = `Capital of ${CONTEXT.lastTopic}?`;
      else rewritten = `${CONTEXT.lastEntity} ${q}`;
      wasRewritten = true; reason = `Short follow-up -> "${CONTEXT.lastEntity}"`;
    }
  }
  if (low.includes("solve it") || low.includes("solve this") || low === "solve" || low.includes("calculate it") || low === "iska answer") {
    if (CONTEXT.lastExpression) {
      rewritten = CONTEXT.lastExpression;
      const varsStr = Object.entries(CONTEXT.vars).map(([k,v]) => `${k}=${v}`).join(" ");
      if (varsStr) rewritten = `${varsStr} ${rewritten}`;
      wasRewritten = true; reason = `"solve it" -> Last expression`;
    }
  }
  if (low === "again" || low === "dobara" || low === "same" || low === "phir se" || low === "one more") {
    if (CONTEXT.lastQuestion) { rewritten = CONTEXT.lastQuestion; wasRewritten = true; reason = `"again" -> Last question`; }
  }
  if (low.includes("solve") && Object.keys(CONTEXT.vars).length > 0 && !low.includes("=")) {
    const hasVar = /[a-z]/.test(low.replace(/solve|what is/g, ""));
    if (hasVar) { const varsStr = Object.entries(CONTEXT.vars).map(([k,v]) => `${k}=${v}`).join(" "); rewritten = `${varsStr} ${q}`; wasRewritten = true; reason = `Added remembered vars`; }
  }
  if (low === "and?" || low === "aur?" || low === "what else" || low === "tell me more" || low === "more") {
    if (CONTEXT.lastEntity) { rewritten = `Tell me more about ${CONTEXT.lastEntity}`; wasRewritten = true; reason = `"more" -> More about entity`; }
  }
  if (wasRewritten) console.log(`CHE: "${q}" -> "${rewritten}" | ${reason}`);
  return { rewritten, original: q, wasRewritten, reason };
}
// =========================================
// AIR AI v8.3 - PART 2/3 - MATH + DAA + GAA
// Paste after PART 1
// =========================================

// ===== MATH V2 =====
function solveEquation(rawQ) {
  let q = rawQ.toLowerCase().replace(/\s+/g, "");
  const m = q.match(/^(\d*)x([+\-]\d+)=(\d+)$/);
  if (m) {
    const a = m[1] ? Number(m[1]) : 1; const b = Number(m[2]); const c = Number(m[3]); const x = (c - b) / a;
    return `## 🧮 Equation Solved\n\n**${rawQ}**\n\n**Step 1:** ${a}x = ${c} - (${b})\n**Step 2:** ${a}x = ${c - b}\n**Step 3:** x = ${c - b} ÷ ${a}\n\n**✅ x = ${x}**`;
  }
  return null;
}
function solveMath(rawQ) {
  let q = rawQ.toLowerCase().trim();
  let expr = q.replace(/what is|calculate|solve|find|value of|equals?|=/gi, "").replace(/,/g, "").trim();
  if (!/\d/.test(expr)) return null;
  if (/[a-z]{4,}/.test(expr)) return null;
  if (/[a-z]/.test(expr.replace(/what is|calculate|solve/g, ""))) return null;
  expr = expr.replace(/×/g, "*").replace(/x/g, "*").replace(/÷/g, "/").replace(/–|—/g, "-").replace(/\[|{/g, "(").replace(/\]|}/g, ")").replace(/%/g, "/100").replace(/\s+/g, "");
  expr = expr.replace(/(\d)\(/g, "$1*(").replace(/\)(\d)/g, ")*$1").replace(/\)\(/g, ")*(");
  if (!/^[0-9+\-*/().]+$/.test(expr)) return null;
  if (expr.length < 2 || !/[+\-*/]/.test(expr)) return null;
  try {
    const result = Function('"use strict"; return (' + expr + ')')();
    if (typeof result !== "number" || !isFinite(result)) return null;
    let pretty = Math.round(result * 1000000) / 1000000;
    return `## 🧮 Math Answer\n\n**${rawQ} = ${pretty}**\n\n**Steps (BODMAS):** Brackets → \`× ÷\` → \`+ -\``;
  } catch { return null; }
}
function solveAlgebraV2(rawQ) {
  let q = rawQ.toLowerCase().trim();
  let norm = q.replace(/\s*=\s*/g, "=").replace(/\s+/g, " ").trim();
  const varMatches = [...norm.matchAll(/([a-z])=(\d+(\.\d+)?)/g)];
  if (varMatches.length > 0) {
    const afterVars = norm.replace(/([a-z])=\d+(\.\d+)?/g, "").replace(/solve|,/g, "").trim();
    if (!afterVars || afterVars.length < 2) {
      let msg = "## 🧠 Remembered!\n\n";
      varMatches.forEach(m => { CONTEXT.vars[m[1]] = Number(m[2]); msg += `**${m[1]} = ${m[2]}**\n\n`; });
      msg += `Now try: \`solve 8a+5b\` or \`8a+5b\``;
      saveMemory();
      return msg;
    }
  }
  let vars = { ...CONTEXT.vars };
  varMatches.forEach(m => vars[m[1]] = Number(m[2]));
  let exprPart = norm.replace(/([a-z])=\d+(\.\d+)?/g, "").replace(/solve|what is|find|value of|calculate|if|,/g, "").trim();
  if (!exprPart || exprPart.length < 2) return null;
  if (!/\d/.test(exprPart)) return null;
  if (!/[a-z]/.test(exprPart.replace(/sqrt/g, "")) && !/[+\-*/]/.test(exprPart)) return null;
  let steps = [];
  steps.push(`**Given:** ${Object.entries(vars).map(([k,v]) => `${k}=${v}`).join(", ") || "No vars"}`);
  steps.push(`**Question:** \`${rawQ}\``);
  let expr = exprPart.replace(/×/g, "*").replace(/÷/g, "/").replace(/\^/g, "**").replace(/√(\d+)/g, "Math.sqrt($1)").replace(/\[|{/g, "(").replace(/\]|}/g, ")").replace(/%/g, "/100").replace(/\s+/g, "");
  const hasXVar = vars["x"] !== undefined;
  if (!hasXVar) expr = expr.replace(/x/g, "*");
  let exprWithValues = expr;
  for (const [k, v] of Object.entries(vars)) {
    exprWithValues = exprWithValues.replace(new RegExp(`(\\d)${k}`, "g"), `$1*${v}`);
    exprWithValues = exprWithValues.replace(new RegExp(`\\b${k}\\b`, "g"), String(v));
  }
  exprWithValues = exprWithValues.replace(/(\d)\(/g, "$1*(").replace(/\)(\d)/g, ")*$1").replace(/\)\(/g, ")*(");
  steps.push(`**After putting values:** \`${exprWithValues}\``);
  try {
    const testExpr = exprWithValues.replace(/Math\.sqrt/g, "");
    if (/[a-z]/.test(testExpr.replace(/Math/g, ""))) {
      const missing = [...new Set(testExpr.match(/[a-z]/g))].filter(c => !vars[c]);
      if (missing.length > 0) return `## 🧮 Need Values\n\nMissing: **${missing.join(", ")}**\n\nGive like: \`${missing.map(m => `${m}=2`).join(" ")}\` then solve.`;
    }
    const result = Function('"use strict"; return (' + exprWithValues + ')')();
    if (typeof result !== "number" || !isFinite(result)) return null;
    let pretty = Math.round(result * 1000000) / 1000000;
    let tempExpr = exprWithValues; let stepNum = 1;
    while (tempExpr.includes("(") && stepNum <= 3) {
      const inner = tempExpr.match(/\(([^()]+)\)/); if (!inner) break;
      try { const iv = Function('"use strict"; return (' + inner[1] + ')')(); steps.push(`**Step ${stepNum}:** \`(${inner[1]}) = ${Math.round(iv*1000)/1000}\``); tempExpr = tempExpr.replace(inner[0], String(Math.round(iv*1000)/1000)); stepNum++; } catch { break; }
    }
    steps.push(`**Final:** \`${exprWithValues} = ${pretty}\``);
    return `## 🧮 Math Answer\n\n${steps.join("\n\n")}\n\n**✅ Final Answer: ${pretty}**`;
  } catch (e) { console.log("Math V2 error:", e); return null; }
}

// ===== PRIVACY =====
function handlePersonalQuestion(rawQ) {
  const lower = rawQ.toLowerCase().trim();
  if (lower.includes("who are you") || lower.includes("are you human") || lower.includes("are you robot") || lower.includes("are u human")) return `## 🤖 I am AIR AI\n\nI am **not human**. I am **AIR AI**, an AI program made by **AIRS Official**.\n\nI don't save your personal info.`;
  if (lower.startsWith("i am ") || lower.startsWith("my name is ") || lower.startsWith("i'm ") || lower.startsWith("im ")) return `## 👋 Hello!\n\nNice to meet you! 😊\n\nI don't save personal info like name, so I won't remember it — for your privacy.\n\nAsk me anything general — try \`make python game\` or \`who is Elon Musk\``;
  if (lower.includes("who am i") || lower === "my name" || lower.includes("mera naam kya")) return `## 🔒 Privacy\n\nI don't store your name or personal info.\n\nI only remember general knowledge, not who you are.`;
  return null;
}

// ===== DAA =====
function detectQuestionType(q) {
  const low = q.toLowerCase();
  if (low.startsWith("who")) return "WHO"; if (low.startsWith("where")) return "WHERE"; if (low.startsWith("when")) return "WHEN";
  if (low.includes("how many") || low.includes("how much")) return "NUMBER"; if (low.startsWith("what")) return "WHAT"; if (low.startsWith("which")) return "WHICH"; if (low.startsWith("how")) return "HOW";
  return "GENERAL";
}

// ===== GAA =====
const GAA_VERBS = ["is", "has been", "currently serves as", "works as", "is currently", "is serving as"];
const GAA_LEAD = ["leading", "running", "in charge of", "heading", "managing"];
const GAA_OPENERS = ["", "", "So, ", "Basically, ", "Short answer: ", "You know what? ", "As of now, ", "Right now, "];
const GAA_CLOSERS = ["", "", " Pretty cool, right?", " That's the current status.", " Hope that helps!", ""];
function generateFromFact(fact, qType) {
  const subject = fact.subject || ""; const role = fact.role || ""; const place = fact.place || ""; const since = fact.since || ""; const extra = fact.extra || "";
  if (!subject) return null;
  const verb = GAA_VERBS[Math.floor(Math.random() * GAA_VERBS.length)];
  const lead = GAA_LEAD[Math.floor(Math.random() * GAA_LEAD.length)];
  const opener = GAA_OPENERS[Math.floor(Math.random() * GAA_OPENERS.length)];
  const closer = GAA_CLOSERS[Math.floor(Math.random() * GAA_CLOSERS.length)];
  const patterns = [
    () => `${opener}**${subject}** ${verb} the ${role} of ${place}${since ? ` since ${since}` : ""}.${closer}`,
    () => `${opener}**${place}** is currently ${lead} by **${subject}**${since ? ` — since ${since}` : ""}.${closer}`,
    () => since ? `${opener}Since **${since}**, **${subject}** has been the ${role} of ${place}.${closer}` : `${opener}**${subject}** ${verb} the ${role} of ${place}.${closer}`,
    () => `${opener}If you ask who is the ${role} of ${place}, the answer is **${subject}**${extra ? ` — ${extra}` : ""}.${closer}`,
    () => `${opener}**${subject}** — ${role} of ${place}${since ? ` (${since} - now)` : ""}. ${extra ? `Fun fact: ${extra}.` : ""}${closer}`,
    () => `${opener}It's **${subject}**! He/She ${verb} the ${role} of ${place}${since ? ` from ${since}` : ""}.${closer}`
  ];
  return `## ✅ ${subject}\n\n${patterns[Math.floor(Math.random() * patterns.length)]()}`;
}
function generateFromText(title, text, qType) {
  if (!text) return `## ✅ ${title}\n\n**${title}** is a well-known topic.`;
  const sentences = text.split(". ").map(s => s.trim()).filter(s => s.length > 10);
  if (sentences.length === 0) return `## ✅ ${title}\n\n**${title}** is a well-known topic.`;
  const first = sentences[0]; const ym = first.match(/\b(19|20)\d{2}\b/); const year = ym ? ym[0] : "";
  const role = first.replace(title, "").replace(/^ is /i, "").trim().slice(0, 80) || "known personality";
  const verbs = ["is", "is known as", "currently serves as", "is famous as"];
  const verb = verbs[Math.floor(Math.random() * verbs.length)];
  const opener = GAA_OPENERS[Math.floor(Math.random() * GAA_OPENERS.length)];
  const patterns = [
    () => `${opener}**${title}** ${verb} ${role}${year ? ` since ${year}` : ""}.`,
    () => `${opener}So, **${title}** — ${role}.`,
    () => `${opener}**${title}** is the name you're looking for — ${role}.`,
    () => `${opener}In simple words, **${title}** ${verb} ${role}.`
  ];
  return `## ✅ ${title}\n\n${patterns[Math.floor(Math.random() * patterns.length)]()}`;
}
// =========================================
// AIR AI v8.3 - PART 3/3 - Q10M + MAIN BRAIN
// Paste after PART 2
// =========================================

// ===== Q10M - 10 WAYS + MERGE =====
const SYNONYMS = { "pm": "prime minister", "prime minister": "pm", "capital": "capital city", "who is": "name of", "make": "create", "game": "game code", "python": "python programming", "javascript": "js", "js": "javascript", "bharat": "india", "india": "bharat" };
function generate10Queries(rawQ, context) {
  const q = rawQ.trim(); const clean = q.replace(/^(who is|what is|where is|when is|tell me about|how to|make)\s+/i, "").trim();
  const noStop = clean.split(" ").filter(w => !["the","is","a","an","of","who","what","where","how"].includes(w.toLowerCase())).join(" ");
  let synonymQ = clean; for (const [k,v] of Object.entries(SYNONYMS)) { if (synonymQ.toLowerCase().includes(k)) synonymQ = synonymQ.replace(new RegExp(k, "gi"), v.split(" ")[0]); }
  const queries = [q, clean, noStop, synonymQ, `${clean} 2026`, `current ${clean}`, context.lastEntity ? `${context.lastEntity} ${clean}` : `${clean} name`, `${clean} meaning definition`, clean.split(" ").reverse().join(" "), `${clean} example tutorial`];
  const unique = [...new Set(queries.map(s => s.trim()).filter(s => s.length > 2))];
  while (unique.length < 10) unique.push(clean);
  return unique.slice(0, 10);
}
async function fetchSite(url, parser) { try { const r = await fetch(url); if (!r.ok) return null; const d = await r.json(); return parser(d); } catch { return null; } }
function matchAndMerge(sites, qType) {
  let allSents = [];
  sites.forEach(s => { s.text.split(". ").forEach(sent => { sent = sent.trim(); if (sent.length > 15 && sent.length < 300) allSents.push({ sentence: sent, site: s.site, weight: s.weight }); }); });
  const scored = allSents.map(item => {
    let score = item.weight; const words = item.sentence.toLowerCase().split(" ").filter(w => w.length > 3);
    allSents.forEach(other => { if (other.site === item.site) return; let common = words.filter(w => other.sentence.toLowerCase().includes(w)).length; if (common >= 3) score += 5; });
    return { ...item, score };
  });
  scored.sort((a,b) => b.score - a.score);
  const used = new Set(); const merged = [];
  for (const item of scored) {
    const key = item.sentence.toLowerCase().split(" ").slice(0,3).join(" "); if (used.has(key)) continue;
    if (qType === "WHO" && item.sentence.toLowerCase().startsWith("the ") && merged.length > 0) continue;
    used.add(key); merged.push(item); if (merged.length >= 3) break;
  }
  return merged;
}
async function fetchCodingMathSites(query, clean, isCoding, isMath) {
  const extra = [];
  if (isCoding) {
    try {
      const r = await fetch(`https://api.stackexchange.com/2.3/search/advanced?order=desc&sort=relevance&q=${encodeURIComponent(clean)}&site=stackoverflow&filter=withbody&pagesize=2`);
      const d = await r.json();
      if (d.items && d.items[0]) extra.push({ site: "StackOverflow", title: d.items[0].title, text: d.items[0].body.replace(/<[^>]*>/g, "").slice(0,400), weight: 10, link: d.items[0].link });
    } catch {}
    try {
      const r = await fetch(`https://api.github.com/search/repositories?q=${encodeURIComponent(clean)}&sort=stars&per_page=1`);
      const d = await r.json();
      if (d.items && d.items[0]) extra.push({ site: "GitHub", title: d.items[0].full_name, text: (d.items[0].description || "") + " Stars: " + d.items[0].stargazers_count, weight: 8, link: d.items[0].html_url });
    } catch {}
  }
  if (isMath) {
    try {
      const me = clean.replace(/×/g, "*").replace(/÷/g, "/");
      if (/^[0-9+\-*/().\s]+$/.test(me) && me.length > 2) {
        const r = await fetch(`https://api.mathjs.org/v4/?expr=${encodeURIComponent(me)}`); const txt = await r.text();
        if (txt && !txt.includes("Error")) extra.push({ site: "Math.js", title: clean, text: `${clean} = ${txt}`, weight: 10, link: "https://mathjs.org" });
      }
    } catch {}
  }
  return extra;
}
async function search10WaysMerge(rawQ, context) {
  const qType = detectQuestionType(rawQ);
  const isCoding = /python|javascript|code|game|make|html|css|air/i.test(rawQ);
  const isMath = /\d/.test(rawQ) && /[+\-×*/÷^%]/.test(rawQ);
  const clean = rawQ.replace(/^(who is|what is|where is|when is|tell me about|how to|make)\s+/i, "").trim();
  const queries10 = generate10Queries(rawQ, context);
  const stepPromises = queries10.map(async (qv, idx) => {
    let s = null;
    if (idx % 3 === 0) s = await fetchSite(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(qv)}`, d => d.extract ? { site: `Wikipedia [Q${idx+1}]`, title: d.title, text: d.extract, weight: 10 } : null);
    else if (idx % 3 === 1) s = await fetchSite(`https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(qv)}&language=en&format=json&origin=*`, d => d.search?.[0] ? { site: `Wikidata [Q${idx+1}]`, title: d.search[0].label, text: d.search[0].description || "", weight: 10 } : null);
    else s = await fetchSite(`https://api.duckduckgo.com/?q=${encodeURIComponent(qv)}&format=json&no_html=1&origin=*`, d => d.AbstractText ? { site: `DuckDuckGo [Q${idx+1}]`, title: d.Heading || qv, text: d.AbstractText, weight: 8 } : null);
    return s;
  });
  const stepBests = (await Promise.allSettled(stepPromises)).filter(r => r.status === "fulfilled" && r.value).map(r => r.value);
  const extra = await fetchCodingMathSites(rawQ, clean, isCoding, isMath);
  const allBests = [...stepBests, ...extra];
  if (allBests.length === 0) return null;
  const merged = matchAndMerge(allBests, qType);
  const wd = allBests.find(s => s.site.includes("Wikidata"));
  const bestTitle = wd ? wd.title : allBests[0].title;
  const bestText = merged.length > 0 ? merged.map(m => m.sentence).join(". ") : allBests[0].text;
  const answer = generateFromText(bestTitle, bestText, qType);
  const links = allBests.filter(s => s.link).map(s => s.link).slice(0,3);
  const linksText = links.length > 0 ? `\n\n**🔗 Learn More:**\n${links.map(l => `- ${l}`).join("\n")}` : "";
  let usefulLinks = "";
  if (isCoding) usefulLinks = `\n\n**💻 Coding Links:**\n- Stack Overflow: https://stackoverflow.com/search?q=${encodeURIComponent(clean)}\n- GeeksforGeeks: https://www.geeksforgeeks.org/search/?q=${encodeURIComponent(clean)}\n- MDN: https://developer.mozilla.org/en-US/search?q=${encodeURIComponent(clean)}\n- W3Schools: https://www.w3schools.com/search/search.php?q=${encodeURIComponent(clean)}`;
  else if (isMath) usefulLinks = `\n\n**🧮 Math Links:**\n- WolframAlpha: https://www.wolframalpha.com/input?i=${encodeURIComponent(clean)}\n- Khan Academy: https://www.khanacademy.org/search?search_again=1&q=${encodeURIComponent(clean)}\n- MathWorld: https://mathworld.wolfram.com/search/?query=${encodeURIComponent(clean)}\n- Symbolab: https://www.symbolab.com/solver?q=${encodeURIComponent(clean)}`;
  return { title: bestTitle, answer: answer + linksText + usefulLinks, raw: bestText, sitesUsed: allBests.map(s => s.site).join(", "), queriesUsed: queries10.length, factsCount: merged.length };
}

// ===== MAIN BRAIN =====
async function getAIRReply(rawQ) {
  const che = rewriteQuestionWithHistory(rawQ);
  let effectiveQ = che.rewritten;
  let displayReason = che.wasRewritten ? `\n\n> 🧠 *Understood as: "${effectiveQ}"*` : "";
  const eq = solveEquation(effectiveQ); if (eq) return eq + displayReason;
  const alg = solveAlgebraV2(effectiveQ); if (alg) return alg + displayReason;
  const mathAns = solveMath(effectiveQ); if (mathAns) return mathAns + displayReason;
  const personal = handlePersonalQuestion(effectiveQ); if (personal) return personal;
  const qClean = effectiveQ.toLowerCase().trim().replace(/[?!.,]/g, "");
  if (["hi","hello","hey","namaste","yo","hii","hello ai"].includes(qClean)) return `## 👋 Hello!\n\nI am **AIR AI**. Ask me anything:\n\n- \`make python game\`\n- \`capital of India\`\n- \`who is Elon Musk\`\n- \`55×55\``;
  let q2 = effectiveQ.toLowerCase().trim().replace(/[?!.,]/g, "").replace(/\s+/g, " ");
  const TYPO = { pythn:"python", pyton:"python", pythoon:"python", gam:"game", gme:"game", javascipt:"javascript", captal:"capital", bharat:"india", banao:"make" };
  let tmp = " " + q2 + " "; for (const k in TYPO) tmp = tmp.split(" "+k+" ").join(" "+TYPO[k]+" "); q2 = tmp.trim();
  const STOP = ["the","is","a","an","what","how","tell","me","about","please","are","you","u","or","if","say"];
  const tokens = q2.split(" ").filter(w => w.length > 1 && !STOP.includes(w));
  document.querySelectorAll(".nn-layer").forEach(l => l.classList.remove("active","done"));
  updateNN({ query: rawQ, source: "Ready" });
  setLayer(1, "active"); await sleep(50); setLayer(1, "done", "✓");
  setLayer(2, "active"); await sleep(50); setLayer(2, "done", "✓");
  setLayer(3, "active"); await sleep(50); updateNN({ tokens: tokens.join(", ") }); setLayer(3, "done", tokens.length + " tokens");
  setLayer(4, "active"); await sleep(50);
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
  const FULL_DB = [...AIR_DB, ...LEARNED_DB];
  for (let s=5;s<=9;s++){ setLayer(s, "active", "Checking..."); await sleep(40); setLayer(s, "done", "✓"); }
  let best = null, bestScore = 0;
  for (const item of FULL_DB) {
    let score = 0;
    for (const key of item.k) {
      const kl = key.toLowerCase();
      if (q2 === kl) score += 100;
      const kWords = (" " + kl + " ").split(" ");
      for (const tok of tokens) { if (kWords.includes(tok)) score += 20; else if (kl.includes(tok) && tok.length > 3) score += 8; }
      if (tokens.length > 0 && tokens.every(t => kl.includes(t))) score += 30;
      const f = sim(q2, kl); if (f > 0.7) score += Math.floor(f * 60);
      if (intent === "MAKE" && kl.includes(lang)) score += 25;
      if (lang === "python" && kl.includes("air") && !kl.includes("python")) score -= 30;
      if (lang === "air" && kl.includes("python") && intent === "MAKE" && !q2.includes("python")) score -= 10;
    }
    if (score > bestScore) { bestScore = score; best = item; }
  }
  if (best && bestScore >= 60) {
    updateNN({ best: best.k[0], finalScore: bestScore, source: "Ready" });
    setLayer(10, "done", "✓");
    const st = document.getElementById("nnStatus"); if (st) { st.textContent = "DONE"; st.className = "nn-status done"; }
    if (best.fact) { const gen = generateFromFact(best.fact, detectQuestionType(effectiveQ)); if (gen) return gen + displayReason; }
    if (Array.isArray(best.a)) return best.a[Math.floor(Math.random() * best.a.length)] + displayReason;
    return best.a + displayReason;
  }
  setLayer(10, "active", "Internet..."); await sleep(80);
  const web = await search10WaysMerge(effectiveQ, CONTEXT);
  if (web) {
    setLayer(10, "done", "✓");
    updateNN({ best: web.title, finalScore: 90, source: "Ready" });
    const st = document.getElementById("nnStatus"); if (st) { st.textContent = "DONE"; st.className = "nn-status done"; }
    const personalWords = ["i am", "my name", "i live", "my age", "my phone", "my address", "my school", "my password", "i love you"];
    const isPersonal = personalWords.some(w => effectiveQ.toLowerCase().includes(w));
    if (!isPersonal) {
      const already = LEARNED_DB.some(item => item.k.includes(q2));
      if (!already) { LEARNED_DB.push({ k: [q2, web.title.toLowerCase()], a: web.answer }); saveLearnedDB(); }
    }
    return web.answer + displayReason;
  }
  setLayer(10, "done", "Not found");
  return `## 🤔 Sorry, I don't know that yet.\n\nTry:\n- \`make python game\`\n- \`capital of India\`\n- \`who is Elon Musk\`\n- \`55×55\``;
}

// ===== BUTTONS =====
async function sendMessage() {
  const text = chatInput.value.trim(); if (!text) return;
  addMsg(text, "user"); chatInput.value = "";
  const typing = addMsg("🧠 Thinking...", "ai"); typing.classList.add("typing");
  try { const reply = await getAIRReply(text); typing.remove(); addMsg(reply, "ai"); saveToHistory(text, reply); }
  catch (e) { typing.remove(); addMsg("## ❌ Error\n\nPlease try again.", "ai"); console.error(e); }
}
if (sendBtn) sendBtn.addEventListener("click", sendMessage);
if (chatInput) chatInput.addEventListener("keydown", (e) => { if (e.key === "Enter") sendMessage(); });
document.querySelectorAll(".quick-btn").forEach(btn => { btn.addEventListener("click", () => { chatInput.value = btn.dataset.q; sendMessage(); }); });
console.log("✅ READY - AIR AI v8.3 Full - Part 1+2+3");
