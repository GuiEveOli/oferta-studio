"use strict";

window.StudioBackgrounds = (() => {
  const bucket = "studio-backgrounds";
  const prefix = "studio-asset:";
  const extensions = new Map([["image/png","png"],["image/jpeg","jpg"],["image/webp","webp"],["image/avif","avif"]]);
  const pageSize = 12;
  let active;
  function storage() { return StudioAccount.client.storage.from(bucket); }

  async function image(ref) {
    const {data,error} = await storage().download(ref.slice(prefix.length));
    if (error) throw error;
    const url = URL.createObjectURL(data);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  function open(context, select = false) {
    if (active) active.close();
    const dialog = document.createElement("dialog");
    active = dialog;
    dialog.className = "studio-library";
    dialog.setAttribute("aria-labelledby","lib-title");
    dialog.innerHTML = `<header><div><p class="studio-app-name">Oferta Studio</p><h2 id="lib-title">Biblioteca de fundos</h2></div>
      <button type="button" class="btn ghost" data-close aria-label="Fechar biblioteca">Fechar</button></header>
      <section class="lib-tools"><label>Buscar por nome<input type="search" data-search placeholder="Nome do fundo"></label>
      <label>Formato<select data-format data-native-select></select></label><label>Temática<input data-theme placeholder="Todas"></label>
      <label data-pack-field>Conjunto<select data-pack data-native-select></select></label></section>
      <div class="lib-actions"><button class="btn" data-upload-toggle>Enviar fundo</button></div>
      <form class="lib-upload" hidden><label>Imagem<input name="file" required type="file" accept="image/png,image/jpeg,image/webp,image/avif"></label>
      <label>Nome<input name="title" maxlength="120" required></label><label>Temática (opcional)<input name="theme" maxlength="80"></label>
      <p data-upload-context></p><button class="btn primary">Salvar na biblioteca</button></form>
      <p role="status" data-status></p><div class="lib-grid"></div>
      <footer><button class="btn" data-prev>Anterior</button><span data-page></span><button class="btn" data-next>Próxima</button></footer>`;
    document.body.append(dialog);
    const el = selector => dialog.querySelector(selector);
    const form = el("form"), format = el("[data-format]"), pack = el("[data-pack]"), search = el("[data-search]"), theme = el("[data-theme]");
    const paid = context.workspace === "paid";
    const cfg = paid ? window.PAID_MEDIA_PRESETS : window.resolveBannerPresets(context.brand);
    format.add(new Option("Todos os formatos",""));
    for (const [id, item] of Object.entries(cfg.formats)) format.add(new Option(item.name || id,id));
    pack.add(new Option("Todos os conjuntos",""));
    if (paid) for (const item of cfg.packs) pack.add(new Option(item.name,item.id));
    el("[data-pack-field]").hidden = !paid;
    format.value = context.format || "";
    pack.value = context.pack || "";
    let page = 0, revision = 0, timer, chosen = null, uploading = false;

    function describeUpload() {
      const where = [window.OFFER_BRANDS[context.brand].label, paid ? "Mídia Paga" : "Banners Site",
        format.selectedOptions[0].text, paid ? pack.selectedOptions[0].text : ""];
      el("[data-upload-context]").textContent = where.filter(Boolean).join(" · ");
    }
    function message(value) { el("[data-status]").textContent = value; }

    function card(row, thumbnail) {
      const article = document.createElement("article");
      const pick = document.createElement(select ? "button" : "div");
      if (select) {
        pick.type = "button";
        pick.title = "Aplicar " + row.title;
        pick.onclick = () => { chosen = prefix + row.path; dialog.close(); };
      }
      const img = document.createElement("img");
      img.alt = "";
      if (thumbnail) img.src = thumbnail;
      const title = document.createElement("strong");
      title.textContent = row.title;
      const info = document.createElement("small");
      info.textContent = [cfg.formats[row.format]?.name || "Todos os formatos",row.theme].filter(Boolean).join(" · ");
      pick.append(img,title,info);
      article.append(pick);
      if (StudioAccount.member.role === "admin") {
        const archive = document.createElement("button");
        archive.type = "button";
        archive.className = "lib-archive";
        archive.textContent = "Arquivar";
        archive.onclick = async () => {
          if (!confirm('Arquivar "' + row.title + '"? Os projetos que usam este fundo continuarão abrindo a imagem.')) return;
          archive.disabled = true;
          const {error} = await StudioAccount.client.from("studio_archived_backgrounds").insert({object_path:row.path});
          if (error && error.code !== "23505") { archive.disabled = false; message("Não foi possível arquivar este fundo."); return; }
          await refresh();
        };
        article.append(archive);
      }
      return article;
    }

    async function refresh() {
      const id = ++revision;
      const isCurrent = () => id === revision && dialog.open;
      describeUpload();
      el("[data-prev]").disabled = true;
      el("[data-next]").disabled = true;
      el("[data-page]").textContent = "";
      el(".lib-grid").replaceChildren();
      message("Carregando fundos…");
      try {
        let query = StudioAccount.client.from("studio_backgrounds").select("path,title,format,theme")
          .eq("brand",context.brand).eq("workspace",context.workspace);
        if (format.value) query = query.in("format", [format.value,"geral"]);
        if (pack.value) query = query.in("pack", [pack.value,"geral"]);
        if (search.value.trim()) query = query.ilike("title","%" + search.value.trim() + "%");
        if (theme.value.trim()) query = query.ilike("theme","%" + theme.value.trim() + "%");
        const start = page * pageSize;
        const {data,error} = await query.order("created_at",{ascending:false}).order("path").range(start,start+pageSize);
        if (!isCurrent()) return;
        if (error) throw error;
        if (!data.length && page > 0) { page--; return refresh(); }
        const rows = data.slice(0,pageSize);
        const previews = rows.length ? await storage().createSignedUrls(rows.map(row=>row.path),600) : {data:[]};
        if (!isCurrent()) return;
        const urls = new Map((previews.data || []).map(item=>[item.path,item.signedUrl]));
        el(".lib-grid").replaceChildren(...rows.map(row=>card(row,urls.get(row.path))));
        el("[data-prev]").disabled = page === 0;
        el("[data-next]").disabled = data.length <= pageSize;
        el("[data-page]").textContent = rows.length ? "Página " + (page + 1) : "";
        message(!rows.length ? "Nenhum fundo encontrado para estes filtros." : previews.error ? "Prévias indisponíveis no momento." : "");
      } catch {
        if (isCurrent()) message("Falha ao carregar os fundos. Confira sua conexão e as permissões da equipe.");
      }
    }

    el("[data-upload-toggle]").onclick = () => {
      form.hidden = !form.hidden;
      if (!form.hidden) form.elements.file.focus();
    };
    form.elements.file.onchange = () => {
      const file = form.elements.file.files[0];
      if (file) form.elements.title.value = file.name.replace(/\.[^.]+$/,"").slice(0,120);
    };
    form.onsubmit = async event => {
      event.preventDefault();
      if (uploading) return;
      const file = form.elements.file.files[0], title = form.elements.title.value.trim();
      const ext = extensions.get(file?.type);
      if (!ext || !file.size || file.size > 15 * 1024 * 1024 || !title) return message("Informe um nome e uma imagem PNG, JPG, WebP ou AVIF de até 15 MB.");
      const path = [StudioAccount.member.team_id,context.brand,context.workspace,format.value || "geral",pack.value || "geral",crypto.randomUUID()+"."+ext].join("/");
      uploading = true;
      const submit = form.querySelector("button");
      submit.disabled = true;
      message("Enviando fundo…");
      try {
        const tmp = URL.createObjectURL(file);
        try { const test = new Image(); test.src = tmp; await test.decode(); } finally { URL.revokeObjectURL(tmp); }
        const {error} = await storage().upload(path,file,{contentType:file.type,upsert:false,metadata:{title,theme:form.elements.theme.value.trim()}});
        if (error) throw error;
        if (!dialog.open) return;
        form.reset();
        form.hidden = true;
        search.value = ""; theme.value = ""; page = 0;
        await refresh();
      } catch { if (dialog.open) message("Não foi possível enviar a imagem. Verifique o arquivo e a conexão."); }
      finally { uploading = false; submit.disabled = false; }
    };
    el("[data-close]").onclick = () => dialog.close();
    el("[data-prev]").onclick = () => { if (page > 0) { page--; refresh(); } };
    el("[data-next]").onclick = () => { page++; refresh(); };
    for (const input of [search,theme,format,pack]) input.oninput = () => {
      page = 0; clearTimeout(timer); describeUpload(); timer = setTimeout(refresh,180);
    };
    dialog.addEventListener("keydown",event=>event.stopPropagation());
    dialog.showModal();
    refresh();
    return new Promise(resolve => dialog.addEventListener("close",() => {
      clearTimeout(timer); revision++;
      if (active === dialog) active = null;
      dialog.remove();
      resolve(chosen);
    },{once:true}));
  }

  return {open, image, isReference: src => typeof src === "string" && src.startsWith(prefix), clear: () => active?.close()};
})();
