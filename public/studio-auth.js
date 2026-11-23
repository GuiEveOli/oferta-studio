"use strict";

window.StudioAccount = (() => {
  const endpoint = "/api/studio/session";
  const key = "oferta-studio-auth";
  const passwordFlow = key + "-set-password";
  const byId = id => document.getElementById(id);
  const form = byId("studio-login-form");
  const status = byId("login-status");
  const secondary = byId("login-secondary");
  const callbackType = new URLSearchParams(location.hash.slice(1)).get("type");
  if (["invite", "recovery"].includes(callbackType)) sessionStorage.setItem(passwordFlow, "1");
  let client, member, mode, editorUser, leaving = false;
  let checkNumber = 0;

  function show(modeName, message = "") {
    mode = modeName;
    const reset = mode === "reset", set = mode === "password", login = mode === "login";
    byId("login-title").textContent = set ? "Definir senha" : reset ? "Recuperar senha" : "Entrar no estúdio";
    form.hidden = !(reset || set || login);
    byId("login-email-field").hidden = set;
    byId("login-email").disabled = set;
    byId("login-password-field").hidden = reset;
    const pass = byId("login-password");
    pass.disabled = reset;
    pass.minLength = set ? 8 : 1;
    pass.autocomplete = set ? "new-password" : "current-password";
    byId("login-submit").textContent = set ? "Salvar senha" : reset ? "Enviar link" : "Entrar";
    secondary.hidden = !["login","reset","blocked","retry"].includes(mode);
    secondary.textContent = login ? "Esqueci minha senha" : mode === "retry" ? "Tentar novamente" : "Voltar ao login";
    status.textContent = message;
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src;
      script.onload = resolve;
      script.onerror = () => reject(new Error("Falha ao abrir o editor."));
      document.body.append(script);
    });
  }

  async function enter(session) {
    const check = ++checkNumber;
    if (!session) {
      if (editorUser) return leavePage();
      sessionStorage.removeItem(passwordFlow);
      show("login");
      return;
    }
    if (sessionStorage.getItem(passwordFlow)) return show("password");
    if (editorUser && editorUser !== session.user.id) return leavePage();
    try {
      const res = await fetch(endpoint, {
        method: "POST", cache: "no-store", headers: {Authorization: "Bearer " + session.access_token},
      });
      if (check !== checkNumber || leaving) return;
      if (res.status === 401 || res.status === 403) {
        if (editorUser) return leavePage();
        show("blocked", "Esta conta está sem acesso à equipe. Peça ao administrador para verificar seu convite.");
        return;
      }
      if (!res.ok) throw new Error();
      const access = await res.json();
      if (check !== checkNumber || leaving) return;
      if (editorUser && JSON.stringify(member) !== JSON.stringify(access)) return leavePage();
      member = access;
      if (editorUser) return;
      editorUser = session.user.id;
      // Classic scripts share the same global Fabric editor scope. Preserve their order.
      for (const src of ["vendor/fabric.min","vendor/xlsx.full.min","vendor/jszip.min","vendor/lucide.min",
        "offers-data","presets","dropdowns","paid-media-layout","paid-media-text","studio-backgrounds","studio","paid-media"]) {
        await loadScript("/" + src + ".js");
      }
      byId("studio-login").hidden = true;
      document.body.classList.add("studio-access-ready");
    } catch {
      if (leaving || check !== checkNumber) return;
      if (document.body.classList.contains("studio-access-ready")) {
        window.toast?.("Falha ao renovar o acesso. Confira sua conexão.");
      } else {
        show("retry","Não foi possível abrir o estúdio. Confira a conexão e a configuração do projeto.");
      }
    }
  }

  function leavePage() {
    leaving = true;
    window.StudioBackgrounds?.clear();
    document.body.classList.remove("studio-access-ready");
    location.replace(location.pathname);
  }

  async function logout() {
    if (leaving) return;
    leaving = true;
    document.body.classList.remove("studio-access-ready");
    byId("studio-login").hidden = false;
    show("loading","Encerrando sessão…");
    try {
      await Promise.allSettled([
        fetch(endpoint, {method:"DELETE", credentials:"same-origin"}),
        client.auth.signOut({scope:"local"}),
      ]);
    } finally {
      sessionStorage.removeItem(key);
      sessionStorage.removeItem(passwordFlow);
      leavePage();
    }
  }

  secondary.onclick = () => {
    if (mode === "blocked") return logout();
    if (mode === "retry") return location.reload();
    show(mode === "login" ? "reset" : "login");
  };
  form.onsubmit = async event => {
    event.preventDefault();
    const submit = byId("login-submit"), email = byId("login-email").value.trim(), password = byId("login-password").value;
    submit.disabled = true;
    status.textContent = "";
    try {
      if (mode === "reset") {
        const {error} = await client.auth.resetPasswordForEmail(email, {redirectTo: location.origin + "/studio.html"});
        if (error) throw error;
        show("login","Se houver uma conta para esse e-mail, você receberá um link.");
      } else if (mode === "password") {
        const {error} = await client.auth.updateUser({password});
        if (error) throw error;
        sessionStorage.removeItem(passwordFlow);
        await enter((await client.auth.getSession()).data.session);
      } else {
        const {error} = await client.auth.signInWithPassword({email,password});
        if (error) throw error;
      }
      byId("login-password").value = "";
    } catch {
      status.textContent = mode === "login" ? "Não foi possível entrar. Confira o e-mail e a senha." :
        "Não foi possível concluir. Verifique a conexão ou solicite um novo link.";
    } finally {
      submit.disabled = false;
    }
  };

  async function start() {
    try {
      const response = await fetch(endpoint,{cache:"no-store"});
      if (!response.ok) throw new Error();
      const {url, key: publishableKey} = await response.json();
      client = window.supabase.createClient(url,publishableKey,{auth:{
        storage: sessionStorage, storageKey:key, flowType:"implicit",
      }});
      client.auth.onAuthStateChange((event, session) => {
        if (event === "PASSWORD_RECOVERY") sessionStorage.setItem(passwordFlow,"1");
        // Run outside the SDK auth lock.
        if (!leaving) setTimeout(() => { if (!leaving) enter(session); },0);
      });
      window.addEventListener("pageshow", event => { if (event.persisted) location.reload(); });
    } catch {
      show("retry","Não foi possível conectar ao serviço de login. Confira a configuração do Supabase.");
    }
  }
  start();
  return { get client() { return client; }, get member() { return member; }, get leaving() { return leaving; }, logout };
})();
