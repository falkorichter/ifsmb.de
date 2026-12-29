// "➕ Baustein" above the Markdown editor (assets/js/markdown-blocks.js): insert, undo, Escape, encrypted text.
// The text of each block is tested in _scripts/test_markdown_blocks.js.
"use strict";
const { test, before, after, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const { startEnv, editPage } = require("./lib/helpers.js");

let env;
before(async () => { env = await startEnv(); });
after(() => env.close());
beforeEach(() => env.reset());
afterEach(async (t) => { if (!t.passed) env.logs().forEach((l) => console.log(l)); await env.closePeople(); });

const TOGGLE = '#neu-dialog [aria-controls="form-blocks-text"]', PANEL = "#form-blocks-text";
async function openForm() {
  const alice = await env.person(null);
  await alice.openEdit(editPage("beitrag").url);
  await alice.page.waitFor((s) => !!document.querySelector(s), [TOGGLE], { message: "„➕ Baustein“ fehlt" });
  return alice;
}
const hidden = (p) => p.page.evaluate((s) => document.querySelector(s).hidden, PANEL);

test("➕ Baustein: fügt einen aufklappbaren Block ein, ⌘Z nimmt ihn zurück", async () => {
  const alice = await openForm();
  await alice.fill({ text: "Erster Absatz." });
  await alice.page.click(TOGGLE);
  assert.equal(await hidden(alice), false);
  await alice.page.click(PANEL + ' [data-block="collapsible"]');
  assert.equal(await hidden(alice), true, "Menü bleibt nach dem Einfügen offen");
  assert.match(await alice.value("text"), /^Erster Absatz\.\n\n<details class="collapsible" markdown="1">\n<summary>/);
  assert.match(await alice.preview(), /<summary>Titel zum Anklicken<\/summary>/);
  const selected = await alice.page.evaluate(() => { const t = document.querySelector('#neu-dialog [name="text"]'); return t.value.slice(t.selectionStart, t.selectionEnd); });
  assert.equal(selected, "Titel zum Anklicken");
  await alice.page.evaluate(() => document.execCommand("undo"));
  assert.equal(await alice.value("text"), "Erster Absatz.");
});

test("➕ Baustein: Inhaltsverzeichnis ohne Überschrift erklärt, was fehlt; Escape schließt nur das Menü", async () => {
  const alice = await openForm();
  await alice.fill({ text: "Nur Text." });
  await alice.page.click(TOGGLE);
  await alice.page.click(PANEL + ' [data-block="contents"]');
  assert.match(await alice.page.text(PANEL + " [role=status]"), /Überschrift 2/);
  assert.equal(await alice.value("text"), "Nur Text.");
  const prevented = await alice.page.evaluate((s) => {
    const e = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    document.querySelector(s + " button").dispatchEvent(e);
    return e.defaultPrevented;
  }, PANEL);
  assert.ok(prevented, "Escape würde das ganze Formular schließen");
  assert.equal(await hidden(alice), true);
  assert.equal(await alice.page.evaluate(() => document.querySelector("#neu-dialog").open), true);
});

test("➕ Baustein: im verschlüsselten Text ohne Bausteine, die HTML brauchen", async () => {
  const alice = await openForm();
  await alice.page.evaluate(() => { document.querySelector('#neu-dialog [name="secret"]').closest("details").open = true; });
  await alice.page.waitFor(() => !!document.querySelector("#form-blocks-secret"), [], { message: "kein Baustein-Menü im verschlüsselten Text" });
  const names = await alice.page.evaluate(() => [...document.querySelectorAll("#form-blocks-secret [data-block]")].map((b) => b.getAttribute("data-block")));
  assert.deepEqual(names, ["table", "contents", "anchor", "youtube", "tip"]);
});
