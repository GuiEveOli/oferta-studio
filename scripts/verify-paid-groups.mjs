import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const events = new Map(), app = {}, editable = {checked:false}, queue = [], messages = [];
const S = { workspace: "paid", brand: "superkoch" };
const noop = () => {};
const downloads = [];
function element() {
  const layers = [];
  const ctx = {
    fillRect() { layers.push(this.fillStyle); },
    drawImage(source) { layers.push(...(source.layers ?? [source.src])); },
  };
  return {
    layers, style: {}, replaceChildren: noop, remove: noop, isConnected: true,
    getContext: () => ctx,
    toBlob(callback) {
      callback(new Blob([JSON.stringify({width: this.width, height: this.height, layers})]));
    },
  };
}
const document = {
  addEventListener(name, listener) {
    if (!events.has(name)) events.set(name, []);
    events.get(name).push(listener);
  },
  getElementById: () => true, createElement: element, body: { append: noop },
};
class Canvas {
  constructor(canvas, dimensions) { this.canvas = Object.assign(canvas, dimensions); }
  getWidth() { return this.canvas.width; }
  getHeight() { return this.canvas.height; }
  setViewportTransform() {}
  dispose() {}
  getObjects() { return []; }
  remove() {}
  add() {}
  renderAll() { this.canvas.layers.push("produtos"); }
  getElement() { return this.canvas; }
}
class Zip {
  files = new Map();
  file(path, data) { this.files.set(path, data); }
  async generateAsync() { return this.files; }
}
let selection = [];
function select(...rows) {
  selection = rows.map(([index, ...channels]) => ({
    dataset: {pmExportGroup: String(index)},
    closest: () => ({querySelectorAll: () => channels.map(pmChannel => ({dataset:{pmChannel}}))}),
  }));
}
const context = vm.createContext({
  structuredClone, document, S, window: {renderBannerWorkspace: noop, addEventListener: noop, PaidMediaText: {compact: noop}},
  $: selector => selector === "#app" ? app : selector === "#pm-export-editable" ? editable : null,
  $$: selector => selector === "[data-pm-export-group]:checked" ? selection : [], supportsPaid: () => true, shell: x => x, h: String, thumb: () => "", ico: () => "",
  icons: noop, requestAnimationFrame: noop, openModal: noop, openConfirm: (_title, _message, apply) => apply(), closeModal: () => { S.modal = null; },
  toast: message => messages.push(message), loadCreativeFonts: noop,
  loadImage: async src => {
    if (src === "inexistente") throw new Error();
    return {src, naturalWidth: 100, naturalHeight: 100};
  },
  JSZip: Zip, queueSegment: String, download: files => downloads.push(files),
  FileReader: class {readAsDataURL(file) { this.result = file.data; this.onload(); }},
  fabric: {StaticCanvas: Canvas, FabricImage: class {}}, enqueueDownload: (...entry) => queue.push(entry),
});
for (const file of ["presets","paid-media-layout","paid-media"]) {
  vm.runInContext(fs.readFileSync("public/" + file + ".js","utf8"), context);
}
const P = context.window.PaidMedia.state;
P.importing = false;
const dispatch = (type, event) => events.get(type).forEach(handle => handle(event));
const click = (pm, extra = {}) => {
  const button = {dataset:{pm,...extra}};
  dispatch("click", {target:{closest:()=>button}, preventDefault:noop});
};
function change(attribute, value) {
  dispatch("change", {target:{value, dataset:{}, hasAttribute:name => name === attribute}});
}
const tick = () => new Promise(resolve => setImmediate(resolve));
const packs = P.packs;
assert.equal(P.groups.length,1);
for (const pack of packs) pack.slots.fill({id:"produto",name:"Produto"});
packs[0].boards.feed.layout = {x:37};
change("data-pm-theme","semanal-1");
click("new-group"); click("create-group",{copy:"true"});
assert.equal(P.groups.length,2);
assert.equal(P.packs[0].slots[0].name,"Produto");
P.packs[0].boards.feed.layout.x = 58;
assert.equal(packs[0].boards.feed.layout.x,37);
change("data-pm-theme","semanal-3");
assert.match(packs[0].boards.feed.image,/semanal-1/);
const preview = {dataset:{format:"stories"}, classList:{toggle:noop, contains:()=>false}};
dispatch("drop",{target:{closest:()=>preview},preventDefault:noop,stopPropagation:noop,
  dataTransfer:{types:["Files"],files:[{type:"image/png",size:10,data:"data:image/png;base64,AA=="}]}});
await tick();
assert.match(P.packs[0].boards.stories.image,/^data:/);
assert.match(P.packs[0].boards.feed.image,/semanal-3/);
assert.match(packs[0].boards.stories.image,/semanal-1/);
click("undo");
assert.match(P.packs[0].boards.stories.image,/semanal-3/);
click("redo");
assert.match(P.packs[0].boards.stories.image,/^data:/);

