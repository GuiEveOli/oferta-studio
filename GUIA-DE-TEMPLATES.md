# Calibrar os templates do Oferta Studio

Todos os presets editáveis ficam em **`public/presets.js`**. O editor, as prévias, os fundos e a exportação usam esse mesmo arquivo.

| Seção em `OFERTA_PRESETS` | O que ajustar |
| --- | --- |
| `brands.superkoch` / `brands.komprao` | Cores, fontes, logos e módulos disponíveis |
| `window.registerSiteFormat` | Um bloco por formato no fim do arquivo, com dimensões, layout, imagens, cores e ajustes de bandeira |
| `banners.defaultFormat` | Identificador do formato inicial |
| `banners.shared.imageComposition` | Margens das composições de imagens dos banners |
| `paidMedia.formats` | Painéis padrão de Feed, Stories e Horizontal |
| `paidMedia.packs` | Quantidade inicial de produtos por conjunto |
| `paidMedia.packFormats` | Posições exclusivas de um conjunto e formato |
| `paidMedia.card` / `paidMedia.textGap` | Imagem, nome, preço, selo e espaçamentos dos cards |
| `imageLayouts` | Seis composições de 2 ou 3 imagens |
| `styles` | Estilos de cor Encarte e Final de Semana |

## Banners Site

### Editor visual de layouts

1. Em **Banners Site**, pressione **Alt + Shift + L** ou dê dois cliques no nome **Banners Site** no topo da página. Na tela de edição de criativos, também vale o clique duplo no nome da bandeira. Clique no ícone **Editor de layouts** que aparece ao lado.
2. Selecione o formato que deseja calibrar. Para criar um derivado, selecione a base e clique em **Novo formato**. Defina o nome, um identificador único, a largura e a altura em pixels. As coordenadas da base são preservadas ao mudar o tamanho.
3. Escolha a mecânica e a quantidade de imagens na prévia. Use as opções de selo e texto legal para enxergar e posicionar esses elementos. A oferta e o produto de demonstração servem apenas para a prévia.
4. Selecione um elemento na lista ou na prancheta. Arraste a caixa ou a alça superior para mover, e os cantos para redimensionar. As setas movem 1 px e **Shift + seta** move 10 px. Para valores exatos, edite X, Y, largura e altura. Use **Ctrl + Z** e **Ctrl + Shift + Z** para desfazer e refazer fora dos campos de texto.
5. Clique em **Gerar código**. Confira os avisos de elementos que ultrapassam a prancheta. Abra a lista para identificar a bandeira, o elemento e a mecânica. Você pode seguir quando o corte for intencional.
6. Clique em **Salvar editável .json** para guardar o layout e em **Testar no Studio** para experimentar com os seus produtos. Para instalar, use **Copiar código** ou **Baixar .js**. O código contém um único bloco de `window.registerSiteFormat(...)`.
   - Para um formato novo, cole o bloco no fim de `public/presets.js`, depois da base. Ele herda a base por `extends` e aparece nas bandeiras escolhidas em **Disponível em**.
   - Para um ajuste, substitua o bloco inteiro do mesmo identificador, na posição original. O nome é compartilhado. Medidas e estilos ficam em `byBrand` na bandeira ativa. Formatos derivados, como Email, herdam os ajustes da base nos campos que não sobrescrevem.
7. Salve `public/presets.js`, recarregue o Studio e crie um banner de teste. Para aplicar o preset a um criativo antigo, use a opção de restaurar layout.

### Reabrir e testar um layout

