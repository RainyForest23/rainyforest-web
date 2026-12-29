// Publishes Study, each area behind its own password.
//
// The notes stay on this computer, outside the public repository. Their pages are built into a temporary folder,
// and only an encrypted copy of each page goes online: a short lock page that holds the page as ciphertext.
// Typing the area's password in the browser turns it into the key that decrypts the page there. The password is
// never sent anywhere; once an area is open, its key is kept for that tab, so its other pages open without asking.
//
//   Per area, the password comes from STUDY_PASSWORD_<SLUG> (the area's folder name in capitals, other characters
//   as _) or from the macOS keychain, service "rainyforest-study/<slug>":
//       security add-generic-password -s rainyforest-study/<slug> -a study -w
//   An area without a password is not published. At least 12 characters: the ciphertext is public.
//
//   The lock page's words come from the area's _project.md ("lock:", one entry per line); the snake has a default.
//   What stays readable: the Study list (each area as a locked card; its name unless _project.md says listed: false),
//   the lock pages, and the size and number of pages. Page addresses are random strings derived from the password,
//   so they do not reveal what a note is about. They change when the password changes.
import { execFileSync } from "node:child_process";
import { createHmac, webcrypto as wc } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, posix } from "node:path";
import { loadStudy } from "./pages.mjs";

const ITER = 600000;
const b64 = (u8) => Buffer.from(u8).toString("base64");
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function passwordFor(slug) {
  const env = process.env[`STUDY_PASSWORD_${slug.toUpperCase().replace(/[^A-Z0-9]/g, "_")}`];
  if (env) return env;
  try { return execFileSync("security", ["find-generic-password", "-s", `rainyforest-study/${slug}`, "-w"], { stdio: ["ignore", "pipe", "ignore"] }).toString().trim(); } catch { return ""; }
}
// Clean addresses online: a link to "x/index.html" becomes "x/". GitHub Pages and Cloudflare serve a folder's
// index.html for "x/". The mock pages keep the full file names so they can be opened from disk.
// the tab icon, from a page at `rel` (files at the site's root)
export const iconLinks = (rel) => { const up = "../".repeat(rel.split("/").length - 1);
  return `<link rel="icon" href="${up}favicon.svg" type="image/svg+xml"><link rel="icon" href="${up}favicon-32.png" sizes="32x32" type="image/png"><link rel="apple-touch-icon" href="${up}apple-touch-icon.png">`; };
export const cleanLinks = (html) => html
  .replace(/(["'])((?:\.\.\/|[\w.-]+\/)+)index\.html(#[\w-]*)?\1/g, "$1$2$3$1")
  .replace(/href="index\.html(#[\w-]*)?"/g, 'href="./$1"');
// a stable address that says nothing without the password
const idOf = (password, what) => createHmac("sha256", password).update(what).digest("hex").slice(0, 12);

async function keyFor(password, salt) {
  const base = await wc.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
  return wc.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: ITER }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
}
async function seal(key, text) {
  const iv = wc.getRandomValues(new Uint8Array(12));
  return { iv: b64(iv), data: b64(new Uint8Array(await wc.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(text)))) };
}

// rewrite the relative links of a page built at `from` so that it works at `to`
function relink(html, from, to, map) {
  return html.replace(/(href|src)="([^"#:?]+)((?:[?#][^"]*)?)"/g, (all, attr, link, rest) => {
    if (link.startsWith("/")) return all;
    const target = posix.normalize(posix.join(posix.dirname(from), link));
    if (target.startsWith("study/") && !map.has(target)) throw new Error(`${from} links to ${target}, which is not published`);
    const goal = map.get(target) || target;
    return `${attr}="${posix.relative(posix.dirname(to), goal) || "."}${goal.endsWith("/") ? "/" : ""}${rest}"`;
  });
}

