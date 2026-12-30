// "➕ Baustein" → YouTube (assets/js/youtube.js, direct.addVideo in neu.js): preview image and title come from YouTube –
// here from a fake fetch in the page, the tests never talk to YouTube.
"use strict";
const { test, before, after, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const { startEnv, jpegSize } = require("./lib/helpers.js");

let env;
before(async () => { env = await startEnv(); });
after(() => env.close());
beforeEach(() => env.reset());
afterEach(async (t) => { if (!t.passed) env.logs().forEach((l) => console.log(l)); await env.closePeople(); });

const PANEL = "#form-blocks-text", ID = "pdzOv-UZ3dE", WATCH = "https://www.youtube.com/watch?v=" + ID;

// mode "ok": only hqdefault (480 × 360 with black bars) exists; "missing": no such video; "offline": requests fail
async function openForm(token, mode) {
  const alice = await env.person(token);
  await alice.openNew("/news/", "beitrag");
  await alice.page.waitFor((s) => !!document.querySelector(s), [PANEL], { message: "„➕ Baustein“ fehlt" });
  await alice.page.evaluate((how) => {
    const real = window.fetch;
    window.youtubeRequests = [];
    window.fetch = async (url, opts) => {
      if (!/youtube|ytimg/.test(new URL(url, location.href).hostname)) return real.call(window, url, opts);
      window.youtubeRequests.push(String(url));
      if (how === "offline") throw new TypeError("Failed to fetch");
      if (how === "missing") return new Response("", { status: 404 });
      if (/oembed/.test(url)) return new Response(JSON.stringify({ title: "Drucken | Teil 1", author_name: "Testkanal" }));
      if (!/hqdefault/.test(url)) return new Response("", { status: 404 });
      const c = document.createElement("canvas"); c.width = 480; c.height = 360;
      const x = c.getContext("2d"); x.fillRect(0, 0, 480, 360); x.fillStyle = "#c84"; x.fillRect(0, 45, 480, 270);
      return new Response(await new Promise((ok) => c.toBlob(ok, "image/jpeg")));
    };
  }, mode || "ok");
  return alice;
}
async function insertVideo(p, address) {
  await p.page.click('#neu-dialog [aria-controls="form-blocks-text"]');
  await p.page.click(PANEL + ' [data-block="youtube"]');
  await p.page.fill(PANEL + " .form-block-video input", address);
  await p.page.click(PANEL + " .form-block-video button");
}
const message = (p, re) => p.page.waitFor((s, r) => new RegExp(r).test(document.querySelector(s).textContent), [PANEL + " [role=status]", re.source], { message: "Hinweis fehlt: " + re });

test("▶ YouTube: Vorschaubild und Titel kommen in den Text, das Bild geht mit dem Pull Request hoch", async () => {
  const alice = await openForm("token-alice");
  await alice.fill({ title: "E2E YouTube", text: "Erster Absatz." });
  await insertVideo(alice, "https://youtu.be/" + ID + "?si=tracking&t=90");
  await alice.page.waitFor((s) => document.querySelector(s).hidden, [PANEL], { message: "Menü bleibt offen" });
  const m = (await alice.value("text")).match(/^Erster Absatz\.\n\n\[!\[Video „Drucken – Teil 1“ von Testkanal\]\(\/(assets\/images\/news\/[^)]+\/01)\.jpg\)\]\((.+)\)\n$/);
  assert.ok(m, await alice.value("text"));
  assert.equal(m[2], WATCH + "&t=90s");

  await alice.submit();
  await alice.waitStatus(/Pull Request #1.*angelegt/, { timeout: 20000 });
  const pr = env.control.state().pulls[0], names = pr.files.map((f) => f.filename);
  assert.ok(names.includes(m[1] + ".jpg") && names.includes(m[1] + "-600w.jpg"), names.join(", "));
  const size = jpegSize(Buffer.from(env.control.readFile({ ref: pr.head.ref, path: m[1] + ".jpg" }).base64, "base64"));
  assert.deepEqual([size.width, size.height], [480, 270], "schwarze Balken nicht abgeschnitten");
});

test("▶ YouTube: Foto entfernen nimmt die ganze Zeile aus dem Text", async () => {
  const alice = await openForm("token-alice");
  await alice.fill({ title: "E2E YouTube weg", text: "Erster Absatz." });
  await insertVideo(alice, WATCH);
  await alice.page.waitForSelector("#neu-dialog [data-photo-remove]");
  await alice.page.click("#neu-dialog [data-photo-remove]");
  assert.equal((await alice.value("text")).trim(), "Erster Absatz.");
});

test("▶ YouTube: falsche Adresse, unbekanntes Video und keine Verbindung werden erklärt, der Text bleibt", async () => {
  const alice = await openForm("token-alice", "missing");
  await alice.fill({ text: "Bleibt." });
  await insertVideo(alice, "https://example.org/video");
  await message(alice, /keine Adresse eines YouTube-Videos/);
  assert.deepEqual(await alice.page.evaluate(() => window.youtubeRequests), []);
  await alice.page.fill(PANEL + " .form-block-video input", WATCH);
  await alice.page.click(PANEL + " .form-block-video button");
  await message(alice, /kennt dieses Video nicht/);
  const bob = await openForm("token-bob", "offline");
  await insertVideo(bob, WATCH);
  await message(bob, /nicht erreichbar/);
  assert.equal(await alice.value("text"), "Bleibt.");
});

test("▶ YouTube: ohne GitHub-Verbindung zuerst verbinden, keine Anfrage an YouTube", async () => {
  const alice = await openForm(null);
  await insertVideo(alice, WATCH);
  await message(alice, /zuerst mit GitHub verbinden/);
  assert.deepEqual(await alice.page.evaluate(() => window.youtubeRequests), []);
});
