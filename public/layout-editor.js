"use strict";

// Só a declaração original e os ajustes do preset entram no código gerado.
function layoutDraft(sourceId, brand, create) {
  const source = window.siteFormatDefinition(sourceId);
  const definition = create
    ? { id: "", name: "", extends: sourceId, brands: [brand] }
    : source;

  function resolve(value) {
    return window.previewSiteFormat(value, brand, create ? undefined : sourceId);
  }

  function update(value, section, changes, model) {
    const next = structuredClone(value);
    if (section === "identity") {
      Object.assign(next, changes);
      return next;
    }
    next.byBrand ??= {};
    const shared = next.byBrand[brand] ??= {};
    if (section === "format") {
      Object.assign(shared, changes);
      return next;
    }
    if (section === "theme" || section === "backgroundPanel") {
      shared[section] = { ...shared[section], ...changes };
      return next;
    }

    let patch = shared;
    if (model) {
      shared.byOffer ??= {};
      patch = shared.byOffer[model] ??= {};
    }
    if (section === "scale") {
      patch.productImages ??= {};
      patch.productImages.scaleByCount ??= {};
      Object.assign(patch.productImages.scaleByCount, changes);
    } else if (section.startsWith("image-")) {
      const [, count, index] = section.split("-");
      const { productImages } = window.siteOfferPreset(resolve(value), model);
      const boxes = productBoxes(sourceId, Number(count), productImages)
        .map(([x, y, width, height]) => ({ x, y, width, height }));
      Object.assign(boxes[index], changes);
      // Armazena as caixas a 100% para não reaplicar a escala após o arraste.
      const scale = productImages.scaleByCount?.[count] ?? 100;
      if (scale !== 100) scaleProductNodes(boxes, 100 / scale);
      patch.productImages ??= {};
      const byCount = patch.productImages.byCount ??= {};
      if (!model && productImages.area) {
        // A base manual deve ter as três composições. Variações podem herdar as demais.
        for (const total of [1, 2, 3]) {
          byCount[total] = automaticImageBoxes(productImages, total);
        }
        delete patch.productImages.area;
      }
      byCount[count] = boxes;
    } else {
      patch.layout ??= {};
      patch.layout[section] = { ...patch.layout[section], ...changes };
    }
    return next;
  }

  function code(value) {
    resolve(value);
    window.inspectSiteFormat(value);
    return `window.registerSiteFormat(${JSON.stringify(value, null, 2)});\n`;
  }
  return { definition, brand, resolve, update, code };
}

// Somente o objeto JSON do bloco gerado é lido. O arquivo nunca é executado.
function readLayoutFile(text) {
  const source = text.replace(/^\uFEFF/, "").trim();
  const block = /^(?:window\.)?registerSiteFormat\s*\(([\s\S]*)\)\s*;?$/.exec(source);
  let value;
  try {
    value = JSON.parse(block ? block[1] : source);
  } catch {
    throw Error("Selecione um JSON de layout ou o arquivo .js gerado pelo editor.");
  }
  window.inspectSiteFormat(value);
  return value;
}

function reviewLayout(value) {
  const { brands } = window.inspectSiteFormat(value);
  const warnings = new Map();
  const models = { price: "Preço", takePay: "Leve e pague", percentage: "Porcentagem" };
  const labels = {
    name: "Nome", priceBand: "Faixa de preço", price: "Preço", offerHeadline: "Leve e pague",
    offerDiscount: "Porcentagem", clubBadge: "Selo", ctaBand: "Fundo do botão",
    cta: "Botão", offerLegal: "Texto legal",
  };
  for (const brand of brands) {
    const base = window.previewSiteFormat(value, brand, value.id);
    for (const [model, title] of Object.entries(models)) {
      const preset = window.siteOfferPreset(base, model);
      const check = (label, { x, y, width, height }) => {
        if (x >= 0 && y >= 0 && x + width <= preset.width + 0.001 && y + height <= preset.height + 0.001)
          return;
        const issue = brandProfile(brand).label + " · " + label;
        if (!warnings.has(issue)) warnings.set(issue, new Set());
        warnings.get(issue).add(title);
      };
      for (const [role, label] of Object.entries(labels)) {
        if (role === "price" && model !== "price") continue;
        if (role === "offerHeadline" && model !== "takePay") continue;
        if (role === "offerDiscount" && model !== "percentage") continue;
        check(label, preset.layout[role]);
      }
      for (const count of [1, 2, 3]) {
        const boxes = productBoxes(value.id, count, preset.productImages);
        boxes.forEach(([x, y, width, height], index) =>
          check(`Imagem ${index + 1} de ${count}`, { x, y, width, height }));
      }
    }
  }
  return Array.from(warnings, ([issue, models]) =>
    issue + " · " + (models.size === 3 ? "Todas as ofertas" : [...models].join(", ")));
}

