// Mixed page: public text around the encrypted block. The page shows the public text and unlocks only the block; the
// ✏️ form must never encrypt the public text together with the block.
"use strict";
const { test, before, after, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { startEnv, findEditPage, findBuiltPage, ROOT } = require("./lib/helpers.js");
const CP = require("../../assets/js/crypto-page.js");
const PASSWORD = "pidgeonhole";
const PLAIN_PROJECT = findEditPage("projekt", (p) => !/^encrypted: true$/m.test(fs.readFileSync(path.join(ROOT, p.path), "utf8")));
const NO_PROJECT = !PLAIN_PROJECT && "kein unverschlüsseltes Projekt mit ✏️";
const MIXED_PAGE = findBuiltPage(/class="prose encrypted-public"/);

let env;
before(async () => { env = await startEnv(); });
after(() => env.close());
beforeEach(() => env.reset());
afterEach(async (t) => { if (!t.passed) env.logs().forEach((l) => console.log(l)); await env.closePeople(); });

// run fn with an existing project turned into a mixed page (on the fake main and under /source/)
async function withMixedPage(fn) {
  const page = PLAIN_PROJECT, original = fs.readFileSync(path.join(ROOT, page.path), "utf8");
  const fm = original.match(/^---\n([\s\S]*?)\n---\n/)[1].split("\n").filter((l) => !/^(encrypted|search):/.test(l)).join("\n");
  const block = CP.formatEncryptedBody((await CP.encryptPage("Geheimer Text.\n", PASSWORD, [])).payload);
  const body = "\nÖffentlich davor.\n\n" + block + "\n\nÖffentlich danach.\n";
  const source = "---\n" + fm + "\nencrypted: true\n---\n" + body;
  env.control.seed({ files: { [page.path]: source } });
  const sitePath = path.join(ROOT, "_site/source", page.path), saved = fs.readFileSync(sitePath, "utf8");
  fs.writeFileSync(sitePath, source);
  try { await fn({ page, block, body, source }); } finally { fs.writeFileSync(sitePath, saved); }
}
const savedFile = (page) => env.control.readFile({ ref: env.control.state().pulls[0].head.ref, path: page.path }).text;

test("👀 gemischte Seite: öffentlicher Text sichtbar, verschlüsselter Block gesperrt", { skip: !MIXED_PAGE && "keine gemischte Seite" }, async () => {
  const p = await env.person(null);
  await p.open(MIXED_PAGE);
  const s = await p.page.evaluate(() => ({
    text: [...document.querySelectorAll(".encrypted-public")].filter((e) => e.offsetParent).map((e) => e.textContent.trim()).join(""),
    json: !!document.querySelector(".encrypted-public .encrypted-data"),
    data: document.querySelectorAll(".encrypted-container .encrypted-data").length
  }));
  assert.ok(s.text.length > 0, "öffentlicher Text unsichtbar");
  assert.ok(!s.json, "verschlüsselter Block im öffentlichen Teil");
  assert.equal(s.data, 1);
});

test("⚠️ ✏️ auf einer gemischten Seite: Warnung, kein Passwortfeld, neuer Titel lässt den Text Byte für Byte stehen", { skip: NO_PROJECT }, () => withMixedPage(async ({ page, body }) => {
  const alice = await env.person("token-alice");
  await alice.openEdit(page.url);
  await alice.page.waitForSelector("#neu-dialog [data-crypto-mixed]");
  const s = await alice.page.evaluate(() => ({
    pw: !!document.querySelector("#neu-dialog [data-crypto-pw], #neu-dialog [data-crypto-unlock-pw]"),
    text: !!document.querySelector('#neu-dialog [name="text"]'),
    off: document.querySelector('#neu-dialog [name="encrypted"]').disabled
  }));
  assert.deepEqual(s, { pw: false, text: false, off: true });
  await alice.fill({ title: "Neuer Titel" });
  await alice.submit();
  await alice.waitStatus(/Pull Request #1.*angelegt/, { timeout: 30000 });
  const md = savedFile(page);
  assert.match(md, /^title: .*Neuer Titel/m);
  assert.ok(md.endsWith("\n---\n" + body), "Text wurde verändert");
  // the form carries on in the pull request: still protected
  assert.ok(await alice.page.evaluate(() => !!document.querySelector("#neu-dialog [data-crypto-mixed]")));
}));
