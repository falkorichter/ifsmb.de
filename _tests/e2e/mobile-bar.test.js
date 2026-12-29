// The bar at the bottom of the ➕/✏️ forms on a phone: one row with "⋯", icons and the save button; the rest is in a menu.
"use strict";
const { test, before, after, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const { startEnv, pageWithNewButton } = require("./lib/helpers.js");

let env;
before(async () => { env = await startEnv(); });
after(() => env.close());
beforeEach(() => env.reset());
afterEach(async (t) => { if (!t.passed) env.logs().forEach((l) => console.log(l)); await env.closePeople(); });

const PAGE = pageWithNewButton("beitrag", "/news/") || { url: "/news/" };
const resize = (person, width, height) => person.page.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 2, mobile: width < 820 });
const visible = (person, sel) => person.page.evaluate((s) => { const e = document.querySelector("#neu-dialog " + s); return !!e && e.getClientRects().length > 0; }, sel);
const bar = (person) => person.page.evaluate(() => {
  const f = document.querySelector("#neu-dialog .neu-form > .form-fuss"), s = f.querySelector("[data-submit]");
  const buttons = [...f.children].filter((e) => e.matches(".btn") && e.getClientRects().length).map((e) => e.getBoundingClientRect());
  return { height: f.offsetHeight, rows: new Set(buttons.map((r) => Math.round(r.top + r.height / 2))).size, overflow: f.scrollWidth > f.clientWidth || s.scrollWidth > s.clientWidth, right: Math.max(...buttons.map((r) => r.right)), width: innerWidth };
});

for (const [language, width] of [["de", 390], ["de", 320], ["en", 360], ["fr", 360]]) {
  test("Handy (" + language + ", " + width + " px): Leiste ist eine Zeile", async () => {
    const alice = await env.person("token-alice", { language });
    await resize(alice, width, 800);
    await alice.openNew(PAGE.url, "beitrag");
    const b = await bar(alice);
    assert.equal(b.rows, 1, JSON.stringify(b));
    assert.ok(b.height <= 70, "zu hoch: " + JSON.stringify(b));
    assert.ok(!b.overflow && b.right <= b.width, "ragt heraus: " + JSON.stringify(b));
  });
}

test("Handy: „⋯“ zeigt Neu anfangen und GitHub, Escape und Tippen daneben schließen nur das Menü", async () => {
  const alice = await env.person("token-alice");
  await resize(alice, 390, 800);
  await alice.openNew(PAGE.url, "beitrag");
  assert.equal(await visible(alice, "[data-verwerfen]"), false);
  await alice.page.click("#neu-dialog [data-more]");
  assert.equal(await visible(alice, "[data-verwerfen]"), true);
  assert.equal(await visible(alice, "[data-github]"), true);
  for (const type of ["keyDown", "keyUp"]) await alice.page.send("Input.dispatchKeyEvent", { type, key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  assert.equal(await visible(alice, "[data-verwerfen]"), false);
  assert.equal(await alice.page.evaluate(() => document.querySelector("#neu-dialog").open), true, "Formular bleibt offen");
  await alice.page.click("#neu-dialog [data-more]");
  await alice.page.click("#neu-dialog h2");
  assert.equal(await visible(alice, "[data-verwerfen]"), false);
  await alice.fill({ title: "Weg damit" });
  await alice.page.click("#neu-dialog [data-more]");
  await alice.page.click("#neu-dialog [data-verwerfen]");
  assert.equal(await alice.value("title"), "");
  assert.equal(await visible(alice, "[data-verwerfen]"), false);
});

test("Handy: nach dem Senden steht nur der Link zum Pull Request über der Leiste", async () => {
  const alice = await env.person("token-alice");
  await resize(alice, 390, 800);
  await alice.openNew(PAGE.url, "beitrag");
  await alice.fill({ title: "E2E Leiste", text: "Text.\n" });
  await alice.submit();
  await alice.waitStatus(/Pull Request #1 ist angelegt/, { timeout: 20000 });
  const b = await bar(alice);
  assert.equal(b.rows, 1);
  assert.ok(b.height <= 100, "zu hoch: " + JSON.stringify(b));
});

test("Computer: alle Knöpfe stehen mit Text in der Leiste, kein „⋯“", async () => {
  const alice = await env.person("token-alice");
  await alice.openNew(PAGE.url, "beitrag");
  assert.equal(await visible(alice, "[data-more]"), false);
  for (const sel of ["[data-verwerfen]", "[data-github]", "[data-photos]", "[data-submit]"]) assert.equal(await visible(alice, sel), true, sel);
  assert.ok(await alice.page.evaluate(() => document.querySelector("#neu-dialog [data-photos] .form-bar-label").offsetWidth) > 50);
});
