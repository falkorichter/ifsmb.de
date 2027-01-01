// /muttizettel/ – outing slip: fill in, keep the draft, print (assets/js/outing-slip-tool.js)
"use strict";
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { test, before, after, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const { startEnv, hasPage } = require("./lib/helpers.js");

const URL_PATH = "/muttizettel/";
const skip = !hasPage(URL_PATH) && "kein Muttizettel auf dieser Instanz";
const CONFIG = { kind: "outing-slip-config", version: 1, ways_home: ["allein", "abgeholt"], organizer: "Alex Beispiel", organizer_note: "Testverein", phone: "000 000", group_name: "Test-AG", default_meeting_point: "Raum 1", info_link: "example.org/s/x/" };
const YEAR = new Date().getFullYear() + 1;
let env, tmp;
before(async () => { env = await startEnv(); tmp = fs.mkdtempSync(path.join(os.tmpdir(), "outing-slip-")); });
after(async () => { await env.close(); fs.rmSync(tmp, { recursive: true, force: true }); });
afterEach(async (t) => { if (!t.passed) env.logs().forEach((l) => console.log(l)); await env.closePeople(); });

const field = (name) => `#outing-slip [name="${name}"]`;
async function openFilled() {
  const p = await env.person(null);
  await p.open(URL_PATH);
  const file = path.join(tmp, "config.json");
  fs.writeFileSync(file, JSON.stringify(CONFIG));
  p.page.queueFiles([file]);
  await p.page.click("[data-import]");
  await p.page.waitFor(() => document.querySelector('#outing-slip [name="phone"]').value === "000 000");
  const values = { title: "Ausflug ins Museum", destination: "Museum", date: YEAR + "-03-15", start_time: "15:00", end_time: "18:00", meeting_time: "14:45", supervisors: "Alex" };
  for (const [name, value] of Object.entries(values)) await p.page.fill(field(name), value);
  return p;
}
const disabled = (page) => page.evaluate(() => document.querySelector("[data-print]").disabled);
// pages of the PDF Chrome would print and the size of the first one in points
async function pdf(page) {
  const r = await page.send("Page.printToPDF", { preferCSSPageSize: true });
  const raw = Buffer.from(r.data, "base64").toString("latin1");
  return { pages: (raw.match(/\/Type\s*\/Page\b(?!s)/g) || []).length, box: raw.match(/\/MediaBox\s*\[([^\]]+)\]/)[1].trim().split(/\s+/).map(Number).slice(2).map(Math.round) };
}

test("ausfüllen, Vorschau, neu laden, leeren und private Angaben löschen", { skip }, async () => {
  const p = await env.person(null);
  await p.open(URL_PATH);
  assert.equal(await disabled(p.page), true, "leerer Zettel lässt sich nicht drucken");
  const { page } = await openFilled();
  assert.equal(await disabled(page), false, await page.text("[data-problems]"));
  const dates = await page.evaluate(() => [...document.querySelectorAll('[data-preview] [data-slot="date"]')].map((e) => e.textContent));
  assert.equal(dates.length, 2);
  assert.equal(dates[0], dates[1]);
  assert.match(dates[0], new RegExp("^\\S+tag, 15\\.03\\." + YEAR + "$|^Mittwoch, 15\\.03\\." + YEAR + "$"));
  assert.match(await page.text("[data-preview]"), /Raum 1/);

  await page.evaluate(() => { location.reload(); });
  await page.waitFor(() => document.querySelector("[data-print]")?.disabled === false && document.querySelector('[name="destination"]').value === "Museum");

  await page.click("[data-clear-config]");
  assert.equal(await page.evaluate(() => localStorage.getItem("ifsmb-outing-slip-config")), null);
  assert.equal(await disabled(page), true);
  await page.click("[data-clear-slip]");
  assert.equal(await page.evaluate(() => localStorage.getItem("ifsmb-outing-slip-draft")), null);
  assert.doesNotMatch(await page.text("[data-preview]"), /Museum|000 000/);
});

const waysOnSlip = (page) => page.evaluate(() => [...document.querySelectorAll("[data-preview] [data-ways] li")].map((e) => e.textContent));

