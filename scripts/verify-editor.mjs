import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const c=vm.createContext({structuredClone,console,document:{querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}},window:{addEventListener(){}},crypto:{randomUUID:()=>Math.random().toString(36)}});
vm.runInContext(fs.readFileSync('public/offers-data.js','utf8'),c);c.OfferData=c.window.OfferData;
const source=fs.readFileSync('public/studio.js','utf8');vm.runInContext(fs.readFileSync('public/presets.js','utf8'),c);vm.runInContext(source.slice(0,source.lastIndexOf('\nrender();')),c);
const run=code=>vm.runInContext(code,c),get=code=>JSON.parse(run('JSON.stringify('+code+')'));
run("render=renderProperties=renderBoardList=drawStage=toast=()=>{};S.boards=[makeBoard({id:'p',sku:'1',name:'Produto',price:13.99,retailPrice:14.99,loyaltyPrice:13.99,offerKind:'club',image:'/test.png'})];S.active=0;");
const set=(key,value)=>{c.value=value;run(`updateMechanic({dataset:{mechanic:'${key}'},type:'${typeof value==='boolean'?'checkbox':'text'}',value,checked:value},true)`)};
assert.equal(get('current().offer.model'),'price');assert.equal(get('current().offer.showClub'),true);
set('model','percentage');set('percentage',30);set('upTo','true');
assert.equal(get("current().nodes.find(n=>n.role==='offerDiscount').value"),30);assert.equal(get("current().nodes.find(n=>n.role==='offerDiscount').upTo"),true);
run("current().nodes.find(n=>n.role==='offerDiscount').x=73;current().nodes.find(n=>n.role==='offerDiscount').fill='#123456';current().nodes.find(n=>n.role==='name').fill='#aabbcc'");
set('showClub',false);assert.equal(get("current().nodes.some(n=>n.role==='clubBadge')"),false);assert.equal(get('current().offer.price'),13.99);
set('model','price');assert.equal(get("current().nodes.find(n=>n.role==='price').value"),13.99);set('model','percentage');assert.equal(get("current().nodes.find(n=>n.role==='offerDiscount').x"),73);assert.equal(get("current().nodes.find(n=>n.role==='offerDiscount').fill"),'#123456');assert.equal(get("current().nodes.find(n=>n.role==='name').fill"),'#aabbcc');
set('percentage',101);assert.equal(get('current().offer.percentage'),30);
set('model','takePay');assert.equal(get("current().nodes.find(n=>n.role==='offerHeadline').text"),'LEVE 2\nPAGUE 1');assert.equal(get("current().nodes.some(n=>n.role==='offerLegal')"),true);assert.equal(get("current().nodes.some(n=>n.role==='clubBadge')"),false);set('showClub',true);assert.equal(get("current().nodes.some(n=>n.role==='clubBadge')"),true);set('takeQty',5);set('payQty',4);assert.equal(get("current().nodes.find(n=>n.role==='offerHeadline').text"),'LEVE 5\nPAGUE 4');set('payQty',5);assert.equal(get('current().offer.payQty'),4);
set('model','percentage');run("historyGo('undo')");assert.equal(get('current().offer.model'),'takePay');run("historyGo('redo')");assert.equal(get('current().offer.model'),'percentage');assert.equal(get('current().offer.upTo'),true);
// A escolha e o texto pertencem à mecânica de cada produto.
const legalText = () => run("current().nodes.find(n => n.role === 'offerLegal')?.text");
for (const model of ['percentage', 'price', 'takePay']) {
  set('model', model);
  assert.equal(run('current().offer.showLegal'), model === 'takePay');
  assert.equal(run(`offerProperties(current()).includes('data-role="offerLegal"')`), model === 'takePay');
  set('showLegal', true);
  run(`updateProperty({dataset:{role:'offerLegal'}, value:'Condição ${model}'}, true)`);
  set('showLegal', false);
  assert.equal(legalText(), undefined);
  set('showLegal', true);
  assert.equal(legalText(), 'Condição ' + model);
}
set('showLegal', false);
set('model', 'price');
assert.equal(legalText(), 'Condição price');
set('model', 'takePay');
assert.equal(legalText(), undefined);
run("historyGo('undo')");
assert.equal(legalText(), 'Condição price');
set('model', 'percentage');
assert.equal(legalText(), 'Condição percentage');