// the lock page: the built page's head and menu, its title and main content swapped for a password box
const lockScript = (payload) => `<script>
(async () => {
  const P = ${JSON.stringify(payload)}, ITER = ${ITER}, FADE_IN = "<style>body{animation:study-in .45s ease-out}@keyframes study-in{from{opacity:0}}</style>";
  const raw = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)), b64 = (u8) => btoa(String.fromCharCode(...u8));
  const slot = "study-key:" + P.area + ":" + P.salt, msg = document.getElementById("msg"), form = document.getElementById("lock"), button = form.querySelector("button");
  const pw = document.getElementById("pw"), snake = document.getElementById("snake"), coil = document.getElementById("coil");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches, wait = (ms) => new Promise((done) => setTimeout(done, still ? 0 : ms));
  let misses = 0;
  // one dot per character, as many as fit in the field
  const grow = () => {
    const room = Math.max(1, Math.floor((pw.clientWidth - 48) / (parseFloat(getComputedStyle(document.documentElement).fontSize) * 0.52 + 2)));
    const n = Math.min(pw.value.length, room);
    coil.innerHTML = Array.from({ length: n }, (_, i) => (i % 4 === 3 ? '<i class="band"></i>' : "<i></i>")).join("");
    snake.classList.toggle("on", n > 0);
  };
  pw.addEventListener("input", grow); addEventListener("resize", grow);
  const open = async (key, keep) => {
    const html = new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: raw(P.iv) }, key, raw(P.data)));
    if (keep) {
      try { sessionStorage.setItem(slot, b64(new Uint8Array(await crypto.subtle.exportKey("raw", key)))); } catch {}
      msg.textContent = "Yesss. Come on in.";
      const box = snake.getBoundingClientRect(); snake.style.setProperty("--to", (button.getBoundingClientRect().left - box.right + box.width) + "px");
      await wait(150); snake.classList.add("go"); await wait(480); document.body.classList.add("leaving"); await wait(280);
    }
    // replacing a page that is still loading would append to it instead, so wait until it has loaded
    if (document.readyState !== "complete") await new Promise((done) => addEventListener("load", done, { once: true }));
    document.open(); document.write(keep && !still ? html.replace("</head>", FADE_IN + "</head>") : html); document.close();
  };
  let saved = null; try { saved = sessionStorage.getItem(slot); } catch {}
  if (saved) {
    try { return await open(await crypto.subtle.importKey("raw", raw(saved), "AES-GCM", true, ["decrypt"]), false); }
    catch { try { sessionStorage.removeItem(slot); } catch {} }
  }
  form.addEventListener("submit", async (e) => {
    e.preventDefault(); msg.textContent = ""; button.disabled = true;
    try {
      const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(document.getElementById("pw").value), "PBKDF2", false, ["deriveKey"]);
      const key = await crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: raw(P.salt), iterations: ITER }, base, { name: "AES-GCM", length: 256 }, true, ["decrypt"]);
      await open(key, true);
    } catch {
      misses++; msg.textContent = misses > 1 ? "Hisss! Still wrong." : "Hiss! Wrong password."; button.disabled = false;
      snake.classList.remove("hiss"); void snake.offsetWidth; snake.classList.add("hiss");
    }
  });
})();
</script>`;
// the words on a lock: the area's own (_project.md "lock:", one line per entry), or the snake's default
const DEFAULT_LOCK = ["Shh. The snake is studying.", "It's a little shy about its notes. Whisper the password."];
const lockMain = (listHref, name, lines) => `<main class="study"><div class="wrap"><p class="crumb"><span><a href="${listHref}">Study</a> / Locked</span></p>
<h1>${esc(name)}</h1><p class="lead">${lines.map(esc).join("<br>")}</p>
<form id="lock"><span class="pwbox"><input id="pw" type="password" autocomplete="current-password" aria-label="Password" placeholder="pssst…" required><span class="snake" id="snake" aria-hidden="true"><span id="coil"></span><b></b></span></span><button>Slither in</button></form>
<p id="msg" role="status"></p></div></main>${LOCK_CSS}`;
// the snake in the password field: a dot for every character typed, no animation as it grows. A tongue now and then;
// on a wrong password it flinches back; on the right one it slides into the button and the page dissolves
const LOCK_CSS = `<style>
#lock{display:flex;flex-wrap:wrap;gap:.6rem;margin-top:1.4rem;max-width:30rem}
.pwbox{position:relative;flex:1 1 12rem;min-width:0;display:flex}
#pw{flex:1;min-width:0;padding:.55rem .7rem;background:#0a0f0d;color:transparent;caret-color:#e6ebe4;border:1px solid #5d6b64;font:inherit;letter-spacing:.2em}
#pw::placeholder{color:#5d6b64;letter-spacing:normal}#pw:focus{outline:none;border-color:#93a199}
#lock button{padding:.55rem 1rem;background:#e6ebe4;color:#0a0f0d;border:0;font:inherit;font-weight:600;cursor:pointer}#lock button:disabled{opacity:.6;cursor:default}
#msg{min-height:1.6em;font-size:.84rem;margin-top:.6rem}
.snake{position:absolute;left:.75rem;top:50%;display:flex;align-items:center;gap:2px;transform:translateY(-50%);pointer-events:none}
#coil{display:flex;gap:2px}#coil i{display:block;width:.52rem;height:.52rem;border-radius:50%;background:#e0b84c}#coil i.band{background:#8a6a22}
.snake b{display:none;position:relative;width:.78rem;height:.66rem;margin-left:1px;border-radius:45% 60% 60% 45%;background:#e0b84c}.snake.on b{display:block}
.snake b::after{content:"";position:absolute;right:.2rem;top:.15rem;width:.13rem;height:.13rem;border-radius:50%;background:#0a0f0d}
.snake b::before{content:"";position:absolute;left:100%;top:50%;width:.45rem;height:2px;margin-top:-1px;background:#d2654e;transform-origin:left center;transform:scaleX(0);animation:flick 3.4s infinite}
@keyframes flick{0%,84%,100%{transform:scaleX(0)}88%,94%{transform:scaleX(1)}}
.snake.hiss{animation:hiss .42s}.snake.hiss b::before{animation:none;transform:scaleX(1)}
@keyframes hiss{0%,100%{transform:translate(0,-50%)}25%{transform:translate(-7px,-50%)}55%{transform:translate(3px,-50%)}80%{transform:translate(-2px,-50%)}}
.snake.go{transition:transform .48s cubic-bezier(.5,0,.8,.2),opacity .48s ease-in;transform:translate(var(--to,12rem),-50%);opacity:0}
body.leaving main{transition:opacity .28s ease-in;opacity:0}
@media (prefers-reduced-motion:reduce){.snake b::before{animation:none}.snake.hiss{animation:none}.snake.go{transition:none}body.leaving main{transition:none}}
</style>`;
const asLock = (html, main, script) => html
  .replace(/<title>[\s\S]*?<\/title>/, "<title>Study — Rainyforest</title>")
  .replace(/<main class="study">[\s\S]*<\/main>/, main)
  .replace("</body>", `${script}</body>`);

