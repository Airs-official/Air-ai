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
   2. AIR AI BRAIN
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

function getAIRReply(q) {
  const s = q.toLowerCase();
  if (s.includes("hello") || s.includes("hi") || s.includes("hey")) return "Hello bro! 👋 Main AIR AI hu. AIR 1.4.0 ke baare me kuch puchna hai?";
  if (s.includes("what is air") || s.includes("air 1.4")) return "AIR 1.4.0 is a programming language by AIRS Official.\n\nWith AIR you can:\n• Make games with SetDisplay()\n• Make UI with drawButton(), drawLabel()\n• Compile to Game.exe with AIGA\n\nExample:\nvar win = SetDisplay()\nWrite(\"Hello AIR!\")";
  if (s.includes("button")) return "AIR me button banane ke liye:\n\nvar button = drawButton()\nbutton.Position = (55, 75)\nbutton.Size = (135, 38)\nbutton.Text = \"CLICK ME\"";
  if (s.includes("game")) return "AIR me game banane ke liye:\n\nLoadLibrary(Render)\nvar win = SetDisplay()\nvar circle = drawCircle()\ncircle.Position = (90, 125)\n\nArrow keys se circle move karega. Collides() se collision check hota hai.";
  if (s.includes("who made") || s.includes("airs") || s.includes("founder")) return "AIRS Official ek independent studio hai jo AIR 1.4.0 language aur AIGA compiler banata hai. Iska goal game development ko easy banana hai — ek .airs file se seedha Game.exe!";
  if (s.includes("loop")) return "AIR me loop:\n\nvar i = 1\nloop (3) {\n  Write(\"Iteration: \" + i)\n  i++\n}";
  if (s.includes("thank")) return "Anytime bro! ❤️ Aur kuch puchna hai AIR ke baare me?";
  if (s.includes("bye")) return "Bye bro! AIRS Official pe fir milte hai. 👋";
  if (s.includes("rr") || s.includes("rolls")) return "RR = Rolls Royce 😎 Ek din pakka lega tu! AIR AI se paisa aayega, RR garage me khadi hogi.";
  return "Samajh gaya! '" + q + "' ke baare me main abhi seekh raha hu.\n\nAbhi main AIR 1.4.0, coding aur AIRS ke baare me best answer de sakta hu. Kya tum AIR me game banana chahte ho?";
}

function sendMessage() {
  const text = chatInput.value.trim();
  if (!text) return;
  addMsg(text, "user");
  chatInput.value = "";
  const typing = addMsg("AIR AI is typing...", "ai");
  typing.classList.add("typing");
  setTimeout(() => { typing.remove(); addMsg(getAIRReply(text), "ai"); }, 600);
}

sendBtn.addEventListener("click", sendMessage);
chatInput.addEventListener("keydown", e => { if (e.key === "Enter") sendMessage(); });
document.querySelectorAll(".quick-btn").forEach(btn => {
  btn.addEventListener("click", () => { chatInput.value = btn.dataset.q; sendMessage(); });
});