const layoutSamples = {
  vertical: { label: "Foto vertical", name: "Água Tônica Lata 350ml", price: 4.99, image: "/assets/tonica.png" },
  horizontal: { label: "Foto horizontal", name: "Biscoito Renata", price: 7.49,
    image: "/assets/products/da16413314df4c231586.webp" },
  long: { label: "Nome longo", name: "Arroz Parboilizado Kiarroz Fumacense Tipo 1 Pacote de 5 kg",
    price: 24.99, image: "/assets/products/6a9ca01f857426dfe911.webp" },
  high: { label: "Preço de três dígitos", name: "Coxão Mole Bovino em Peça", price: 129.99,
    image: "/assets/products/ec71795fbae0de3610fb.webp" },
};

function layoutPreview(preset, model, count, showClub, showLegal, brand = S.brand, sample = "vertical", upTo = false) {
  const product = { ...layoutSamples[sample], offerKind: model, showClub, showLegal };
  const offer = { ...initialOffer(product), upTo };
  const nodes = defaultNodes(product, offer, preset.id, preset, count, brand);
  let image = 0;
  for (const node of nodes) {
    node.id = node.role === "productImage" ? `image-${count}-${image++}` : node.role;
  }
  return { nodes, theme: defaultTheme(preset.id, preset, brand) };
}