const legacy = run(`(() => {
  const board = makeBoard({...current().product, offerKind:'takePay'});
  board.offer = {model:'takePay', takeQty:3, payQty:2};
  board.nodes.find(n => n.role === 'offerLegal').text = 'Condição antiga';
  syncOfferNodes(board);
  return board.nodes.find(n => n.role === 'offerLegal').text;
})()`);
assert.equal(legacy, 'Condição antiga');

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
for(const count of [2,3])for(const gap of [-35,0,45]){
 const images=Array.from({length:count},(_,i)=>({id:String(i),type:'image',role:'productImage',src:'/x',x:80+i*210,y:600+i*14,width:220+i*10,height:320+i*7,rotation:i*12}));c.images=images;c.gap=gap;
 run('spaceImageNodes(images,gap,images.map(()=>({naturalWidth:300,naturalHeight:600})))');const bounds=get('images.map(n=>imageBounds(n,{naturalWidth:300,naturalHeight:600}))');for(let i=1;i<count;i++)near(bounds[i].left-bounds[i-1].right,gap);images.forEach((n,i)=>{assert.equal(n.y,600+i*14);assert.equal(n.width,220+i*10);assert.equal(n.height,320+i*7);assert.equal(n.rotation,i*12)});
}
run("current().nodes=[{id:'a',type:'image',role:'productImage',src:'/x',x:0,y:600,width:200,height:400},{id:'b',type:'image',role:'productImage',src:'/y',x:300,y:620,width:200,height:400}];loadImage=()=>Promise.resolve({naturalWidth:300,naturalHeight:600});current().imageSpacing=20;S.history.set(current().id,[])");
await run('setImageSpacing(50)');await run('setImageSpacing(50)');assert.equal(get('S.history.get(current().id).length'),1);assert.equal(get('current().imageSpacing'),50);near(get('current().nodes[1].x-current().nodes[0].x'),250);run("historyGo('undo')");assert.equal(get('current().imageSpacing'),20);near(get('current().nodes[0].x'),0);near(get('current().nodes[1].x'),300);
console.log('Editor checks passed: independent badge, three offer models, percentage variants, value/layout/color retention, bounds validation, spacing with rotated/fitted images, undo/redo.');

run("current().nodes=[{id:'a',type:'image',role:'productImage',x:30,y:600,width:100,height:200,rotation:15},{id:'b',type:'image',role:'productImage',x:300,y:620,width:130,height:180,rotation:0}];current().imageScale=100;current().imageSpacing=20;S.history.set(current().id,[])");
const beforeScale=get('current().nodes');run('setProductScale(200)');assert.equal(get('current().imageScale'),200);assert.equal(get('current().imageSpacing'),40);assert.equal(get('current().nodes[0].width'),200);assert.equal(get('current().nodes[1].height'),360);assert.equal(get('current().nodes[0].rotation'),15);near(get('current().nodes[1].x-current().nodes[0].x'),540);near(get('current().nodes[1].y-current().nodes[0].y'),40);
run('setProductScale(200)');assert.equal(get('S.history.get(current().id).length'),1);run("historyGo('undo')");assert.equal(get('current().imageScale'),100);assert.deepEqual(get('current().nodes'),beforeScale);run("historyGo('redo')");assert.equal(get('current().imageScale'),200);run('setProductScale(100)');get('current().nodes').forEach((node,i)=>{near(node.x,beforeScale[i].x);near(node.y,beforeScale[i].y);near(node.width,beforeScale[i].width);near(node.height,beforeScale[i].height)});
const glyph={isType:type=>type==='Textbox',set(key,value){if(typeof key==='string')this[key]=value;else Object.assign(this,key);return this},initDimensions(){this.height=Math.ceil(900/this.width)*this.fontSize*1.2},setCoords(){}};
const object={scaleX:2,scaleY:1,getObjects:()=>[glyph]};c.liveObject=object;c.textNode={type:'text',text:'Texto para redimensionar',width:200,height:80,fontSize:40,x:0,y:0};run('previewTextResize(liveObject,textNode)');assert.equal(glyph.width,400);assert.equal(glyph.fontSize,40);near(glyph.scaleX*object.scaleX,glyph.scaleY*object.scaleY);assert.equal(get('textNode.width'),200);
object.scaleX=object.scaleY=1.5;run('previewTextResize(liveObject,textNode)');assert.equal(glyph.fontSize,60);near(glyph.scaleX*object.scaleX,1);near(glyph.scaleY*object.scaleY,1);assert.equal(get('textNode.fontSize'),40);
console.log('Additional checks passed: proportional product scale, common center, scaled spacing, scale undo/redo, no-op commits, live text reflow without stretched glyphs.');

