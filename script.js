/* ================= CONFIGURACIÓN ================= */

// Nombre de ella (opcional). Ej: "Ana" -> "¡Feliz cumpleaños, Ana!"
const HER_NAME = "";

// Estados de ánimo de Pu. Cada uno carga una playlist distinta.
// Para agregar más, copia una línea y cambia el id (lo que va después de /playlist/).
// Con un solo estado, los botones se ocultan.
const MOODS = [
  { label: "La playlist de Pu 🐾", playlist: "63DO3eC91Y9UtIPGZbZ4pU" },
  // { label: "Siesta 😴",     playlist: "ID_DE_OTRA_PLAYLIST" },
  // { label: "Hiperactivo ⚡", playlist: "ID_DE_OTRA_PLAYLIST" },
];

// Ritmo del efecto de fondo (simulado, ver nota en el README del chat)
const BPM = 104;

/* ================================================= */

const root = document.documentElement;
const $ = id => document.getElementById(id);

/* ---------- PWA: service worker, instalación y modo sin internet ---------- */
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});

const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
let installEvt = null;
if (!standalone) {
  if (isIOS) { $("install").hidden = false; $("installIos").hidden = false; }
  addEventListener("beforeinstallprompt", e => {
    e.preventDefault(); installEvt = e;
    $("install").hidden = false; $("installBtn").hidden = false;
  });
  $("installBtn").addEventListener("click", async () => {
    if (!installEvt) return;
    installEvt.prompt(); await installEvt.userChoice;
    installEvt = null; $("install").hidden = true;
  });
}
addEventListener("appinstalled", () => { $("install").hidden = true; });

function syncOnline() { $("offnote").hidden = navigator.onLine; }
addEventListener("online", syncOnline); addEventListener("offline", syncOnline);
syncOnline();

/* ---------- Scroll: las flores giran (una vez por fotograma, solo en su capa) ---------- */
let scrollTick = false;
addEventListener("scroll", () => {
  if (scrollTick) return;
  scrollTick = true;
  requestAnimationFrame(() => {
    $("decor").style.setProperty("--scroll", scrollY);
    scrollTick = false;
  });
}, { passive: true });

/* ---------- Decoración fija: estrellitas y florecitas ---------- */
const decor = $("decor");
for (let i = 0; i < 10; i++) {
  const s = document.createElement("span");
  s.className = "star"; s.textContent = "✦";
  s.style.left = Math.random() * 98 + "%";
  s.style.top = Math.random() * 96 + "%";
  s.style.fontSize = 8 + Math.random() * 14 + "px";
  s.style.animationDelay = -Math.random() * 3 + "s";
  s.style.animationDuration = 2 + Math.random() * 3 + "s";
  decor.appendChild(s);
}
for (let i = 0; i < 10; i++) {
  const f = document.createElement("span");
  f.className = "flower";
  const left = i % 2 === 0;
  f.style.left = (left ? Math.random() * 7 : 90 + Math.random() * 7) + "%";
  f.style.top = (4 + (i / 10) * 88 + Math.random() * 6) + "%";
  f.style.setProperty("--s", 18 + Math.random() * 18 + "px");
  f.style.setProperty("--dir", left ? 1 : -1);
  decor.appendChild(f);
}

/* ---------- Ráfaga de estrellas y flores ---------- */
const burstLayer = $("burst");
function burst(x, y, n = 8) {
  for (let k = 0; k < n; k++) {
    const el = document.createElement("span");
    const flower = k % 3 === 0;
    el.className = flower ? "flower pop" : "star pop";
    if (flower) {
      el.style.setProperty("--s", 18 + Math.random() * 14 + "px");
    } else {
      el.textContent = "✦";
      el.style.fontSize = 14 + Math.random() * 18 + "px";
      el.style.color = "#fff";
    }
    el.style.position = "absolute";
    el.style.left = x + (Math.random() - .5) * 140 + "px";
    el.style.top = y + (Math.random() - .5) * 140 + "px";
    burstLayer.appendChild(el);
    setTimeout(() => el.remove(), 1400);
  }
}