const meta = "Meta ADS", google = "Google ADS";
for (const [rows, count] of [
  [[[0,meta]],9], [[[1,google]],18], [[[0,meta],[1,google]],27],
  [[[1,meta,google]],27], [[[0,meta,google],[1,meta,google]],54],
]) {
  select(...rows);
  queue.length = 0;
  click("export-selected",{destination:"queue"});
  await tick();
  assert.equal(queue.length,count,messages.at(-1));
  assert.equal(new Set(queue.map(entry=>entry[3])).size,count);
  assert.equal(new Set(queue.map(entry=>entry[5])).size,count);

  const paths = new Set();
  for (const [workspace, media, folder, filename, data] of queue) {
    const number = Number(filename.match(/ADS (\d+) -/)[1]);
    const groupIndex = Math.floor((number - 1) / 3);
    const source = P.groups[groupIndex].packs[(number - 1) % 3];
    assert.ok(rows.some(([i,...channels]) => i === groupIndex && channels.includes(media)));
    assert.equal(folder, "Grupo " + (groupIndex + 1));
    const path = context.window.PaidMedia.queueExportPath([workspace, media, folder, filename].join("/"));
    assert.equal(path, folder + "/" + media + "/" + filename);
    paths.add(path);
    if (media === "Google ADS") {
      const [width,height] = filename.match(/(\d+)x(\d+)\.png$/).slice(1).map(Number);
      const format = width === height ? "feed" : width > height ? "landscape" : "stories";
      const board = source.boards[format];
      assert.deepEqual(JSON.parse(await data.text()), {
        width, height, layers: [board.background, board.image, "produtos"],
      });
    }
  }
  click("export-selected",{destination:"download"});
  await tick();
  assert.deepEqual(new Set(downloads.at(-1).keys()),paths);
  for (const [workspace, media, folder, filename, data] of queue) {
    const path = context.window.PaidMedia.queueExportPath([workspace, media, folder, filename].join("/"));
    assert.equal(await downloads.at(-1).get(path).text(),await data.text());
  }
}
select([1,meta,google]);
const activeFeed = P.packs[0].boards.feed;
activeFeed.image = "";
activeFeed.background = "#cb7c13";
queue.length = 0;
click("export-selected",{destination:"queue"});
await tick();
for (const entry of queue.filter(e => /Google ADS 4 - (1080x1080|1200x1200)/.test(e[3]))) {
  assert.deepEqual(JSON.parse(await entry[4].text()).layers,["#cb7c13","produtos"]);
}
activeFeed.image = "inexistente";
queue.length = 0;
click("export-selected",{destination:"queue"});
await tick();
assert.match(messages.at(-1),/imagem de fundo/);
assert.equal(queue.length,0);
click("new-group"); click("create-group");
assert.equal(P.groups.length,3);
assert.ok(P.packs.every(pack=>pack.slots.every(slot=>slot === null)));
editable.checked = true;
const savedPack = P.groups[1].packs[0];
savedPack.slots[0] = {
  ...savedPack.slots[0], offerKind: "percentage", percentage: 35, upTo: true, showClub: false,
};
select([1], [2]);
click("export-selected",{destination:"queue"});
await tick();
assert.equal(queue.length,1);
const json = queue[0][4];
const project = JSON.parse(json);
assert.equal(project.groups.length,2);
assert.equal(project.groups[0].packs[0].boards.stories.image, "data:image/png;base64,AA==");
assert.ok(project.groups[1].packs[0].slots.every(slot => slot === null));
const filename = queue[0][3];
click("export-selected",{destination:"download"});
await tick();
assert.equal(downloads.at(-1).get(filename),json);
change("data-pm-group","0");
assert.equal(P.packs,packs);
for (const week of [1,2,3]) {
  change("data-pm-theme","semanal-"+week);
  for (const pack of P.packs) for (const [format,board] of Object.entries(pack.boards)) {
    const image = fs.readFileSync("public"+board.image);
    const cfg = context.window.PAID_MEDIA_PRESETS.formats[format];
    assert.equal(image.readUInt32BE(16),cfg.width);
    assert.equal(image.readUInt32BE(20),cfg.height);
  }
}
const studio = fs.readFileSync("public/studio.js", "utf8");
vm.runInContext(studio.slice(studio.indexOf("function unpackSiteProject("), studio.indexOf("function buildDownloadZip(")), context);
vm.runInContext(studio.slice(studio.indexOf("async function openSavedProject("), studio.indexOf("function showHelp(")), context);
await context.openSavedProject({name:filename, text:async () => json});
assert.equal(messages.at(-1),"Projeto de Mídia Paga aberto.");
Zip.loadAsync = async files => ({
  file: pattern => typeof pattern === "string"
    ? files.has(pattern) ? {async: async () => files.get(pattern)} : null
    : [...files].filter(([name]) => pattern.test(name)).map(([,data]) => ({async: async () => data})),
});
await context.openSavedProject(Object.assign(downloads.at(-1), {name:"campanha.zip"}));
assert.equal(messages.at(-1),"Projeto de Mídia Paga aberto.");
assert.equal(P.groups.length,2);
assert.equal(P.groupIndex,1);
assert.equal(P.groups[0].packs[0].boards.feed.layout.x,58);
const restored = P.groups[0].packs[0].slots[0];
assert.equal(restored.name,"Produto");
assert.equal(restored.offerKind, "percentage");
assert.equal(restored.percentage, 35);
assert.equal(restored.upTo, true);
assert.equal(restored.showClub, false);
assert.throws(() => context.window.PaidMedia.openProject({...project,groups:[]}));
assert.equal(P.groups.length,2);
console.log("Grupos, fundos, seleção por canal, ZIP, fila e restauração do editável verificados.");
