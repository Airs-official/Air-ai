/* =========================================
   1. CITY + RED LIGHTNING BACKGROUND
   ========================================= */
const canvas = document.getElementById("cityCanvas");
const ctx = canvas.getContext("2d");
let width, height, buildings = [], lightningBolts = [], flashAlpha = 0;

function resizeCanvas() {
  width = canvas.width = window.innerWidth;
  height = canvas.height = window.innerHeight;
  generateCity();
}
function generateCity() {
  buildings = [];
  [0.35, 1.0].forEach((depth, layerIdx) => {
    let x = -40;
    while (x < width + 60) {
      const bWidth = Math.floor(Math.random() * 55) + (layerIdx === 0 ? 60 : 45);
      const bHeight = Math.floor(Math.random() * (height * 0.45)) + (layerIdx === 0 ? height * 0.35 : height * 0.2);
      const cols = Math.floor((bWidth - 14) / 14), rows = Math.floor((bHeight - 20) / 18), windows = [];
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++)
        if (Math.random() < (layerIdx === 0 ? 0.22 : 0.34)) windows.push({ rx: 8 + c * 14, ry: 12 + r * 18, phase: Math.random() * Math.PI * 2 });
      buildings.push({ x, y: height - bHeight, w: bWidth, h: bHeight, depth, shade: layerIdx === 0 ? 6 : Math.floor(Math.random() * 6) + 10, windows });
      x += bWidth - 6;
    }
  });
}
function triggerLightning() {
  let currX = Math.random() * width, currY = 0; const segments = []; const endY = height * 0.72;
  while (currY < endY) { const nextX = currX + (Math.random() - 0.5) * 65; const nextY = currY + Math.random() * 32 + 14; segments.push({ x1: currX, y1: currY, x2: nextX, y2: nextY }); currX = nextX; currY = nextY; }
  lightningBolts.push({ segments, alpha: 1 }); flashAlpha = 0.25;
}
function animateCity(time) {
  ctx.fillStyle = "#060609"; ctx.fillRect(0, 0, width, height);
  if (flashAlpha > 0) { ctx.fillStyle = `rgba(255,20,45,${flashAlpha})`; ctx.fillRect(0, 0, width, height); flashAlpha *= 0.88; if (flashAlpha < 0.005) flashAlpha = 0; }
  if (Math.random() < 0.007) triggerLightning();
  for (let i = lightningBolts.length - 1; i >= 0; i--) {
    const bolt = lightningBolts[i]; ctx.save(); ctx.strokeStyle = `rgba(255,45,70,${bolt.alpha})`; ctx.shadowColor = "#ff1e38"; ctx.shadowBlur = 20; ctx.lineWidth = 2.6; ctx.beginPath();
    bolt.segments.forEach((seg, idx) => { if (idx === 0) ctx.moveTo(seg.x1, seg.y1); ctx.lineTo(seg.x2, seg.y2); }); ctx.stroke(); ctx.restore();
    bolt.alpha -= 0.042; if (bolt.alpha <= 0) lightningBolts.splice(i, 1);
  }
  buildings.forEach(b => {
    ctx.fillStyle = `rgb(${b.shade},${b.shade},${b.shade + 4})`; ctx.fillRect(b.x, b.y, b.w, b.h + 30);
    b.windows.forEach(win => { const glow = (Math.sin(time * 0.002 + win.phase) + 1) / 2; const alpha = 0.14 + glow * 0.82; ctx.fillStyle = `rgba(255,28,52,${alpha.toFixed(2)})`; ctx.fillRect(b.x + win.rx, b.y + win.ry, 7, 10); });
  });
  requestAnimationFrame(animateCity);
}
window.addEventListener("resize", resizeCanvas); resizeCanvas(); requestAnimationFrame(animateCity);

/* =========================================
   2. AIR AI BRAIN - WITH WEB SEARCH
   ========================================= */
const chatMessages = document.getElementById("chatMessages");
const chatInput = document.getElementById("chatInput");
const sendBtn = document.getElementById("sendBtn");

function addMsg(text, who) {
  const div = document.createElement("div");
  div.className = "msg " + who;
  div.textContent = text;
  chatMessages.appendChild(div);
  chatMessages.scrollTop = chatMessages.scrollHeight;
  return div;
}

/* --- AUTO LOAD knowledge/*.json --- */
let gkData = [];
async function loadKnowledge() {
  try {
    const apiUrl = "https://api.github.com/repos/Airs-official/Air-ai/contents/knowledge";
    const res = await fetch(apiUrl);
    const files = await res.json();
    if (!Array.isArray(files)) throw new Error("API failed");
    const jsonFiles = files.filter(f => f.name.endsWith(".json"));
    for (const file of jsonFiles) {
      try {
        const fileRes = await fetch(file.download_url);
        const data = await fileRes.json();
        const items = Array.isArray(data) ? data : data.data || [];
        gkData = gkData.concat(items);
      } catch {}
    }
    console.log("Total Knowledge:", gkData.length);
  } catch {
    try {
      const r = await fetch("knowledge/gk.json");
      gkData = await r.json();
    } catch {}
  }
}
loadKnowledge();