/* ---------- Librito: se abre y se cierra ---------- */
const openBtn = $("open");
const bookWrap = $("bookWrap");
let firstOpen = true;
if (HER_NAME) $("herName").textContent = ", " + HER_NAME;

function toggleBook() {
  const opening = !bookWrap.classList.contains("open");
  bookWrap.classList.toggle("open", opening);
  openBtn.setAttribute("aria-label", opening ? "Cerrar el librito" : "Abrir el librito de Pu");
  $("bookHint").hidden = !opening;
  $("heroSub").hidden = opening || firstOpen;
  if (!opening || !firstOpen) return;
  firstOpen = false;

  setTimeout(() => {
    const r = openBtn.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    burst(cx, cy, 14);
    setTimeout(() => burst(cx, cy, 14), 250);
    setTimeout(() => burst(cx, cy, 14), 500);
  }, 700);

  setTimeout(() => {
    document.body.classList.remove("locked");
    $("hint").hidden = false;
    $("dock").hidden = false;
  }, 1300);
}
openBtn.addEventListener("click", toggleBook);
openBtn.addEventListener("keydown", e => {
  if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleBook(); }
});
/* ---------- Spotify (reproductor flotante) ---------- */
const moodsEl = $("moods");
const dock = $("dock");
let controller = null;
let currentMood = 0;
const uri = i => `spotify:playlist:${MOODS[i].playlist}`;

function setPlaying(on) { document.body.classList.toggle("playing", on); if (on) startPulse(); }

function markMood(i) {
  [...moodsEl.children].forEach((b, j) => b.setAttribute("aria-selected", j === i));
}
function selectMood(i) {
  currentMood = i; markMood(i);
  if (controller) controller.loadUri(uri(i));
}
if (MOODS.length > 1) {
  MOODS.forEach((m, i) => {
    const b = document.createElement("button");
    b.className = "mood"; b.role = "tab"; b.textContent = m.label;
    b.addEventListener("click", () => selectMood(i));
    moodsEl.appendChild(b);
  });
  markMood(0);
}

/* ---------- Inicio de sesión / abrir en Spotify ---------- */
// Escritorio: abre el login de Spotify en otra pestaña y, al volver, recarga el reproductor
// para que detecte la sesión.
// Celular: el enlace de login lo intercepta la app de Spotify (Android/iOS), así que el navegador
// nunca recibe la sesión y el embed seguiría en "Muestra". Ahí se ofrece abrir la playlist en la app.
const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
let waitingLogin = false;
const loginBtn = $("loginBtn");
if (isMobile) {
  loginBtn.textContent = "Abrir en Spotify";
  const note = document.querySelector(".loginnote");
  if (note) note.textContent = "Para escuchar completo, ábrela en la app de Spotify.";
}
loginBtn.addEventListener("click", () => {
  if (isMobile) {
    window.open(`https://open.spotify.com/playlist/${MOODS[currentMood].playlist}`, "_blank", "noopener");
    return;
  }
  waitingLogin = true;
  window.open("https://accounts.spotify.com/login?continue=" + encodeURIComponent("https://open.spotify.com/"), "_blank", "noopener");
});
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible" || !waitingLogin) return;
  waitingLogin = false;
  const f = dock.querySelector("iframe");
  if (f) f.src = f.src;
});
$("dockToggle").addEventListener("click", e => {
  const open = dock.classList.toggle("open");
  e.currentTarget.setAttribute("aria-expanded", open);
});

window.onSpotifyIframeApiReady = IFrameAPI => {
  IFrameAPI.createController($("spotify"), { uri: uri(0), width: "100%", height: 80 }, ctrl => {
    controller = ctrl;
    ctrl.addListener("playback_update", e => {
      const d = e.data || {};
      setPlaying(!d.isPaused && !d.isBuffering);
    });
  });
};

