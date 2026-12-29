// Study: projects, and dated notes inside each project. Every note shows one step of decomposing the project's problem.
//
//   study/notes.html                      every project, and the latest notes across them
//   study/<project>/index.html            the project as a tree: a trunk, and a branch for each dated note
//   study/<project>/<note>/index.html     one note, and where it sits in the decomposition so far
//
// Notes are Markdown files with a little YAML at the top (see study/sample/). The folder they are read from is
// STUDY_NOTES, or the sample in this repository. Real notes live outside this public repository until Study is public.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, join } from "node:path";
import { micromark } from "micromark";
import { gfm, gfmHtml } from "micromark-extension-gfm";
import { math, mathHtml } from "micromark-extension-math";
import { createHighlighter } from "shiki";
import YAML from "yaml";

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// Markdown with tables, $math$ (KaTeX, rendered at build time) and highlighted code blocks (Shiki, at build time too)
const THEME = "vitesse-dark", hl = await createHighlighter({ themes: [THEME], langs: ["python", "bash", "json"] });
const unesc = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
const highlight = (html) => html.replace(/<pre><code class="language-([\w-]+)">([\s\S]*?)<\/code><\/pre>/g, (all, lang, code) =>
  hl.getLoadedLanguages().includes(lang) ? hl.codeToHtml(unesc(code).replace(/\n$/, ""), { lang, theme: THEME }) : all);
const md = (s) => highlight(micromark(s, { extensions: [gfm(), math()], htmlExtensions: [gfmHtml(), mathHtml()] }));
const inline = (s) => md(String(s ?? "")).trim().replace(/^<p>([\s\S]*)<\/p>$/, "$1");     // one line of Markdown, without its paragraph
const SEP = " / ";

// read one Markdown file: the YAML block at the top, and the text under it
function read(file) {
  const text = readFileSync(file, "utf8"), m = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  return m ? { meta: YAML.parse(m[1]) || {}, body: m[2] } : { meta: {}, body: text };
}

export function loadStudy(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map(({ name: slug }) => {
    const pdir = join(dir, slug), head = read(join(pdir, "_project.md"));
    const notes = readdirSync(pdir).filter((f) => f.endsWith(".md") && !f.startsWith("_")).map((f) => {
      const { meta, body } = read(join(pdir, f));
      const date = String(meta.date instanceof Date ? meta.date.toISOString().slice(0, 10) : meta.date);
      return { id: basename(f, ".md"), title: meta.title, date, focus: meta.focus || "", adds: meta.adds || [], decision: meta.decision, next: meta.next || [], problems: meta.problems || [], sample: !!meta.sample, md: body, html: md(body) };
    }).sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
    notes.forEach((n, i) => (n.no = i + 1));
    const started = head.meta.started instanceof Date ? head.meta.started.toISOString().slice(0, 10) : String(head.meta.started || notes[0]?.date || "");
    return { slug, ...head.meta, started, intro: md(head.body), notes };
  }).filter((p) => p.notes.length).sort((a, b) => b.notes.at(-1).date.localeCompare(a.notes.at(-1).date));
}

