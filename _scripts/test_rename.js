// Tests for assets/js/rename.js (renaming a page: addresses and references in other files). Run: node --test _scripts/test_rename.js
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const R = require("../assets/js/rename.js");

const change = { url: ["/projects/alt/", "/projects/neu/"], project: ["alt", "neu"], tag: ["alt", "neu"] };
const md = (head, body = "") => "---\n" + head + "\n---\n" + body;

test("Name und Adresse", () => {
  assert.equal(R.withSlug("_posts/2026-12-06-alt.md", "neu"), "_posts/2026-12-06-neu.md");
  assert.equal(R.withSlug("_projects/2026-12-06-alt.md", "neu"), "_projects/neu.md", "nur Beiträge haben ein Datum vorne");
  assert.equal(R.address("_projects/alt.md"), "/projects/alt/");
  assert.equal(R.address("_posts/2026-12-06-alt.md", "2026-12-07"), "/news/2026/12/07/alt/", "date im Front Matter zählt");
  assert.equal(R.address("_posts/2026-12-06-alt.md", ""), "/news/2026/12/06/alt/");
  assert.equal(R.address("_posts/2026-12-06-alt.md", "2026-12-07", "/news/2026/12/06/alt/"), "/news/2026/12/06/alt/", "bekannte Adresse gilt");
});

test("Projektname und Stichwort in allen Schreibweisen", () => {
  assert.equal(R.rewrite("_posts/a.md", md("tags: [alt, ktg]   # alt bleibt im Kommentar"), change), md("tags: [neu, ktg]   # alt bleibt im Kommentar"));
  assert.equal(R.rewrite("_projects/a.md", md("part_of: alt\nrelated: [\"alt\", alt-2]"), change), md("part_of: neu\nrelated: [\"neu\", alt-2]"));
  assert.equal(R.rewrite("_events/a.md", md("projects:\n  - x\n  - alt\ntitle: alt"), change), md("projects:\n  - x\n  - neu\ntitle: alt"));
  assert.equal(R.rewrite("_events/a.md", md("projects: [x,\n  alt]\ntitle: alt"), change), md("projects: [x,\n  neu]\ntitle: alt"));
});

test("ohne Stichwort bleiben tags, wie sie sind", () => {
  const t = md("tags: [alt]\nprojects: [alt]");
  assert.equal(R.rewrite("_posts/a.md", t, { ...change, tag: null }), md("tags: [alt]\nprojects: [neu]"));
});

test("Adressen: mit Anker und Feed, aber keine längeren, fremden oder alten", () => {
  const t = md("linked: [/projects/alt/, /projects/alt-2/]\nold_urls: [/projects/alt/]",
    "[a](/projects/alt/#x) [b](/projects/alt.ics) [c](https://example.org/projects/alt/) ![d](/assets/images/projects/alt/01.jpg)\nprojects: [alt]\n");
  assert.equal(R.rewrite("_posts/a.md", t, change), md("linked: [/projects/neu/, /projects/alt-2/]\nold_urls: [/projects/alt/]",
    "[a](/projects/neu/#x) [b](/projects/neu.ics) [c](https://example.org/projects/alt/) ![d](/assets/images/projects/alt/01.jpg)\nprojects: [alt]\n"));
});

test("Todo-Dateien und Anzeigenamen", () => {
  assert.equal(R.rewrite("todos/todo-x.md", "### A\n\n```yaml\nprojekte: [alt]\n```\n", change), "### A\n\n```yaml\nprojekte: [neu]\n```\n");
  assert.equal(R.rewrite("_data/tags.yml", "alt: Altes\nx: alt\n", change), "neu: Altes\nx: alt\n");
  assert.equal(R.rewrite("_data/tags.yml", "alt: Altes\nneu: Neues\n", change), "alt: Altes\nneu: Neues\n", "vorhandener Name bleibt");
});

test("old_urls bei mehreren Umbenennungen", () => {
  const p = "_projects/x.md", n = "_posts/2026-01-01-x.md";
  assert.deepEqual(R.oldUrls([], p, "/projects/a/", "/projects/b/"), ["/projects/a/"]);
  assert.deepEqual(R.oldUrls(["/projects/a/"], p, "/projects/b/", "/projects/c/"), ["/projects/a/", "/projects/b/"]);
  assert.deepEqual(R.oldUrls(["/projects/a/"], p, null, "/projects/c/"), ["/projects/a/"], "Zwischenname war nie veröffentlicht");
  assert.deepEqual(R.oldUrls(["/projects/a/"], p, "/projects/b/", "/projects/a/"), ["/projects/b/"], "zurück zum ersten Namen");
  assert.deepEqual(R.oldUrls(["/news/a/"], n, "/news/b/", "/news/a/"), ["/news/a/", "/news/b/"], "Beitrag: erste Adresse bleibt vorn (Feed-ID)");
  assert.deepEqual(R.oldUrls(["/news/a/"], n, null, "/news/a/"), []);
});

test("Kandidaten auch unter früheren Namen", () => {
  const index = { projects: { a: ["1"], b: ["2"] }, tags: { a: ["3"], b: ["1"] }, urls: { "/projects/a/": ["4"] } };
  const c = { url: ["/projects/b/", "/projects/c/"], project: ["b", "c"], tag: ["b", "c"] };
  assert.deepEqual(R.candidates(index, c, ["/projects/a/"]).sort(), ["1", "2", "3", "4"]);
  assert.deepEqual(R.candidates(index, { ...c, tag: null, project: null }, ["/projects/a/"]), ["4"]);
});

test("Kandidaten aus dem Verzeichnis, jede Datei einmal", () => {
  const index = { projects: { alt: ["a", "b"] }, tags: { alt: ["b", "c"] }, urls: { "/projects/alt/": ["d"] } };
  assert.deepEqual(R.candidates(index, change), ["a", "b", "c", "d"]);
  assert.deepEqual(R.candidates(index, { url: change.url }), ["d"]);
  assert.deepEqual(R.candidates({ projects: {} }, { url: ["/projects/constructor/", "x"], project: ["constructor", "x"] }), []);
});