test("Heimwege aus den Angaben, abwählbar, und alles übersteht ein Neuladen", { skip }, async () => {
  const { page } = await openFilled();
  assert.deepEqual(await waysOnSlip(page), ["allein", "abgeholt"]);
  await page.click('[data-ways-box] input[value="allein"]');
  await page.fill(field("ways_home"), "allein\nabgeholt\nmit dem Rad");
  await page.fill("[data-paper]", "a5");
  assert.deepEqual(await waysOnSlip(page), ["abgeholt", "mit dem Rad"]);
  await page.evaluate(() => { window.old = true; location.reload(); });
  await page.waitFor(() => !window.old && document.querySelector("[data-print]")?.disabled === false);
  assert.deepEqual(await waysOnSlip(page), ["abgeholt", "mit dem Rad"]);
  assert.equal(await page.evaluate(() => document.querySelector("[data-paper]").value), "a5");
});

test("Zettel als Datei speichern, leeren und wieder laden", { skip }, async () => {
  const { page } = await openFilled();
  await page.click('[data-ways-box] input[value="allein"]');
  await page.fill(field("ways_extra"), "mit Oma");
  await page.evaluate(() => {
    HTMLAnchorElement.prototype.click = function () { window.saved = { name: this.download, text: fetch(this.href).then((r) => r.text()) }; };
  });
  await page.click("[data-export-slip]");
  const saved = await page.evaluate(async () => ({ name: window.saved.name, text: await window.saved.text }));
  assert.equal(saved.name, "muttizettel-" + YEAR + "-03-15.json");
  assert.ok(!saved.text.includes(CONFIG.phone), "keine Telefonnummer in der Zettel-Datei");
  const before = await page.text("[data-preview]");
  await page.click("[data-clear-slip]");
  assert.notEqual(await page.text("[data-preview]"), before);
  const file = path.join(tmp, "slip.json");
  fs.writeFileSync(file, saved.text);
  page.queueFiles([file]);
  await page.click("[data-import-slip]");
  await page.waitFor(() => document.querySelector("[data-print]").disabled === false);
  assert.equal(await page.text("[data-preview]"), before);
});

test("Freitext: Markdown unter den Heimwegen, ohne Bilder, Links als Text", { skip }, async () => {
  const { page } = await openFilled();
  assert.equal(await page.evaluate(() => document.querySelectorAll("[data-preview] [data-free-text]").length), 0, "ohne Text kein leerer Block");
  const requests = [];
  await page.send("Network.enable");
  page.on("Network.requestWillBeSent", (r) => requests.push(r.request.url));
  await page.fill(field("free_text"), "**Geld:** 5 Euro\n\n- [ ] isst vegetarisch\n\n![Plan](https://example.org/x.png) [Museum](https://example.org/m) <b onclick=1>x</b>");
  const free = await page.evaluate(() => {
    const el = document.querySelector("[data-preview] [data-free-text]");
    return { text: el.textContent, bold: el.querySelector("strong").textContent, boxes: el.querySelectorAll("input").length,
      other: el.querySelectorAll("img, a, b").length, below: el.previousElementSibling.matches("[data-ways]") };
  });
  assert.deepEqual({ ...free, text: undefined }, { text: undefined, bold: "Geld:", boxes: 1, other: 0, below: true });
  assert.match(free.text, /Plan Museum \(example\.org\/m\) <b onclick=1>x<\/b>/);
  assert.equal(await disabled(page), false);
  assert.deepEqual(await pdf(page), { pages: 1, box: [595, 842] });
  assert.deepEqual(requests.filter((u) => u.includes("example.org")), []);
});

test("Druck: eine Seite A4 mit zwei Zetteln oder A5 quer mit einem", { skip }, async () => {
  const { page } = await openFilled();
  assert.deepEqual(await pdf(page), { pages: 1, box: [595, 842] });
  assert.equal(await page.evaluate(() => document.querySelectorAll(".outing-slip-print .slip").length), 2);
  await page.fill("[data-paper]", "a5");
  assert.deepEqual(await pdf(page), { pages: 1, box: [595, 420] });
  await page.send("Emulation.setEmulatedMedia", { media: "print" });
  const visible = await page.evaluate(() => [...document.body.children].filter((e) => getComputedStyle(e).display !== "none").map((e) => e.className));
  assert.deepEqual(visible, ["outing-slip-print"]);
});

