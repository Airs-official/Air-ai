/* =========================================
   AIR AI v8 - BUTTON FIXED VERSION
   Works even if knowledge/ fails, even on file://
   ========================================= */

// Wait for HTML to load FIRST - This fixes 90% button issues
document.addEventListener("DOMContentLoaded", () => {

  const chatMessages = document.getElementById("chatMessages");
  const chatInput = document.getElementById("chatInput");
  const sendBtn = document.getElementById("sendBtn");

  console.log("DEBUG - chatMessages:", !!chatMessages);
  console.log("DEBUG - chatInput:", !!chatInput);
  console.log("DEBUG - sendBtn:", !!sendBtn);

  if (!chatMessages || !chatInput || !sendBtn) {
    alert("ERROR: HTML IDs not found! Check index.html - ids must be chatMessages, chatInput, sendBtn");
    return;
  }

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

  // ===== NEURAL UI - Safe (won't crash if UI missing) =====
  function setLayerActive(n, t="...") {
    const el = document.getElementById("layer" + n);
    if (!el) return;
    document.querySelectorAll(".nn-layer").forEach(l => l.classList.remove("active"));
    el.classList.add("active");
    const s = document.getElementById("score" + n); if (s) s.textContent = t;
    const st = document.getElementById("nnStatus"); if (st) { st.textContent = "THINKING - LAYER " + n; st.className = "nn-status active"; }
  }
  function setLayerDone(n, t) {
    const el = document.getElementById("layer" + n);
    if (el) { el.classList.remove("active"); el.classList.add("done"); }
    const s = document.getElementById("score" + n); if (s) s.textContent = t;
  }
  function updateNN(o) {
    const set = (id, val) => { const e = document.getElementById(id); if (e && val !== undefined) e.textContent = val; };
    if (o.query) set("nnQuery", o.query);
    if (o.tokens) set("nnTokens", o.tokens);
    if (o.intent) set("nnIntent", o.intent);
    if (o.lang) set("nnLang", o.lang);
    if (o.best) set("nnBest", o.best);
    if (o.finalScore !== undefined) { set("nnFinal", o.finalScore); const bar = document.getElementById("nnBarFill"); if (bar) bar.style.width = Math.min(o.finalScore, 100) + "%"; }
    if (o.source) set("nnSource", o.source);
    if (o.dbSize !== undefined) set("nnDbSize", o.dbSize);
  }
  function resetNN() {
    document.querySelectorAll(".nn-layer").forEach(l => l.classList.remove("active", "done"));
    for (let i=1;i<=10;i++){ const s=document.getElementById("score"+i); if(s) s.textContent="-"; }
    const bar = document.getElementById("nnBarFill"); if (bar) bar.style.width = "0%";
    const st=document.getElementById("nnStatus"); if(st){ st.textContent="IDLE"; st.className="nn-status idle"; }
  }
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));

  // ===== FALLBACK DB - Works even if knowledge/ fails =====
  // If fetch fails (file://), this DB still makes buttons work!
  let AIR_DB = [
    { k: ["hello", "hi", "hey"], a: "## 👋 Hello!\n\nI am **AIR AI**. Try `make python game` or `capital of India`" },
    { k: ["capital of india"], a: "## ✅ Answer\n\n**New Delhi** is capital of India." },
    { k: ["python game", "python guessing"], a: "## 🐍 Python - Guessing Game\n\n```python\nimport random\nnum = random.randint(1, 100)\nprint(\"Guess 1 to 100!\")\nwhile True:\n    guess = int(input(\"Your guess: \"))\n    if guess == num:\n        print(\"🎉 You Win!\")\n        break\n    print(\"Too Low!\" if guess < num else \"Too High!\")\n```" },
    { k: ["air game"], a: "## 🎮 AIR - Circle Game\n\n```airs\nLoadLibrary(Render)\nvar win = SetDisplay()\nvar circle = drawCircle()\ncircle.Position = (90, 125)\n```" },
    { k: ["what is air"], a: "## 🎮 What is AIR 1.4.0?\n\n**AIR 1.4.0** is a programming language by **AIRS Official**." },
    { k: ["who is elon musk"], a: "## 📚 Elon Musk\n\n**Elon Musk** is CEO of Tesla and SpaceX. (From Local DB - Internet will give more detail if online)" }
  ];

  // Try to load knowledge/ - but DON'T crash if it fails
  async function loadKnowledge() {
    try {
      const idx = await (await fetch("knowledge/index.json")).json();
      for (const f of idx) {
        try { const d = await (await fetch("knowledge/" + f)).json(); AIR_DB = AIR_DB.concat(d); } catch {}
      }
      console.log("Total DB:", AIR_DB.length);
      updateNN({ dbSize: AIR_DB.length });
    } catch (e) {
      console.log("knowledge/ not loaded (file:// mode) - using fallback DB, buttons still work. Error:", e.message);
      updateNN({ dbSize: AIR_DB.length });
    }
  }
  loadKnowledge();

  function lev(a,b){ const m=Array.from({length:b.length+1},(_,i)=>[i]); for(let j=0;j<=a.length;j++)m[0][j]=j; for(let i=1;i<=b.length;i++)for(let j=1;j<=a.length;j++)m[i][j]=Math.min(m[i-1][j]+1,m[i][j-1]+1,m[i-1][j-1]+(b[i-1]===a[j-1]?0:1)); return m[b.length][a.length]; }
  function sim(a,b){ return 1 - lev(a.toLowerCase(),b.toLowerCase())/Math.max(a.length,b.length); }
  let MEMORY = { history:[], lastTopic:"", lastLang:"air" };

  async function searchInternet(query) {
    const clean = query.replace(/^(who is|what is|where is|tell me about|how to|make)\s+/i,"").trim();
    try {
      const r = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(clean)}`);
      if (r.ok) { const d = await r.json(); if (d.extract) return `## 📚 ${d.title}\n\n${d.extract.split(". ").slice(0,3).join(". ")}.\n\n> **Source:** Wikipedia (Live)`; }
    } catch {}
    return null;
  }

  async function denseNetwork(rawQ) {
    resetNN();
    updateNN({ query: rawQ, dbSize: AIR_DB.length, source: "Local" });
    setLayerActive(1, "..."); await sleep(150);
    let q1 = rawQ.toLowerCase().trim().replace(/[?!.,]/g,"").replace(/\s+/g," ");
    setLayerDone(1, "✓");
    setLayerActive(2, "..."); await sleep(150);
    const TYPO = { pythn:"python", pyton:"python", gam:"game", captal:"capital", bharat:"india" };
    let q2 = " " + q1 + " ";
    for (const k in TYPO) q2 = q2.split(" "+k+" ").join(" "+TYPO[k]+" ");
    q2 = q2.trim();
    setLayerDone(2, "✓");
    setLayerActive(3, "..."); await sleep(150);
    const STOP = ["the","is","a","an","what","how","tell","me","about","please"];
    let tokens = q2.split(" ").filter(w => w.length > 1 && !STOP.includes(w));
    updateNN({ tokens: tokens.join(", ") });
    setLayerDone(3, tokens.length + " tokens");
    setLayerActive(4, "..."); await sleep(150);
    let intent = "GENERAL";
    if (/(make|create|build|code|game)/.test(q2)) intent = "MAKE";
    else if (/(what|define|explain)/.test(q2)) intent = "EXPLAIN";
    else if (/(who)/.test(q2)) intent = "WHO";
    else if (/(where|capital)/.test(q2)) intent = "WHERE";
    let lang = q2.includes("python") ? "python" : q2.includes("air") ? "air" : q2.includes("javascript") ? "javascript" : MEMORY.lastLang;
    updateNN({ intent, lang });
    setLayerDone(4, intent + " / " + lang);
    for (let step=5; step<=9; step++){ setLayerActive(step, "scoring..."); await sleep(120); setLayerDone(step, "✓"); }

    let best = null, bestScore = 0;
    for (const item of AIR_DB) {
      let score = 0;
      for (const key of item.k) {
        const kl = key.toLowerCase();
        if (q2 === kl) score += 100;
        for (const tok of tokens) if (kl.includes(tok)) score += 15;
        if (tokens.length>0 && tokens.every(t=>kl.includes(t)||q2.includes(t))) score += 30;
        const fuzzy = sim(q2, kl);
        if (fuzzy > 0.6) score += Math.floor(fuzzy*60);
        if (intent==="MAKE" && lang!=="none") {
          if (kl.includes(lang)) score += 25;
          if (lang==="python" && kl.includes("air") && !kl.includes("python")) score -= 30;
        }
      }
      if (score > bestScore) { bestScore = score; best = item; }
    }
    if (best && bestScore >= 35) {
      MEMORY.lastTopic = best.k[0];
      updateNN({ best: best.k[0], finalScore: bestScore, source: "Local DB" });
      setLayerActive(10, "skip"); await sleep(100); setLayerDone(10, "Local ✓");
      const st=document.getElementById("nnStatus"); if(st){ st.textContent="DONE ✓ LOCAL"; st.className="nn-status done"; }
      return { type:"LOCAL", answer: best.a, score: bestScore };
    }
    setLayerActive(10, "Internet..."); await sleep(200);
    const web = await searchInternet(rawQ);
    setLayerDone(10, web ? "Found ✓" : "Not found");
    if (web) { AIR_DB.push({k:[q2], a:web}); updateNN({ best:"Wikipedia", finalScore:90, source:"Internet" }); return { type:"INTERNET", answer: web }; }
    return { type:"NONE", answer:null };
  }

  async function getAIRReply(rawQ) {
    const math = rawQ.toLowerCase().replace(/what is|calculate|solve/g,"").trim();
    try { if (/^[0-9+\-*/(). ]+$/.test(math) && math.length>2) return `## 🧮 Math Answer\n\n**${math} = ${eval(math)}**`; } catch {}
    const result = await denseNetwork(rawQ);
    if (result.type==="LOCAL") return result.answer + `\n\n---\n> 🧠 **Dense Score:** ${result.score}`;
    if (result.type==="INTERNET") return result.answer;
    return `## 🤔 Not Found — "${rawQ}"\n\nTry: \`make python game\` • \`capital of India\` • \`who is Elon Musk\``;
  }

  // ===== BUTTONS - THE FIX =====
  // 1. Send Button
  sendBtn.addEventListener("click", () => {
    console.log("Send clicked!");
    sendMessage();
  });

  // 2. Enter Key
  chatInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { console.log("Enter pressed"); sendMessage(); }
  });

  // 3. Quick Buttons
  const quickBtns = document.querySelectorAll(".quick-btn");
  console.log("Quick buttons found:", quickBtns.length);
  quickBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      console.log("Quick clicked:", btn.dataset.q);
      chatInput.value = btn.dataset.q;
      sendMessage();
    });
  });

  // 4. Neural Toggle Button (if exists)
  const toggleBtn = document.querySelector(".nn-toggle");
  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      const layers = document.getElementById("nnLayers");
      const info = document.querySelector(".nn-info");
      if (layers) layers.classList.toggle("hidden");
      if (info) info.classList.toggle("hidden");
      toggleBtn.innerText = toggleBtn.innerText === "Hide Network" ? "Show Network" : "Hide Network";
    });
  }

  async function sendMessage() {
    const text = chatInput.value.trim();
    console.log("sendMessage:", text);
    if (!text) { console.log("Empty - not sending"); return; }
    addMsg(text, "user");
    chatInput.value = "";
    const typing = addMsg("🧠 Neural Network is thinking...", "ai");
    typing.classList.add("typing");
    try {
      const reply = await getAIRReply(text);
      typing.remove();
      addMsg(reply, "ai");
    } catch (e) {
      typing.remove();
      addMsg("## ❌ Error\n\n" + e.message + "\n\nCheck console (F12) for details.", "ai");
      console.error(e);
    }
  }

  // Make sendMessage global for testing in console
  window.testSend = () => { chatInput.value = "hello"; sendMessage(); };

  console.log("✅ AIR AI Loaded - All buttons attached!");
  addMsg("## ✅ System Ready\n\nButtons fixed! Try typing **hello** and pressing **Send**.", "ai");

});