run("S.boards=[makeBoard({id:'check',sku:'1',name:'Produto',price:10,image:'/x'})];S.active=0;updateMechanic({dataset:{mechanic:'model'},type:'select',value:'percentage'},true);updateMechanic({dataset:{mechanic:'upTo'},type:'checkbox',checked:true},true)");assert.equal(get('current().offer.upTo'),true);assert.equal(get("current().nodes.find(n=>n.role==='offerDiscount').upTo"),true);run("updateMechanic({dataset:{mechanic:'upTo'},type:'checkbox',checked:false},true)");assert.equal(get('current().offer.upTo'),false);run("historyGo('undo')");assert.equal(get('current().offer.upTo'),true);

// Um gesto contínuo só agenda um quadro e guarda um valor para desfazer.
const live = vm.createContext({
  structuredClone, clearTimeout,
  document: { addEventListener() {}, querySelector: s => s === "#fabric-container" ? {} : null },
  window: { addEventListener() {} },
  crypto: { randomUUID: () => Math.random().toString(36) },
});
let frames = 0;
live.requestAnimationFrame = () => ++frames;
vm.runInContext(fs.readFileSync("public/presets.js", "utf8"), live);
vm.runInContext(source.slice(0, source.lastIndexOf("\nrender();")), live);
vm.runInContext(`
  S.boards = [makeBoard({id:"live",name:"Produto",price:12,image:"/test.png"})];
  S.active = 0;
  const target = current().nodes.find(n => n.role === "productImage");
  setModelSelection([target.id]);
  const input = {type:"number",dataset:{node:"x"}};
  for (let i = 0; i < 50; i++) {
    input.value = String(200 + i);
    updateProperty(input, false);
  }
`, live);
assert.equal(frames, 1);
assert.equal(vm.runInContext("S.history.get(current().id).length", live), 1);
const moved = vm.runInContext("target", live);
const existing = {
  modelId: moved.id, editorModel: { ...moved, x: 0 },
  set(properties) { Object.assign(this, properties); }, setCoords() {},
};
const canvas = { getObjects: () => [existing] };
const objects = await live.editorObjects(canvas, [moved], [], () => assert.fail("Imagem recriada"));
live.applyEditorObjects(canvas, objects, [moved]);
assert.equal(existing.left, 249);
assert.equal(live.sameContent(existing.editorModel, { ...moved, src: "/other.png" }), false);
console.log("Edição contínua, histórico e reutilização da imagem verificados.");

// Exercite os controles da versão do Fabric distribuída com o Studio.
vm.runInContext(fs.readFileSync("public/vendor/fabric.min.js", "utf8"), live);
const resizeOptions = vm.runInContext("editorResizeOptions", live);
const imageSize = { width: 400, height: 240 };
const imageModel = { id: "foto", type: "image", x: 0, y: 0, width: 200, height: 120 };
function imageGroup(model) {
  const photo = new live.fabric.Rect({ ...imageSize, strokeWidth: 0 });
  return live.fittedGroup(model, photo, imageSize, true);
}
for (const [handle, shift] of [
  ["br", false], ["br", true], ["mr", false], ["mb", false], ["mr", true],
]) {
  const group = imageGroup(imageModel);
  group.canvas = {
    ...resizeOptions, getZoom: () => 1, getRetinaScaling: () => 1,
    viewportTransform: [1, 0, 0, 1, 0, 0], fire() {},
  };
  const transform = {
    target: group, corner: handle, original: { scaleX: 1, scaleY: 1 },
    originX: handle === "mb" ? "center" : "left",
    originY: handle === "mr" ? "center" : "top",
  };
  group.controls[handle].actionHandler({ shiftKey: shift }, transform, 90, 170);
  if (handle === "br" && shift) near(group.scaleX, group.scaleY);
  else assert.notEqual(group.scaleX, group.scaleY);
  if (handle === "mr") near(group.scaleY, 1);
  if (handle === "mb") near(group.scaleX, 1);

  const box = live.previewNodeResize(group, imageModel);
  const photo = group.item(1);
  near(photo.scaleX * group.scaleX, photo.scaleY * group.scaleY);
  const final = imageGroup({ ...imageModel, ...box });
  const previewMatrix = photo.calcTransformMatrix();
  final.item(1).calcTransformMatrix().forEach((v, i) => near(v, previewMatrix[i]));
}
console.log("Quinas livres, Shift proporcional e encaixe durante o arraste verificados.");
