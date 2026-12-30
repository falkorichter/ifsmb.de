// Tests for assets/js/youtube.js (YouTube addresses and descriptions; the requests are tested in _tests/e2e/youtube.test.js).
//   node --test _scripts/test_youtube.js
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const Y = require("../assets/js/youtube.js");

const ID = "pdzOv-UZ3dE", WATCH = "https://www.youtube.com/watch?v=" + ID;

test("Alle Arten von YouTube-Adressen werden zur selben, ohne Tracking", () => {
  for (const a of [WATCH, " " + WATCH + "&si=abc&pp=xyz ", "https://youtu.be/" + ID + "?si=abc", "youtu.be/" + ID, "https://m.youtube.com/watch?app=desktop&v=" + ID,
    "https://www.youtube.com/shorts/" + ID + "?feature=share", "https://www.youtube.com/live/" + ID, "https://www.youtube-nocookie.com/embed/" + ID, "https://music.youtube.com/watch?v=" + ID]) {
    assert.deepEqual(Y.parse(a), { id: ID, url: WATCH }, a);
  }
});

test("Die Startzeit bleibt erhalten", () => {
  assert.equal(Y.parse(WATCH + "&t=199").url, WATCH + "&t=199s");
  assert.equal(Y.parse("https://youtu.be/" + ID + "?t=1h2m3s").url, WATCH + "&t=3723s");
  assert.equal(Y.parse("https://www.youtube.com/embed/" + ID + "?start=5").url, WATCH + "&t=5s");
});

test("Was kein Video ist, wird abgelehnt", () => {
  for (const a of ["", null, "Hallo Welt", "https://www.youtube.com/@CNCKitchen", "https://www.youtube.com/watch?v=kurz", "https://www.youtube.com/playlist?list=PL123",
    "https://example.org/watch?v=" + ID, "https://youtube.com.example.org/watch?v=" + ID, "javascript:alert(1)"]) assert.equal(Y.parse(a), null, String(a));
});

test("Beschreibung: Titel und Kanal ohne Zeichen, die Markdown, Tabellen oder Liquid stören", () => {
  assert.equal(Y.description({ title: "Teil 1 | Löten [DE] {{ x }}", author: "A*B" }), "Video „Teil 1 – Löten DE x“ von AB");
  assert.equal(Y.description(null), "Vorschaubild des Videos");
  assert.equal(Y.markdown("Alt", "/a/01.jpg", WATCH), "[![Alt](/a/01.jpg)](" + WATCH + ")");
});