// Si la API de Spotify no carga, se usa un iframe normal (sin efecto de ritmo)
setTimeout(() => {
  if (controller || !navigator.onLine) return;
  const holder = $("spotify");
  if (!holder || holder.tagName === "IFRAME") return;
  const f = document.createElement("iframe");
  f.src = `https://open.spotify.com/embed/playlist/${MOODS[currentMood].playlist}`;
  f.allow = "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture";
  f.title = "Playlist de Spotify";
  holder.replaceWith(f);
}, 6000);

/* ---------- Pulso simulado al ritmo ---------- */
// Spotify no deja leer el audio (iframe de otro origen), así que el latido es
// una onda con BPM fijo. El bucle solo corre mientras suena, y solo actualiza
// la capa del fondo (no toda la página).
const glow = $("glow");
const period = 60000 / BPM;
let pulse = 0, looping = false;
function tick(t) {
  const playing = document.body.classList.contains("playing");
  const phase = (t % period) / period;
  const beat = playing ? Math.pow(Math.max(0, Math.cos(phase * Math.PI * 2)), 8) : 0;
  const accent = Math.floor(t / period) % 4 === 0 ? 1 : .75;
  const target = beat * accent;
  pulse += (target - pulse) * (target > pulse ? .5 : .12);
  glow.style.setProperty("--pulse", pulse.toFixed(2));
  if (playing || pulse > 0.01) requestAnimationFrame(tick);
  else { looping = false; glow.style.setProperty("--pulse", 0); }
}
function startPulse() { if (!looping) { looping = true; requestAnimationFrame(tick); } }
/* ---------- Lightbox ---------- */
const charms = [...document.querySelectorAll(".charm")];
const lb = $("lightbox"), lbImg = $("lbImg"), lbCap = $("lbCap");
let cur = 0;
function show(i) {
  cur = (i + charms.length) % charms.length;
  const img = charms[cur].querySelector("img");
  lbImg.src = img.src; lbImg.alt = img.alt;
  lbCap.textContent = charms[cur].querySelector("span").textContent;
  lb.hidden = false;
}
charms.forEach((c, i) => c.addEventListener("click", () => show(i)));
$("lbClose").onclick = () => (lb.hidden = true);
$("lbPrev").onclick = () => show(cur - 1);
$("lbNext").onclick = () => show(cur + 1);
lb.addEventListener("click", e => { if (e.target === lb) lb.hidden = true; });
addEventListener("keydown", e => {
  if (lb.hidden) return;
  if (e.key === "Escape") lb.hidden = true;
  if (e.key === "ArrowLeft") show(cur - 1);
  if (e.key === "ArrowRight") show(cur + 1);
});

/* ---------- Cielo de estrellas (mensaje final) ---------- */
const sky = $("sky"), stars = $("stars");
for (let i = 0; i < 24; i++) {
  const s = document.createElement("span");
  s.className = "star"; s.textContent = "✦";
  s.style.left = Math.random() * 100 + "%";
  s.style.top = Math.random() * 100 + "%";
  s.style.fontSize = 8 + Math.random() * 16 + "px";
  s.style.animationDelay = -Math.random() * 3 + "s";
  s.style.animationDuration = 2 + Math.random() * 3 + "s";
  stars.appendChild(s);
}
// "click" (no "pointerdown") para que hacer scroll con el dedo no dispare estrellitas
sky.addEventListener("click", e => {
  if (e.target.closest(".label") || e.target.closest(".postit") || e.target.closest(".install")) return;
  burst(e.clientX, e.clientY, 6);
});

// Post-it: lluvia de estrellitas por todo el cielo
$("postit").addEventListener("click", () => {
  const r = sky.getBoundingClientRect();
  const top = Math.max(r.top, 0), bottom = Math.min(r.bottom, innerHeight);
  for (let i = 0; i < 14; i++) {
    setTimeout(() => {
      burst(r.left + Math.random() * r.width, top + Math.random() * Math.max(bottom - top, 40), 5);
    }, i * 90);
  }
});

/* ---------- Rendimiento: pausar animaciones de lo que no se ve ---------- */
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => en.target.classList.toggle("offscreen", !en.isIntersecting));
  }, { rootMargin: "80px" });
  document.querySelectorAll(".hero, .section").forEach(el => io.observe(el));
}