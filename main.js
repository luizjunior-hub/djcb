// ===== CONFIGURAÇÃO =====
const CONFIG = {
  whatsapp: "5516988393643",              // DDI + DDD + número, só dígitos
  soundcloud: "https://soundcloud.com/dj-cb-772315274",  // link do perfil no SoundCloud
  reels: [
    "https://www.instagram.com/reel/DgyMdtAtXpv/",
    "https://www.instagram.com/reel/Db3-F39N1r4/",
    "https://www.instagram.com/reel/DdpPukXtzJk/",
  ],
};

// Botões com data-wa => link do WhatsApp com mensagem pronta
document.querySelectorAll("[data-wa]").forEach((el) => {
  el.href = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(el.dataset.wa)}`;
  el.target = "_blank";
  el.rel = "noopener";
});
const scLink = document.getElementById("soundcloud");
if (scLink) scLink.href = CONFIG.soundcloud;

// ===== Reels do Instagram (links em CONFIG.reels) =====
(() => {
  const box = document.getElementById("reels-box");
  if (!box) return;
  const urls = (CONFIG.reels || []).map((u) => {
    const m = String(u).match(/instagram\.com\/(reels?|p|tv)\/([\w-]+)/);
    return m ? `https://www.instagram.com/${m[1] === "reels" ? "reel" : m[1]}/${m[2]}/` : null;
  }).filter(Boolean);
  if (!urls.length) return;
  box.innerHTML = urls.map((u) =>
    `<blockquote class="instagram-media" data-instgrm-permalink="${u}?utm_source=ig_embed&amp;utm_campaign=loading" data-instgrm-version="14"><a href="${u}" target="_blank" rel="noopener">Ver no Instagram</a></blockquote>`
  ).join("");
  const load = () => { const s = document.createElement("script"); s.async = true; s.src = "https://www.instagram.com/embed.js"; document.body.appendChild(s); };
  if ("IntersectionObserver" in window)
    new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); load(); } }, { rootMargin: "400px" }).observe(box);
  else load();
})();

