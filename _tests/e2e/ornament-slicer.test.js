// /ornament-macher/ → "Drucken mit EasyPrint" / "In PrusaSlicer, Snapmaker Orca, Orca Slicer öffnen" (assets/js/ornament-editor.js).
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

// mode: "ok" | "hang" | "network" | HTTP status; popup: does window.open succeed?; ua: user agent to report;
// fileUrl: file_url in the answer
const FILE_URL = "https://slicer.printables.com/import/temp/1/a%20b_ornament.3mf";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64)", LINUX = "Mozilla/5.0 (X11; Linux x86_64)";
async function openEditor({ mode = "ok", popup = true, ua = null, fileUrl = FILE_URL } = {}) {
  const p = await env.person(null);
  if (ua) await p.page.addInitScript("Object.defineProperty(navigator, 'userAgent', { get: () => " + JSON.stringify(ua) + " });");
  await p.open(URL_PATH);
  await p.page.waitFor(() => /60,0/.test(document.querySelector('[data-oe="status"]').textContent) && !document.querySelector(".oe-busy-on"));
  await p.page.evaluate((mode, popup, fileUrl) => {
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
            ? { easyprint_url: "https://www.printables.com/slice?file_url=x", prusaslicer_url: "prusaslicer://open?file=x", file_url: fileUrl }
            : { error: "upload-failed" });
          this.onload();
        }, 20);
      }
    };
    window.open = (url) => { window.T.opened.push(url); return popup ? {} : null; };
    HTMLAnchorElement.prototype.click = function () { window.T.clicked.push(this.href); };
  }, mode, popup, fileUrl);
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

for (const [target, app, scheme] of [["snapmakerorca", "Snapmaker Orca", "snapmaker-orca"], ["orcaslicer", "Orca Slicer", "orcaslicer"]]) {
  test(app + ": startet die App über " + scheme + ":// mit der Adresse aus file_url", { skip }, async () => {
    const p = await openEditor({ ua: MAC });
    await p.page.click('[data-oe="embed"]');
    await p.page.click('[data-oe="embed-svg"]');
    await p.page.click('[data-oe="' + target + '"]');
    await waitStatus(p, app + " geöffnet");
    const r = await p.page.evaluate(async () => ({ opened: window.T.opened, clicked: window.T.clicked, sent: window.T.sent.length,
      entries: Object.keys((await window.JSZip.loadAsync(window.T.sent[0].form.get("file"))).files) }));
    const expected = scheme + "://open?file=" + encodeURIComponent(FILE_URL);
    assert.deepEqual([r.opened, r.clicked, r.sent], [[], [expected], 1]);
    assert.equal(await link(p), expected);
    assert.ok(!r.entries.some((e) => /ornament_editor/.test(e)), "Projekt oder SVG in der hochgeladenen Datei: " + r.entries);
  });
}

test("Unbrauchbare file_url: Meldung, keine App wird gestartet", { skip }, async () => {
  const p = await openEditor({ ua: MAC });
  for (const bad of [undefined, "kaputt", "http://slicer.printables.com/import/temp/1/a.3mf", "https://example.org/a.3mf", "https://slicer.printables.com.example.org/a.3mf",
    "https://x@slicer.printables.com/a.3mf", "https://slicer.printables.com/import/temp/1/a.stl", "https://slicer.printables.com/a?x=.3mf", "javascript:alert(1)//.3mf"]) {
    await p.page.evaluate((url) => {
      document.querySelector('[data-oe="slicer-status"]').textContent = "";
      window.XMLHttpRequest.prototype.send = function () { setTimeout(() => { this.status = 200; this.responseText = JSON.stringify({ file_url: url }); this.onload(); }, 5); };
    }, bad);
    await p.page.click('[data-oe="orcaslicer"]');
    await waitStatus(p, "Orca Slicer hat nicht geklappt");
    assert.match(await status(p), /file_url/, String(bad));
    assert.deepEqual(await p.page.evaluate(() => [window.T.opened, window.T.clicked]), [[], []], String(bad));
  }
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

for (const [name, ua, expected] of [
  ["iPhone", "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)", ["easyprint"]],
  ["Android", "Mozilla/5.0 (Linux; Android 15; Pixel 9) Mobile", ["easyprint"]],
  ["Linux", LINUX, ["easyprint", "prusaslicer", "orcaslicer"]],
  ["Windows", WINDOWS, ["easyprint", "prusaslicer", "snapmakerorca", "orcaslicer"]],
  ["macOS", MAC, ["easyprint", "prusaslicer", "snapmakerorca", "orcaslicer"]],
]) {
  test("Knöpfe auf " + name + ": " + expected.join(", "), { skip }, async () => {
    const p = await openEditor({ ua });
    assert.deepEqual(await p.page.evaluate(() => [...document.querySelectorAll(".oe-slicer")].filter((b) => b.offsetParent).map((b) => b.dataset.oe)), expected);
  });
}
