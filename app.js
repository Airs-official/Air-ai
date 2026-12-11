// =========================================
// AIR AI v8.2 - FINAL app.js - FRONTEND ONLY
// No Python Backend, No Personal Info, No Project Leak
// Features: Math BODMAS + DAA + GAA + M10A (10 Sites) + RVA
// =========================================
console.log("AIR AI v8.2 FRONTEND ONLY LOADED");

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

// ===== DB SYSTEM =====
let AIR_DB = [];
let LEARNED_DB = [];
try { LEARNED_DB = JSON.parse(localStorage.getItem("air_learned_db") || "[]"); } catch { LEARNED_DB = []; }

function saveLearnedDB() {
  try { localStorage.setItem("air_learned_db", JSON.stringify(LEARNED_DB)); } catch {}
  console.log("Saved Learned DB:", LEARNED_DB.length);
}

async function loadKnowledge() {
  try {
    const res = await fetch("knowledge/index.json");
    if (!res.ok) throw new Error("No folder " + res.status);
    const idx = await res.json();
    for (const f of idx) {
      try {
        const d = await (await fetch("knowledge/" + f)).json();
        AIR_DB = AIR_DB.concat(d);
        console.log("Loaded:", f, d.length);
      } catch {}
    }
    console.log("Total Local DB:", AIR_DB.length);
  } catch (e) {
    console.log("No knowledge/ folder - Internet + Learned mode:", e.message);
  }
  const el = document.getElementById("nnDbSize");
  if (el) el.textContent = "Ready";
  const src = document.getElementById("nnSource");
  if (src) src.textContent = "Ready";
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

// ===== MATH SOLVER - BODMAS + × ÷ % + Brackets =====
function solveAlgebra(rawQ) {
  let q = rawQ.toLowerCase();
  // If has a/b variables + numbers + operators, but no "a=2" values
  if (/[ab]/.test(q) && /\d/.test(q) && /[+\-×*/÷]/.test(q) && !q.includes("a=") && !q.includes("b=")) {
    // Check if it's like "8a+5b" - not "capital" etc
    const cleaned = q.replace(/what is|calculate|solve|find|value of/g, "");
    if (/[ab]/.test(cleaned) && /\d/.test(cleaned)) {
      return `## 🧮 Algebra - Need Values\n\nYou wrote: **${rawQ}**\n\nThis has variables **a** and **b**, but no values given.\n\n**Give me like:**\n- \`a=2, b=3, solve 8a+5b\`\n- \`If a=2 b=3, what is 8a+5b?\``;
    }
  }
  // With values: a=2, b=3, solve 8a+5b
  if (q.includes("a=") && q.includes("b=")) {
    try {
      const aMatch = q.match(/a\s*=\s*(\d+)/);
      const bMatch = q.match(/b\s*=\s*(\d+)/);
      if (aMatch && bMatch) {
        const aVal = Number(aMatch[1]);
        const bVal = Number(bMatch[1]);
        let exprPart = q.split("solve")[1] || q.split("what is")[1] || "";
        exprPart = exprPart.trim().replace(/×/g, "*").replace(/÷/g, "/").replace(/\[|{/g, "(").replace(/\]|}/g, ")");
        // Replace a,b with values: 8a -> 8*2
        exprPart = exprPart.replace(/(\d)a/g, "$1*" + aVal).replace(/(\d)b/g, "$1*" + bVal).replace(/\ba\b/g, String(aVal)).replace(/\bb\b/g, String(bVal)).replace(/\s+/g, "");
        exprPart = exprPart.replace(/(\d)\(/g, "$1*(").replace(/\)(\d)/g, ")*$1");
        if (/^[0-9+\-*/().]+$/.test(exprPart)) {
          const result = Function('"use strict"; return (' + exprPart + ')')();
          return `## 🧮 Algebra Answer\n\n**a=${aVal}, b=${bVal}**\n\n**${rawQ} = ${result}**`;
        }
      }
    } catch {}
  }
  return null;
}

function solveMath(rawQ) {
  let q = rawQ.toLowerCase().trim();
  let expr = q.replace(/what is|calculate|solve|find|value of|equals?|=/gi, "").replace(/,/g, "").trim();
  if (!/\d/.test(expr)) return null;
  if (/[a-z]{4,}/.test(expr)) return null; // Has words like "capital" -> not math
  // If has a/b variables, let algebra handle it
  const exprNoMathWords = expr.replace(/what is|calculate|solve/g, "");
  if (/[a-z]/.test(exprNoMathWords)) return null;

  expr = expr.replace(/×/g, "*").replace(/x/g, "*").replace(/÷/g, "/").replace(/–|—/g, "-").replace(/\[|{/g, "(").replace(/\]|}/g, ")").replace(/%/g, "/100").replace(/\s+/g, "");
  expr = expr.replace(/(\d)\(/g, "$1*(").replace(/\)(\d)/g, ")*$1").replace(/\)\(/g, ")*(");
  if (!/^[0-9+\-*/().]+$/.test(expr)) return null;
  if (expr.length < 2 || expr.length > 100) return null;
  // Must have at least one operator
  if (!/[+\-*/]/.test(expr)) return null;
  try {
    const result = Function('"use strict"; return (' + expr + ')')();
    if (typeof result !== "number" || !isFinite(result)) return null;
    let pretty = Math.round(result * 1000000) / 1000000;
    return `## 🧮 Math Answer\n\n**${rawQ} = ${pretty}**\n\n**Steps (BODMAS):** Brackets → \`× ÷\` → \`+ -\``;
  } catch { return null; }
}

// ===== PRIVACY - NO PERSONAL INFO =====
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

// ===== DAA - DETECT QUESTION TYPE =====
function detectQuestionType(q) {
  const low = q.toLowerCase();
  if (low.startsWith("who")) return "WHO";
  if (low.startsWith("where")) return "WHERE";
  if (low.startsWith("when")) return "WHEN";
  if (low.includes("how many") || low.includes("how much")) return "NUMBER";
  if (low.startsWith("what")) return "WHAT";
  if (low.startsWith("which")) return "WHICH";
  if (low.startsWith("how")) return "HOW";
  return "GENERAL";
}

// ===== GAA - GENERATIVE ANSWER ALGORITHM =====
// Generates NEW sentence every time from FACT, not predefined
const GAA_VERBS = ["is", "has been", "currently serves as", "works as", "is currently", "is serving as"];
const GAA_LEAD = ["leading", "running", "in charge of", "heading", "managing"];
const GAA_OPENERS = ["", "", "So, ", "Basically, ", "Short answer: ", "You know what? ", "As of now, ", "Right now, "];
const GAA_CLOSERS = ["", "", " Pretty cool, right?", " That's the current status.", " Hope that helps!", ""];

function generateFromFact(fact, qType) {
  const subject = fact.subject || "";
  const role = fact.role || "";
  const place = fact.place || "";
  const since = fact.since || "";
  const extra = fact.extra || "";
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
  const sentence = patterns[Math.floor(Math.random() * patterns.length)]();
  return `## ✅ ${subject}\n\n${sentence}`;
}

function generateFromText(title, text, qType) {
  if (!text) return `## ✅ ${title}\n\n**${title}** is a well-known topic.`;
  const sentences = text.split(". ").map(s => s.trim()).filter(s => s.length > 10);
  if (sentences.length === 0) return `## ✅ ${title}\n\n**${title}** is a well-known topic.`;
  const first = sentences[0];
  const yearMatch = first.match(/\b(19|20)\d{2}\b/);
  const year = yearMatch ? yearMatch[0] : "";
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
  const sentence = patterns[Math.floor(Math.random() * patterns.length)]();
  return `## ✅ ${title}\n\n${sentence}`;
}

// ===== M10A - MULTI-SOURCE 10 SITES (FRONTEND ONLY) =====
async function fetchSite(url, parser) {
  try {
    const r = await fetch(url);
    if (!r.ok) return null;
    const data = await r.json();
    return parser(data);
  } catch { return null; }
}

async function fetchAll10Sites(query, clean) {
  const tasks = [
    fetchSite(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(clean)}`, d => d.extract ? { site: "Wikipedia", title: d.title, text: d.extract, weight: 10 } : null),
    fetchSite(`https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(clean)}&language=en&format=json&origin=*`, d => d.search?.[0] ? { site: "Wikidata", title: d.search[0].label, text: d.search[0].description || "", weight: 10 } : null),
    fetchSite(`https://dbpedia.org/data/${encodeURIComponent(clean.replace(/ /g, "_"))}.json`, d => {
      try {
        const key = Object.keys(d)[0]; if (!key) return null;
        const abs = d[key]?.["http://dbpedia.org/ontology/abstract"]?.find(x => x.lang === "en");
        return abs ? { site: "DBpedia", title: clean, text: abs.value, weight: 9 } : null;
      } catch { return null; }
    }),
    fetchSite(`https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&origin=*`, d => d.AbstractText ? { site: "DuckDuckGo", title: d.Heading || query, text: d.AbstractText, weight: 8 } : null),
    fetchSite(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(clean)}&format=json&origin=*&srlimit=3`, d => d.query?.search?.[0] ? { site: "WikiSearch", title: d.query.search[0].title, text: d.query.search[0].snippet.replace(/<[^>]*>/g, ""), weight: 7 } : null),
    fetchSite(`https://en.wikipedia.org/api/rest_v1/page/mobile-sections/${encodeURIComponent(clean)}`, d => {
      try {
        const lead = d.lead?.sections?.[0]?.text || "";
        const cleanText = lead.replace(/<[^>]*>/g, "").slice(0, 500);
        return cleanText ? { site: "WikiSections", title: clean, text: cleanText, weight: 8 } : null;
      } catch { return null; }
    }),
    fetchSite(`https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&origin=*`, d => {
      const rel = d.RelatedTopics?.find(t => t.Text);
      return rel ? { site: "DDG-Related", title: query, text: rel.Text, weight: 6 } : null;
    }),
    fetchSite(`https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(query)}&language=en&format=json&origin=*`, d => d.search?.[0]?.description ? { site: "Wikidata-2", title: d.search[0].label, text: d.search[0].description, weight: 9 } : null),
    fetchSite(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(query)}`, d => d.extract ? { site: "Wikipedia-2", title: d.title, text: d.extract, weight: 8 } : null),
    fetchSite(`https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(clean)}&limit=3&format=json&origin=*`, d => d[2]?.[0] ? { site: "WikiOpenSearch", title: d[1][0], text: d[2][0], weight: 6 } : null)
  ];
  const results = await Promise.allSettled(tasks);
  const sites = results.filter(r => r.status === "fulfilled" && r.value).map(r => r.value);
  console.log(`M10A: Got ${sites.length}/10 sites`);
  return sites;
}

function matchAndMerge(sites, qType) {
  let allSents = [];
  sites.forEach(s => {
    s.text.split(". ").forEach(sent => {
      sent = sent.trim();
      if (sent.length > 15 && sent.length < 300) allSents.push({ sentence: sent, site: s.site, weight: s.weight });
    });
  });
  const scored = allSents.map(item => {
    let score = item.weight;
    const words = item.sentence.toLowerCase().split(" ").filter(w => w.length > 3);
    allSents.forEach(other => {
      if (other.site === item.site) return;
      let common = words.filter(w => other.sentence.toLowerCase().includes(w)).length;
      if (common >= 3) score += 5;
    });
    return { ...item, score };
  });
  scored.sort((a, b) => b.score - a.score);
  const used = new Set();
  const merged = [];
  for (const item of scored) {
    const key = item.sentence.toLowerCase().split(" ").slice(0, 3).join(" ");
    if (used.has(key)) continue;
    if (qType === "WHO" && item.sentence.toLowerCase().startsWith("the ") && merged.length > 0) continue;
    used.add(key);
    merged.push(item);
    if (merged.length >= 3) break;
  }
  return merged;
}

async function searchInternetMulti10(query) {
  const qType = detectQuestionType(query);
  const clean = query.replace(/^(who is|what is|where is|when is|tell me about|how to|make)\s+/i, "").trim();
  const sites = await fetchAll10Sites(query, clean);
  if (sites.length === 0) return null;
  const merged = matchAndMerge(sites, qType);
  const wikidata = sites.find(s => s.site === "Wikidata");
  const bestTitle = wikidata ? wikidata.title : sites[0].title;
  const bestText = merged.length > 0 ? merged.map(m => m.sentence).join(". ") : sites[0].text;
  const answer = generateFromText(bestTitle, bestText, qType);
  return { title: bestTitle, answer, raw: bestText, sitesUsed: sites.map(s => s.site).join(", "), factsCount: merged.length };
}

// ===== MAIN BRAIN =====
async function getAIRReply(rawQ) {
  // 0. ALGEBRA - Need values
  const alg = solveAlgebra(rawQ);
  if (alg) return alg;

  // 1. MATH - BODMAS (Before everything, so 55x55 works)
  const mathAns = solveMath(rawQ);
  if (mathAns) return mathAns;

  // 2. PRIVACY
  const personal = handlePersonalQuestion(rawQ);
  if (personal) return personal;

  // 3. GREETING - Only if whole message is greeting
  const qClean = rawQ.toLowerCase().trim().replace(/[?!.,]/g, "");
  if (["hi","hello","hey","namaste","yo","hii","hello ai"].includes(qClean)) {
    return `## 👋 Hello!\n\nI am **AIR AI**. Ask me anything:\n\n- \`make python game\`\n- \`capital of India\`\n- \`who is Elon Musk\`\n- \`55×55\``;
  }

  // 4. NORMALIZE
  let q2 = rawQ.toLowerCase().trim().replace(/[?!.,]/g, "").replace(/\s+/g, " ");
  const TYPO = { pythn:"python", pyton:"python", pythoon:"python", gam:"game", gme:"game", javascipt:"javascript", captal:"capital", bharat:"india", banao:"make" };
  let tmp = " " + q2 + " ";
  for (const k in TYPO) tmp = tmp.split(" "+k+" ").join(" "+TYPO[k]+" ");
  q2 = tmp.trim();
  const STOP = ["the","is","a","an","what","how","tell","me","about","please","are","you","u","or","if","say"];
  const tokens = q2.split(" ").filter(w => w.length > 1 && !STOP.includes(w));

  // Neural UI
  document.querySelectorAll(".nn-layer").forEach(l => l.classList.remove("active","done"));
  updateNN({ query: rawQ, source: "Ready" });
  setLayer(1, "active"); await sleep(60); setLayer(1, "done", "✓");
  setLayer(2, "active"); await sleep(60); setLayer(2, "done", "✓");
  setLayer(3, "active"); await sleep(60); updateNN({ tokens: tokens.join(", ") }); setLayer(3, "done", tokens.length + " tokens");
  setLayer(4, "active"); await sleep(60);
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

  // ===== STAGE 1: SEARCH DB =====
  const FULL_DB = [...AIR_DB, ...LEARNED_DB];
  for (let s=5;s<=9;s++){ setLayer(s, "active", "Checking..."); await sleep(50); setLayer(s, "done", "✓"); }

  let best = null, bestScore = 0;
  for (const item of FULL_DB) {
    let score = 0;
    for (const key of item.k) {
      const kl = key.toLowerCase();
      if (q2 === kl) score += 100;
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

    // GAA: If fact exists, GENERATE new answer (not predefined)
    if (best.fact) {
      const gen = generateFromFact(best.fact, detectQuestionType(rawQ));
      if (gen) return gen;
    }
    // If array of answers, pick random
    if (Array.isArray(best.a)) {
      return best.a[Math.floor(Math.random() * best.a.length)];
    }
    // Single answer - clean only
    return best.a;
  }

  // ===== STAGE 2: INTERNET - 10 SITES + MERGE + GENERATE =====
  setLayer(10, "active", "Internet..."); await sleep(100);
  const web = await searchInternetMulti10(rawQ);
  if (web) {
    console.log("STAGE 2 FOUND:", web.title, "Sites:", web.sitesUsed);
    setLayer(10, "done", "✓");
    updateNN({ best: web.title, finalScore: 90, source: "Ready" });
    const st = document.getElementById("nnStatus"); if (st) { st.textContent = "DONE"; st.className = "nn-status done"; }

    // STAGE 3: STORE SILENTLY - Only general knowledge, never personal
    const personalWords = ["i am", "my name", "i live", "my age", "my phone", "my address", "my school", "my password", "i love you"];
    const isPersonal = personalWords.some(w => rawQ.toLowerCase().includes(w));
    if (!isPersonal) {
      const already = LEARNED_DB.some(item => item.k.includes(q2));
      if (!already) {
        LEARNED_DB.push({ k: [q2, web.title.toLowerCase()], a: web.answer });
        saveLearnedDB();
      }
    }
    return web.answer;
  }

  // ===== NOT FOUND =====
  setLayer(10, "done", "Not found");
  return `## 🤔 Sorry, I don't know that yet.\n\nTry:\n- \`make python game\`\n- \`capital of India\`\n- \`who is Elon Musk\`\n- \`55×55\``;
}

// ===== BUTTONS =====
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

console.log("✅ READY - Frontend Only, Math + DAA + GAA + M10A");
