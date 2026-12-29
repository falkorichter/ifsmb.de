// /ornament-macher/ → "Drucken mit EasyPrint" / "In PrusaSlicer öffnen" (assets/js/ornament-editor.js).
// Nothing leaves the machine: XMLHttpRequest, window.open and link clicks are replaced inside the page.
"use strict";
const { test, before, after, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const { startEnv, hasPage } = require("./lib/helpers.js");

const URL_PATH = "/ornament-macher/";
const skip = !hasPage(URL_PATH) && "kein Ornament-Macher auf dieser Instanz";
let env;
before(async () => { env = await startEnv(); });
after(() => env.close());
afterEach(async (t) => { if (!t.passed) env.logs().forEach((l) => console.log(l)); await env.closePeople(); });

// mode: "ok" | "hang" | "network" | HTTP status; popup: does window.open succeed?; ua: user agent to report
async function openEditor({ mode = "ok", popup = true, ua = null } = {}) {
  const p = await env.person(null);
  if (ua) await p.page.addInitScript("Object.defineProperty(navigator, 'userAgent', { get: () => " + JSON.stringify(ua) + " });");
  await p.open(URL_PATH);
  await p.page.waitFor(() => /60,0/.test(document.querySelector('[data-oe="status"]').textContent) && !document.querySelector(".oe-busy-on"));
  await p.page.evaluate((mode, popup) => {
    window.T = { sent: [], opened: [], clicked: [], aborted: 0 };
    window.XMLHttpRequest = class {
      constructor() { this.upload = {}; this.headers = {}; }
      open(method, url) { this.method = method; this.url = url; }
      setRequestHeader(k, v) { this.headers[k] = v; }
      abort() { window.T.aborted++; this.onabort(); }
      send(form) {
        window.T.sent.push({ method: this.method, url: this.url, headers: this.headers, form });
        this.upload.onprogress({ lengthComputable: true, loaded: 1, total: 2 });
        if (mode === "hang") return;
        setTimeout(() => {
          if (mode === "network") return this.onerror();
          this.status = mode === "ok" ? 200 : mode;
          this.responseText = JSON.stringify(mode === "ok"
            ? { easyprint_url: "https://www.printables.com/slice?file_url=x", prusaslicer_url: "prusaslicer://open?file=x" }
            : { error: "upload-failed" });
          this.onload();
        }, 20);
      }
    };
    window.open = (url) => { window.T.opened.push(url); return popup ? {} : null; };
    HTMLAnchorElement.prototype.click = function () { window.T.clicked.push(this.href); };
  }, mode, popup);
  return p;
}
const status = (p) => p.page.text('[data-oe="slicer-status"]');
const waitStatus = (p, re) => p.page.waitFor((s) => new RegExp(s).test(document.querySelector('[data-oe="slicer-status"]').textContent), [re]);
const link = (p) => p.page.evaluate(() => { const a = document.querySelector('[data-oe="slicer-status"] a'); return a && a.href; });

test("EasyPrint: lädt die 3MF ohne Projekt hoch und öffnet einen neuen Tab", { skip }, async () => {
  const p = await openEditor();
  await p.page.click('[data-oe="embed"]');
  await p.page.click('[data-oe="embed-svg"]');
  await p.page.click('[data-oe="easyprint"]');
  await waitStatus(p, "EasyPrint geöffnet");
  const r = await p.page.evaluate(async () => {
    const { method, url, headers, form } = window.T.sent[0], f = form.get("file");
    return { method, url, accept: headers.Accept, name: f.name, type: f.type, fileName: form.get("file_name"), sourceName: form.get("file_source_name"),
      sourceUrl: form.get("file_source_url"), entries: Object.keys((await window.JSZip.loadAsync(f)).files), opened: window.T.opened, clicked: window.T.clicked };
  });
  assert.equal(r.method, "POST");
  assert.equal(r.url, "https://slicer.printables.com/import");
  assert.equal(r.accept, "application/json");
  assert.match(r.name, /_ornament\.3mf$/);
  assert.equal(r.type, "model/3mf");
  assert.equal(r.fileName, r.name);
  assert.ok(r.sourceName);
  assert.match(r.sourceUrl, /^https?:\/\/.+\/ornament-macher\/$/);
  assert.ok(r.entries.includes("3D/3dmodel.model"));
  assert.ok(!r.entries.some((e) => /ornament_editor/.test(e)), "Projekt oder SVG in der hochgeladenen Datei: " + r.entries);
  assert.deepEqual(r.opened, ["https://www.printables.com/slice?file_url=x"]);
  assert.deepEqual(r.clicked, []);
});

test("EasyPrint im selben Tab: Wahl bleibt nach dem Neuladen", { skip }, async () => {
  const p = await openEditor();
  await p.page.click('[data-oe="new-tab"]');
  await p.page.click('[data-oe="easyprint"]');
  await waitStatus(p, "EasyPrint geöffnet");
  assert.deepEqual(await p.page.evaluate(() => [window.T.opened, window.T.clicked]), [[], ["https://www.printables.com/slice?file_url=x"]]);
  await p.open(URL_PATH);
  assert.equal(await p.page.evaluate(() => document.querySelector('[data-oe="new-tab"]').checked), false);
});

test("PrusaSlicer: startet die App über prusaslicer://", { skip }, async () => {
  const p = await openEditor();
  await p.page.click('[data-oe="prusaslicer"]');
  await waitStatus(p, "PrusaSlicer geöffnet");
  assert.deepEqual(await p.page.evaluate(() => [window.T.opened, window.T.clicked]), [[], ["prusaslicer://open?file=x"]]);
});

test("Blockierter Tab: der Link bleibt stehen", { skip }, async () => {
  const p = await openEditor({ popup: false });
  await p.page.click('[data-oe="easyprint"]');
  await waitStatus(p, "blockiert");
  assert.equal(await link(p), "https://www.printables.com/slice?file_url=x");
});

test("Abbrechen stoppt das Hochladen", { skip }, async () => {
  const p = await openEditor({ mode: "hang" });
  await p.page.click('[data-oe="easyprint"]');
  await p.page.waitFor(() => document.querySelector('[data-oe="upload"]').open);
  assert.equal(await p.page.text('[data-oe="upload-percent"]'), "50 %");
  await p.page.click('[data-oe="upload-cancel"]');
  await waitStatus(p, "abgebrochen");
  assert.deepEqual(await p.page.evaluate(() => [window.T.aborted, document.querySelector('[data-oe="upload"]').open, window.T.opened]), [1, false, []]);
});

for (const [mode, re] of [["network", "nicht erreichbar"], [500, "upload-failed"], [413, "100 MB"]]) {
  test("Fehler beim Hochladen (" + mode + "): Meldung, nichts wird geöffnet", { skip }, async () => {
    const p = await openEditor({ mode });
    await p.page.click('[data-oe="easyprint"]');
    await waitStatus(p, re);
    assert.match(await status(p), /EasyPrint hat nicht geklappt/);
    assert.deepEqual(await p.page.evaluate(() => [window.T.opened, document.querySelector('[data-oe="upload"]').open]), [[], false]);
  });
}

test("Handy: nur EasyPrint, kein PrusaSlicer", { skip }, async () => {
  const p = await openEditor({ ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)" });
  assert.deepEqual(await p.page.evaluate(() => ["easyprint", "prusaslicer"].map((n) => document.querySelector('[data-oe="' + n + '"]').hidden)), [false, true]);
});