- No editor de layouts, clique em **Importar preset** e escolha o `.json` do layout ou o `.js` gerado pelo editor. O Studio lê os dados de um único bloco com chaves entre aspas duplas. A base indicada por `extends` precisa estar cadastrada. O editor confere os dados antes de perguntar se deseja descartar as mudanças atuais.
- O identificador define se o layout entra como novo ou como cópia de um formato existente. Revise as dimensões e as variações da oferta. Corrija eventuais erros indicados antes de gerar o código.
- **Testar no Studio** adiciona uma cópia com o sufixo **(Teste)** na escolha e na conversão de formatos das bandeiras habilitadas. O teste fica disponível até recarregar a página. Para retomar os ajustes, selecione essa cópia no editor de layouts. Cada versão alterada recebe um número próprio. Ao testar Desktop ou Mobile, a cópia mostra apenas a versão selecionada.
- Para continuar uma campanha com produtos, abra **Site (Editável).json** ou o ZIP pelo fluxo **Abrir projeto salvo**. Tanto a fila quanto a exportação direta incluem os presets de teste usados pelos criativos. O JSON salvo em **Salvar editável .json** guarda só o layout.

### Variações de um mesmo formato

- **Disponível em** aparece ao criar um formato. Escolha SuperKoch, Komprão ou ambas. O seletor **Bandeira** no topo alterna entre as versões disponíveis no mesmo rascunho. Cada bandeira tem prancheta, painel, cores e posições próprios. Gere um único bloco para incluir todas as versões.
- **Só esta oferta** aplica posições, tipografia e escala à mecânica em exibição. Por exemplo, selecione Porcentagem e mova a faixa do preço. Ao voltar para Preço, a faixa terá a posição anterior.
- **Base das ofertas** mostra e edita os valores comuns da bandeira. Ajustes exclusivos têm prioridade. Se a base for Panorâmico, os campos herdados por Email também acompanham a mudança.
- **Imagens** alterna entre uma, duas e três caixas. A escala do bloco vai de 25% a 250% em torno do centro da composição e é independente por quantidade. O editor grava as caixas a 100% em `productImages.byCount` e a escala em `productImages.scaleByCount`.
- **Teste** alterna entre foto vertical, foto horizontal, nome longo e preço de três dígitos. Em Porcentagem, marque **Com até** para conferir o espaço adicional. Produto de teste, selo, texto legal e “com até” são opções de prévia. A posição dos elementos entra no código.

Dentro de `byBrand.superkoch` ou `byBrand.komprao`, o editor guarda as diferenças em `byOffer.price`, `byOffer.percentage` e `byOffer.takePay`. Cada variação herda da base os campos e quantidades de imagens que ainda não foram ajustados. Ao trocar a mecânica de um criativo, os campos que ainda seguem o preset acompanham a nova variação e os ajustes manuais têm prioridade.

### Criar um formato

No final de `public/presets.js`, procure `COLE NOVOS FORMATOS DO SITE ABAIXO`. Cole um único bloco e use um `id` exclusivo. Este exemplo herda o Panorâmico e muda a altura, a posição do título e a largura do painel.

```js
window.registerSiteFormat({
  id: "vitrine",
  name: "Vitrine",
  extends: "panoramic",
  height: 760,
  layout: { name: { y: 48 } },
  backgroundPanel: { width: 950, height: 760 },
  byBrand: {
    komprao: { layout: { name: { y: 62 } } },
  },
});
```

- Declare a base antes do formato derivado. `extends` herda medidas, prévia, configurações de imagem, tema e ajustes de bandeira. O Email usa essa opção. Ajustar as dimensões da prancheta preserva as coordenadas em pixels.
- Para restringir o novo formato a uma bandeira, use `brands: ["superkoch"]` ou `brands: ["komprao"]`. Um formato criado do zero fica disponível nas duas por padrão.
- Para criar um layout independente, copie um bloco completo, como o Mini, e ajuste `id`, `name`, `width`, `height`, `layout` e `productImages`. A imagem do seletor vem de `preview`.
- Para editar, altere o bloco existente. Mantenha o `id` para reabrir os editáveis antigos.
- Desktop e Mobile usam o mesmo `responsiveGroup`, com um bloco por versão e `hidden: true` na versão secundária. Uma cópia por `extends` começa independente do grupo original.

### Calibrar um formato

No bloco do formato, ajuste a chave do elemento dentro de `layout`. Exemplo de campo de preço:

