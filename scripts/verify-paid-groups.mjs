import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const events = new Map(), app = {}, scope = {}, queue = [], messages = [];
const S = { workspace: "paid" };
const noop = () => {};
const element = () => ({
  style: {}, replaceChildren: noop, remove: noop,
  getContext: () => ({ drawImage: noop }), toBlob: callback => callback(new Blob()),
});
const document = {
  addEventListener(name, listener) {
    if (!events.has(name)) events.set(name, []);
    events.get(name).push(listener);
  },
  getElementById: () => true, createElement: element, body: { append: noop },
};
class Canvas {
  constructor(canvas, dimensions) { this.canvas = Object.assign(canvas, dimensions); }
  setViewportTransform() {}
  dispose() {}
  toCanvasElement() { return this.canvas; }
}
const context = vm.createContext({
  structuredClone, document, S, window: {addEventListener: noop, PaidMediaText: {compact: noop}},
  $: selector => selector === "#app" ? app : selector === "#pm-export-scope" ? scope : null,
  $$: () => [], supportsPaid: () => true, shell: x => x, h: String, thumb: () => "", ico: () => "",
  icons: noop, requestAnimationFrame: noop, openModal: noop, closeModal: () => { S.modal = null; },
  toast: message => messages.push(message), loadCreativeFonts: noop,
  loadImage: async () => ({naturalWidth: 100, naturalHeight: 100}),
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
for (const pack of packs) pack.slots.fill({name:"Produto"});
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

for (const [value, count] of [["current",9],["group",27],["all",54]]) {
  scope.value = value;
  queue.length = 0;
  click("export-selected",{destination:"queue"});
  await tick();
  assert.equal(queue.length,count,messages.at(-1));
  assert.equal(new Set(queue.map(entry=>entry[3])).size,count);
  assert.equal(new Set(queue.map(entry=>entry[5])).size,count);
}
click("new-group"); click("create-group");
assert.equal(P.groups.length,3);
assert.ok(P.packs.every(pack=>pack.slots.every(slot=>slot === null)));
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
console.log("Grupos independentes, temas, arraste, histórico, 27 fundos e exportação de 54 arquivos verificados.");