// ===== Formulário de orçamento => mensagem pronta no WhatsApp =====
(() => {
  const form = document.getElementById("quote"), err = document.getElementById("quote-err");
  if (!form) return;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const f = new FormData(form);
    const nome = (f.get("nome") || "").trim(), cidade = (f.get("cidade") || "").trim();
    if (!nome || !cidade) { err.hidden = false; return; }
    err.hidden = true;
    const d = f.get("data");
    const data = d ? d.split("-").reverse().join("/") : "a definir";
    const msg = `Fala CB! Quero um orçamento.\nNome: ${nome}\nEvento: ${f.get("tipo")}\nData: ${data}\nCidade: ${cidade}`;
    window.open(`https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
  });
})();

// ===== Botão flutuante: só aparece depois do hero e some na seção de contratar =====
(() => {
  const fab = document.querySelector(".fab"), hero = document.querySelector(".hero"), cta = document.getElementById("contratar");
  if (!fab || !("IntersectionObserver" in window)) return;
  let inHero = true, inCta = false;
  const upd = () => fab.classList.toggle("on", !inHero && !inCta);
  new IntersectionObserver(([e]) => { inHero = e.isIntersecting; upd(); }, { threshold: 0.15 }).observe(hero);
  new IntersectionObserver(([e]) => { inCta = e.isIntersecting; upd(); }, { threshold: 0.2 }).observe(cta);
})();

// ===== CANVAS: carrossel de fotos no hero + disco que percorre a página =====
(() => {
  const hero = document.querySelector(".hero");
  const cvH = document.getElementById("hero-cv"), cH = cvH.getContext("2d");
  const cvD = document.getElementById("disc-cv"), cD = cvD.getContext("2d");
  const imgs = [...document.querySelectorAll("#hero-imgs img")];
  const logo = new Image(); logo.src = "logo-djcb-disco.png";
  logo.onload = () => { if (W) drawDisc(); };
  const dotsBox = document.querySelector(".dots");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const WINE = "122,31,46", MUSTARD = "217,164,65", BG = "#0c0d0f", INK = "#1a1204";
  const FONT = getComputedStyle(document.body).fontFamily;
  const FADE = 900, EVERY = 4500;                       // troca de foto (ms)
  const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ss = (t) => t * t * (3 - 2 * t);
  const lerp = (a, b, t) => a + (b - a) * t;

  let W, H, HH, D, ang = 0, spin = 0, lastY = scrollY;
  let cur = 0, prev = -1, t0 = 0, fading = false, timer, heroVisible = true;

  function resize() {
    D = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight; HH = hero.clientHeight;
    cvD.width = W * D; cvD.height = H * D;
    cvH.width = W * D; cvH.height = HH * D;
  }

  function geo() {
    const mobile = W < 760;
    const ph = HH * (mobile ? 0.8 : 0.96);
    const pw0 = ph * 0.667;                              // largura de referência (todas as fotos são ~2:3)
    const cx = W * (mobile ? 0.5 : 0.68);
    return { ph, cx, top: HH - ph + 16,
      dx: cx - pw0 * (mobile ? 0.2 : 0.42), dy: HH * 0.5, R: ph * (mobile ? 0.5 : 0.52) };
  }

  // ---- Hero: cada foto traz o seu brilho de cor ----
  function layer(i, alpha) {
    if (alpha <= 0) return;
    const img = imgs[i], k = geo(), c = cH;
    const [r1, g1, b1] = img.dataset.c1.split(","), [r2, g2, b2] = img.dataset.c2.split(",");
    c.globalAlpha = alpha;
    let g = c.createRadialGradient(k.cx, HH * 0.35, 0, k.cx, HH * 0.35, k.ph * 0.75);
    g.addColorStop(0, `rgba(${r1},${g1},${b1},.2)`); g.addColorStop(1, `rgba(${r1},${g1},${b1},0)`);
    c.fillStyle = g; c.fillRect(0, 0, W, HH);
    g = c.createRadialGradient(k.dx, HH, 0, k.dx, HH, k.ph * 0.8);
    g.addColorStop(0, `rgba(${r2},${g2},${b2},.4)`); g.addColorStop(1, `rgba(${r2},${g2},${b2},0)`);
    c.fillStyle = g; c.fillRect(0, 0, W, HH);
    const pw = k.ph * img.naturalWidth / img.naturalHeight;
    c.imageSmoothingQuality = "high";
    c.drawImage(img, k.cx - pw / 2, k.top, pw, k.ph);
    c.globalAlpha = 1;
  }

  function drawHero(e = 1) {
    const c = cH;
    c.setTransform(D, 0, 0, D, 0, 0); c.clearRect(0, 0, W, HH);
    if (prev >= 0 && e < 1) { layer(prev, 1 - e); layer(cur, e); } else layer(cur, 1);
    const g = c.createLinearGradient(0, HH * 0.55, 0, HH);
    g.addColorStop(0, "rgba(12,13,15,0)"); g.addColorStop(1, "rgba(12,13,15,.85)");
    c.fillStyle = g; c.fillRect(0, HH * 0.55, W, HH * 0.45);
  }

  function step(now) {
    const e = cl((now - t0) / FADE);
    drawHero(ss(e));
    if (e < 1) requestAnimationFrame(step); else { fading = false; prev = -1; drawHero(1); }
  }

  function go(n) {
    if (n === cur || fading) return;
    prev = cur; cur = n; markDots();
    if (reduce) { prev = -1; drawHero(1); return; }
    fading = true; t0 = performance.now(); requestAnimationFrame(step);
  }

  function auto() {
    clearInterval(timer);
    if (!reduce) timer = setInterval(() => { if (!document.hidden && heroVisible) go((cur + 1) % imgs.length); }, EVERY);
  }

  const dots = imgs.map((_, i) => {
    const b = document.createElement("button");
    b.type = "button"; b.setAttribute("aria-label", `Foto ${i + 1} de ${imgs.length}`);
    b.onclick = () => { go(i); auto(); };
    dotsBox.appendChild(b); return b;
  });
  function markDots() { dots.forEach((b, i) => b.toggleAttribute("aria-current", i === cur)); dots.forEach((b, i) => b.setAttribute("aria-current", i === cur)); }

  // ---- Disco ----
  function arcText(c, t, r, a0, size, color) {
    c.save(); c.fillStyle = color; c.font = `700 ${size}px ${FONT}`;
    c.textAlign = "center"; c.textBaseline = "middle";
    const step = size * 0.66 / r; let a = a0 - (t.length - 1) * step / 2;
    for (const ch of t) { c.save(); c.rotate(a); c.translate(0, -r); c.fillText(ch, 0, 0); c.restore(); a += step; }
    c.restore();
  }

  function vinyl(c, R) {
    const circle = (r, fill) => { c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); fill ? c.fill() : c.stroke(); };
    const g = c.createRadialGradient(0, 0, R * 0.2, 0, 0, R);
    g.addColorStop(0, "#1d2026"); g.addColorStop(1, "#0e1013");
    c.fillStyle = g; circle(R, true);
    c.lineWidth = 1;
    for (let r = R * 0.36, i = 0; r < R * 0.97; r += R * 0.011, i++) {
      c.strokeStyle = `rgba(255,255,255,${i % 5 ? 0.025 : 0.06})`; circle(r);
    }
    c.strokeStyle = `rgba(${WINE},.8)`; c.lineWidth = R * 0.02; circle(R * 0.345);
    c.fillStyle = `rgb(${MUSTARD})`; circle(R * 0.3, true);
    c.strokeStyle = "rgba(12,13,15,.35)"; c.lineWidth = 2; circle(R * 0.26);
    if (logo.complete && logo.naturalWidth) {
      const lw = R * 0.27, lh = lw * logo.naturalHeight / logo.naturalWidth;
      c.drawImage(logo, -lw / 2, -lh / 2, lw, lh);
    } else {
      c.fillStyle = INK; c.font = `700 ${R * 0.12}px ${FONT}`;
      c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("DJ CB", 0, 0);
    }
    arcText(c, "OPEN FORMAT · MASHUPS", R * 0.2, 0, R * 0.032, INK);
    arcText(c, "DA RUA PARA A PISTA", R * 0.2, Math.PI, R * 0.032, INK);
  }

  function drawDisc() {
    const c = cD, y = scrollY;
    spin += ((y - lastY) * 0.0125 - spin) * 0.18; lastY = y;
    if (!reduce) ang += 0.004 + spin;

    const k = geo();
    const max = document.documentElement.scrollHeight - H;
    const p = max > 0 ? cl(y / max) : 0;
    const b = ss(cl(y / (HH * 0.5)));
    const x = lerp(k.dx, W * (0.5 + 0.36 * Math.sin(p * Math.PI * 3)), b);
    const yy = lerp(k.dy - y, H * (0.45 + 0.08 * Math.sin(p * Math.PI * 5)), b);
    const R = lerp(k.R, Math.min(W, H) * (W < 640 ? 0.5 : 0.42), b);

    c.setTransform(D, 0, 0, D, 0, 0); c.clearRect(0, 0, W, H);
    c.save(); c.translate(x, yy); c.rotate(ang);
    c.globalAlpha = lerp(0.92, 0.4, b); vinyl(c, R);
    c.restore();

    if (c.createConicGradient) {
      c.save(); c.translate(x, yy); c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); c.clip();
      const cg = c.createConicGradient(-0.6, 0, 0);
      [[0, 0], [0.06, 0.14], [0.12, 0], [0.5, 0], [0.56, 0.1], [0.62, 0]]
        .forEach(([o, a]) => cg.addColorStop(o, `rgba(255,255,255,${a * (1 - b * 0.6)})`));
      c.fillStyle = cg; c.fillRect(-R, -R, R * 2, R * 2); c.restore();
    }
  }

  function loop() { drawDisc(); requestAnimationFrame(loop); }

  function start() {
    resize(); markDots(); drawHero(1); drawDisc();
    const redraw = () => { resize(); drawHero(1); drawDisc(); };
    addEventListener("resize", redraw);
    document.fonts && document.fonts.ready.then(() => { drawHero(1); drawDisc(); });
    new IntersectionObserver(([e]) => (heroVisible = e.isIntersecting)).observe(hero);
    auto();
    reduce ? addEventListener("scroll", drawDisc, { passive: true }) : requestAnimationFrame(loop);
  }

  Promise.all(imgs.map((i) => i.complete && i.naturalWidth ? 0 : new Promise((r) => { i.onload = i.onerror = r; })))
    .then(() => { for (let i = imgs.length - 1; i >= 0; i--) if (!imgs[i].naturalWidth) imgs.splice(i, 1); if (imgs.length) start(); });
})();
