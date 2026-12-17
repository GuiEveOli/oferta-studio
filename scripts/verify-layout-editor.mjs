import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { randomUUID } from "node:crypto";

const read = name => fs.readFileSync("public/" + name, "utf8");
const presets = read("presets.js");
const studio = read("studio.js");
const context = vm.createContext({
  structuredClone,
  crypto: { randomUUID },
  window: { addEventListener() {} },
  document: { addEventListener() {}, querySelector() {}, querySelectorAll: () => [] },
});
const run = code => vm.runInContext(code, context);
run(presets);
run(studio.slice(0, studio.lastIndexOf("\nrender();")));
run(read("layout-editor.js"));
const w = context.window;
const baseline = JSON.stringify(w.OFERTA_PRESETS);
const board = { name: "Água Tônica Lata 350ml", price: 4.99, image: "/assets/tonica.png" };
const clean = nodes => nodes.map(({ id, ...node }) => structuredClone(node));

for (const brand of ["superkoch", "komprao"]) {
  context.brand = brand;
  run("S.brand = brand");
  const available = w.resolveBannerPresets(brand);
  for (const id of Object.keys(available.formats)) {
    const draft = context.layoutDraft(id, brand, false);
    const preset = draft.resolve(draft.definition);
    for (const model of ["price", "takePay", "percentage"]) {
      for (const count of [1, 2, 3]) {
        const preview = context.layoutPreview(preset, model, count, true, true);
        const offer = context.initialOffer({ ...board, offerKind: model, showClub: true, showLegal: true });
        const expected = context.defaultNodes(board, offer, id, undefined, count);
        assert.deepEqual(clean(preview.nodes), clean(expected));
        assert.deepEqual(preview.theme, context.defaultTheme(id));
      }
    }
    const next = draft.update(draft.definition, "price", { y: 121, align: "right" });
    assert.equal(draft.resolve(next).layout.price.y, 121);
    assert.equal(draft.resolve(next).layout.price.align, "right");
    assert.deepEqual(w.siteFormatDefinition(id), draft.definition);
  }
}

// Reabrir o código em outro registro garante que o editor não depende do rascunho.
const draft = context.layoutDraft("panoramic", "komprao", true);
let value = draft.update(draft.definition, "identity", { name: 'Especial "K"', id: "especial" });
value = draft.update(value, "format", { width: 1720, height: 820 });
value = draft.update(value, "image-2-1", { x: 999, y: 42 });
value = draft.update(value, "theme", { background: "#113344" });
value = draft.update(value, "backgroundPanel", { width: 964 });
value = draft.update(value, "offerDiscount", { fontSize: 159 });
assert.throws(() => draft.code({ ...value, id: "mini" }), /repetido/);
assert.throws(() => draft.code({ ...value, id: "foo bar" }), /inválido/);
assert.throws(() => draft.code(draft.update(value, "format", { height: 0 })), /dimensões/);
assert.throws(() => draft.code(draft.update(value, "name", { width: -1 })), /tamanho/);
const output = { window: {}, structuredClone };
vm.runInNewContext(presets + "\n" + draft.code(value), output);
const installed = output.window.resolveBannerPresets("komprao");
assert.equal(installed.formats.especial.width, 1720);
assert.equal(installed.formats.especial.height, 820);
assert.equal(installed.formats.especial.theme.background, "#113344");
assert.equal(installed.layouts.especial.offerDiscount.fontSize, 159);
assert.equal(installed.backgroundPanels.especial.width, 964);
assert.equal(installed.productImages.especial.byCount[2][1].x, 999);
for (const count of [1, 3]) {
  assert.deepEqual(
    structuredClone(context.productBoxes("especial", count, installed.productImages.especial)),
    structuredClone(context.productBoxes("panoramic", count)),
  );
}
assert.equal(output.window.resolveBannerPresets("superkoch").formats.especial, undefined);

// O bloco de substituição mantém a herança e as outras bandeiras.
const edit = context.layoutDraft("email", "komprao", false);
const replacement = edit.update(edit.definition, "priceBand", { y: 91 });
assert.equal(replacement.extends, "panoramic");
const index = presets.lastIndexOf("window.registerSiteFormat({", presets.indexOf('id: "email"'));
const end = presets.indexOf("});", index) + 3;
const edited = { window: {}, structuredClone };
vm.runInNewContext(presets.slice(0, index) + edit.code(replacement) + presets.slice(end), edited);
assert.equal(edited.window.resolveBannerPresets("komprao").layouts.email.priceBand.y, 91);
assert.equal(edited.window.resolveBannerPresets("superkoch").layouts.email.priceBand.y, 251);
assert.equal(edited.window.resolveBannerPresets("komprao").layouts.panoramic.priceBand.y, 265);
assert.equal(JSON.stringify(w.OFERTA_PRESETS), baseline);
assert.equal(run("S.boards.length + S.history.size"), 0);
console.log("Layout editor verified: preview parity, isolated drafts, validation and generated code.");
