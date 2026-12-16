import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";


// Load the same UMD bundle used in studio.html, in a browser-like global scope.
const zipScope = vm.createContext({ Blob, Uint8Array, ArrayBuffer, setImmediate, setTimeout, clearTimeout });
vm.runInContext(fs.readFileSync("public/vendor/jszip.min.js", "utf8"), zipScope);
const JSZip = zipScope.JSZip;
const context = vm.createContext({
  JSZip, Blob, structuredClone, window: { addEventListener() {} },
  document: { querySelector: () => null, addEventListener() {} },
});
const run = source => vm.runInContext(source, context);
const read = name => fs.readFileSync("public/" + name, "utf8");
run(read("presets.js"));
const studio = read("studio.js");
run(studio.slice(0, studio.lastIndexOf("\nrender();")));
run("download = blob => globalThis.result = blob; toast = message => { throw Error(message); }");

const first = "Super Koch - Menos Capas Especiais";
const second = "Super Koch - Blumenau e Palhoça";
const add = run("enqueueDownload");
const addMini = (cluster, content) => add("Site", "Mini", cluster, "Mini 1 - 70970.webp", content, "board:1");

async function files() {
  await run("saveDownloadQueue()");
  return (await JSZip.loadAsync(await context.result.arrayBuffer())).files;
}
addMini(first, "original");
assert.ok((await files())["Site/Mini/Mini 1 - 70970.webp"]);
addMini(second, "segunda capa");
addMini(first, "revisão");
const zip = await files();
const images = Object.keys(zip).filter(path => path.endsWith(".webp"));
assert.equal(images.length, 2);
assert.equal(await zip["Site/Mini/Menos Capas Especiais/Mini 1 - 70970.webp"].async("string"), "revisão");
assert.equal(await zip["Site/Mini/Blumenau e Palhoça/Mini 1 - 70970.webp"].async("string"), "segunda capa");

// Selecting a different cover matters even when both prices and badges match.
context.first = first;
context.second = second;
run(`
  snapshot = drawStage = renderBoardList = renderProperties = () => {};
  S.boards = [{product: {sku: "70970", cluster: first, offerKind: "normal", price: 5},
    offer: {model: "price", price: 5, showClub: false}, nodes: [{role: "price", value: 5}]}];
  S.report = {products: [{id: "other", sku: "70970", cluster: second, offerKind: "normal", price: 5}]};
`);
await run('action({dataset: {action: "use-cluster-price", id: "other"}})');
assert.equal(run("current().product.cluster"), second);
console.log("Fila por capa: inclusão, substituição, pastas do ZIP e troca individual verificadas.");