```js
price: { x: 0, y: 267, width: 844, height: 253, fontSize: 300 }
```

Os campos usam pixels reais da exportação. `x` e `y` medem a distância do canto superior esquerdo. O zoom não altera essas medidas.

| Elemento | Chave |
| --- | --- |
| Nome | `name` |
| Forma do preço | `priceBand` |
| Preço | `price` |
| Leve/Pague | `offerHeadline` |
| Porcentagem | `offerDiscount` |
| Selo Clube K | `clubBadge` |
| Botão e texto | `ctaBand` / `cta` |
| Texto legal | `offerLegal` |

- `productImages.area` distribui o bloco de produtos automaticamente. `overlapStep` ajusta o avanço horizontal e `stagger` o desnível. Para indicar posições individuais, use `productImages.byCount` com listas de 1, 2 e 3 caixas, como no Vertical.
- `backgroundPanel` define a forma de fundo e habilita a máscara de imagem. Use `null` para remover um painel herdado.
- `theme` controla as cores, incluindo `ctaColor` e `ctaTextColor`. Use `ctaOnTop: true` para colocar o botão acima das outras camadas na criação.
- `byBrand` tem prioridade sobre as configurações comuns. Ajuste apenas os campos necessários em `byBrand.komprao` ou `byBrand.superkoch`. As listas de posições são substituídas por inteiro.

## Mídia Paga

`paidMedia.packs` controla os conjuntos 1, 2 e 3, com 2, 3 e 2 produtos. Cada conjunto gera Feed 1080×1080, Stories 1080×1920 e Horizontal 1200×628. Mídia Paga permanece disponível somente em SuperKoch.

`paidMedia.formats` contém os painéis base. `paidMedia.packFormats['pack-2']` sobrescreve Feed e Stories do Conjunto 2:

```js
feed: {
  panel: { x: 510, y: 98, width: 516, height: 888 },
  direction: 'column', radius: 42, panelColor: '#ffffff',
},
stories: {
  panel: { x: 496, y: 514, width: 552, height: 946 },
  direction: 'column', radius: 42, panelColor: '#ffffff',
},
```

`column` empilha os produtos; `row` coloca lado a lado. Altere X/Y para mover o conjunto e largura/altura para redimensioná-lo. Os slots e separadores acompanham o painel. Para calibrar outro conjunto, adicione `pack-1` ou `pack-3`. Formatos ausentes herdam de `paidMedia.formats`.

Os campos de `paidMedia.card` usam frações do slot entre 0 e 1. As fontes usam um card de referência 629×377. Imagem e informações compartilham o centro vertical: o nome, preço, selo e texto legal formam um fluxo compacto. Ajuste `textGap` para aproximar ou afastar as informações. A lógica de cálculo permanece em `paid-media-layout.js` e `paid-media-text.js`; as medidas editáveis ficam no arquivo único.

## Composições de imagens

Em `imageLayouts`, cada composição tem `id`, `label` e `slots[2]` / `slots[3]`. Cada slot contém `[x, y, largura, altura]` em frações da área de imagens. Para mudar a margem da composição, use `banners.shared.imageComposition`.

## Aplicar e conferir

1. Edite `public/presets.js`, preservando vírgulas e chaves.
2. Recarregue a aplicação e crie novos criativos, ou use Restaurar layout/posições. Exporte antes os trabalhos da sessão: recarregar encerra a sessão atual.
3. Confira os formatos e publique uma nova versão para atualizar o site hospedado.

Na Mídia Paga, Restaurar posições remove os ajustes manuais de layout daquele formato, mantendo os produtos e o fundo escolhido.

```bash
node scripts/verify-unified-presets.mjs
node scripts/verify-formats.mjs
node scripts/verify-paid-media.mjs
```

Para executar localmente, use Node.js 22.13 ou superior e pnpm 11.25.0, execute `pnpm install` e `pnpm dev` e abra `/studio` no endereço indicado.