(() => {
  function reveal() {
    const button = $("[data-layout-open]");
    if (!button || S.workspace !== "site" || S.modal) return;
    button.hidden = !button.hidden;
    if (!button.hidden) {
      if (button.closest(".breadcrumb") && !button.offsetWidth) open();
      else button.focus();
    }
  }

  document.addEventListener("keydown", event => {
    if (event.altKey && event.shiftKey && event.code === "KeyL" && !event.repeat) {
      event.preventDefault();
      reveal();
    }
  });
  document.addEventListener("dblclick", event => {
    if (event.target.closest(".breadcrumb b, .editor-brand")) reveal();
  });
  document.addEventListener("click", event => {
    if (event.target.closest("[data-layout-open]") && S.workspace === "site" && !S.modal) open();
  });

  const options = (values, active) => values.map(([id, label]) =>
    `<option value="${h(id)}" ${String(active) === String(id) ? "selected" : ""}>${h(label)}</option>`
  ).join("");
  const tool = (action, icon, label) =>
    `<button type="button" class="icon-btn" data-tool="${action}" title="${label}" aria-label="${label}">${ico(icon)}</button>`;
  const number = (key, label, value, min = "", step = "any") =>
    `<label>${label}<input type="number" required data-field="${key}" step="${step}" min="${min}" value="${Number(value.toFixed(3))}"></label>`;
  const select = (key, label, values, active) =>
    `<label>${label}<select data-native data-field="${key}">${options(values, active)}</select></label>`;
  const check = (key, label, checked) =>
    `<label class="le-check"><input type="checkbox" data-field="${key}" ${checked ? "checked" : ""}>${label}</label>`;
  const color = (key, label, value) =>
    `<label class="le-color">${label}<input type="color" data-field="theme.${key}" value="${h(value)}"></label>`;

  function open() {
    if ($(".le-dialog")) return;
    let brand = S.brand;
    const brands = Object.keys(window.OFFER_BRANDS);
    const formats = Object.assign({}, ...brands.map(id => bannerPresets(id).formats), bannerPresets(brand).formats);
    const brandOptions = brands.map(id => [id, brandProfile(id).label]);
    let sourceId = (S.view === "editor" && current()?.format) || S.format;
    if (!formats[sourceId]) sourceId = Object.keys(formats)[0];
    const dialog = document.createElement("dialog");
    dialog.className = "le-dialog";
    dialog.setAttribute("aria-label", "Editor de layouts");
    const find = selector => dialog.querySelector(selector);
    dialog.innerHTML = `
      <header class="le-head">
        <strong>${ico("panels-top-left")}Editor de layouts</strong>
        <div id="le-brand"></div>
        <select data-native aria-label="Formato base" id="le-source">
          ${options(Object.values(formats).map(f => [f.id, f.name]), sourceId)}
        </select>
        <button class="btn small" data-tool="new">${ico("plus")}Novo formato</button>
        <button class="btn small" data-tool="import">${ico("folder-open")}Importar preset</button>
        <input hidden type="file" id="le-file" accept=".json,.js" aria-label="Importar preset">
        <div class="le-actions">
          ${tool("undo", "undo-2", "Desfazer")}${tool("redo", "redo-2", "Refazer")}
          <button class="btn primary small" data-tool="save">${ico("code-xml")}Gerar código</button>
          ${tool("close", "x", "Fechar editor")}
        </div>
      </header>
      <div class="le-grid">
        <div class="le-side">
          <section id="le-format"></section>
          <section><h3>Elementos</h3><div id="le-layers"></div></section>
        </div>
        <div class="le-center">
          <div class="le-toolbar">
            ${select("model", "Oferta", [["price","Preço"],["takePay","Leve e pague"],["percentage","Porcentagem"]], "price")}
            ${select("sample", "Teste", Object.entries(layoutSamples).map(([id, p]) => [id, p.label]), "vertical")}
            ${check("club", "Selo", true)}${check("legal", "Texto legal", true)}
            <div id="le-up-to" hidden>${check("upTo", "Com até", false)}</div>
          </div>
          <div id="le-stage">
            <div id="le-paper"><canvas></canvas><div id="le-targets" tabindex="-1"></div></div>
          </div>
          <div class="le-foot">
            <span id="le-size"></span>${tool("minus","minus","Diminuir zoom")}
            <button data-tool="fit" title="Ajustar à tela"></button>${tool("plus","plus","Aumentar zoom")}
          </div>
        </div>
        <div class="le-side">
          <section class="le-variants">
            ${select("scope", "Posições, imagens e tipografia", [["offer","Só esta oferta"],["base","Base das ofertas"]], "offer")}
            <small id="le-scope-info"></small>
            <div class="le-count">
              ${select("count","Imagens",[[1,1],[2,2],[3,3]],2)}
              <label>Escala do bloco <output id="le-percent"></output>
                <input type="range" min="25" max="250" step="1" value="100" data-field="scale">
              </label>
            </div>
          </section>
          <section id="le-properties"></section>
          <section id="le-theme"></section>
        </div>
      </div>
      <div id="le-error" role="alert" hidden></div>
      <dialog class="le-code" aria-label="Código do formato">
        <header><strong>${ico("code-xml")}Preset pronto</strong>${tool("back", "x", "Voltar à edição")}</header>
        <p></p>
        <details id="le-warnings" hidden><summary></summary><ul></ul></details>
        <textarea readonly spellcheck="false" aria-label="Código JavaScript"></textarea>
        <footer>
          <button class="btn small" data-tool="copy">${ico("copy")}<span>Copiar código</span></button>
          <button class="btn small" data-tool="download">${ico("download")}Baixar .js</button>
          <button class="btn primary small" data-tool="json">${ico("file-json")}Salvar editável .json</button>
        </footer>
        <div class="le-trial">
          <small>A cópia de teste aparece na seleção e na conversão até recarregar a página.</small>
          <button class="btn small" data-tool="test">${ico("play")}Testar no Studio</button>
        </div>
      </dialog>`;

    document.body.append(dialog);
    dialog.showModal();
    const viewport = find("#le-stage");
    const paper = find("#le-paper");
    const targets = find("#le-targets");
    const output = find(".le-code");
    const canvas = new fabric.StaticCanvas(find("canvas"), {
      enableRetinaScaling: false, renderOnAddRemove: false,
    });
    // O Fabric inicia o canvas com dimensões CSS fixas. A moldura controla o zoom.
    canvas.setDimensions({ width: "100%", height: "100%" }, { cssOnly: true });
    let draft, value, preset, preview, elements, selected, creating, saved;
    let zoom = 1, scale = 1, frame = 0, drawing = false, pending = false;
    let drag = null;
    let importVersion = 0;
    const undo = [], redo = [];
    const field = key => find(`[data-field="${key}"]`);
    const count = () => Number(field("count").value);
    const model = () => field("model").value;
    const scope = () => field("scope").value === "offer" ? model() : undefined;
    const edit = (section, changes) => draft.update(value, section, changes, scope());
    const active = () => elements.find(node => node.id === selected);

    function message(text = "", info = false) {
      const el = find("#le-error");
      el.hidden = !text;
      el.dataset.info = String(info);
      el.textContent = text;
    }

    function canDiscard() {
      return saved === JSON.stringify(value) || confirm("Descartar as alterações deste layout?");
    }

    function start(id, create, imported) {
      const original = imported || window.siteTestDefinition(id);
      if (original) {
        const info = window.inspectSiteFormat(original);
        create = !info.existing;
        id = create ? original.extends || DEFAULT_SITE_FORMAT : original.id;
        if (!info.brands.includes(brand)) brand = info.brands[0];
      }
      sourceId = id;
      find("#le-source").value = id;
      creating = create;
      find('[data-tool="new"]').innerHTML = create
        ? ico("arrow-left") + "Editar original" : ico("plus") + "Novo formato";
      if (!original && !formats[id].brands.includes(brand)) brand = formats[id].brands[0];
      draft = layoutDraft(id, brand, create);
      value = original ?? draft.definition;
      if (create && !original) {
        let n = 1;
        while (window.siteFormatDefinition("novo-formato-" + n)) n++;
        value.id = "novo-formato-" + n;
        value.name = "Novo formato " + n;
      }
      saved = JSON.stringify(value);
      selected = "name";
      zoom = 1;
      undo.length = redo.length = 0;
      message();
      refresh();
      if (create) field("identity.name").select();
      importVersion++;
      if (original) message(create
        ? "Preset carregado como novo formato."
        : `Você está editando uma cópia do formato “${id}”.`, true);
    }

    function historyButtons() {
      find('[data-tool="undo"]').disabled = !undo.length;
      find('[data-tool="redo"]').disabled = !redo.length;
    }

    function checkpoint() {
      return { value, brand, model: model(), scope: field("scope").value, count: count() };
    }

    function commit(next, repaint = true) {
      draft.resolve(next);
      if (JSON.stringify(value) === JSON.stringify(next)) return;
      undo.push(checkpoint());
      if (undo.length > 60) undo.shift();
      redo.length = 0;
      value = next;
      if (repaint) refresh();
      else historyButtons();
    }

    function travel(from, to) {
      if (!from.length) return;
      to.push(checkpoint());
      const state = from.pop();
      value = state.value;
      brand = state.brand;
      field("model").value = state.model;
      field("scope").value = state.scope;
      field("count").value = state.count;
      message();
      refresh();
    }

    function renderFormat() {
      const available = value.brands ?? formats[sourceId].brands;
      const choices = brandOptions.filter(([id]) => available.includes(id));
      find("#le-brand").innerHTML = choices.length > 1
        ? select("brand", "Bandeira", choices, brand)
        : `<span class="le-brand">${h(brandProfile(brand).label)}</span>`;
      find("#le-format").innerHTML = `<h3>${creating ? "Novo formato" : "Prancheta"}</h3>
        <label>Nome<input data-field="identity.name" required value="${h(value.name)}"></label>
        ${value.cardName ? `<label>Nome no seletor<input data-field="identity.cardName" required value="${h(value.cardName)}"></label>` : ""}
        ${value.description ? `<label>Descrição<input data-field="identity.description" required value="${h(value.description)}"></label>` : ""}
        <label>Identificador<input data-field="identity.id" required ${creating ? "" : "readonly"} value="${h(value.id)}"></label>
        <div class="le-pair">
          ${number("format.width","Largura",preset.width,1,1)}
          ${number("format.height","Altura",preset.height,1,1)}
        </div>
        ${creating ? select("availability", "Disponível em",
          [["both", "Ambas as bandeiras"], ...brandOptions], available.length > 1 ? "both" : available[0]) : ""}
        <small>${creating && value.extends ? `Base em ${h(formats[sourceId].name)}. ` : "Nome compartilhado. "}Medidas e cores de ${h(brandProfile(brand).label)}.</small>`;
    }

    function renderTheme() {
      const t = preview.theme;
      find("#le-theme").innerHTML = `<h3>Fundo e cores</h3>
        ${check("panel", "Usar painel de fundo", !!preset.backgroundPanel)}
        ${check("theme.gradient", "Degradê", t.gradient)}
        ${color("background", preset.backgroundPanel ? "Painel" : "Fundo", t.background)}
        ${t.gradient ? color("backgroundEnd","Fim do degradê",t.backgroundEnd) : ""}
        ${preset.backgroundPanel ? color("outsideColor","Área externa",t.outsideColor ?? preset.backgroundPanel.outsideColor) : ""}
        ${color("textColor","Textos",t.textColor)}
        ${color("priceColor","Faixa de preço",t.priceColor)}
        ${color("priceTextColor","Valor da oferta",t.priceTextColor || t.textColor)}
        ${color("ctaColor","Botão",t.ctaColor)}
        ${color("ctaTextColor","Texto do botão",t.ctaTextColor || t.textColor)}
        ${check("format.ctaOnTop","Botão em primeiro plano",preset.ctaOnTop)}`;
    }

    function renderProperties() {
      const node = active();
      const text = node.type === "text";
      const rect = node.type === "rect";
      const fonts = node.fontFamily === "Cera Pro"
        ? [[300,"Light"],[400,"Regular"],[900,"Black"]]
        : [[350,"Semilight"],[400,"Regular"],[700,"Bold"]];
      find("#le-properties").innerHTML = `<h3>${h(node.label)}</h3>
        <div class="le-pair">
          ${number("x","X",node.x)}${number("y","Y",node.y)}
          ${number("width","Largura",node.width,1)}${number("height","Altura",node.height,1)}
        </div>
        ${node.fontSize ? `<div class="le-pair">
          ${number("fontSize","Tamanho",node.fontSize,1)}
          ${select("fontWeight","Peso",fonts,textWeight(node))}
          ${text ? number("lineHeight","Entrelinha",node.lineHeight ?? 1,0.1) : ""}
          ${number("letterSpacing","Espaçamento",node.letterSpacing ?? 0)}
        </div>` : ""}
        ${text || node.type === "price" ? select("align","Alinhamento",
          [["left","Esquerda"],["center","Centro"],["right","Direita"]],node.align || "center") : ""}
        ${rect ? number("cornerRadius","Raio dos cantos",node.cornerRadius,0) : ""}
        ${node.id === "backgroundPanel" ? number("radius","Raio dos cantos",node.radius ?? 0,0) : ""}
        ${rect && node.role === "priceBand"
          ? select("roundedCorners","Cantos arredondados",[["all","Todos"],["right","Direita"]],node.roundedCorners) : ""}
        ${node.role === "productImage" ? `<small>Posição para a prévia com ${count()} ${count() === 1 ? "imagem" : "imagens"}.</small>` : ""}`;
    }

    function place(box, node) {
      const style = box.style;
      style.left = node.x * scale + "px";
      style.top = node.y * scale + "px";
      style.width = node.width * scale + "px";
      style.height = node.height * scale + "px";
    }

    function renderTargets() {
      targets.replaceChildren();
      for (const node of elements) {
        const box = document.createElement("div");
        box.dataset.element = node.id;
        box.title = node.label;
        place(box, node);
        if (node.id === selected) {
          const mover = document.createElement("span");
          mover.className = "le-move";
          mover.title = "Mover " + node.label;
          box.append(mover);
          box.className = "le-selected";
          for (const edge of ["nw", "ne", "se", "sw"]) {
            const handle = document.createElement("span");
            handle.dataset.edge = edge;
            box.append(handle);
          }
        }
        targets.append(box);
      }
    }

    function renderLayers() {
      find("#le-layers").innerHTML = [...elements].reverse().map(node => {
        const icon = { text: "type", price: "badge-dollar-sign", image: "image",
          discount: "percent", panel: "panels-top-left" }[node.type] || "square";
        return `<button data-layer="${node.id}" aria-pressed="${selected === node.id}">${ico(icon)}${h(node.label)}</button>`;
      }).join("");
      window.lucide?.createIcons();
    }

    function selectElement(id) {
      selected = id;
      renderProperties();
      for (const item of dialog.querySelectorAll("[data-layer]")) {
        item.setAttribute("aria-pressed", String(item.dataset.layer === id));
      }
      renderTargets();
    }

    function refresh(full = true, definition = value) {
      const available = definition.brands ?? formats[sourceId].brands;
      if (!available.includes(brand)) brand = available[0];
      if (draft.brand !== brand) draft = layoutDraft(sourceId, brand, creating);
      dialog.style.setProperty("--accent", brandProfile(brand).primary);
      const base = draft.resolve(definition);
      preset = window.siteOfferPreset(base, scope());
      // A prévia da base deve exibir os valores comuns mesmo quando há ajustes locais.
      preview = layoutPreview({ ...preset, byOffer: undefined }, model(), count(),
        field("club").checked, field("legal").checked, brand, field("sample").value, field("upTo").checked);
      const percent = preset.productImages.scaleByCount?.[count()] ?? 100;
      field("scale").value = percent;
      find("#le-percent").textContent = percent + "%";
      find("#le-up-to").hidden = model() !== "percentage";
      find("#le-scope-info").textContent = scope()
        ? "Ajustes exclusivos desta mecânica em " + brandProfile(brand).label + "."
        : "Valores comuns a todas as mecânicas, salvo ajustes exclusivos.";
      elements = [...preview.nodes];
      if (preset.backgroundPanel) {
        elements.unshift({ ...preset.backgroundPanel, id: "backgroundPanel", type: "panel", label: "Painel de fundo" });
      }
      if (!active()) selected = elements.find(n => mechanicRoles.has(n.role))?.id || "name";
      if (full) {
        message();
        renderFormat();
        renderLayers();
        renderTheme();
        renderProperties();
      }
      historyButtons();
      resize();
    }

    function resize() {
      const fit = Math.min((viewport.clientWidth - 72) / preset.width, (viewport.clientHeight - 72) / preset.height);
      scale = Math.max(0.01, Math.min(2, fit) * zoom);
      paper.style.width = preset.width * scale + "px";
      paper.style.height = preset.height * scale + "px";
      find("#le-size").textContent = `${preset.width} × ${preset.height} px`;
      find('[data-tool="fit"]').textContent = Math.round(scale * 100) + "%";
      renderTargets();
      scheduleDraw();
    }

    // Reutiliza uma única prancheta. Enquanto a foto carrega, apenas a última prévia interessa.
    function scheduleDraw() {
      pending = true;
      if (!drawing && !frame) frame = requestAnimationFrame(draw);
    }

    async function draw() {
      frame = 0;
      pending = false;
      drawing = true;
      try {
        await loadCreativeFonts();
        const failed = [];
        const objects = await Promise.all(preview.nodes.map(n => sceneNode(n, false, failed)));
        if (!dialog.open || pending) return;
        const ratio = Math.min(scale * 2, 4096 / Math.max(preset.width, preset.height));
        const width = Math.max(1, Math.round(preset.width * ratio));
        const height = Math.max(1, Math.round(preset.height * ratio));
        canvas.clear();
        if (canvas.width !== width || canvas.height !== height) {
          canvas.setDimensions({ width, height }, { backstoreOnly: true });
        }
        canvas.setViewportTransform([ratio, 0, 0, ratio, 0, 0]);
        setSceneBackground(canvas, preset, preview.theme, preset.backgroundPanel);
        objects.filter(Boolean).forEach(object => canvas.add(object));
        canvas.renderAll();
        if (failed.length) message("Falha na prévia de " + failed.join(", "));
      } catch (error) {
        message(error.message);
      } finally {
        drawing = false;
        if (pending && dialog.open) scheduleDraw();
      }
    }

    function applyInput(input) {
      const key = input.dataset.field;
      if (!key || !input.checkValidity()) return;
      if (key === "availability") {
        const available = input.value === "both" ? brands : [input.value];
        commit(edit("identity", { brands: available }));
        return;
      }
      if (["brand", "sample", "scope", "model", "count", "club", "legal", "upTo"].includes(key)) {
        if (key === "brand") brand = input.value;
        if (key === "count" && selected.startsWith("image-")) selected = `image-${count()}-0`;
        if (key === "model") {
          selected = { price: "price", takePay: "offerHeadline", percentage: "offerDiscount" }[input.value];
        }
        refresh();
        return;
      }

      const [section, property] = key.includes(".") ? key.split(".") : [selected, key];
      let change = input.value;
      if (input.type === "checkbox") change = input.checked;
      if (input.type === "number" || key === "fontWeight") change = Number(change);
      if (section === "identity") change = change.trim();
      let next;
      if (key === "scale") {
        commit(edit("scale", { [count()]: Number(input.value) }));
        return;
      }
      if (key === "panel") {
        const backgroundPanel = change
          ? { x: 0, y: 0, width: Math.round(preset.width * 0.6) || 1, height: preset.height,
              radius: 32, outsideColor: "#f6f7f8" } : null;
        next = edit("format", { backgroundPanel });
        if (change) selected = "backgroundPanel";
      } else {
        next = edit(section, { [property]: change });
      }
      try {
        commit(next, false);
        message();
        refresh(input.type === "checkbox");
      } catch (error) {
        input.setCustomValidity(error.message);
        message(error.message);
      }
    }

    dialog.addEventListener("input", event => {
      const input = event.target;
      if (!input.dataset.field) return;
      input.setCustomValidity("");
      if (input.dataset.field === "scale") {
        // Um arraste do controle inteiro produz apenas uma entrada no histórico.
        refresh(false, edit("scale", { [count()]: Number(input.value) }));
        if (active().role === "productImage") renderProperties();
        return;
      }
      if (input.type === "number" || input.type === "text") applyInput(input);
    });
    dialog.addEventListener("change", async event => {
      const input = event.target;
      if (input.id === "le-file") {
        const file = input.files[0];
        input.value = "";
        if (!file) return;
        const request = ++importVersion;
        try {
          const text = await file.text();
          if (!dialog.open || request !== importVersion) return;
          const imported = readLayoutFile(text);
          if (canDiscard()) start(sourceId, false, imported);
        } catch (error) {
          if (dialog.open && request === importVersion) message(error.message);
        }
      } else if (input.id === "le-source") {
        if (canDiscard()) start(input.value, false);
        else input.value = sourceId;
      } else if (!["number", "text"].includes(input.type)) applyInput(input);
    });

    targets.addEventListener("pointerdown", event => {
      const target = event.target.closest("[data-element]");
      if (!target || event.button !== 0 || drag) return;
      event.preventDefault();
      targets.focus({ preventScroll: true });
      targets.setPointerCapture(event.pointerId);
      const edge = event.target.dataset.edge;
      selectElement(target.dataset.element);
      drag = {
        id: event.pointerId, x: event.clientX, y: event.clientY, edge, node: { ...active() },
      };
    });

    targets.addEventListener("pointermove", event => {
      if (drag?.id !== event.pointerId) return;
      const { node, edge } = drag;
      const dx = Math.round((event.clientX - drag.x) / scale);
      const dy = Math.round((event.clientY - drag.y) / scale);
      let { x, y, width, height } = node;
      if (edge) {
        width = Math.max(1, width + (edge.includes("w") ? -dx : dx));
        height = Math.max(1, height + (edge.includes("n") ? -dy : dy));
        if (edge.includes("w")) x += node.width - width;
        if (edge.includes("n")) y += node.height - height;
      } else {
        x += dx;
        y += dy;
      }
      drag.box = { x, y, width, height };
      Object.assign(active(), drag.box);
      if (node.type === "panel") Object.assign(preset.backgroundPanel, drag.box);
      place(find(".le-selected"), active());
      for (const [key, amount] of Object.entries(drag.box)) {
        field(key).value = Number(amount.toFixed(3));
      }
      scheduleDraw();
    });
    targets.addEventListener("pointerup", event => {
      if (drag?.id !== event.pointerId) return;
      const { box } = drag;
      drag = null;
      if (box) commit(edit(selected, box));
    });
    targets.addEventListener("lostpointercapture", () => {
      if (drag) {
        drag = null;
        refresh();
      }
    });

    function close(testing = false) {
      if (!testing && !canDiscard()) return;
      observer.disconnect();
      cancelAnimationFrame(frame);
      dialog.close();
      dialog.remove();
      canvas.dispose();
    }

    function showCode() {
      const invalid = find("input:invalid");
      if (invalid) return invalid.reportValidity();
      try {
        const warnings = reviewLayout(value);
        const details = find("#le-warnings");
        details.hidden = !warnings.length;
        details.open = false;
        find("#le-warnings summary").textContent = "Conferir elementos que passam da borda (" + warnings.length + ")";
        find("#le-warnings ul").innerHTML = warnings.map(warning => `<li>${h(warning)}</li>`).join("");
        find(".le-code textarea").value = draft.code(value);
      } catch (error) {
        message(error.message);
        return;
      }
      find(".le-code p").textContent = creating
        ? "Cole este bloco no final de public/presets.js, após o marcador de novos formatos."
        : `Substitua o bloco window.registerSiteFormat de “${sourceId}” em public/presets.js.`;
      find('[data-tool="copy"] span').textContent = "Copiar código";
      output.showModal();
    }

    function testFormat() {
      const id = window.activateSiteTest(value);
      const info = window.inspectSiteFormat(value);
      const name = bannerPresets(info.brands[0]).formats[id].name;
      output.close();
      close(true);
      if (S.view === "formats") render();
      const where = info.brands.includes(S.brand) ? "nos formatos" : "em " + brandProfile(info.brands[0]).label;
      toast(`“${name}” disponível ${where} até recarregar a página.`);
    }

    async function copy() {
      const text = find(".le-code textarea");
      const snapshot = JSON.stringify(value);
      const label = find('[data-tool="copy"] span');
      try {
        await navigator.clipboard.writeText(text.value);
        label.textContent = "Copiado";
        saved = snapshot;
      } catch {
        text.select();
        label.textContent = "Use Ctrl + C";
      }
    }

    dialog.addEventListener("click", event => {
      const button = event.target.closest("button");
      if (!button || drag) return;
      if (button.dataset.layer) return selectElement(button.dataset.layer);
      switch (button.dataset.tool) {
        case "new":
          if (canDiscard()) start(sourceId, !creating);
          break;
        case "undo": travel(undo, redo); break;
        case "redo": travel(redo, undo); break;
        case "close": close(); break;
        case "import": find("#le-file").click(); break;
        case "save": showCode(); break;
        case "test": testFormat(); break;
        case "json":
          download(new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }), value.id + ".json");
          saved = JSON.stringify(value);
          break;
        case "back": output.close(); break;
        case "copy": copy(); break;
        case "download":
          download(new Blob([draft.code(value)], { type: "text/javascript" }), value.id + ".js");
          saved = JSON.stringify(value);
          break;
        case "plus": zoom = Math.min(4, zoom * 1.25); resize(); break;
        case "minus": zoom = Math.max(0.25, zoom / 1.25); resize(); break;
        case "fit": zoom = 1; resize(); break;
      }
    });

    dialog.addEventListener("cancel", event => {
      if (event.target === dialog) {
        event.preventDefault();
        close();
      }
    });
    dialog.addEventListener("keydown", event => {
      event.stopPropagation();
      if (output.open || drag || event.target.matches("input, textarea")) return;
      if (event.target.matches("select") && !event.ctrlKey && !event.metaKey) return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        return event.shiftKey ? travel(redo, undo) : travel(undo, redo);
      }
      const delta = event.shiftKey ? 10 : 1;
      const node = active();
      const arrows = {
        ArrowLeft: { x: node.x - delta }, ArrowRight: { x: node.x + delta },
        ArrowUp: { y: node.y - delta }, ArrowDown: { y: node.y + delta },
      };
      if (Object.hasOwn(arrows, event.key)) {
        event.preventDefault();
        commit(edit(selected, arrows[event.key]));
      }
    });
    start(sourceId, false);
    const observer = new ResizeObserver(resize);
    observer.observe(viewport);
  }
})();