// the decomposition as it stood after note `upto` (all of it when upto is null): a tree of nodes, each knowing which note added it
function treeOf(project, upto = null) {
  const root = { name: project.root, path: "", kids: [], by: null };
  const find = (path) => { let at = root; for (const part of path ? path.split(SEP) : []) at = at.kids.find((k) => k.name === part) || at; return at; };
  for (const n of project.notes) {
    if (upto && n.no > upto.no) break;
    for (const path of n.adds) {
      const parts = path.split(SEP), parent = find(parts.slice(0, -1).join(SEP)), name = parts.at(-1);
      if (!parent.kids.some((k) => k.name === name)) parent.kids.push({ name, path, kids: [], by: n });
    }
  }
  return root;
}
const drawTree = (node, { note = null, link = null } = {}) => {
  const cls = [note && node.by === note ? "new" : "", note && node.path === note.focus ? "focus" : ""].filter(Boolean).join(" ");
  const tag = note && node.by === note ? `<i class="tag">new</i>` : "";
  const by = link && node.by ? ` <a class="by" href="${link(node.by)}">${node.by.date.slice(5).replace("-", ".")}</a>` : "";
  return `<li${cls ? ` class="${cls}"` : ""}><span class="nd">${esc(node.name)}</span>${tag}${by}${node.kids.length ? `<ul>${node.kids.map((k) => drawTree(k, { note, link })).join("")}</ul>` : ""}</li>`;
};
// "[Draft]" in a note marks a line written by AI and not yet reviewed
const drafts = (html) => html.replace(/\[Draft\]/g, '<span class="draft">[Draft]</span>');
// a candidate's verdict, in plain short words. LeetCode's own names: Accepted, Wrong Answer, Time Limit Exceeded, Runtime Error
const VERDICT = { accepted: ["ac", "accepted"], dropped: ["dropped", "dropped"], timeout: ["bad", "timed out"], wrong: ["bad", "wrong answer"], error: ["bad", "error"], open: ["open", "not tried"], idea: ["idea", ""] };
// one problem's decomposition, kept short: a line per candidate with its verdict. Cost, result and the reason it was
// kept or dropped appear only when the reader points at a line (or taps it, or reaches it with the keyboard)
function problemTree(pr) {
  const pop = (pairs) => { const rows = pairs.filter(([, v]) => v); return rows.length ? `<span class="pop" role="tooltip">${rows.map(([k, v]) => `<span><i class="k">${k}</i>${drafts(inline(v))}</span>`).join("")}</span>` : ""; };
  const line = (c) => { const [cls, word] = VERDICT[c.verdict] || ["idea", c.verdict || ""];
    const kids = (pr.candidates || []).filter((k) => k.parent === c.id);
    return `<li class="v-${cls}"><span class="node" tabindex="0"><b class="cid">${esc(c.id)}</b><span class="lab">${inline(c.label)}</span>${word ? `<i class="vd">${word}</i>` : ""}${pop([["cost", c.cost], ["result", c.result], [c.verdict === "accepted" ? "note" : "why", c.why], ["snag", c.snag]])}</span>${kids.length ? `<ol>${kids.map(line).join("")}</ol>` : ""}</li>`; };
  return `<div class="ptree"><p class="hint">Point at a line for its cost and why.</p><ol>${pr.conditions ? `<li class="v-cond"><span class="node" tabindex="0"><b class="cid">·</b><span class="lab">Conditions</span>${pop([["", pr.conditions]])}</span></li>` : ""}${(pr.candidates || []).filter((c) => !c.parent).map(line).join("")}</ol></div>`;
}
// a day's note with problems: the text under each "## " heading belongs to the problem in the same place in the list
function problemBlocks(n) {
  const parts = n.md.split(/^(?=## )/m), intro = parts[0].startsWith("## ") ? "" : parts.shift();
  return (intro.trim() ? `<div class="note-body">${drafts(md(intro))}</div>` : "") + parts.map((part, i) => {
    const pr = n.problems[i] || {}, [head, ...rest] = part.split("\n");
    const facts = [pr.platform, pr.number ? `#${pr.number}` : "", pr.level, `help: ${pr.help || "not recorded"}`].filter(Boolean).map(esc).join(" · ");
    const links = [pr.link ? `<a href="${esc(pr.link)}">Problem ↗</a>` : "", pr.code ? `<a href="${esc(pr.code)}">My code ↗</a>` : ""].filter(Boolean).join("");
    return `<section class="prob"><h2>${esc(head.replace(/^##\s*/, ""))}</h2><p class="pinfo"><span>${facts}</span>${links}</p>${problemTree(pr)}<div class="note-body">${drafts(md(rest.join("\n")))}</div></section>`;
  }).join("");
}
const twigs = (n) => `<span class="twigs" aria-label="${n} new parts">${"<i></i>".repeat(Math.min(n, 8))}</span>`;
const fmt = (d) => d.replace(/-/g, ".");

const KATEX_CSS = `<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@${JSON.parse(readFileSync(new URL("../../../../node_modules/katex/package.json", import.meta.url), "utf8")).version}/dist/katex.min.css">`;
const CSS = `<style>
.study .lead{max-width:40rem}
.sample{margin:1rem 0 0;padding:.55rem .8rem;border-left:3px solid var(--snake);color:var(--ink-2);font-size:var(--step--1)}
/* list page */
.projects{display:grid;gap:1.2rem;margin-top:2rem}
.proj{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:.3rem 1.5rem;padding:1.2rem 1.3rem;border:1px solid var(--ink-3);text-decoration:none;color:inherit;background:var(--bg);transition:border-color .2s}
.proj:hover,.proj:focus-visible{border-color:var(--snake)}
.proj h2{margin:0;font-size:var(--step-1)}.proj .q{margin:.2rem 0 0;color:var(--ink-2)}.proj .when{grid-column:2;grid-row:1;font:var(--step--1) var(--mono);color:var(--ink-3);white-space:nowrap}
.proj .mini{grid-column:1 / -1;display:flex;align-items:flex-end;gap:.9rem;margin-top:.7rem;font:var(--step--1) var(--mono);color:var(--ink-3)}
.sapling{display:inline-grid;grid-auto-flow:column;align-items:end;gap:3px;height:1.6rem}.sapling i{display:block;width:5px;border-top:5px dotted var(--leaf-hi,#5f9478)}
.recent{margin-top:2.6rem}.recent h2{font-size:var(--step-1);margin:0 0 .6rem}
.recent ol{list-style:none;margin:0;padding:0}.recent li{display:grid;grid-template-columns:6.5rem minmax(0,1fr);gap:1rem;padding:.55rem 0;border-top:1px dotted var(--ink-3)}
.recent .d{font:var(--step--1) var(--mono);color:var(--ink-3)}.recent a{color:var(--ink);text-decoration:none}.recent a:hover{text-decoration:underline dotted;text-underline-offset:.25em}.recent .p{color:var(--ink-3);font-size:var(--step--1);margin-left:.6em}
/* project page: a trunk with a branch per note, newest at the top */
.facts{display:flex;flex-wrap:wrap;gap:.3rem 1.6rem;margin:.9rem 0 0;font:var(--step--1) var(--mono);color:var(--ink-3)}.facts b{color:var(--ink-2);font-weight:500}
.tree{position:relative;list-style:none;margin:2.4rem 0 0;padding:0}
.tree::before{content:"";position:absolute;left:50%;top:0;bottom:0;margin-left:-2px;border-left:4px dotted #74695b}
.tree>li{position:relative;width:50%;padding:0 0 1.6rem}
.tree>li.l{padding-right:2.2rem;text-align:right}.tree>li.r{margin-left:50%;padding-left:2.2rem}
.tree>li::before{content:"";position:absolute;top:1.05rem;width:2.2rem;border-top:3px dotted #74695b;transition:border-color .2s}
.tree>li.l::before{right:0}.tree>li.r::before{left:0}
.branch{display:inline-block;max-width:24rem;text-align:left;padding:.75rem .95rem;border:1px solid var(--ink-3);background:var(--bg);text-decoration:none;color:inherit;transition:border-color .2s}
.tree>li:hover::before,.tree>li:focus-within::before{border-top-color:var(--snake)}.branch:hover,.branch:focus-visible{border-color:var(--snake)}
.branch .d{display:block;font:var(--step--1) var(--mono);color:var(--snake)}.branch h3{margin:.2rem 0 0;font-size:var(--step-0);line-height:1.35}
.branch .dec{margin:.35rem 0 0;color:var(--ink-2);font-size:var(--step--1)}
.twigs{display:inline-flex;gap:4px;margin-top:.5rem}.twigs i{display:block;width:6px;height:6px;border-radius:50%;background:#5f9478}
.seed{position:relative;width:50%;margin-left:50%;padding:0 0 0 2.2rem;font:var(--step--1) var(--mono);color:var(--ink-3)}
.seed::before{content:"";position:absolute;left:-7px;top:.25rem;width:10px;height:10px;border-radius:50%;background:#74695b}
.decomp-all{margin-top:2.8rem}.decomp-all h2{font-size:var(--step-1);margin:0 0 .3rem}.decomp-all p{margin:0 0 .8rem;color:var(--ink-2);font-size:var(--step--1)}
/* the decomposition tree, drawn as an outline */
.decomp,.decomp ul{list-style:none;margin:0;padding:0}.decomp ul{margin-left:.55rem;padding-left:1.1rem;border-left:2px dotted var(--ink-3)}
.decomp li{position:relative;padding:.18rem 0}.decomp ul>li::before{content:"";position:absolute;left:-1.1rem;top:.95em;width:.8rem;border-top:2px dotted var(--ink-3)}
.decomp .nd{color:var(--ink-2)}.decomp>li>.nd{color:var(--ink);font-weight:600}
.decomp li.new>.nd{color:var(--ink);font-weight:600}.decomp li.focus>.nd{border-bottom:2px solid var(--snake)}
.decomp .tag{font:normal .7rem var(--mono);color:var(--bg);background:var(--snake);padding:.05rem .35rem;margin-left:.5rem;vertical-align:.1em}
.decomp .by{font:.75rem var(--mono);color:var(--ink-3);margin-left:.5rem;text-decoration:none}.decomp .by:hover{color:var(--ink)}
/* one problem in a day's note */
.prob{margin-top:3rem;padding-top:1.6rem;border-top:1px dotted var(--ink-3)}.study .prob h2{margin:0;font-size:clamp(1.3rem,1rem + 1vw,1.75rem);letter-spacing:-.02em}
.pinfo{display:flex;flex-wrap:wrap;gap:.3rem 1.2rem;margin:.5rem 0 0;font:var(--step--1) var(--mono);color:var(--ink-3)}.pinfo a{color:var(--ink-2)}
.note-body h3{margin:1.8rem 0 .5rem;font:600 var(--step--1) var(--mono);letter-spacing:.08em;text-transform:uppercase;color:var(--snake)}
.ptree{margin:1.1rem 0 0;max-width:44rem;padding:.75rem 1rem .85rem;border:1px solid var(--ink-3)}
.ptree .hint{margin:0 0 .45rem;font:.72rem var(--mono);color:var(--ink-3)}
.ptree ol{list-style:none;margin:0;padding:0}.ptree ol ol{margin-left:.85rem;padding-left:1rem;border-left:2px dotted var(--ink-3)}
.ptree li{padding:.16rem 0}
.node{position:relative;display:inline-flex;align-items:baseline;gap:.55rem;cursor:help;outline:none}
.node .cid{min-width:2.2em;font:600 var(--step--1) var(--mono);color:var(--ink-3)}
.node .lab{color:var(--ink)}.node:hover .lab,.node:focus .lab{text-decoration:underline dotted;text-underline-offset:.25em}
.vd{font:normal .7rem var(--mono);padding:.02rem .4rem;border:1px solid var(--ink-3);color:var(--ink-3)}
.v-ac .vd{color:var(--bg);background:var(--snake);border-color:var(--snake)}
.v-dropped .lab{color:var(--ink-2)}.v-bad .vd{color:#d2654e;border-color:#d2654e}
.v-open .lab{color:var(--ink-3)}.v-open .vd{border-style:dotted}.v-cond .lab{color:var(--ink-2)}
.pop{display:none;position:absolute;left:0;top:calc(100% + .35rem);z-index:6;width:min(27rem,82vw);padding:.6rem .8rem;background:var(--bg);border:1px solid var(--ink-2);font-size:var(--step--1);line-height:1.5;color:var(--ink-2);cursor:auto}
.node:hover .pop,.node:focus .pop{display:block}
.pop>span{display:block}.pop>span + span{margin-top:.3rem}.pop .k{display:block;font:normal .66rem var(--mono);letter-spacing:.08em;text-transform:uppercase;color:var(--ink-3)}
.note-body pre.shiki{background:#0d1411!important;border:1px solid var(--ink-3);padding:.85rem 1rem;overflow-x:auto;font:var(--step--1)/1.6 var(--mono)}
.note-body :not(pre)>code,.pop code,.lab code,.decided code,.nextup code{font:.88em var(--mono);padding:.04rem .32rem;border:1px solid #2c3833;background:#0d1411;color:var(--ink)}
.note-body .katex,.pop .katex{font-size:1.02em}.note-body .math-display{margin:1rem 0;overflow-x:auto}
.note-body h4{margin:1.3rem 0 .3rem;font-size:var(--step-0)}
.note-body .tne{margin:.5rem 0 0}
.note-body blockquote{margin:1.2rem 0;padding:.6rem 1rem;border-left:3px solid var(--ink-3);color:var(--ink-2)}
/* note page */
.where{margin:1.8rem 0 0;padding:1rem 1.1rem;border:1px solid var(--ink-3)}.where h2{margin:0 0 .6rem;font:600 var(--step--1) var(--mono);letter-spacing:.08em;text-transform:uppercase;color:var(--ink-3)}
.note-body{margin-top:2rem;max-width:44rem}.note-body pre{overflow-x:auto;padding:.8rem 1rem;border:1px solid var(--ink-3);font:var(--step--1)/1.5 var(--mono)}
.note-body table{border-collapse:collapse;margin:1rem 0}.note-body th,.note-body td{border-bottom:1px dotted var(--ink-3);padding:.4rem .8rem .4rem 0;text-align:left}
.decided{margin:2rem 0 0;max-width:44rem;padding:.9rem 1.1rem;border-left:3px solid var(--snake);background:rgba(224,184,76,.06)}.decided b{display:block;font:600 var(--step--1) var(--mono);letter-spacing:.08em;text-transform:uppercase;color:var(--snake);margin-bottom:.3rem}
.nextup{margin:1.4rem 0 0;max-width:44rem}.nextup b{font:600 var(--step--1) var(--mono);letter-spacing:.08em;text-transform:uppercase;color:var(--ink-3)}.nextup ul{margin:.4rem 0 0}
.walk{display:flex;flex-wrap:wrap;justify-content:space-between;gap:.6rem 1.5rem;margin-top:2.6rem;padding-top:1rem;border-top:1px dotted var(--ink-3);font-size:var(--step--1)}.walk a{color:var(--ink-2);text-decoration:none}.walk a:hover{color:var(--ink)}
@media (max-width:40rem){
  .tree::before{left:.4rem}.tree>li,.tree>li.l,.tree>li.r{width:auto;margin-left:0;padding:0 0 1.3rem 2.2rem;text-align:left}.tree>li.l::before,.tree>li.r::before{left:.4rem;right:auto;width:1.8rem}
  .seed{width:auto;margin-left:0;padding-left:2.2rem}.seed::before{left:.15rem}
  .proj{grid-template-columns:minmax(0,1fr)}.proj .when{grid-column:1;grid-row:auto}.recent li{grid-template-columns:minmax(0,1fr);gap:.1rem}
}
</style>`;

export function buildStudy({ projects, out, shell }) {
  const page = (root, title, body) => shell({ root, title, body: `${body.includes('class="katex"') ? KATEX_CSS : ""}${CSS}<main class="study"><div class="wrap">${body}</div></main>` })
    .replace('aria-current="page">Experience', ">Experience").replace(`study/index.html">Study`, `study/index.html" aria-current="page">Study`);
  const sampleNote = (x) => (x.sample ? `<p class="sample">Example, written to show how Study is laid out. Not a real study log.</p>` : "");

  // the list
  const recent = projects.flatMap((p) => p.notes.map((n) => ({ p, n }))).sort((a, b) => b.n.date.localeCompare(a.n.date)).slice(0, 8);
  out("study/notes.html", page("../", "Study", `<p class="crumb"><span>Study</span></p><h1>Study</h1>
<p class="lead">One project at a time, written up as I go. Each project starts from one problem, and each dated note takes one more step in breaking it down.</p>
<div class="projects">${projects.map((p) => `<a class="proj" href="${p.slug}/index.html"><div><h2>${esc(p.title)}</h2><p class="q">${esc(p.question)}</p></div>
<span class="when">${fmt(p.started)} – ${fmt(p.notes.at(-1).date)}</span>
<span class="mini"><span class="sapling" aria-hidden="true">${p.notes.map((n) => `<i style="height:${0.5 + Math.min(n.adds.length || n.problems.length, 6) * 0.18}rem"></i>`).join("")}</span>${p.notes.length} notes · latest: ${esc(p.notes.at(-1).title)}</span></a>`).join("")}</div>
<section class="recent"><h2>Latest notes</h2><ol>${recent.map(({ p, n }) => `<li><span class="d">${fmt(n.date)}</span><span><a href="${p.slug}/${n.id}/index.html">${esc(n.title)}</a><span class="p">${esc(p.title)}</span></span></li>`).join("")}</ol></section>`));

  for (const p of projects) {
    const link = (n) => `${n.id}/index.html`;
    // the project: newest branch at the top, the seed at the bottom
    out(`study/${p.slug}/index.html`, page("../../", p.title, `<p class="crumb"><span><a href="../notes.html">Study</a> / ${esc(p.title)}</span></p>
<h1>${esc(p.title)}</h1><p class="lead">${esc(p.question)}</p>${sampleNote(p)}
<p class="facts"><span><b>Decision it serves</b> ${esc(p.decision)}</span><span><b>Notes</b> ${p.notes.length}</span><span><b>Since</b> ${fmt(p.started)}</span></p>
<ol class="tree" reversed>${[...p.notes].reverse().map((n, i) => `<li class="${i % 2 ? "r" : "l"}"><a class="branch" href="${link(n)}"><span class="d">${fmt(n.date)} · #${n.no}</span><h3>${esc(n.title)}</h3>${n.problems.length ? `<p class="dec">${n.problems.map((pr) => esc(`${pr.number} ${pr.title}`)).join(" · ")}</p>` : n.decision ? `<p class="dec">${esc(n.decision)}</p>` : ""}${twigs(n.adds.length || n.problems.length)}</a></li>`).join("")}</ol>
<p class="seed">${fmt(p.started)} · root: ${esc(p.root)}</p>
${treeOf(p).kids.length ? `<section class="decomp-all"><h2>The decomposition so far</h2><p>Every part named in the notes, with the note that added it.</p><ul class="decomp">${drawTree(treeOf(p), { link })}</ul></section>` : ""}`));
    // each note
    for (const n of p.notes) {
      const older = p.notes[n.no - 2], newer = p.notes[n.no];
      out(`study/${p.slug}/${n.id}/index.html`, page("../../../", n.title, `<p class="crumb"><span><a href="../../notes.html">Study</a> / <a href="../index.html">${esc(p.title)}</a> / ${fmt(n.date)}</span></p>
<h1>${esc(n.title)}</h1><p class="facts"><span><b>${fmt(n.date)}</b></span><span>branch ${n.no} of ${p.notes.length}</span>${n.problems.length ? `<span>${n.problems.length} problems</span>` : ""}${n.focus ? `<span><b>Working on</b> ${esc(n.focus.split(SEP).at(-1))}</span>` : ""}</p>${sampleNote(n)}
${n.adds.length ? `<section class="where"><h2>Where this note sits</h2><ul class="decomp">${drawTree(treeOf(p, n), { note: n })}</ul></section>` : ""}
${n.problems.length ? problemBlocks(n) : `<div class="note-body">${drafts(n.html)}</div>`}
${n.decision ? `<p class="decided"><b>Decided</b>${drafts(inline(n.decision))}</p>` : ""}
${n.next.length ? `<div class="nextup"><b>Next</b><ul>${n.next.map((x) => `<li>${inline(x.split(SEP).join(" → "))}</li>`).join("")}</ul></div>` : ""}
<nav class="walk"><span>${older ? `<a href="../${older.id}/index.html">← ${esc(older.title)}</a>` : ""}</span><a href="../index.html">Back to the tree</a><span>${newer ? `<a href="../${newer.id}/index.html">${esc(newer.title)} →</a>` : ""}</span></nav>`));
    }
  }
}
