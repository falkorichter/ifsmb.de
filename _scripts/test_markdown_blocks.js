// Tests for the blocks of "➕ Baustein" (assets/js/markdown-blocks.js): text and selection after inserting.
//   node --test _scripts/test_markdown_blocks.js
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const MB = require("../assets/js/markdown-blocks.js");

const put = (name, value, from = 0, to = from) => {
  const r = MB.blocks.find((b) => b.name === name).apply(value, from, to);
  return r && { value: r.value, selected: r.value.slice(r.from, r.to) };
};

test("Aufklappbarer Block: Markierung kommt hinein, der Titel ist markiert", () => {
  const v = "Vorher.\n\nInhalt hier.\n\nNachher.", i = v.indexOf("Inhalt");
  const r = put("collapsible", v, i, i + "Inhalt hier.".length);
  assert.equal(r.value, 'Vorher.\n\n<details class="collapsible" markdown="1">\n<summary>Titel zum Anklicken</summary>\n\nInhalt hier.\n\n</details>\n\nNachher.');
  assert.equal(r.selected, "Titel zum Anklicken");
  assert.match(put("collapsible_open", "").value, /^<details class="collapsible" open markdown="1">/);
});

test("Ohne Markierung landet ein Block unter dem Absatz, nicht mittendrin", () => {
  const r = put("table", "Zeile eins\nZeile zwei\n\nEnde", 3);
  assert.ok(r.value.startsWith("Zeile eins\nZeile zwei\n\n| Spalte 1 |"));
  assert.ok(r.value.endsWith("|\n\nEnde"));
  assert.equal(r.selected, "Spalte 1");
});

test("Sprungmarke: Überschrift am Cursor, vorhandene Namen bleiben, doppelte bekommen eine Nummer", () => {
  const v = "## Für Größe & Co\n\nText";
  assert.deepEqual(put("anchor", v, v.length), { value: "## Für Größe & Co {#fuer-groesse-co}\n\nText", selected: "fuer-groesse-co" });
  assert.deepEqual(put("anchor", "## A\n{: #vp}\n", 2), { value: "## A\n{: #vp}\n", selected: "vp" });
  assert.equal(put("anchor", "## A {#a}\n\n## A", 12).selected, "a-2");
  assert.equal(put("anchor", "Text ohne Überschrift", 0).selected, "Überschrift");
  assert.equal(MB.slug("90 Tage"), "abschnitt-90-tage");
});

test("Inhaltsverzeichnis: ergänzt Sprungmarken, zweiter Klick ändert nichts, Code zählt nicht", () => {
  const v = "Intro\n\n## Eins\n\n```\n## kein Titel\n```\n\n## Zwei\n{: #zwei-x}\n\n### Klein";
  const r = put("contents", v);
  assert.equal(r.selected, "**Inhalt:** [Eins](#eins) · [Zwei](#zwei-x)");
  assert.ok(r.value.includes("## Eins {#eins}\n") && r.value.includes("## Zwei\n{: #zwei-x}") && r.value.includes("\n## kein Titel\n"));
  assert.equal(put("contents", r.value).value, r.value);
  assert.equal(put("contents", "nur Text"), null);
});

test("Inhaltsverzeichnis aktualisieren: eigene Beschriftungen bleiben, neue Überschriften kommen dazu", () => {
  const v = "**Contents:** [🗓️ Erster](#a) · [Tief](#t) · [Extern](#sonst)\n\n## A {#a}\n\n### T {#t}\n\n## Neu";
  assert.equal(put("contents", v).selected, "**Contents:** [🗓️ Erster](#a) · [Tief](#t) · [Neu](#neu) · [Extern](#sonst)");
});

test("Tipp und „Noch offen“", () => {
  assert.equal(put("tip", "Text", 4).value, "Text\n\n**💡 Tipp:** Was man sich merken sollte.\n");
  assert.deepEqual(put("todo", "Am Montag da", 3, 9), { value: 'Am <span class="todo">Montag</span> da', selected: "Montag" });
});

test("Link auf eine Seite der Website: Markierung wird zum Text, Leerzeichen bleiben draußen, sonst der Name", () => {
  const link = (v, from, to, name = "Falko Richter") => MB.link(v, from, to, "/team/falko-richter/", name).value;
  assert.equal(link("Mit Falko gebaut", 4, 10), "Mit [Falko](/team/falko-richter/) gebaut");
  assert.equal(link("Mit ", 4, 4), "Mit [Falko Richter](/team/falko-richter/)");
  assert.equal(link("", 0, 0, "Teil 1 | [DE]"), "[Teil 1 – DE](/team/falko-richter/)");
});

test("Link auf eine Seite der Website: ein vorhandener Link wird ersetzt, nicht verschachtelt; Bilder bleiben", () => {
  const v = "Von [35services e. V.]({{ '/partners/35services/' | relative_url }}) hier", i = v.indexOf("35services");
  const want = "Von [35services e. V.](/x/) hier";
  assert.equal(MB.linkRange(v, i, i + 5).label, "35services e. V.");
  assert.equal(MB.link(v, i, i + 5, "/x/", "X").value, want);
  assert.equal(MB.link(v, i + 3, i + 3, "/x/", "X").value, want);
  assert.equal(MB.link("[a](/a/) b", 9, 10, "/b/", "B").value, "[a](/a/) [b](/b/)");
  assert.equal(MB.linkRange("![Bild](/a.jpg)", 3, 5).label, "il");
});
