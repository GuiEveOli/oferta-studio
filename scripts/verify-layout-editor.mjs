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

// Um único bloco atende às duas bandeiras e guarda só as diferenças de cada mecânica.
const koch = context.layoutDraft("mini", "superkoch", true);
const komprao = context.layoutDraft("mini", "komprao", true);
let both = koch.update(koch.definition, "identity", {
  id: "variacoes", name: "Variações", brands: ["superkoch", "komprao"],
});
both = koch.update(both, "name", { x: 12 });
both = koch.update(both, "priceBand", { y: 88 }, "percentage");
both = koch.update(both, "name", { x: 32, fontSize: 21 }, "takePay");
both = koch.update(both, "clubBadge", { x: 7 }, "takePay");
both = koch.update(both, "scale", { 2: 130 }, "takePay");
both = koch.update(both, "image-2-1", { x: 514, width: 145 }, "takePay");
both = koch.update(both, "scale", { 3: 85 });
both = komprao.update(both, "name", { x: 57 }, "price");
both = komprao.update(both, "scale", { 1: 125 }, "percentage");
assert.throws(() => koch.code(koch.update(both, "scale", { 3: 0 }, "price")), /Escala/);
assert.throws(() => koch.code(koch.update(both, "name", { width: 0 }, "takePay")), /tamanho/);
const generated = koch.code(both);
assert.doesNotMatch(generated, /tonica|webp|129\.99|Kiarroz/);
const drafts = { superkoch: koch.resolve(both), komprao: komprao.resolve(both) };
run(generated);
const studioBrand = run("S.brand");
for (const [brand, resolved] of Object.entries(drafts)) {
  for (const model of ["price", "percentage", "takePay"]) {
    for (const count of [1, 2, 3]) {
      const preview = context.layoutPreview(resolved, model, count, true, true, brand);
      const installed = context.sitePreset("variacoes", brand);
      const offer = context.initialOffer({ ...board, offerKind: model, showClub: true, showLegal: true });
      const actual = context.defaultNodes(board, offer, installed.id, installed, count, brand);
      assert.deepEqual(clean(preview.nodes), clean(actual));
      const node = role => actual.find(n => n.role === role);
      const expectedX = brand === "superkoch" ? (model === "takePay" ? 32 : 12)
        : (model === "price" ? 57 : 45);
      assert.equal(node("name").x, expectedX);
      assert.equal(node("priceBand").y, brand === "superkoch" && model === "percentage" ? 88 : 119);
      assert.equal(node("priceBand").type, brand === "superkoch" ? "rect" : "svg");
      const images = actual.filter(n => n.role === "productImage");
      if (brand === "superkoch" && model === "takePay" && count === 2) {
        assert.ok(Math.abs(images[1].x - 514) < 1e-6);
        assert.ok(Math.abs(images[1].width - 145) < 1e-6);
      } else {
        const scale = brand === "komprao" && model === "percentage" && count === 1 ? 1.25
          : brand === "superkoch" && count === 3 ? 0.85 : 1;
        const original = context.productBoxes("mini", count);
        assert.ok(Math.abs(images[0].width - original[0][2] * scale) < 1e-6);
      }
    }
  }
}
assert.equal(run("S.brand"), studioBrand);
const example = context.layoutPreview(drafts.superkoch, "price", 2, true, true, "superkoch", "high");
assert.equal(example.nodes.find(n => n.role === "price").value, 129.99);
assert.equal(example.theme.background, "#0753dc");
const discount = context.layoutPreview(drafts.komprao, "percentage", 1, false, false, "komprao", "long", true);
assert.equal(discount.nodes.find(n => n.role === "offerDiscount").upTo, true);
assert.ok(discount.nodes.find(n => n.role === "name").text.length > 50);
assert.equal(discount.theme.background, "#E4002B");
assert.ok(!discount.nodes.some(n => ["clubBadge", "offerLegal"].includes(n.role)));

run('S.brand = "superkoch"; S.format = "variacoes"');
const creative = context.makeBoard({ ...board, offerKind: "club" });
const getNode = role => creative.nodes.find(n => n.role === role);
getNode("name").y = 73;
context.switchOfferModel(creative.offer, "takePay");
context.syncOfferNodes(creative);
assert.equal(getNode("name").x, 32);
assert.equal(getNode("name").y, 73);
assert.equal(getNode("clubBadge").x, 7);
assert.ok(Math.abs(creative.nodes.filter(n => n.role === "productImage")[1].x - 514) < 1e-6);
context.switchOfferModel(creative.offer, "percentage");
context.syncOfferNodes(creative);
assert.equal(getNode("name").x, 12);
assert.equal(getNode("name").y, 73);
assert.equal(getNode("priceBand").y, 88);
assert.equal(getNode("clubBadge").x, 46);
assert.equal(getNode("productImage").width, context.productBoxes("mini", 2)[0][2]);
console.log("Offer and brand variants verified across image counts, scaling, preview and mechanic changes.");

