// "Seite dieser Website verlinken" in the toolbar of the Markdown editor (openLinkSearch in neu.js): search with the
// selected text, insert the link, enter the page under "Verknüpft".
"use strict";
const { test, before, after, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { startEnv, SITE } = require("./lib/helpers.js");

let env;
before(async () => { env = await startEnv(); });
after(() => env.close());
beforeEach(() => env.reset());
afterEach(async (t) => { if (!t.passed) env.logs().forEach((l) => console.log(l)); await env.closePeople(); });

// two people of this instance; the first word of the name finds the page
const PEOPLE = JSON.parse(fs.readFileSync(path.join(SITE, "search/index.json"), "utf8")).personen;
const skip = PEOPLE.length > 1 ? false : "keine zwei Teamprofile";
const [ONE, TWO] = PEOPLE;
const BOX = "#internal-link", INPUT = BOX + " .form-ac-input";
const md = (url) => "({{ '" + url + "' | relative_url }})";

async function openForm() {
  const alice = await env.person(null);
  await alice.openNew("/news/", "beitrag");
  await alice.page.waitFor(() => !!document.querySelector('#neu-dialog [aria-controls="form-blocks-text"]'), [], { message: "Editor fehlt" });
  return alice;
}
async function openSearch(p, field, selected) {
  await p.page.evaluate((name, text) => {
    const ta = document.querySelector('#neu-dialog [name="' + name + '"]'), at = ta.value.indexOf(text);
    ta.focus(); ta.setSelectionRange(at, at + text.length);
    ta.closest(".form-md").querySelector('[title^="Seite dieser Website"]').click();
  }, field, selected);
  await p.page.waitFor((s) => !!document.querySelector(s + " [role=listbox]:not([hidden])"), [BOX], { message: "keine Treffer" });
}
const hits = (p) => p.page.evaluate((s) => [...document.querySelectorAll(s + " [data-wert]")].map((x) => x.getAttribute("data-wert")), BOX);
async function pick(p, url) {
  await p.page.waitFor((s, u) => !!document.querySelector(s + ' [data-wert="' + u + '"]'), [BOX, url], { message: url + " nicht gefunden" });
  await p.page.evaluate((s, u) => document.querySelector(s + ' [data-wert="' + u + '"]').dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true })), BOX, url);
  await p.page.waitFor((s) => !document.querySelector(s), [BOX], { message: "Suche bleibt offen" });
}

test("🔗 Markierter Text ist der Suchbegriff und wird zum Link, die Seite steht danach bei „Verknüpft“", { skip }, async () => {
  const alice = await openForm(), word = ONE.name.split(" ")[0];
  await alice.fill({ title: "E2E Link", text: "Gebaut mit " + word + " im Keller." });
  await openSearch(alice, "text", word);
  const field = await alice.page.evaluate((s) => { const i = document.querySelector(s); return { value: i.value, selected: i.value.slice(i.selectionStart, i.selectionEnd), focus: document.activeElement === i }; }, INPUT);
  assert.deepEqual(field, { value: word, selected: word, focus: true });
  await pick(alice, ONE.url);
  assert.equal(await alice.value("text"), "Gebaut mit [" + word + "]" + md(ONE.url) + " im Keller.");
  assert.match(await alice.preview(), new RegExp("linked:[^#]*" + ONE.url));
  assert.match(await alice.status(), /bei „Verknüpft“ eingetragen/);
});

test("🔗 Leere Suche zeigt, was schon verbunden ist; ein zweiter Link trägt nichts doppelt ein", { skip }, async () => {
  const alice = await openForm();
  await alice.fill({ title: "E2E Link 2", text: "Eins und Zwei" });
  await openSearch(alice, "text", "Eins");
  await alice.page.fill(INPUT, ONE.name);
  await pick(alice, ONE.url);
  await openSearch(alice, "text", "Zwei");
  await alice.page.fill(INPUT, "");
  await alice.page.waitFor((s, u) => { const l = [...document.querySelectorAll(s + " [data-wert]")]; return l.length && l[0].textContent.includes("🔗") && l.some((x) => x.getAttribute("data-wert") === u); }, [BOX, ONE.url]);
  assert.ok(!(await hits(alice)).includes(TWO.url), "leere Suche zeigt auch Unverbundenes");
  await pick(alice, ONE.url);
  const linked = (await alice.preview()).split("\n---")[0].split(ONE.url).length - 1;
  assert.equal(linked, 1);
  assert.equal(await alice.value("text"), "[Eins]" + md(ONE.url) + " und [Zwei]" + md(ONE.url));
});

test("🔗 Schließen ohne Auswahl ändert nichts", { skip }, async () => {
  const alice = await openForm();
  const word = ONE.name.split(" ")[0], text = word + " bleibt so.";
  await alice.fill({ text });
  await openSearch(alice, "text", word);
  await alice.page.click(BOX + " [data-schliessen]");
  await alice.page.waitFor((s) => !document.querySelector(s), [BOX]);
  assert.equal(await alice.value("text"), text);
  assert.equal(await alice.page.evaluate(() => document.querySelector("#neu-dialog").open), true);
});

test("🔗 Im verschlüsselten Text: Link ohne Liquid, nichts davon landet im öffentlichen Teil", { skip }, async () => {
  const alice = await openForm();
  await alice.fill({ title: "E2E geheim" });
  await alice.page.evaluate(() => { document.querySelector('#neu-dialog [name="secret"]').closest("details").open = true; });
  await alice.page.waitFor(() => !!document.querySelector("#form-blocks-secret"));
  await alice.fill({ secret: "Geheim: Eins" });
  await openSearch(alice, "secret", "Eins");
  await alice.page.fill(INPUT, ONE.name);
  await pick(alice, ONE.url);
  assert.equal(await alice.value("secret"), "Geheim: [Eins](" + ONE.url + ")");
  assert.ok(!(await alice.preview()).includes(ONE.url), "Adresse steht im öffentlichen Teil");
});
