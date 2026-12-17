import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const context = vm.createContext({
  assert, Blob, structuredClone, crypto: { randomUUID },
  document: { querySelector: () => null, querySelectorAll: () => [], addEventListener() {} },
  window: { addEventListener() {} },
});
const load = path => readFileSync(new URL(path, import.meta.url), 'utf8');
vm.runInContext(load('../public/presets.js'), context);
const studio = load('../public/studio.js');
vm.runInContext(studio.slice(0, studio.lastIndexOf('\nrender();')), context);
await vm.runInContext(`(async () => {
  const product = { id: 'offer-1', sku: '123', name: 'Produto', price: 12, offerKind: 'normal', cluster: 'A' };
  const club = { ...product, id: 'offer-2', price: 8, cluster: 'B', offerKind: 'club' };
  const missing = { ...product, id: 'offer-3', sku: '456' };
  S.report = { products: [product, club, missing] };
  S.format = 'promo-desk';
  const responsive = makeBoard(product);
  responsive.offer.showLegal = true;
  responsive.offer.offerLegal = 'Limite por cliente';
  syncOfferNodes(responsive);
  synchronizeResponsiveBoard(responsive);
  S.format = 'mini';
  S.boards = [responsive, makeBoard(missing)];
  const before = JSON.stringify(S.boards);
  const boards = [...siteExportBoards(siteExportPlan(S.boards, new Set(['B'])))];
  assert.equal(boards.length, 5);
  for (const board of boards) {
    const legal = board.nodes.find(n => n.role === 'offerLegal');
    assert.equal(legal?.text, board.product.sku === '123' ? 'Limite por cliente' : undefined);
  }
  assert.equal(JSON.stringify(S.boards), before);
  const variants = boards.filter(b => b.product.cluster === 'B');
  assert.equal(variants.length, 2);
  for (const board of variants) {
    assert.equal(board.nodes.find(n => n.role === 'price').value, 8);
    assert.ok(board.nodes.some(n => n.role === 'clubBadge'));
  }
  const files = new Map();
  const zip = { file: (path, data) => files.set(path, data) };
  for (const board of boards) {
    enqueueDownload('Site', board.format, board.product.cluster, 'imagem.png', 'imagem', board.id, { board, title: 'Lote' });
  }
  writeSiteProject(zip, downloadQueue.values());
  assert.equal(files.size, 1);
  const json = files.get('Site (Editável).json');
  const project = JSON.parse(json);
  assert.equal(project.boards.length, 3);
  assert.equal(new Set(project.boards.map(b => b.id)).size, 3);
  assert.equal(project.boards.filter(b => b.responsiveVersions).length, 2);
  S.boards = [];
  render = () => {};
  let dialog;
  openModal = html => { dialog = html; };
  closeModal = () => { S.modal = null; };
  toast = message => assert.ok(['Projeto aberto.', 'Criativo removido.'].includes(message), message);
  await openSavedProject({ name: 'export.json', text: async () => json });
  assert.equal(S.modal.type, 'site-scope');
  assert.equal(S.boards.length, 0);
  assert.match(dialog, /Banner Promoção/);
  assert.match(dialog, /Mini/);
  S.modal.format = 'mini';
  S.modal.cluster = 'B';
  renderSiteScope();
  assert.equal(S.modal.cluster, 'A');
  editSiteScope();
  assert.equal(S.boards.length, 1);
  assert.equal(current().format, 'mini');
  assert.equal(S.otherBoards.length, 2);
  assert.equal(S.report.clusters.length, 2);
  const mini = current();
  snapshot();
  mini.nodes.find(n => n.role === 'name').text = 'Mini editado';
  await action({dataset:{action:'site-scope'}});
  S.modal.format = siteFormatKey(responsive);
  S.modal.cluster = 'B';
  renderSiteScope();
  await action({dataset:{action:'edit-site-scope'}});
  assert.equal(S.boards.length, 1);
  assert.equal(current().product.price, 8);
  assert.equal(S.cluster, 'B');
  assert.equal(S.selected.size, 1);
  assert.equal(siteExportPlan(S.boards).length, 1);
  switchResponsiveVersion('promo-mobile');
  const price = current().nodes.find(n => n.role === 'price');
  setModelSelection([price.id]);
  changeSelectionOrder('front');
  assert.equal(stackedNodes(current()).at(-1).role, 'price');
  switchResponsiveVersion('promo-desk');
  assert.equal(current().layerOrder, undefined);
  switchResponsiveVersion('promo-mobile');
  assert.equal(stackedNodes(current()).at(-1).role, 'price');

  const archive = captureSiteProject();
  writeSiteProject(zip, [{editable:{title:S.title, board:current(), archive}}]);
  const saved = JSON.parse(files.get('Site (Editável).json'));
  assert.equal(saved.boards.length, 3);
  assert.equal(saved.boards.find(b => b.format === 'mini').nodes.find(n => n.role === 'name').text, 'Mini editado');
  assert.equal(stackedNodes(saved.boards.find(b => b.product.cluster === 'B')).at(-1).role, 'price');

  openSiteScope(siteProjectParts(), false);
  S.modal.format = 'mini';
  renderSiteScope();
  editSiteScope();
  assert.equal(current(), mini);
  assert.equal(S.history.get(mini.id).length, 1);
  assert.equal(current().nodes.find(n => n.role === 'name').text, 'Mini editado');
  await action({dataset:{action:'remove-board', id:mini.id}});
  assert.equal(S.boards.length, 1);
  assert.equal(S.otherBoards.length, 1);
  assert.equal(captureSiteProject().entries.length, 2);
  for (const [key, file] of downloadQueue) {
    if (file.editable.board.product.cluster === 'B') downloadQueue.delete(key);
  }
  writeSiteProject(zip, downloadQueue.values());
  assert.equal(JSON.parse(files.get('Site (Editável).json')).boards.length, 2);
  files.clear();
  writeSiteProject(zip, [{ data: 'imagem' }]);
  assert.equal(files.size, 0);

  // O mesmo fundo aparece nas duas versões e nas duas capas.
  const image = 'data:image/png;base64,' + 'A'.repeat(100000);
  responsive.theme.backgroundImage = image;
  responsive.responsiveVersions['promo-mobile'].theme.backgroundImage = image;
  responsive.preview = 'somente-no-editor';
  const plan = siteExportPlan([responsive], new Set(['B']));
  const batch = [...siteExportBoards(plan)];
  assert.equal(batch.length, 4);
  assert.ok(batch.every(board => board.preview === null));
  responsive.theme.backgroundImage = 'outro-fundo';
  const entries = batch.map(board => ({editable:{board, title:'Campanha'}}));
  writeSiteProject(zip, entries);
  const packed = await files.get('Site (Editável).json').text();
  assert.equal(JSON.parse(packed).images.length, 1);
  assert.equal(packed.split(image).length, 2);
  assert.ok(!packed.includes('somente-no-editor'));
  S.boards = [];
  await openSavedProject({name:'site.json', text: async () => packed});
  editSiteScope();
  assert.equal(S.boards.length, 1);
  assert.equal(S.otherBoards.length, 1);
  for (const board of [...S.boards, ...S.otherBoards]) {
    assert.equal(board.theme.backgroundImage, image);
    for (const layout of Object.values(board.responsiveVersions))
      assert.equal(layout.theme.backgroundImage, image);
  }
  const active = current();
  const komprao = { ...mini, brand:'komprao', product:{...mini.product, cluster:''} };
  const multi = { version:2, workspace:'site', projects:[saved,
    {version:1, workspace:'site', brand:'komprao', title:'Campanha', boards:[komprao]}] };
  await openSavedProject({name:'duas.json', text:async () => JSON.stringify(multi)});
  await action({dataset:{action:'confirm'}});
  assert.equal(current(), active);
  S.modal.brand = 'komprao';
  renderSiteScope();
  assert.match(dialog, /Sem cluster/);
  editSiteScope();
  assert.equal(S.brand, 'komprao');
  assert.equal(S.boards.length, 1);
  openSiteScope(siteProjectParts(), false);
  S.modal.brand = 'superkoch';
  renderSiteScope();
  editSiteScope();
  assert.equal(S.brand, 'superkoch');
  assert.equal(S.otherBoards.length, 2);
  assert.equal(captureSiteProject().entries.length, 4);
  const broken = JSON.parse(packed);
  broken.images = [];
  assert.throws(() => unpackSiteProject(broken), /Imagem ausente/);
})()`, context);
console.log('Exportação por cluster e reabertura do editável verificadas.');