test("zu langer Text sperrt das Drucken, statt den Streifen abzuschneiden", { skip }, async () => {
  const { page } = await openFilled();
  // some more text only makes the type smaller, on paper too
  await page.fill(field("free_text"), "Zeile 1\nZeile 2\nZeile 3\nZeile 4\nZeile 5");
  assert.equal(await disabled(page), false);
  assert.equal(await page.evaluate(() => document.querySelectorAll(".outing-slip-print .slip.is-compact:not([style])").length), 2);
  assert.deepEqual(await pdf(page), { pages: 1, box: [595, 842] });
  await page.fill(field("ways_extra"), Array.from({ length: 12 }, (_, i) => "Weg " + i).join("\n"));
  assert.equal(await disabled(page), true);
  assert.equal(await page.evaluate(() => document.querySelectorAll(".outing-slip-print .slip").length), 0);
});

test("HTML bleibt Text, fremde Dateien werden abgelehnt, nichts geht hinaus", { skip }, async () => {
  const { page } = await openFilled();
  const requests = [];
  await page.send("Network.enable");
  page.on("Network.requestWillBeSent", (r) => { if (!/^(blob|data):/.test(r.request.url)) requests.push(r.request.url); });
  await page.fill(field("destination"), '<img src="/x.png" onerror="window.hacked=1">');
  assert.equal(await page.evaluate(() => document.querySelectorAll("[data-preview] img").length), 0);
  const file = path.join(tmp, "other.json");
  fs.writeFileSync(file, '{"kind":"outing-slip","version":1,"phone":"1"}');
  page.queueFiles([file]);
  await page.click("[data-import]");
  await page.waitFor(() => document.querySelector("[data-config-status]").textContent === document.getElementById("outing-slip").dataset.msgImportFailed);
  assert.equal(await page.evaluate(() => document.querySelector('[name="phone"]').value), "000 000");
  assert.deepEqual(requests, []);
});

const upcomingEvents = (page) => page.evaluate(() => OutingSlip.upcoming(JSON.parse(document.querySelector("[data-events]").textContent), new Date().toISOString().slice(0, 10)));
const valueOf = (page, name) => page.evaluate((n) => document.querySelector(`#outing-slip [name="${n}"]`).value, name);
const warning = (page) => page.evaluate(() => document.querySelector("[data-event-warning]").hidden ? null : document.querySelector("[data-event-warning-text]").textContent);

test("Termin auswählen: Titel kommt mit, ein offenes Datum bleibt leer, ohne Eingetipptes keine Warnung", { skip }, async (t) => {
  const { page } = await openFilled();
  await page.click("[data-clear-slip]");
  const events = await upcomingEvents(page);
  if (!events.length) return t.skip("keine kommenden Termine auf dieser Instanz");
  const picks = new Set([0, events.findIndex((e) => e.date_label), events.findIndex((e) => !e.date_label && !e.all_day)].filter((i) => i >= 0));
  for (const i of picks) {
    await page.fill("[data-event]", String(i));
    assert.equal(await warning(page), null);
    const open = !!events[i].date_label || events[i].end_date !== events[i].date;
    assert.deepEqual([await valueOf(page, "title"), await valueOf(page, "date")], [events[i].title.trim(), open ? "" : events[i].date]);
    assert.equal(await page.evaluate(() => document.querySelector("[data-event-hint]").hidden), !open);
  }
});

test("Termin über schon Eingetipptem: Warnung mit Abbrechen, nur Leeres füllen, Überschreiben", { skip }, async (t) => {
  const { page } = await openFilled();
  const events = await upcomingEvents(page);
  if (!events.length) return t.skip("keine kommenden Termine auf dieser Instanz");
  await page.fill("[data-event]", "0");
  assert.match(await warning(page), /Titel/);
  assert.equal(await valueOf(page, "title"), "Ausflug ins Museum", "vor der Entscheidung ändert sich nichts");
  await page.click("[data-event-cancel]");
  assert.deepEqual([await warning(page), await valueOf(page, "title"), await page.evaluate(() => document.querySelector("[data-event]").value)], [null, "Ausflug ins Museum", ""]);
  await page.fill("[data-event]", "0");
  await page.click("[data-event-fill]");
  assert.deepEqual([await warning(page), await valueOf(page, "title")], [null, "Ausflug ins Museum"]);
  await page.fill("[data-event]", "");
  await page.fill("[data-event]", "0");
  await page.click("[data-event-overwrite]");
  assert.deepEqual([await warning(page), await valueOf(page, "title")], [null, events[0].title.trim()]);
});
