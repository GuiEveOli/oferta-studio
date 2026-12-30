/* PRESETS DO OFERTA STUDIO — ÚNICO ARQUIVO DE CALIBRAÇÃO.
 * 1. brands: cores, fontes, logos e disponibilidade de cada bandeira.
 * 2. registerSiteFormat: um bloco por formato no fim deste arquivo.
 * 3. byBrand: ajustes exclusivos dentro de cada formato.
 * 4. paidMedia: formatos, conjuntos, packFormats e geometria dos cards.
 * 5. imageLayouts: seis composições; slots são [x,y,largura,altura] de 0 a 1.
 * Coordenadas de painéis e elementos: pixels reais da exportação.
 * Configurações entram em novos criativos ou ao restaurar posições.
 */
window.OFERTA_PRESETS = {
 brands: {
  superkoch: {
    label: 'SuperKoch', primary: '#123878', primaryHover: '#0b285b',
    icon: '/assets/ui-superkoch.svg', logo: '/assets/logo-superkoch.png', workspaces: ['site','paid'],
  },
  komprao: {
    label: 'Komprão', primary: '#E4002B', primaryHover: '#b60022',
    icon: '/assets/ui-komprao.svg', logo: '/assets/logo-komprao.png', typography: {fontWeight: 900, lineHeight: 0.8}, workspaces: ['site'],
    creative: {
      background: '#E4002B', backgroundEnd: '#E4002B', gradient: false,
      fontFamily: 'Cera Pro', priceTextColor: '#E4002B',
      priceColor: '#FDD000', ctaColor: '#FDD000',
      ctaTextColor: '#E4002B', textColor: '#ffffff',
      priceShape: '/assets/komprao-price-shape.svg',
    },
    styles: [{id:'encarte', label:'Encarte', background:'#E4002B', backgroundEnd:'#E4002B'}],
  },
},
 styles: [
  { id: 'encarte', label: 'Encarte', background: '#0753dc', backgroundEnd: '#073381' },
  { id: 'weekend', label: 'Final de Semana', background: '#0092de', backgroundEnd: '#0039d5' },
],
 banners: {
  defaultFormat: "vertical",
  shared: {
    imageComposition: { padding: 24, paddingRatio: 0.08 },
    formats: {}, layouts: {}, productImages: {}, backgroundPanels: {},
  },
  byBrand: {
    superkoch: { formats: {}, layouts: {}, productImages: {}, backgroundPanels: {} },
    komprao: { formats: {}, layouts: {}, productImages: {}, backgroundPanels: {} },
  },
 },
 paidMedia: {
  themes: {
    // Cada pasta contém pack-1, pack-2 e pack-3, com feed.png, stories.png e horizontal.png.
    "semanal-1": {label: "Semanal 1", folder: "/assets/tematicas-midia/semanal-1", extension: "png"},
    "semanal-2": {label: "Semanal 2", folder: "/assets/tematicas-midia/semanal-2", extension: "png"},
    "semanal-3": {label: "Semanal 3", folder: "/assets/tematicas-midia/semanal-3", extension: "png"},

    "encarte-semanal": {
      label: "Encarte Semanal",
      folder: "/assets/tematicas-midia/encarte-semanal",
      files: {
        "pack-1": {
          feed: "Layout 01 - Carrosel - Encarte Semanal_01.png",
          stories: "Layout 01 - Story - Encarte Semanal_1.png",
          landscape: "Layout 01 - 1200x628 - Encarte Semanal_1.png",
        },
      },
    },
    "final-de-semana": {
      label: "Final de Semana",
      folder: "/assets/tematicas-midia/final-de-semana",
    },
    "super-barato": {
      label: "Super Barato",
      folder: "/assets/tematicas-midia/super-barato",
    },
  },
  // Quantidade inicial de produtos por conjunto. Cada um gera os três formatos.
  packs: [
    { id: 'pack-1', name: 'Conjunto 1', count: 2 },
    { id: 'pack-2', name: 'Conjunto 2', count: 3 },
    { id: 'pack-3', name: 'Conjunto 3', count: 2 },
  ],
  formats: {
    feed: {
      id: 'feed', name: 'Feed', width: 1080, height: 1080,
      panel: { x: 19, y: 389, width: 1029, height: 364 },
      direction: 'row', radius: 50,
    },
    stories: {
      id: 'stories', name: 'Stories', width: 1080, height: 1920,
      panel: { x: 19, y: 791, width: 1029, height: 364 },
      direction: 'row', radius: 50,
    },
    landscape: {
      id: 'landscape', name: 'Horizontal', width: 1200, height: 628,
      panel: { x: 619, y: 18, width: 502, height: 592 },
      direction: 'column', radius: 50,
    },
  },
  // CALIBRAÇÃO POR CONJUNTO: sobrescreve somente os formatos listados.
  // Coordenadas em pixels da exportação, sem considerar o zoom do editor.
  // Conjunto 2: três produtos empilhados no painel à direita, conforme referências.
  packFormats: {
    'pack-2': {
      feed: {
        panel: { x: 510, y: 98, width: 516, height: 888 },
        direction: 'column', radius: 42, panelColor: '#ffffff',
      },
      stories: {
        panel: { x: 496, y: 514, width: 552, height: 946 },
        direction: 'column', radius: 42, panelColor: '#ffffff',
      },
      landscape: {
        panel: { x: 832, y: 18, width: 319, height: 582 },
      },
    },
   'pack-3': {
      feed: {
        panel: {y: 91},
      },
      stories: {
        panel: { x: 28, y: 610},
      },
    },
  },
  // Único ponto de resolução dos padrões: geral → conjunto → formato.
  getFormat(formatId, packId) {
    const base = this.formats[formatId], override = this.packFormats[packId]?.[formatId] || {};
    return { ...base, ...override, panel: { ...base.panel, ...override.panel } };
  },
  colors: {
    background: '#ffffff', panel: '#d9d9d9', name: '#080808',
    price: '#ff0000', legal: '#10244b', divider: '#999999',
  },
  textGap: 8, // Distância entre nome, oferta, selo e legal. Referência 629 × 377.
  badgeAspectRatio: 436 / 54,
  card: {
    // x/width são frações da largura do slot; y/height da altura do slot.
    image: { x: 0.055, y: 0.16, width: 0.39, height: 0.69 },
    name:  { x: 0.53, y: 0.16, width: 0.43, height: 0.37, fontSize: 32 },
    price: { x: 0.53, y: 0.54, width: 0.43, height: 0.19, fontSize: 46 },
    badge: { x: 0.53, y: 0.76, width: 0.43, height: 0.09 },
    legal: { x: 0.53, y: 0.87, width: 0.43, height: 0.10, fontSize: 11 },
  },
  // Divide o painel em slots iguais. Para layouts especiais, edite esta função.
  getSlots(format, count) {
    const { x, y, width, height } = format.panel;
    return Array.from({ length: count }, (_, index) =>
      format.direction === 'row'
        ? { x: x + width * index / count, y, width: width / count, height }
        : { x, y: y + height * index / count, width, height: height / count }
    );
  },
},
 imageLayouts: [
    {
      "id": "row",
      "label": "Lado a lado",
      "slots": {
        "2": [
          [
            0.0,
            0.03,
            0.5,
            0.94
          ],
          [
            0.5,
            0.03,
            0.5,
            0.94
          ]
        ],
        "3": [
          [
            0.0,
            0.03,
            0.3333333333333333,
            0.94
          ],
          [
            0.3333333333333333,
            0.03,
            0.3333333333333333,
            0.94
          ],
          [
            0.6666666666666666,
            0.03,
            0.3333333333333333,
            0.94
          ]
        ]
      }
    },
    {
      "id": "stack",
      "label": "Empilhadas",
      "slots": {
        "2": [
          [
            0.03,
            0.0,
            0.94,
            0.5
          ],
          [
            0.03,
            0.5,
            0.94,
            0.5
          ]
        ],
        "3": [
          [
            0.03,
            0.0,
            0.94,
            0.3333333333333333
          ],
          [
            0.03,
            0.3333333333333333,
            0.94,
            0.3333333333333333
          ],
          [
            0.03,
            0.6666666666666666,
            0.94,
            0.3333333333333333
          ]
        ]
      }
    },
    {
      "id": "diagonalUp",
      "label": "Diagonal crescente",
      "slots": {
        "2": [
          [
            0.0,
            0.42,
            0.58,
            0.58
          ],
          [
            0.42,
            0.0,
            0.58,
            0.58
          ]
        ],
        "3": [
          [
            0.0,
            0.42,
            0.58,
            0.58
          ],
          [
            0.21,
            0.21,
            0.58,
            0.58
          ],
          [
            0.42,
            0.0,
            0.58,
            0.58
          ]
        ]
      }
    },
    {
      "id": "diagonalDown",
      "label": "Diagonal decrescente",
      "slots": {
        "2": [
          [
            0.0,
            0.0,
            0.58,
            0.58
          ],
          [
            0.42,
            0.42,
            0.58,
            0.58
          ]
        ],
        "3": [
          [
            0.0,
            0.0,
            0.58,
            0.58
          ],
          [
            0.21,
            0.21,
            0.58,
            0.58
          ],
          [
            0.42,
            0.42,
            0.58,
            0.58
          ]
        ]
      }
    },
    {
      "id": "spotlight",
      "label": "Centro em destaque",
      "slots": {
        "2": [
          [
            0,
            0.28,
            0.48,
            0.72
          ],
          [
            0.38,
            0,
            0.62,
            1
          ]
        ],
        "3": [
          [
            0,
            0.3,
            0.34,
            0.7
          ],
          [
            0.25,
            0,
            0.5,
            1
          ],
          [
            0.66,
            0.3,
            0.34,
            0.7
          ]
        ]
      }
    },
    {
      "id": "staggered",
      "label": "Alternadas",
      "slots": {
        "2": [
          [
            0,
            0,
            0.55,
            0.7
          ],
          [
            0.45,
            0.3,
            0.55,
            0.7
          ]
        ],
        "3": [
          [
            0,
            0,
            0.36,
            0.7
          ],
          [
            0.32,
            0.3,
            0.36,
            0.7
          ],
          [
            0.64,
            0,
            0.36,
            0.7
          ]
        ]
      }
    }
  ]
};

