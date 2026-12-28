// Forms that write pure YAML files (_data/partner/<name>.yml): after the first save the form carries on in that pull
// request – it reads the YAML file back like front matter (readSource/editedText in neu.js). Before the fix this ended
// in "Cannot read properties of undefined (reading 'w0')" right after the PR was created (#292).
"use strict";
const { test, before, after, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { startEnv, pageWithNewButton, findEditPage } = require("./lib/helpers.js");
// /partners/ and /press/ – instances without these overview pages have no ➕ for partners / press reports
const NEW_PARTNER = pageWithNewButton("partner", "/partners/");
const NEW_PRESS_REPORT = pageWithNewButton("pressebericht", "/press/");
// a generated partner page whose entry has its own file (_data/partner/<name>.yml) → ✏️ opens the partner form
const EDIT_PARTNER = findEditPage("partner", (p) => /^_data\/partner\//.test(p.path));

// 🏷️ Logo hochladen → raster files go through the photo editor's logo mode (✅), SVG files are taken directly
async function uploadLogo(person, file) {
  person.page.queueFiles([file]);
  await person.page.click("#neu-dialog [data-logo-upload]");
  if (/\.svg$/.test(file)) return;
  await person.page.waitFor(() => { const d = document.querySelector("#photo-editor"); return d && d.open; }, [], { message: "Logo-Editor öffnet nicht" });
  await person.page.click("#photo-editor [data-ok]");
  await person.page.waitFor(() => !document.querySelector("#photo-editor").open, [], { message: "Logo-Editor schließt nicht" });
}

let env;
before(async () => { env = await startEnv(); });
after(() => env.close());
beforeEach(() => env.reset());
afterEach(async (t) => { if (!t.passed) env.logs().forEach((l) => console.log(l)); await env.closePeople(); });

test("➕ Partner mit Logo → PR ohne Fehler; danach geändert → zweiter Commit im selben PR, reines YAML", { skip: !NEW_PARTNER && "keine Seite mit ➕ Partner" }, async () => {
  const alice = await env.person("token-alice");
  await alice.openNew(NEW_PARTNER.url, "partner");
  await alice.fill({ name: "E2E Tüftelwerkstatt", url: "https://example.org/werkstatt/", description: "Erste Beschreibung." });
  // the logo has its own editor (#574): PNG with transparency, named after the partner's file, no 📷 panel
  assert.equal(await alice.page.evaluate(() => document.querySelector("#neu-dialog [data-photos]").hidden), true, "kein 📷 für Partner");
  await uploadLogo(alice, env.makePng("logo.png", { width: 400, height: 300 }));
  await alice.page.waitFor(() => document.querySelector('#neu-dialog [name="logo"]').value === "/assets/images/partner/e2e-tuftelwerkstatt.png");
  // light/dark preview: a click on the dark tile sets logo_dark
  await alice.page.click('#neu-dialog [data-logo-dark="true"]');
  assert.equal(await alice.page.evaluate(() => document.querySelector('#neu-dialog [name="logo_dark"]').checked), true);

  await alice.submit();
  await alice.waitStatus(/Pull Request #1.*angelegt/, { timeout: 20000 });
  assert.doesNotMatch(await alice.status(), /Cannot read|undefined/);
  const pr = env.control.state().pulls[0];
  const file = pr.files.find((f) => /^_data\/partner\/.+\.yml$/.test(f.filename)).filename;
  const first = env.control.readFile({ ref: pr.head.ref, path: file }).text;
  assert.match(first, /^name: E2E Tüftelwerkstatt$/m);
  assert.match(first, /^logo: \/assets\/images\/partner\/e2e-tuftelwerkstatt\.png$/m);
  assert.match(first, /^logo_dark: true$/m);
  const logo = env.control.readFile({ ref: pr.head.ref, path: "assets/images/partner/e2e-tuftelwerkstatt.png" });
  assert.ok(logo, "Logo im PR");
  assert.ok(!pr.files.some((f) => /\.jpg$/.test(f.filename)), "kein JPEG");
  assert.ok(!first.startsWith("---"), "reines YAML, kein Front Matter");

  // the form is now in PR mode for this file: a change goes into the same pull request
  assert.match(await alice.page.text("#neu-dialog [data-submit]"), /In #1 speichern/);
  await alice.fill({ description: "Geänderte Beschreibung." });
  await alice.submit();
  await alice.waitStatus(/Pull Request #1.*ergänzt/, { timeout: 20000 });
  const st = env.control.state();
  assert.equal(st.pulls.length, 1, "kein zweiter PR");
  assert.equal(st.pulls[0].commits, 2);
  const second = env.control.readFile({ ref: pr.head.ref, path: file }).text;
  assert.equal(second, first.replace("description: Erste Beschreibung.", "description: Geänderte Beschreibung."), "nur die Zeile geändert");
});

test("➕ Pressebericht (reines YAML) → PR ohne Fehler; danach geändert → zweiter Commit im selben PR", { skip: !NEW_PRESS_REPORT && "keine Seite mit ➕ Pressebericht" }, async () => {
  const alice = await env.person("token-alice");
  await alice.openNew(NEW_PRESS_REPORT.url, "pressebericht");
  await alice.fill({ title: "E2E Bericht über die Werkstatt", medium: "E2E Zeitung", url: "https://example.org/bericht/" });
  await alice.submit();
  await alice.waitStatus(/Pull Request #1.*angelegt/, { timeout: 20000 });
  assert.doesNotMatch(await alice.status(), /Cannot read|undefined/);
  const pr = env.control.state().pulls[0];
  const file = pr.files.find((f) => /^_data\/press_report\/.+\.yml$/.test(f.filename)).filename;
  const first = env.control.readFile({ ref: pr.head.ref, path: file }).text;
  assert.ok(!first.startsWith("---"), "reines YAML");
  await alice.fill({ note: "E2E Hinweis" });
  await alice.submit();
  await alice.waitStatus(/Pull Request #1.*ergänzt/, { timeout: 20000 });
  const second = env.control.readFile({ ref: pr.head.ref, path: file }).text;
  assert.equal(second, first.replace(/\n$/, "\nnote: E2E Hinweis\n"), "nur die neue Zeile dazu");
});

test("➕ Partner mit SVG-Logo: unverändert übernommen; SVG mit Skript abgelehnt", { skip: !NEW_PARTNER && "keine Seite mit ➕ Partner" }, async () => {
  const dir = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "logo-"));
  const bad = path.join(dir, "boese.svg"), good = path.join(dir, "gut.svg");
  fs.writeFileSync(bad, '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4" fill="#c00"/></svg>\n';
  fs.writeFileSync(good, svg);
  const alice = await env.person("token-alice");
  await alice.openNew(NEW_PARTNER.url, "partner");
  await alice.fill({ name: "E2E Kreiswerk", url: "https://example.org/kreis/" });
  await uploadLogo(alice, bad);
  await alice.waitStatus(/Skripte/);
  assert.equal(await alice.value("logo"), "");
  await uploadLogo(alice, good);
  await alice.page.waitFor(() => document.querySelector('#neu-dialog [name="logo"]').value === "/assets/images/partner/e2e-kreiswerk.svg");
  await alice.submit();
  await alice.waitStatus(/Pull Request #1.*angelegt/, { timeout: 20000 });
  const pr = env.control.state().pulls[0];
  assert.equal(env.control.readFile({ ref: pr.head.ref, path: "assets/images/partner/e2e-kreiswerk.svg" }).text, svg);
});

test("✏️ Partnerseite (eigene Datei) → Formular mit Logo-Editor; neues Logo im PR", { skip: !EDIT_PARTNER && "keine Partnerseite mit ✏️-Formular" }, async () => {
  env.seedSource([EDIT_PARTNER.path]);
  const alice = await env.person("token-alice");
  await alice.openEdit(EDIT_PARTNER.url);
  await uploadLogo(alice, env.makePng("neu.png", { width: 300, height: 120 }));
  const name = path.basename(EDIT_PARTNER.path, ".yml");
  await alice.page.waitFor((n) => /^\/assets\/images\/partner\//.test(document.querySelector('#neu-dialog [name="logo"]').value) && document.querySelector('#neu-dialog [name="logo"]').value.indexOf(n) >= 0, [name]);
  const url = await alice.value("logo");
  await alice.submit();
  await alice.waitStatus(/Pull Request #1.*angelegt/, { timeout: 20000 });
  const pr = env.control.state().pulls[0];
  const text = env.control.readFile({ ref: pr.head.ref, path: EDIT_PARTNER.path }).text;
  assert.match(text, new RegExp("^logo: " + url.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$", "m"));
  assert.ok(env.control.readFile({ ref: pr.head.ref, path: url.slice(1) }), "Logo im PR");
});
