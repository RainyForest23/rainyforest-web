// What every language's write-ups share: small HTML helpers, and the diagrams.
// A diagram's geometry lives here once; a language supplies only its words.
export const p = (...lines) => lines.map((l) => `<p>${l}</p>`).join("");
export const ul = (...items) => `<ul>${items.map((i) => `<li>${i}</li>`).join("")}</ul>`;
export const dl = (...pairs) => `<dl class="objects">${pairs.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join("")}</dl>`;
// a nested list drawn as a tree: [text, [children…]]
export const tree = ([text, kids = []]) => `<li>${text}${kids.length ? `<ul>${kids.map(tree).join("")}</ul>` : ""}</li>`;
export const treeOf = (root) => `<ul class="tree">${tree(root)}</ul>`;
export const table = (head, rows) => `<table><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;

const box = (x, y, w, name, sub) => `<g><rect x="${x}" y="${y}" width="${w}" height="52"/><text class="n" x="${x + 12}" y="${y + 22}">${name}</text><text class="s" x="${x + 12}" y="${y + 39}">${sub}</text></g>`;
const edge = (x1, y1, x2, y2, lx, ly, label) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/><circle cx="${x2}" cy="${y2}" r="2.6"/><text class="e" x="${lx}" y="${ly}">${label}</text>`;

// edges: [x1, y1, x2, y2, label x, label y] · boxes: [x, y, width]. Words are given in the same order
const MAPS = {
  // the energy model: a server's parts are measured; a workload is given an allocation and does some usage
  energy: {
    edges: [[170, 66, 290, 66, 218, 58], [450, 66, 550, 66, 478, 58], [105, 196, 105, 100, 114, 152], [170, 212, 290, 178, 196, 184], [170, 232, 290, 262, 214, 262], [450, 262, 550, 236, 478, 262], [625, 100, 625, 196, 634, 152]],
    boxes: [[40, 40, 130], [290, 40, 160], [550, 40, 150], [40, 200, 130], [290, 152, 160], [290, 236, 160], [550, 200, 150]],
  },
  // Tesla Jr.: one turn of the loop from camera to vehicle and back
  loop: {
    edges: [[150, 66, 215, 66, 166, 58], [345, 66, 410, 66, 362, 58], [540, 66, 590, 66, 0, 0], [645, 92, 645, 196, 654, 150], [590, 222, 540, 222, 546, 214], [410, 222, 345, 222, 352, 214], [215, 222, 150, 222, 0, 0], [95, 196, 95, 92, 104, 150]],
    boxes: [[40, 40, 110], [215, 40, 130], [410, 40, 130], [590, 40, 110], [590, 196, 110], [410, 196, 130], [215, 196, 130], [40, 196, 110]],
  },
  // Hiconsy: the line from a lecture to its outputs, and the way reviewers' corrections come back
  line: {
    edges: [[150, 66, 215, 66, 158, 58], [345, 66, 410, 66, 358, 58], [540, 66, 590, 66, 546, 58], [645, 92, 645, 196, 654, 150], [150, 222, 215, 222, 160, 214], [345, 222, 410, 222, 358, 214], [280, 196, 280, 92, 289, 150], [500, 196, 610, 92, 566, 150]],
    boxes: [[40, 40, 110], [215, 40, 130], [410, 40, 130], [590, 40, 110], [590, 196, 110], [410, 196, 130], [215, 196, 130], [40, 196, 110]],
  },
};
export const map = (name, { aria, edges, boxes, caption }) => `<figure class="map"><svg viewBox="0 0 720 300" role="img" aria-label="${aria}">
${MAPS[name].edges.map((g, i) => edge(...g, edges[i])).join("")}
${MAPS[name].boxes.map((g, i) => box(...g, ...boxes[i])).join("")}
</svg><figcaption>${caption}</figcaption></figure>`;