export async function publishStudy({ HERE, OUT, notes }) {
  if (!notes || !existsSync(notes)) return "Study: no notes folder, so nothing of it is published";
  const areas = loadStudy(notes).map((a) => ({ ...a, password: passwordFor(a.slug) })).filter((a) => a.password);
  for (const a of areas) if (a.password.length < 12) throw new Error(`the password for ${a.slug} must be at least 12 characters: the encrypted pages are public, so a short one can be guessed offline`);
  if (!areas.length) return "Study: no area has a password, so nothing of it is published (the menu item shows its under-construction page)";

  // the readable pages, built outside the repository and removed at the end
  const plain = mkdtempSync(join(tmpdir(), "rainyforest-study-plain-"));
  try {
    execFileSync("node", [join(HERE, "build-pages.mjs")], { cwd: HERE, env: { ...process.env, STUDY_NOTES: notes, STUDY_OUT: plain }, stdio: "ignore" });
    const read = (rel) => readFileSync(join(plain, rel), "utf8").replace("<head>", `<head><meta name="robots" content="noindex">${iconLinks(map.get(rel) || rel)}`);
    // what publish.mjs does to every other page: CV points at the PDF, the language link goes (no Korean Study yet)
    const finish = (html, to) => cleanLinks(html).replace(/<li><a href="#">CV<\/a><\/li>/, `<li><a href="${posix.relative(posix.dirname(to), "woorim-shin-cv.pdf")}">CV</a></li>`).replace(/\s*<a class="lang" href="#"[^>]*>[^<]*<\/a>/, "");

    // where every page goes
    const map = new Map([["study/notes.html", "study/index.html"], ["study/index.html", "study/index.html"]]);   // the menu's Study link, and the list
    for (const a of areas) {
      a.id = idOf(a.password, `area:${a.slug}`);
      map.set(`study/${a.slug}/index.html`, `study/${a.id}/index.html`);
      for (const n of a.notes) map.set(`study/${a.slug}/${n.id}/index.html`, `study/${a.id}/${idOf(a.password, `note:${a.slug}/${n.id}`)}/index.html`);
    }
    const write = (rel, html) => { mkdirSync(join(OUT, posix.dirname(rel)), { recursive: true }); writeFileSync(join(OUT, rel), html); };

    // the list: one locked card per published area. Nothing of the notes themselves
    const list = read("study/notes.html");
    write("study/index.html", finish(relink(list, "study/notes.html", "study/index.html", map), "study/index.html").replace(/<main class="study">[\s\S]*<\/main>/, `<main class="study"><div class="wrap"><p class="crumb"><span>Study</span></p><h1>Study</h1>
<p class="lead">Deep dives into topics I'm curious about, written up as I go.</p>
<div class="projects">${areas.map((a) => `<a class="proj" href="${a.id}/index.html"><div><h2>${a.listed === false ? "A private area" : esc(a.title)}</h2><p class="q">Locked · shh</p></div></a>`).join("")}</div></div></main>`));

    // every page of every area, sealed with that area's key
    let pages = 0;
    for (const a of areas) {
      const salt = wc.getRandomValues(new Uint8Array(16)), key = await keyFor(a.password, salt), name = a.listed === false ? "A private area" : a.title;
      for (const [from, to] of map) {
        if (!from.startsWith(`study/${a.slug}/`)) continue;
        const html = finish(relink(read(from), from, to, map), to), sealed = await seal(key, html);
        write(to, asLock(html, lockMain(posix.relative(posix.dirname(to), "study/index.html"), name, [].concat(a.lock || DEFAULT_LOCK)), lockScript({ area: a.id, salt: b64(salt), ...sealed })));
        pages++;
      }
    }
    // nothing readable may have slipped through
    const walk = (dir) => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? walk(join(dir, n)) : [join(dir, n)]));
    for (const f of walk(join(OUT, "study"))) {
      const text = readFileSync(f, "utf8");
      if (/class="(note-body|prob|ptree|tree)"/.test(text)) throw new Error(`${f} holds a readable Study page`);
      if (/href="#"(?! *class="me")/.test(text.replace(/<a class="me" href="#">/g, ""))) throw new Error(`${f}: a link still goes nowhere`);
    }
    return `Study: ${areas.length} area(s), ${pages} encrypted page(s): ${areas.map((a) => `${a.slug} → study/${a.id}/`).join(", ")}`;
  } finally {
    rmSync(plain, { recursive: true, force: true });
  }
}
