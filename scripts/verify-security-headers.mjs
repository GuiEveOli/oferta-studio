import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const read = (file) => readFileSync(file, "utf8");
const config = JSON.parse(read("vercel.json"));

// As rotas de cabeçalhos usam apenas grupos de expressão regular.
function headersFor(path) {
  const headers = new Map();
  for (const rule of config.headers) {
    if (!new RegExp(`^${rule.source}$`).test(path)) continue;
    for (const { key, value } of rule.headers) {
      assert.ok(!headers.has(key), `Cabeçalho duplicado em ${path}: ${key}`);
      headers.set(key, value);
    }
  }
  return headers;
}

for (const path of ["/", "/studio", "/studio.html", "/studio.js", "/api/image"]) {
  const headers = headersFor(path);
  assert.equal(headers.get("X-Frame-Options"), "DENY");
  assert.equal(headers.get("X-Content-Type-Options"), "nosniff");
  assert.equal(headers.get("Access-Control-Allow-Origin"), "https://encarte.oliveiragui.dev");
  assert.equal(headers.get("Cross-Origin-Resource-Policy"), "same-origin");
  assert.ok(Number(headers.get("Strict-Transport-Security")?.match(/^max-age=(\d+)/)?.[1]) >= 31536000);
}

// O proxy de imagens já define uma CSP própria com sandbox.
assert.ok(!headersFor("/api/image").has("Content-Security-Policy"));
for (const path of ["/studio", "/studio.html"]) {
  const csp = headersFor(path).get("Content-Security-Policy");
  assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval|\*/);
  const directives = new Map(csp.split(";").map((entry) => {
    const [name, ...values] = entry.trim().split(/\s+/);
    return [name, values];
  }));
  for (const name of ["default-src", "frame-ancestors", "base-uri", "object-src",
    "form-action", "script-src-attr", "style-src-attr"]) {
    assert.deepEqual(directives.get(name), ["'none'"], name);
  }
  for (const name of ["script-src", "connect-src"]) {
    assert.deepEqual(directives.get(name), ["'self'"], name);
  }
  assert.deepEqual(directives.get("img-src"), ["'self'", "data:", "blob:"]);
}

const html = read("public/studio.html");
assert.doesNotMatch(html, /<script(?!\s+src="\/(?!\/)[^"]+"><\/script>)/i);
const scripts = [...html.matchAll(/<script src="(\/[^"]+)">/g)].map((match) => match[1]);
for (const file of ["/studio.html", ...scripts]) {
  if (file.startsWith("/vendor/")) continue;
  const source = read("public" + file);
  assert.doesNotMatch(source, /<style\b|\s(?:style|on\w+)\s*=\s*["']|createElement\(["']style["']\)/i, file);
}

// O substituto de imagem precisa funcionar sem onerror inline e sem recursão.
let fallback;
const context = vm.createContext({
  structuredClone,
  window: { addEventListener() {} },
  document: {
    addEventListener(type, fn, capture) {
      if (type === "error" && capture === true) fallback = fn;
    },
  },
}, { codeGeneration: { strings: false, wasm: false } });
vm.runInContext(read("public/presets.js"), context);
const studio = read("public/studio.js");
vm.runInContext(studio.slice(0, studio.lastIndexOf("\nrender();")), context);
assert.match(vm.runInContext('thumb("https://example.com/photo.jpg")', context), /data-image-fallback/);
const attributes = new Set(["data-image-fallback"]);
const target = {
  tagName: "IMG",
  hasAttribute: (name) => attributes.has(name),
  removeAttribute: (name) => attributes.delete(name),
};
fallback({ target });
assert.equal(target.src, "/assets/image-missing.svg");
target.src = "outra.png";
fallback({ target });
assert.equal(target.src, "outra.png");
console.log("Cabeçalhos, CSP do Studio e substituição de miniaturas verificados.");
