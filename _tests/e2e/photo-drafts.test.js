// Photos in the draft (assets/js/photo-drafts.js, #129): prepared photos survive a reload until they are sent –
// never on pages with encrypted text.
"use strict";
const { test, before, after, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const { startEnv } = require("./lib/helpers.js");

let env;
before(async () => { env = await startEnv(); });
after(() => env.close());
beforeEach(() => env.reset());
afterEach(async (t) => { if (!t.passed) env.logs().forEach((l) => console.log(l)); await env.closePeople(); });

const DIR = "assets/images/news/e2e-entwurf/";
const storedPhotos = (p) => p.page.evaluate(() => new Promise((ok, fail) => {
  const r = indexedDB.open("form-drafts", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("photos");
  r.onerror = () => fail(r.error);
  r.onsuccess = () => {
    const q = r.result.transaction("photos").objectStore("photos").getAll();
    q.onsuccess = () => { r.result.close(); ok(q.result.flatMap((x) => x.photos.map((f) => f.name + (f.social ? "+social" : "")))); };
    q.onerror = () => fail(q.error);
  };
}));
async function waitStored(p, expected) {
  let last;
  for (let i = 0; i < 100; i++) {
    last = await storedPhotos(p);
    if (JSON.stringify(last) === JSON.stringify(expected)) return;
    await new Promise((r) => setTimeout(r, 50));
  }
  assert.deepEqual(last, expected);
}
// would the browser ask before a reload?
const asksBeforeReload = (p) => p.page.evaluate(() => { const e = new Event("beforeunload", { cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented; });
const names = () => env.control.state().pulls[0].files.map((f) => f.filename).filter((f) => f.startsWith("assets/")).map((f) => f.replace(DIR, "")).sort();
const postText = () => { const pr = env.control.state().pulls[0]; return env.control.readFile({ ref: pr.head.ref, path: pr.files.find((f) => f.filename.startsWith("_posts/")).filename }).text; };

// a new post with one photo in the gallery and as social media preview
async function draftWithPhoto(p) {
  await p.openNew("/news/", "beitrag");
  await p.fill({ title: "E2E Entwurf", text: "Mit Foto.\n" });
  await p.addPhotos([env.makePng("entwurf.png", { width: 1800, height: 1200 })], ["Testfoto im Entwurf"]);
  await p.page.waitForSelector('#neu-dialog [data-photo="0"]');
  await p.toggleUse(0, "gallery");
  await p.toggleUse(0, "social");
  await p.acceptPhoto(null);
  await waitStored(p, ["01.jpg+social"]);
}
async function reload(p) {
  await p.openNew("/news/", "beitrag");
  await p.waitStatus(/Entwurf wiederhergestellt, mit 1 Foto/);
}

test("Seite neu geladen: Foto, Alt-Text und Social-Media-Ausschnitt sind wieder da, nach dem Senden ist der Speicher leer", async () => {
  const alice = await env.person("token-alice");
  await draftWithPhoto(alice);
  await alice.page.waitFor(() => { const e = new Event("beforeunload", { cancelable: true }); window.dispatchEvent(e); return !e.defaultPrevented; }, [], { message: "fragt nach, obwohl alles gespeichert ist" });
  await reload(alice);
  await alice.page.waitForSelector('#neu-dialog [data-photo="0"] [data-toggle="gallery"][aria-pressed="true"]');
  await alice.page.waitForSelector('#neu-dialog [data-photo="0"] [data-toggle="social"][aria-pressed="true"]');
  assert.match(await alice.page.text('#neu-dialog [data-photo="0"]'), /Testfoto im Entwurf/);
  await alice.submit();
  await alice.waitStatus(/Pull Request #1.*angelegt/, { timeout: 20000 });
  assert.deepEqual(names(), ["01-600w.jpg", "01-social.jpg", "01.jpg"]);
  await waitStored(alice, []);
});

test("Nummer inzwischen vergeben: das wiederhergestellte Foto bekommt eine freie, auch in Text und Vorschaubild", async () => {
  const alice = await env.person("token-alice");
  await draftWithPhoto(alice);
  await reload(alice);
  env.control.seed({ files: { [DIR + "01.jpg"]: "schon da" } });
  await alice.submit();
  await alice.waitStatus(/Pull Request #1.*angelegt/, { timeout: 20000 });
  assert.deepEqual(names(), ["02-600w.jpg", "02-social.jpg", "02.jpg"]);
  assert.match(postText(), /e2e-entwurf\/02\.jpg\)/);
  assert.match(postText(), /social_media_preview_image: .*02-social\.jpg/);
  assert.doesNotMatch(postText(), /01(-social)?\.jpg/);
});

test("„Neu anfangen“ löscht auch die gespeicherten Fotos", async () => {
  const alice = await env.person("token-alice");
  await draftWithPhoto(alice);
  await alice.page.evaluate(() => [...document.querySelectorAll("#neu-dialog button")].find((b) => /Neu anfangen/.test(b.textContent)).click());
  await waitStored(alice, []);
  await alice.openNew("/news/", "beitrag");
  await alice.page.waitFor(() => !!window.PhotoDrafts);
  assert.equal(await alice.page.evaluate(() => document.querySelectorAll("#neu-dialog [data-photo]").length), 0);
});

test("verschlüsselter Text dazu: Fotos werden nicht (mehr) gespeichert, der Browser fragt vor dem Neuladen", async () => {
  const alice = await env.person("token-alice");
  await draftWithPhoto(alice);
  await alice.page.evaluate(() => { document.querySelector('#neu-dialog [data-part="secret"]').open = true; });
  await alice.fill({ secret: "Nur für Eingeweihte.\n" });
  await waitStored(alice, []);
  assert.equal(await asksBeforeReload(alice), true);
});