window.OFFER_BRANDS = window.OFERTA_PRESETS.brands;
window.OFFER_STYLE_PRESETS = window.OFERTA_PRESETS.styles;
window.BANNER_TEMPLATE_PRESETS = window.OFERTA_PRESETS.banners.shared;
window.PAID_MEDIA_PRESETS = window.OFERTA_PRESETS.paidMedia;

// Registro dos formatos do Site. Cada bloco alimenta as mesmas tabelas usadas
// pelo editor, conversor, projetos salvos e exportação.
{
  const { banners, brands } = window.OFERTA_PRESETS;
  const templates = new Map();
  const definitions = new Map();

  // Somente dados do editor. Objetos externos são conferidos antes da herança.
  const testDefinitions = new Map();
  const copyFields = ["responsiveGroup", "variantLabel", "hidden", "cardName", "description"];
  const layoutRoles = ["name", "priceBand", "price", "offerHeadline", "offerDiscount",
    "clubBadge", "ctaBand", "cta", "offerLegal"];
  const coordinateKeys = ["x", "y", "width", "height"];
  const textKeys = ["fontSize", "fontWeight", "lineHeight", "letterSpacing", "align",
    "shadowBlur", "shadowOffsetY", "shadowColor"];
  const styleKeys = ["background", "backgroundEnd", "outsideColor", "gradient",
    "priceColor", "priceTextColor", "ctaColor", "ctaTextColor", "textColor"];
  const commonKeys = ["width", "height", "layout", "productImages", "backgroundPanel",
    "theme", "ctaOnTop", "byOffer"];

  function fields(input, allowed, path) {
    if (!input || typeof input !== "object" || Array.isArray(input))
      throw Error(`Esperado um objeto em ${path}.`);
    for (const key of Object.keys(input)) {
      if (!allowed.includes(key)) throw Error(`Campo desconhecido em ${path}.${key}.`);
    }
    return Object.entries(input);
  }

  function checkColor(value, path) {
    if (typeof value !== "string" || !/^#[\da-f]{6}$/i.test(value))
      throw Error(`Cor inválida em ${path}. Use #RRGGBB.`);
  }

  function checkGeometry(box, path, extra = []) {
    for (const [key, value] of fields(box, [...coordinateKeys, ...extra], path)) {
      if (key === "outsideColor" || key === "shadowColor") {
        checkColor(value, path + "." + key);
        continue;
      }
      if (key === "align" && ["left", "center", "right"].includes(value)) continue;
      if (key === "roundedCorners" && ["all", "right"].includes(value)) continue;
      if (["align", "roundedCorners"].includes(key) || !Number.isFinite(value) ||
          (["width", "height", "lineHeight", "fontSize", "fontWeight"].includes(key) && value <= 0) ||
          (["cornerRadius", "radius", "shadowBlur"].includes(key) && value < 0))
        throw Error(`Posição, tamanho ou estilo inválido em ${path}.${key}.`);
    }
  }

  function checkLayerFields(section, path, variant = false) {
    if (section.layout !== undefined) {
      for (const [role, box] of fields(section.layout, layoutRoles, path + ".layout")) {
        checkGeometry(box, path + ".layout." + role, [...textKeys, "roundedCorners", "cornerRadius"]);
      }
    }
    const images = section.productImages;
    if (images === undefined) return;
    const keys = variant ? ["byCount", "scaleByCount"]
      : ["byCount", "scaleByCount", "area", "overlapStep", "stagger"];
    fields(images, keys, path + ".productImages");
    for (const key of ["overlapStep", "stagger"]) {
      if (images[key] !== undefined && !Number.isFinite(images[key]))
        throw Error("Número inválido em " + path + ".productImages." + key);
    }
    if (images.area !== undefined) checkGeometry(images.area, path + ".productImages.area");
    if (images.byCount !== undefined) {
      for (const [count, boxes] of fields(images.byCount, ["1","2","3"], path + ".productImages.byCount")) {
        if (!Array.isArray(boxes) || boxes.length !== Number(count))
          throw Error(`Defina ${count} posições de imagem em ${path}.`);
        boxes.forEach((box, i) => checkGeometry(box, `${path}.productImages.byCount.${count}[${i}]`));
      }
    }
    if (images.scaleByCount !== undefined) {
      for (const [, amount] of fields(images.scaleByCount, ["1","2","3"], path + ".productImages.scaleByCount")) {
        if (!Number.isFinite(amount) || amount < 25 || amount > 250)
          throw Error(`Escala inválida em ${path}. Use de 25% a 250%.`);
      }
    }
  }

  function checkStyle(section, path) {
    for (const key of ["width", "height"]) {
      if (section[key] !== undefined && (!Number.isSafeInteger(section[key]) || section[key] < 1))
        throw Error("Confira as dimensões de " + path + ".");
    }
    checkLayerFields(section, path);
    if (section.byOffer !== undefined) {
      for (const [model, variant] of fields(section.byOffer, ["price","percentage","takePay"], path + ".byOffer")) {
        fields(variant, ["layout", "productImages"], path + ".byOffer." + model);
        checkLayerFields(variant, path + ".byOffer." + model, true);
      }
    }
    if (section.backgroundPanel != null)
      checkGeometry(section.backgroundPanel, path + ".backgroundPanel", ["radius", "outsideColor"]);
    if (section.theme !== undefined) {
      for (const [key, value] of fields(section.theme, styleKeys, path + ".theme")) {
        if (key === "gradient") {
          if (typeof value !== "boolean") throw Error("Degradê inválido em " + path + ".theme.");
        } else {
          checkColor(value, path + ".theme." + key);
        }
      }
    }
    if (section.ctaOnTop !== undefined && typeof section.ctaOnTop !== "boolean")
      throw Error(`Valor inválido em ${path}.ctaOnTop.`);
  }

  function inspectDefinition(definition) {
    fields(definition, ["id", "name", "extends", "brands", "preview", "byBrand",
      ...copyFields, ...commonKeys], "preset");
    const { id, name, preview, extends: parent } = definition;
    if (typeof name !== "string" || !name.trim() || /[\x00-\x1f]/.test(name))
      throw Error("Use um nome válido para o arquivo do formato.");
    if (testDefinitions.has(id) || testDefinitions.has(parent))
      throw Error("Use o identificador do formato original em vez do identificador de teste.");
    if (preview !== undefined && (typeof preview !== "string" ||
        !/^(?:\/assets\/[\w./%-]+|data:image\/(?:png|jpeg|webp|svg\+xml)[;,])/i.test(preview)))
      throw Error("A prévia deve ser uma imagem local do Studio.");
    for (const key of copyFields) {
      if (definition[key] !== undefined && typeof definition[key] !== (key === "hidden" ? "boolean" : "string"))
        throw Error(`Valor inválido em ${key}.`);
    }
    if (definition.brands !== undefined && (!Array.isArray(definition.brands) ||
        definition.brands.some(brand => typeof brand !== "string") ||
        new Set(definition.brands).size !== definition.brands.length))
      throw Error("Confira as bandeiras do formato.");
    checkStyle(definition, "preset");
    if (definition.byBrand !== undefined) {
      for (const [brand, patch] of fields(definition.byBrand, Object.keys(brands), "byBrand")) {
        fields(patch, commonKeys, "byBrand." + brand);
        checkStyle(patch, "byBrand." + brand);
      }
    }
    const prepared = prepareFormat(definition, id);
    return { brands: prepared.brands ?? Object.keys(brands), existing: definitions.has(id) };
  }

  window.inspectSiteFormat = inspectDefinition;
  window.siteTestDefinition = id => structuredClone(testDefinitions.get(id));

  // Cada teste ocupa um ID próprio para manter os criativos e a fila ligados à versão usada.
  window.activateSiteTest = function (definition) {
    inspectDefinition(definition);
    const serialized = JSON.stringify(definition);
    for (const [id, original] of testDefinitions) {
      if (serialized === JSON.stringify(original)) return id;
    }
    const test = structuredClone(prepareFormat(definition, definition.id));
    for (const key of copyFields) delete test[key];
    const base = `teste-${definition.id}`;
    test.id = base;
    let index = 1;
    while (definitions.has(test.id)) test.id = `${base}-${++index}`;
    test.name = `${definition.name} (Teste${index === 1 ? "" : " " + index})`;
    window.registerSiteFormat(test);
    testDefinitions.set(test.id, structuredClone(definition));
    return test.id;
  };


  function merge(base, patch) {
    const result = { ...base };
    // Uma área automática substitui posições manuais herdadas e vice-versa.
    if (patch.area && base?.byCount) delete result.byCount;
    if (patch.byCount && base?.area) delete result.area;
    for (const [key, value] of Object.entries(patch)) {
      result[key] = value && typeof value === "object" && !Array.isArray(value)
        ? merge(base?.[key], value)
        : value;
    }
    return result;
  }

  function validBox(box) {
    return box && [box.x, box.y, box.width, box.height].every(Number.isFinite)
      && box.width > 0 && box.height > 0;
  }

  // Uma variação só substitui os elementos e as quantidades que foram editados.
  window.siteOfferPreset = function (preset, model) {
    const variant = preset.byOffer?.[model];
    if (!variant) return preset;
    const images = preset.productImages;
    const override = variant.productImages;
    return {
      ...preset,
      layout: merge(preset.layout, variant.layout ?? {}),
      productImages: override ? {
        ...images,
        byCount: { ...images.byCount, ...override.byCount },
        scaleByCount: { ...images.scaleByCount, ...override.scaleByCount },
      } : images,
    };
  };

  function validate(template) {
    validateLayout(template);
    for (const model of Object.keys(template.byOffer ?? {})) {
      if (!["price", "takePay", "percentage"].includes(model))
        throw Error(`Mecânica inválida em ${template.id}: ${model}.`);
      validateLayout(window.siteOfferPreset(template, model));
    }
  }

  function validateLayout(template) {
    const { id, name, width, height, layout, productImages, backgroundPanel } = template;
    if (typeof name !== "string" || !name.trim() ||
        ![width, height].every(n => Number.isInteger(n) && n > 0))
      throw Error(`Formato ${id} precisa de nome e dimensões válidas.`);
    for (const role of layoutRoles) {
      if (!validBox(layout?.[role])) throw Error(`Posição ou tamanho inválido em ${id}.layout.${role}.`);
      // O ajuste de texto reduz a fonte pixel a pixel até caber na caixa.
      const size = layout[role].fontSize;
      if (size !== undefined && (!Number.isFinite(size) || size <= 0 || size > 16384))
        throw Error(`Tamanho de fonte inválido em ${id}.layout.${role}.`);
    }
    if (backgroundPanel != null && !validBox(backgroundPanel))
      throw Error(`Painel de fundo inválido em ${id}.`);
    const { area, overlapStep = 0.7, stagger = 0, byCount, scaleByCount } = productImages ?? {};
    if (area && (!validBox(area) || !Number.isFinite(overlapStep) || overlapStep < 0 ||
        !Number.isFinite(stagger) || stagger < 0 || stagger >= 1))
      throw Error(`Área de imagens inválida em ${id}.`);
    if (!byCount && !area) throw Error(`Área de imagens inválida em ${id}.`);
    for (const count of [1, 2, 3]) {
      const scale = scaleByCount?.[count] ?? 100;
      if (!Number.isFinite(scale) || scale < 25 || scale > 250)
        throw Error(`Escala para ${count} imagens em ${id} deve ficar entre 25% e 250%.`);
      const boxes = byCount?.[count];
      if (boxes === undefined && area) continue;
      if (!Array.isArray(boxes) || boxes.length !== count || !boxes.every(validBox))
        throw Error(`Defina ${count} posições em ${id}.productImages.byCount[${count}].`);
    }
  }

  function storeFormat(target, id, definition) {
    const { layout, productImages, backgroundPanel, ...format } = definition;
    if (Object.keys(format).length) target.formats[id] = format;
    if (layout) target.layouts[id] = layout;
    if (productImages) target.productImages[id] = productImages;
    if (backgroundPanel !== undefined) target.backgroundPanels[id] = backgroundPanel;
  }

  function prepareFormat(definition, editingId) {
    const { id, extends: parent, ...fields } = definition;
    if (typeof id !== "string" || !/^[a-z0-9][a-z0-9_-]*$/i.test(id) ||
        Object.hasOwn(Object.prototype, id) || (templates.has(id) && editingId !== id))
      throw Error(`Identificador de formato inválido ou repetido: ${id}.`);
    if (parent != null && !templates.has(parent)) throw Error(`Formato base desconhecido: ${parent}.`);

    if (parent && editingId === id && templates.has(id)) {
      const order = [...templates.keys()];
      if (order.indexOf(parent) >= order.indexOf(id))
        throw Error("A base deve ser declarada antes do formato editado.");
    }

    // Uma cópia de Desktop ou Mobile começa independente do par original.
    const base = parent ? structuredClone(templates.get(parent)) : {};
    for (const key of copyFields)
      delete base[key];
    const template = merge(base, { id, ...fields });
    if (template.backgroundPanel) {
      template.backgroundPanel = {
        radius: 0, outsideColor: "#f6f7f8", ...template.backgroundPanel,
      };
    }
    const { byBrand = {}, brands: enabled = Object.keys(brands), ...common } = template;
    if (!Array.isArray(enabled) || !enabled.length ||
        [...enabled, ...Object.keys(byBrand)].some(key => !Object.hasOwn(brands, key)))
      throw Error(`Bandeira inválida no formato ${id}.`);
    validate(common);
    for (const patch of Object.values(byBrand)) {
      if (Object.hasOwn(patch, "id") || Object.hasOwn(patch, "brands"))
        throw Error(`Defina id e brands no nível principal de ${id}.`);
      validate(merge(common, patch));
    }

    return template;
  }

  // O editor trabalha em uma cópia da declaração, preservando extends e as demais bandeiras.
  window.siteFormatDefinition = id => structuredClone(definitions.get(id));

  window.previewSiteFormat = function (definition, brand, editingId) {
    const { byBrand = {}, ...common } = prepareFormat(definition, editingId);
    return merge(common, byBrand[brand] ?? {});
  };

  window.registerSiteFormat = function registerSiteFormat(definition) {
    const template = prepareFormat(definition);
    const { id } = template;
    const { byBrand = {}, brands: enabled = Object.keys(brands), ...common } = template;
    definitions.set(id, structuredClone(definition));
    templates.set(id, template);
    storeFormat(banners.shared, id, {
      preview: "/assets/blank-preset.svg", ...common, brands: enabled,
    });
    for (const [brand, patch] of Object.entries(byBrand))
      storeFormat(banners.byBrand[brand], id, patch);
  };

  window.resolveBannerPresets = function (brand = "superkoch") {
    const result = merge(banners.shared, banners.byBrand[brand] ?? banners.byBrand.superkoch);
    for (const [id, format] of Object.entries(result.formats)) {
      if (!format.brands.includes(brand)) {
        delete result.formats[id];
        delete result.layouts[id];
        delete result.productImages[id];
        delete result.backgroundPanels[id];
      }
    }
    return result;
  };
}

// FORMATOS DO SITE — edite o bloco do formato ou cadastre outro no final.
// As medidas são em pixels. byBrand altera apenas os campos informados.

window.registerSiteFormat({
  id: "promo-desk",
  name: "Banner Promoção- Desktop",
  cardName: "Banner Promoção",
  description: "Desktop 2412 × 300 · Mobile 686 × 240",
  width: 2412,
  height: 300,
  responsiveGroup: "site-responsive",
  variantLabel: "Desktop",
  preview: "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20420%20160%22%3E%3Crect%20x%3D%228%22%20y%3D%2215%22%20width%3D%22404%22%20height%3D%2250%22%20rx%3D%226%22%20fill%3D%22%23123878%22%2F%3E%3Crect%20x%3D%22125%22%20y%3D%2290%22%20width%3D%22170%22%20height%3D%2260%22%20rx%3D%226%22%20fill%3D%22%230753dc%22%2F%3E%3C%2Fsvg%3E",
  ctaOnTop: true,
  layout: {
    name: {"x": 65, "y": 40, "width": 680, "height": 115, "fontSize": 49},
    priceBand: {"x": 790, "y": 55, "width": 595, "height": 160, "roundedCorners": "all", "cornerRadius": 200},
    price: {"x": 800, "y": 65, "width": 570, "height": 145, "fontSize": 145},
    offerHeadline: {"x": 815, "y": 65, "width": 545, "height": 140, "fontSize": 65},
    offerDiscount: {"x": 800, "y": 65, "width": 570, "height": 145, "fontSize": 140},
    clubBadge: {"x": 880, "y": 205, "width": 410, "height": 50},
    ctaBand: {"x": 2020, "y": 100, "width": 320, "height": 90},
    cta: {"x": 2035, "y": 115, "width": 290, "height": 60, "fontSize": 44},
    offerLegal: {"x": 790, "y": 265, "width": 610, "height": 24, "fontSize": 16},
  },
  productImages: {
    area: {"x": 1440, "y": 12, "width": 530, "height": 275},
    overlapStep: 0.7,
    stagger: 0.04,
  },
});

window.registerSiteFormat({
  id: "promo-mobile",
  name: "Banner Promoção - Mobile",
  width: 686,
  height: 240,
  responsiveGroup: "site-responsive",
  variantLabel: "Mobile",
  hidden: true,
  preview: "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20420%20160%22%3E%3Crect%20x%3D%228%22%20y%3D%2215%22%20width%3D%22404%22%20height%3D%2250%22%20rx%3D%226%22%20fill%3D%22%23123878%22%2F%3E%3Crect%20x%3D%22125%22%20y%3D%2290%22%20width%3D%22170%22%20height%3D%2260%22%20rx%3D%226%22%20fill%3D%22%230753dc%22%2F%3E%3C%2Fsvg%3E",
  ctaOnTop: true,
  layout: {
    name: {"x": 20, "y": 15, "width": 315, "height": 62, "fontSize": 25},
    priceBand: {"x": 0, "y": 85, "width": 345, "height": 95, "roundedCorners": "all", "cornerRadius": 35},
    price: {"x": 5, "y": 90, "width": 330, "height": 82, "fontSize": 87},
    offerHeadline: {"x": 20, "y": 90, "width": 305, "height": 80, "fontSize": 38},
    offerDiscount: {"x": 5, "y": 90, "width": 330, "height": 82, "fontSize": 82},
    clubBadge: {"x": 40, "y": 174, "width": 270, "height": 33},
    ctaBand: {"x": 425, "y": 170, "width": 235, "height": 52},
    cta: {"x": 440, "y": 181, "width": 205, "height": 32, "fontSize": 27},
    offerLegal: {"x": 12, "y": 218, "width": 335, "height": 17, "fontSize": 10},
  },
  productImages: {
    area: {"x": 360, "y": 8, "width": 305, "height": 155},
    overlapStep: 0.7,
    stagger: 0.04,
  },
});

window.registerSiteFormat({
  id: "vertical",
  name: "Vertical",
  width: 720,
  height: 1281,
  preview: "/assets/preset.jpg",
  layout: {
    name: {"x": 40, "y": 125, "width": 640, "height": 170, "fontSize": 56, "align": "center", "shadowOffsetY": 4},
    priceBand: {"x": 0, "y": 319, "width": 710, "height": 211, "roundedCorners": "right", "cornerRadius": 105},
    price: {"x": 0, "y": 330, "width": 720, "height": 220, "fontSize": 218},
    offerHeadline: {"x": 0, "y": 330, "width": 720, "height": 169, "fontSize": 100},
    offerDiscount: {"x": 0, "y": 325, "width": 720, "height": 220, "fontSize": 218},
    clubBadge: {"x": 142, "y": 511, "width": 436, "height": 53},
    ctaBand: {"x": 96, "y": 1102, "width": 528, "height": 100},
    cta: {"x": 116, "y": 1119, "width": 488, "height": 69, "fontSize": 60},
    offerLegal: {"x": 30, "y": 1220, "width": 660, "height": 40, "fontSize": 26},
  },
  productImages: {
    byCount: {
      1: [
        {"x": 30, "y": 606, "width": 660, "height": 435},
      ],
      2: [
        {"x": 36, "y": 620, "width": 360, "height": 420},
        {"x": 324, "y": 620, "width": 360, "height": 420},
      ],
      3: [
        {"x": 22, "y": 640, "width": 265, "height": 390},
        {"x": 228, "y": 600, "width": 265, "height": 430},
        {"x": 434, "y": 640, "width": 265, "height": 390},
      ],
    },
  },
  byBrand: {
    komprao: {
      layout: {
        priceBand: {"y": 330},
      },
    },
  },
});

window.registerSiteFormat({
  id: "panoramic",
  name: "Panorâmico",
  width: 1512,
  height: 720,
  preview: "/assets/preset-panoramic.png",
  backgroundPanel: {"x": -40, "y": 0, "width": 920, "height": 720, "radius": 40, "outsideColor": "#f6f7f8"},
  layout: {
    name: {"x": 45, "y": 40, "width": 775, "height": 185, "fontSize": 65, "align": "center", "shadowBlur": 0, "shadowOffsetY": 0},
    priceBand: {"x": 0, "y": 251, "width": 833, "height": 249},
    price: {"x": 0, "y": 267, "width": 844, "height": 253, "fontSize": 300},
    offerHeadline: {"x": 0, "y": 260, "width": 844, "height": 133, "fontSize": 110},
    offerDiscount: {"x": 0, "y": 257, "width": 828, "height": 273, "fontSize": 280},
    clubBadge: {"x": 167, "y": 476, "width": 508, "height": 62},
    ctaBand: {"x": 178, "y": 555, "width": 472, "height": 91},
    cta: {"x": 198, "y": 568, "width": 432, "height": 64, "fontSize": 57},
    offerLegal: {"x": 0, "y": 666, "width": 829, "height": 32, "fontSize": 23},
  },
  productImages: {
    area: {"x": 835, "y": 60, "width": 660, "height": 560},
    overlapStep: 0.7,
    stagger: 0.05,
  },
  byBrand: {
    superkoch: { theme: { ctaColor: "#ffce00", ctaTextColor: "#ff0800" } },
    komprao: {
      layout: {
        name: {"y": 70},
        priceBand: {"y": 265},
        price: {"x": -63, "y": 245, "width": 992, "height": 297, "fontSize": 300},
      },
    },
  },
});

window.registerSiteFormat({
  id: "mini",
  name: "Mini",
  width: 720,
  height: 288,
  preview: "/assets/preset-mini.png",
  ctaOnTop: true,
  layout: {
    name: {"x": 45, "y": 39, "width": 330, "height": 72, "fontSize": 29, "align": "left"},
    priceBand: {"x": 0, "y": 119, "width": 376, "height": 113},
    price: {"x": 45, "y": 125, "width": 369, "height": 115, "fontSize": 111, "align": "left"},
    offerHeadline: {"x": 25, "y": 125, "width": 325, "height": 83, "fontSize": 46},
    offerDiscount: {"x": 0, "y": 125, "width": 369, "height": 103, "fontSize": 105},
    clubBadge: {"x": 46, "y": 218, "width": 268, "height": 33},
    ctaBand: {"x": 458, "y": 118, "width": 236, "height": 55},
    cta: {"x": 474, "y": 130, "width": 204, "height": 35, "fontSize": 29},
    offerLegal: {"x": 14, "y": 264, "width": 380, "height": 18, "fontSize": 11},
  },
  productImages: {
    area: {"x": 402, "y": 8, "width": 310, "height": 278},
    overlapStep: 0.7,
    stagger: 0.05,
  },
});

// Um formato derivado herda medidas, imagens, painel, tema e ajustes de bandeira.
window.registerSiteFormat({
  id: "email",
  name: "Email",
  extends: "panoramic",
});

// COLE NOVOS FORMATOS DO SITE ABAIXO
