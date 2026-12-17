import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const c=vm.createContext({window:{},structuredClone});vm.runInContext(fs.readFileSync('public/presets.js','utf8'),c);const W=c.window,P=W.OFERTA_PRESETS;
assert.equal(W.OFFER_BRANDS,P.brands);assert.equal(W.PAID_MEDIA_PRESETS,P.paidMedia);assert.equal(W.BANNER_TEMPLATE_PRESETS,P.banners.shared);
const original=JSON.stringify(P.banners.shared);P.banners.byBrand.komprao.layouts.mini={price:{y:132}};
assert.equal(W.resolveBannerPresets('komprao').layouts.mini.price.y,132);assert.equal(W.resolveBannerPresets('komprao').layouts.mini.price.width,369);assert.equal(W.resolveBannerPresets('superkoch').layouts.mini.price.y,125);assert.equal(JSON.stringify(P.banners.shared),original);
const html=fs.readFileSync('public/studio.html','utf8');assert.equal((html.match(/src="\/presets.js"/g)||[]).length,1);assert.ok(!/src="\/(banner-presets|paid-media-presets|brands|style-presets)\.js"/.test(html));assert.ok(html.indexOf('/presets.js')<html.indexOf('/studio.js'));
for(const old of ['banner-presets','paid-media-presets','brands','style-presets'])assert.ok(!fs.existsSync('public/'+old+'.js'));
assert.equal(P.imageLayouts.length,6);for(const p of P.imageLayouts)for(const n of [2,3])assert.equal(p.slots[n].length,n);
console.log('Unified presets verified: single entrypoint, nested brand override inheritance/isolation, six image compositions, compatibility bindings and no duplicate preset files.');

// O Email usa uma cópia independente, inclusive nos ajustes de cada bandeira.
for (const brand of Object.keys(P.brands)) {
  const presets = W.resolveBannerPresets(brand);
  for (const section of ['layouts', 'productImages', 'backgroundPanels']) {
    assert.deepEqual(structuredClone(presets[section].email), structuredClone(presets[section].panoramic));
    assert.notEqual(presets[section].email, presets[section].panoramic);
  }
}

const register = W.registerSiteFormat;
register({
  id: 'teste-novo',
  name: 'Novo formato',
  width: 1600,
  height: 800,
  brands: ['komprao'],
  layout: P.banners.shared.layouts.panoramic,
  productImages: { area: { x: 860, y: 0, width: 700, height: 780 } },
  byBrand: { komprao: { layout: { price: { y: 212 } } } },
});
const komprao = W.resolveBannerPresets('komprao');
assert.equal(komprao.formats['teste-novo'].width, 1600);
assert.equal(komprao.layouts['teste-novo'].price.y, 212);
assert.equal(komprao.layouts['teste-novo'].price.width, 844);
assert.equal(W.resolveBannerPresets('superkoch').formats['teste-novo'], undefined);
assert.equal(W.resolveBannerPresets('komprao').formats['teste-novo'].height, 800);
assert.throws(() => register({id:'mini', extends:'vertical'}), /repetido/);
assert.throws(() => register({id:'invalido', extends:'ausente'}), /desconhecido/);
assert.throws(() => register({id:'invalido', extends:'mini', width:0}), /dimensões/);
assert.throws(() => register({id:'invalido', extends:'mini', brands:['outra']}), /Bandeira/);
assert.throws(() => register({id:'invalido', extends:'vertical', productImages:{byCount:{2:[]}}}), /posições/);
assert.equal(P.banners.shared.formats.invalido, undefined);
console.log('Cadastro de formatos, herança, validação e restrições por bandeira verificados.');