/* --- WEB SEARCH (Wikipedia - Free, No API Key) --- */
async function searchWeb(query) {
  try {
    // Clean query for Wikipedia
    const cleanQ = query.replace(/^(who is|what is|where is|tell me about|what is the)\s+/i, "").trim();

    // 1. Try Wikipedia Summary
    const wikiRes = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(cleanQ)}`);
    if (wikiRes.ok) {
      const data = await wikiRes.json();
      if (data.extract) {
        // Take first 2 sentences only for short answer
        const sentences = data.extract.split(". ").slice(0, 2).join(". ") + ".";
        return sentences + `\n\n(Source: Wikipedia - ${data.title})`;
      }
    }

    // 2. Fallback: DuckDuckGo Instant Answer
    const ddgRes = await fetch(`https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`);
    if (ddgRes.ok) {
      const ddg = await ddgRes.json();
      if (ddg.AbstractText) return ddg.AbstractText + "\n\n(Source: DuckDuckGo)";
    }

    return null;
  } catch (e) {
    console.log("Web search failed:", e);
    return null;
  }
}

/* --- MAIN BRAIN - Now ASYNC --- */
async function getAIRReply(q) {
  const s = q.toLowerCase().trim();

  // 1. FIRST: Check knowledge/gk.json
  if (gkData.length > 0) {
    const found = gkData.find(item => {
      const iq = (item.q || "").toLowerCase();
      return iq === s || s.includes(iq) || iq.includes(s);
    });
    if (found) {
      if (found.type === "dynamic" && found.as_of) {
        return found.a + "\n\n(As of " + found.as_of + ". This can change.)";
      }
      return found.a;
    }
  }

  // 2. SECOND: AIR 1.4.0 replies
  if (s.includes("hello") || s.includes("hi") || s.includes("hey")) return "Hello! I am AIR AI. What do you want to know about AIR 1.4.0?";
  if (s.includes("what is air") || s.includes("air 1.4")) return "AIR 1.4.0 is a programming language by AIRS Official.\n\nWith AIR you can:\n• Make games with SetDisplay()\n• Make UI with drawButton(), drawLabel()\n• Compile to Game.exe with AIGA\n\nExample:\nvar win = SetDisplay()\nWrite(\"Hello AIR!\")";
  if (s.includes("button")) return "To create a button in AIR:\n\nvar button = drawButton()\nbutton.Position = (55, 75)\nbutton.Size = (135, 38)\nbutton.Text = \"CLICK ME\"";
  if (s.includes("game")) return "To create a game in AIR:\n\nLoadLibrary(Render)\nvar win = SetDisplay()\nvar circle = drawCircle()\ncircle.Position = (90, 125)\n\nMove the circle with arrow keys. Use Collides() to check collision.";
  if (s.includes("who made") || s.includes("airs") || s.includes("founder")) return "AIRS Official is an independent studio that builds the AIR 1.4.0 language and the AIGA compiler. The goal is to make game development easy — from a single .airs file to a Game.exe!";
  if (s.includes("loop")) return "Loop in AIR:\n\nvar i = 1\nloop (3) {\n  Write(\"Iteration: \" + i)\n  i++\n}";
  if (s.includes("thank")) return "You are welcome! Do you want to ask anything else about AIR?";
  if (s.includes("bye")) return "Goodbye! See you again on AIRS Official.";

  // 3. THIRD: SEARCH WEB (Wikipedia)
  const webResult = await searchWeb(q);
  if (webResult) return webResult;

  // 4. If nothing found
  return "I understand! I am still learning about '" + q + "'.\n\nRight now I can answer best about AIR 1.4.0, coding and AIRS. Do you want to build a game in AIR?";
}

/* --- SEND MESSAGE - Now uses await --- */
async function sendMessage() {
  const text = chatInput.value.trim();
  if (!text) return;
  addMsg(text, "user");
  chatInput.value = "";
  const typing = addMsg("AIR AI is searching...", "ai");
  typing.classList.add("typing");
  const reply = await getAIRReply(text);
  typing.remove();
  addMsg(reply, "ai");
}

sendBtn.addEventListener("click", sendMessage);
chatInput.addEventListener("keydown", e => { if (e.key === "Enter") sendMessage(); });
document.querySelectorAll(".quick-btn").forEach(btn => {
  btn.addEventListener("click", () => { chatInput.value = btn.dataset.q; sendMessage(); });
});