// A versão oculta usa as coordenadas dela ao sincronizar a oferta ou a quantidade.
w.registerSiteFormat({
  id: "par-desktop", name: "Par Desktop", extends: "promo-desk", responsiveGroup: "par",
  byOffer: { percentage: { layout: { name: { x: 222 } } } },
});
w.registerSiteFormat({
  id: "par-mobile", name: "Par Mobile", extends: "promo-mobile", responsiveGroup: "par", hidden: true,
  byOffer: { percentage: {
    layout: { name: { x: 55 } },
    productImages: { scaleByCount: { 3: 85 } },
  } },
});
run('S.format = "par-desktop"; renderProperties = renderBoardList = drawStage = () => {}');
const pair = context.makeBoard(board);
context.pair = pair;
run("S.boards = [pair]");
context.switchOfferModel(pair.offer, "percentage");
context.syncOfferNodes(pair);
context.synchronizeResponsiveBoard(pair);
const mobile = pair.responsiveVersions["par-mobile"];
assert.equal(pair.nodes.find(n => n.role === "name").x, 222);
assert.equal(mobile.nodes.find(n => n.role === "name").x, 55);
for (const count of [3, 1]) {
  context.setImageCount(count);
  context.synchronizeResponsiveBoard(pair);
  const actual = mobile.nodes.filter(n => n.role === "productImage");
  const expected = context.boardBoxes(pair, count, "par-mobile");
  assert.equal(actual.length, count);
  actual.forEach((node, i) => {
    assert.equal(node.width, expected[i][2]);
    assert.equal(node.x, expected[i][0]);
  });
}
console.log("Responsive offer layouts verified on both versions.");

// JSON e o bloco gerado devem reabrir como dados, sem executar o arquivo.
for (const id of Object.keys(w.resolveBannerPresets("superkoch").formats)) {
  const draft = context.layoutDraft(id, "superkoch", false);
  for (const file of [JSON.stringify(draft.definition), draft.code(draft.definition)]) {
    const parsed = context.readLayoutFile("\uFEFF" + file);
    assert.deepEqual(structuredClone(parsed), structuredClone(draft.definition));
    assert.ok(Array.isArray(context.reviewLayout(parsed)));
  }
}
const trial = {
  ...w.siteFormatDefinition("mini"),
  byBrand: { komprao: { byOffer: { percentage: { layout: { name: { x: -12 } } } } } },
};
const warnings = context.reviewLayout(trial);
assert.ok(warnings.some(text => /Komprão.*Nome.*Porcentagem/.test(text)));
assert.throws(() => context.readLayoutFile(draft.code(value) + "window.executed = true;"));
assert.equal(w.executed, undefined);
assert.throws(() => context.readLayoutFile('{"id":"x","name":"X","extends":"mini","__proto__":{}}'));
assert.throws(() => w.inspectSiteFormat({ ...trial, extends: "mini" }), /base/);
assert.throws(() => w.inspectSiteFormat({ ...trial, extends: "ausente" }), /base/);
assert.throws(() => w.inspectSiteFormat({ ...trial, width: 0 }), /dimensões/);
assert.throws(() => w.inspectSiteFormat({ ...trial, byBrand: {
  komprao: { byOffer: { percentage: { layout: { priceBand: { height: -1 } } } } },
} }), /tamanho/);

const originalMini = w.siteFormatDefinition("mini");
const trialId = w.activateSiteTest(trial);
assert.equal(trialId, "teste-mini");
assert.equal(w.activateSiteTest(trial), trialId);
assert.equal(w.activateSiteTest({ ...trial, width: 745 }), "teste-mini-2");
assert.deepEqual(w.siteFormatDefinition("mini"), originalMini);
assert.match(context.formatsView(), /data-format="teste-mini"/);
run("openModal = html => { globalThis.conversion = html }");
context.openFormatConversion();
assert.match(context.conversion, /data-format="teste-mini"/);
const mobileId = w.activateSiteTest(w.siteFormatDefinition("promo-mobile"));
assert.match(context.formatsView(), /data-format="teste-promo-mobile"/);
assert.equal(w.resolveBannerPresets("superkoch").formats[mobileId].responsiveGroup, undefined);

// Reabrir o editável em outra sessão com um teste diferente sob o mesmo ID.
run('S.format = "teste-mini"');
const testBoard = context.makeBoard({ ...board, id: "p1", sku: "123" });
let archive;
context.writeSiteProject({ file(path, data) { archive = data; } }, [
  { editable: { board: testBoard, title: "Campanha" } },
]);
assert.equal(JSON.parse(archive).testFormats.length, 1);
const fresh = vm.createContext({
  structuredClone, crypto: { randomUUID }, document: context.document,
  window: { addEventListener() {} },
});
vm.runInContext(presets + "\n" + studio.slice(0, studio.lastIndexOf("\nrender();")), fresh);
vm.runInContext("openSiteScope = projects => { globalThis.opened = projects }; toast = msg => { throw Error(msg) }", fresh);
fresh.window.activateSiteTest({ ...trial, width: 900 });
await fresh.openSavedProject({ name: "site.json", text: async () => archive });
const restored = fresh.opened[0].boards[0];
assert.equal(restored.format, "teste-mini-2");
assert.equal(fresh.window.resolveBannerPresets("superkoch").formats[trialId].width, 900);
assert.deepEqual(fresh.window.siteTestDefinition(restored.format), trial);
console.log("Preset import, validation, temporary formats and editable project recovery verified.");
