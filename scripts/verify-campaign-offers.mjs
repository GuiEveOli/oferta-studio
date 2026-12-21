import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const c=vm.createContext({structuredClone,console,document:{querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}},window:{addEventListener(){}},crypto:{randomUUID:()=>Math.random().toString(36)}});vm.runInContext(fs.readFileSync('public/offers-data.js','utf8'),c);c.OfferData=c.window.OfferData;const D=c.OfferData,source=fs.readFileSync('public/studio.js','utf8');vm.runInContext(fs.readFileSync('public/presets.js','utf8'),c);vm.runInContext(source.slice(0,source.lastIndexOf('\nrender();')),c);const run=s=>vm.runInContext(s,c),get=s=>JSON.parse(run('JSON.stringify('+s+')'));
for(const [name,expected] of [['Relatório_Importação_(sem_segmento)_-_Acordos_Comerciais_Cluster-20217-29-10-2026-16_14.xlsx','Campanha 20217'],['Relatório_Importação_(sem_segmento)_-_Acordos_Comerciais_Cluster-20123-29-10-2026-09_09','Campanha 20123'],['Precos-90001-30-10-2026-08_00.csv','Campanha 90001'],['Cluster-00042.xlsx','Campanha 00042'],['Preços-30-10-2026-16_14.xlsx','Campanha'],['preços.xlsx','Campanha']]){c.filename=name;assert.equal(run('campaignTitle(filename)'),expected)}
const catalog=D.catalogFromProducts([{sku:'1',name:'Produto',image:'https://example.com/p.png'}]);const row=(type,t=2,u=3)=>{const r=Array(26).fill('');r[7]=type;r[8]='1';r[19]=t;r[20]=u;r[25]='Capa A';return r};

// O "?" em K/N só indica porcentagem para ofertas baseadas em preço.
function importOffer(name, pay, take) {
  const line = row(name, pay, take);
  line[10] = line[13] = "?";
  const result = D.combine(catalog, D.parsePrices([line], "precos.xlsx"));
  assert.equal(result.products.length, 1, name);
  c.product = result.products[0];
  return c.product;
}
for (const [name, hasClub] of [
  ["Pague e Leve Clube K", true],
  ["PAGUE\u00a0E LEVE CLU\u200bBE K", true],
  ["MercaPromo Pague e Leve", true],
  ["Pague e Leve", false],
  ["Leve e Pague", false],
]) {
  for (const [pay, take] of [["", ""], ["", 3], [2, ""], [0, 0], ["?", "?"]]) {
    const product = importOffer(name, pay, take);
    assert.equal(product.offerKind, "takePay");
    assert.equal(product.showClub, hasClub);
    assert.equal(run("offerLabel(product)"), "LEVE 0 PAGUE 0");
    const nodes = get("defaultNodes(product)");
    assert.equal(nodes.find(n => n.role === "offerHeadline").text, "LEVE 0\nPAGUE 0");
    assert.equal(nodes.some(n => n.role === "clubBadge"), hasClub);
    assert.ok(nodes.some(n => n.role === "offerLegal"));
    assert.ok(!nodes.some(n => n.role === "offerDiscount"));
  }
}
importOffer("Pague e Leve Clube K", 2, 3);
assert.equal(run("offerTypeLabel(product)"), "Pague e Leve Clube K");
assert.equal(run("offerLabel(product)"), "LEVE 3 PAGUE 2");
for (const name of ["Normal", "Clube K (De > Por)"]) {
  const product = importOffer(name, "", "");
  assert.equal(product.offerKind, "percentage");
  assert.equal(product.percentage, 0);
  assert.equal(product.showClub, name !== "Normal");
}
const prices=D.parsePrices([row('Leve e Pague'),row(' MercaPromo Pague e Leve '),row(' LEVE   E PAGUE '),row('Pague e Leve'),row(' PAGUE   E LEVE '),row('Leve e Pague',2,2),row('Leve e Pague',1.5,3)],'Relatório_Cluster-20217-29-10-2026-16_14.xlsx');const report=D.combine(catalog,prices);assert.equal(report.products.length,2);assert.equal(report.duplicates,3);assert.equal(report.issues.length,2);assert.equal(report.products[0].showClub,false);assert.equal(report.products[1].showClub,true);assert.ok(report.products.every(p=>p.price===null&&p.takeQty===3&&p.payQty===2));
for(const type of ['Leve e Pague','Pague e Leve']){const r=D.combine(catalog,D.parsePrices([row(type)],'precos.xlsx'));assert.equal(r.products.length,1);assert.equal(r.products[0].showClub,false);c.product=r.products[0];assert.equal(run('offerTypeLabel(product)'), 'Pague e Leve');assert.equal(get('initialOffer(product)').showClub,false)}
assert.ok(get('offerProperties({offer:initialOffer(product),nodes:[]})').includes('>Pague e Leve</option>'));
c.products=report.products;for(const format of ['vertical','panoramic','mini']){c.format=format;const nodes=get('products.map(p=>defaultNodes(p,initialOffer(p),format))');nodes.forEach((list,i)=>{assert.equal(list.some(n=>n.role==='clubBadge'),i===1);assert.equal(list.find(n=>n.role==='offerHeadline').text,'LEVE 3\nPAGUE 2');assert.ok(list.some(n=>n.role==='offerLegal'));assert.ok(!list.some(n=>n.role==='price'))})}
c.catalog=catalog;c.prices=prices;run("render=toast=()=>{};S.catalogSource=catalog;S.priceSource=prices;S.sourcesDirty=true;useReport()");assert.equal(get('S.title'),'Campanha 20217');run("S.title='Ajuste manual';useReport()");assert.equal(get('S.title'),'Ajuste manual');
const shell=get("shell('teste')");for(const removed of ['Meu espaço criativo','Presets de formatos','Seu estúdio de ofertas','Meu espaço pessoal','class="profile"'])assert.ok(!shell.includes(removed));assert.ok(shell.includes('Como funciona'));assert.ok(get('formatsView()').includes('Panorâmico'));
console.log('Campaign/offer checks passed: filename number without date/time, source-derived title, manual title retention, two mechanics with distinct badge defaults, legal text across three formats, quantity validation, badge-aware deduplication and four UI removals.');
