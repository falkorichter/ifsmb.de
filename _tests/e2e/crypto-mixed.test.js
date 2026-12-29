// Mixed page: public text around the encrypted block. The page shows the public text and unlocks only the block; the
// ➕/✏️ form has one editor for each (🌍 public, 🔒 encrypted), photos and files go into one of them.
"use strict";
const { test, before, after, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { startEnv, findEditPage, findBuiltPage, pageWithNewButton, ROOT } = require("./lib/helpers.js");
const CP = require("../../assets/js/crypto-page.js");
const PASSWORD = "pidgeonhole";
const PLAIN_PROJECT = findEditPage("projekt", (p) => !/^encrypted: true$/m.test(fs.readFileSync(path.join(ROOT, p.path), "utf8")));
const NO_PROJECT = !PLAIN_PROJECT && "kein unverschlüsseltes Projekt mit ✏️";
const NEW_PROJECT = pageWithNewButton("projekt", "/projects/");
const MIXED_PAGE = findBuiltPage(/class="prose encrypted-public"/);

let env;
before(async () => { env = await startEnv(); });
after(() => env.close());
beforeEach(() => env.reset());
afterEach(async (t) => { if (!t.passed) env.logs().forEach((l) => console.log(l)); await env.closePeople(); });

// run fn with an existing project turned into a mixed page (on the fake main and under /source/)
// opts: { body(block): the whole body, plain: secret text, files, encrypted: false for a public page }
async function withMixedPage(fn, opts = {}) {
  const page = PLAIN_PROJECT, original = fs.readFileSync(path.join(ROOT, page.path), "utf8");
  const fm = original.match(/^---\n([\s\S]*?)\n---\n/)[1].split("\n").filter((l) => !/^(encrypted|search|no_access_link):/.test(l)).join("\n");
  const block = CP.formatEncryptedBody((await CP.encryptPage("Geheimer Text.\n", PASSWORD, opts.attachments || [])).payload);
  const body = opts.body ? opts.body(block) : "\nÖffentlich davor.\n\n" + block + "\n\nÖffentlich danach.\n";
  const source = "---\n" + fm + (opts.encrypted === false ? "" : "\nencrypted: true") + (opts.noLink ? "\nno_access_link: true" : "") + "\n---\n" + body;
  env.control.seed({ files: Object.assign({ [page.path]: source }, opts.files) });
  const sitePath = path.join(ROOT, "_site/source", page.path), saved = fs.readFileSync(sitePath, "utf8");
  fs.writeFileSync(sitePath, source);
  try { await fn({ page, block, body, source }); } finally { fs.writeFileSync(sitePath, saved); }
}
const savedFile = (page) => env.control.readFile({ ref: env.control.state().pulls[0].head.ref, path: page.path }).text;

test("👀 gemischte Seite: öffentlicher Text sichtbar, verschlüsselter Block gesperrt", { skip: !MIXED_PAGE && "keine gemischte Seite" }, async () => {
  const p = await env.person(null);
  await p.open(MIXED_PAGE);
  const s = await p.page.evaluate(() => ({
    text: [...document.querySelectorAll(".encrypted-public")].filter((e) => e.offsetParent).map((e) => e.textContent.trim()).join(""),
    json: !!document.querySelector(".encrypted-public .encrypted-data"),
    data: document.querySelectorAll(".encrypted-container .encrypted-data").length
  }));
  assert.ok(s.text.length > 0, "öffentlicher Text unsichtbar");
  assert.ok(!s.json, "verschlüsselter Block im öffentlichen Teil");
  assert.equal(s.data, 1);
});

const bodyOf = (md) => md.split(/\n---\n/).slice(1).join("\n---\n");
const secretOf = (md) => CP.decryptMarkdown(CP.parseEncryptedBody(bodyOf(md).match(/<script[^]*?<\/script>/)[0]), PASSWORD);
const parts = (p) => p.page.evaluate(() => Object.fromEntries([...document.querySelectorAll("#neu-dialog [data-part]")].map((e) => [e.dataset.part, e.open])));
const drafts = (p) => p.page.evaluate(() => JSON.stringify(Object.assign({}, localStorage)));
async function unlock(p) {
  await p.page.fill("#neu-dialog [data-crypto-unlock-pw]", PASSWORD);
  await p.page.click("#neu-dialog [data-crypto-unlock-btn]");
  await p.page.waitForSelector('#neu-dialog [name="secret"]');
}
async function send(p) {
  await p.page.waitFor(() => !document.querySelector("#neu-dialog [data-submit]").disabled);
  await p.submit();
  await p.waitStatus(/Pull Request #1.*angelegt/, { timeout: 30000 });
  return env.control.state().pulls[0];
}

test("✏️ gemischte Seite ohne Passwort: öffentlicher Text änderbar, verschlüsselter Block bleibt Byte für Byte", { skip: NO_PROJECT }, () => withMixedPage(async ({ page, block }) => {
  const alice = await env.person("token-alice");
  await alice.openEdit(page.url);
  assert.deepEqual(await parts(alice), { text: true, secret: true });
  assert.equal(await alice.value("text"), "Öffentlich davor.\n\nÖffentlich danach.", "ein öffentlicher Editor mit allem");
  assert.equal(await alice.value("secret"), null, "gesperrt: kein Editor");
  await alice.fill({ text: "Öffentlich davor, neu.\n\nÖffentlich danach." });
  await send(alice);
  assert.equal(bodyOf(savedFile(page)), "\nÖffentlich davor, neu.\n\nÖffentlich danach.\n\n" + block + "\n");
  assert.match(savedFile(page), /^no_access_link: true$/m, "gesperrt nicht zu sehen, bleibt aber gesetzt");
}, { noLink: true }));

test("✏️ gemischte Seite entsperrt: nur der geheime Text ändert sich, nichts davon im Klartext in Datei oder Entwurf", { skip: NO_PROJECT }, () => withMixedPage(async ({ page }) => {
  const alice = await env.person("token-alice");
  await alice.openEdit(page.url);
  await unlock(alice);
  assert.equal(await alice.value("secret"), "Geheimer Text.");
  await alice.fill({ secret: "Geheimer Text, Zusatz Rhabarber." });
  assert.doesNotMatch(await drafts(alice), /Rhabarber/);
  await send(alice);
  const md = savedFile(page);
  assert.doesNotMatch(md, /Rhabarber/);
  assert.match(bodyOf(md), /^\nÖffentlich davor\.\n\n<script[^]*<\/script>\n\nÖffentlich danach\.\n$/);
  assert.match(await secretOf(md), /Rhabarber/);
}));

test("✏️ ganz verschlüsselte Seite: öffentlicher Editor zu, verschlüsselter offen; Teil löschen entfernt Block und encrypted", { skip: NO_PROJECT }, () => withMixedPage(async ({ page }) => {
  const alice = await env.person("token-alice");
  await alice.openEdit(page.url);
  assert.deepEqual(await parts(alice), { text: false, secret: true });
  await unlock(alice);
  await alice.fill({ text: "Jetzt öffentlich." });
  await alice.page.click("#neu-dialog [data-part-remove]");
  await alice.page.click("#neu-dialog [data-part-delete]");
  assert.ok(await alice.page.evaluate(() => !document.querySelector("#neu-dialog [data-part-removed]").hidden), "Hinweis fehlt");
  await send(alice);
  const md = savedFile(page);
  assert.equal(bodyOf(md).trim(), "Jetzt öffentlich.");
  assert.doesNotMatch(md, /^encrypted: true$/m);
}, { body: (block) => "\n" + block + "\n" }));

test("🔒 öffentlichen Text verschieben: Hinweis auf die Git-Historie, Foto wird zur .blob-Datei, .jpg gelöscht", { skip: NO_PROJECT }, async () => {
  const dir = "assets/images/projekte/" + PLAIN_PROJECT.path.replace(/^_projects\/|\.md$/g, "") + "/";
  const jpg = { base64: Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 0xff, 0xd9]).toString("base64") };
  await withMixedPage(async ({ page }) => {
    const alice = await env.person("token-alice");
    await alice.openEdit(page.url);
    assert.deepEqual(await parts(alice), { text: true, secret: false }, "verschlüsselter Editor anfangs zu");
    await alice.page.click("#neu-dialog [data-part-move]");
    assert.ok(await alice.page.evaluate(() => !document.querySelector("#neu-dialog [data-crypto-history-note]").hidden), "Hinweis fehlt");
    await alice.submit();
    await alice.waitStatus(/Passwort/);
    await alice.page.fill("#neu-dialog [data-crypto-pw]", PASSWORD);
    const pr = await send(alice), md = savedFile(page);
    assert.doesNotMatch(md, /Bisher offen/);
    assert.match(await secretOf(md), /Bisher offen/);
    const got = pr.files.filter((f) => /9[78]/.test(f.filename)).map((f) => [f.filename, f.status]).sort();
    assert.deepEqual(got, [[dir + "97-600w.jpg", "removed"], [dir + "97.jpg", "removed"], [dir + "97.jpg.blob", "added"]]);
  }, { encrypted: false, body: () => "\nBisher offen.\n\n![Foto](/" + dir + "97.jpg)\n{: .gallery}\n", files: { [dir + "97.jpg"]: jpg, [dir + "97-600w.jpg"]: jpg } });
});

test("➕ Fotos und Dateien: öffentlich oder verschlüsselt wählbar, G-Code nur als .blob, Zugangslink abschaltbar", { skip: !NEW_PROJECT && "keine Seite mit ➕ Projekt" }, async () => {
  const alice = await env.person("token-alice");
  await alice.openNew(NEW_PROJECT.url, "projekt");
  assert.deepEqual(await parts(alice), { text: true, secret: false });
  await alice.fill({ title: "E2E Gemischt", text: "Für alle.\n", secret: "Nur Eingeweihte.\n", no_access_link: true });
  await alice.page.fill("#neu-dialog [data-crypto-pw]", PASSWORD);
  // one after the other: with two at once the editor reopens before the helper sees it closed
  await alice.addPhotos([env.makePng("a.png")], ["Offenes Foto"]);
  await alice.page.waitForSelector('#neu-dialog [data-photo="0"]');
  await alice.addPhotos([env.makePng("b.png")], ["Geheimes Foto"]);
  await alice.page.waitForSelector('#neu-dialog [data-photo="1"]');
  await alice.toggleUse(0, "gallery");
  await alice.toggleUse(1, "gallery");
  await alice.toggleUse(1, "secret"); // moves: never in both
  assert.doesNotMatch(await alice.value("text"), /Geheimes Foto/);
  assert.match(await alice.value("secret"), /Geheimes Foto/);
  assert.equal(await alice.page.evaluate(() => document.querySelectorAll('#neu-dialog [data-slot="gallery"], #neu-dialog [data-slot="secret"], #neu-dialog [draggable]').length), 0, "keine Galerie-Kästen, nichts zum Ziehen");
  assert.ok(await alice.page.evaluate(() => !!document.querySelector('#neu-dialog [data-slot="social"]')), "Kasten der Social-Media-Vorschau bleibt");
  // the file first lands in the public text (the cursor was never in the encrypted one), then 🔒
  const gcode = path.join(env.tmp, "teil.gcode");
  fs.writeFileSync(gcode, "G28 ; home\nG1 X10\n");
  await alice.page.evaluate(() => document.querySelector('#neu-dialog [name="text"]').dispatchEvent(new Event("click", { bubbles: true })));
  alice.page.queueFiles([gcode]);
  await alice.page.click("#neu-dialog [data-files]");
  await alice.page.waitForSelector("#neu-dialog [data-file-move=secret]");
  assert.match(await alice.value("text"), /teil\.gcode/);
  await alice.page.click("#neu-dialog [data-file-move=secret]");
  assert.doesNotMatch(await alice.value("text"), /teil\.gcode/);
  assert.match(await alice.value("secret"), /[^!]\[teil\]\([^)]*teil\.gcode\)/);
  assert.doesNotMatch(await drafts(alice), /Eingeweihte|Geheimes Foto/);
  await alice.page.waitFor(() => /"files": /.test(document.querySelector("#neu-dialog .neu-vorschau").textContent));
  const pr = await send(alice), names = pr.files.map((f) => f.filename.split("/").pop()).sort();
  const md = env.control.readFile({ ref: pr.head.ref, path: pr.files.find((f) => /^_projects\//.test(f.filename)).filename }).text;
  assert.deepEqual(names.filter((n) => !/\.md$/.test(n)), ["01-600w.jpg", "01.jpg", "02.jpg.blob", names.find((n) => /^[0-9a-f]{16}\.blob$/.test(n))].sort());
  assert.doesNotMatch(md, /teil\.gcode/);
  assert.match(md, /^no_access_link: true$/m);
  assert.match(md, /^encrypted: true$/m);
  assert.match(bodyOf(md), /^\n*Für alle\.[^]*Offenes Foto[^]*<script/);
  assert.doesNotMatch(md, /Eingeweihte|Geheimes Foto/);
  assert.match(await secretOf(md), /Eingeweihte[^]*Geheimes Foto[^]*teil\.gcode/);
});

test("➕ 🔒 bei Fotos und Dateien erst, wenn es verschlüsselten Text gibt", { skip: !NEW_PROJECT && "keine Seite mit ➕ Projekt" }, async () => {
  const alice = await env.person("token-alice");
  const offered = () => alice.page.evaluate(() => [...document.querySelectorAll('#neu-dialog [data-toggle="gallery"], #neu-dialog [data-toggle="secret"], #neu-dialog [data-file-move]')].map((e) => e.dataset.toggle || e.dataset.fileMove));
  await alice.openNew(NEW_PROJECT.url, "projekt");
  await alice.fill({ title: "E2E Nur öffentlich", text: "Für alle.\n" });
  await alice.addPhotos([env.makePng("a.png")], ["Offenes Foto"]);
  await alice.page.waitForSelector('#neu-dialog [data-photo="0"]');
  const stl = path.join(env.tmp, "teil.stl");
  fs.writeFileSync(stl, "solid x\nendsolid x\n");
  alice.page.queueFiles([stl]);
  await alice.page.click("#neu-dialog [data-files]");
  await alice.page.waitForSelector("#neu-dialog [data-file-remove]");
  assert.deepEqual(await offered(), ["gallery"], "kein verschlüsselter Text: nur öffentlich");
  await alice.fill({ secret: "Geheim." });
  assert.deepEqual((await offered()).sort(), ["gallery", "secret", "secret", "text"]);
  await alice.fill({ secret: "" });
  assert.deepEqual(await offered(), ["gallery"], "verschlüsselter Text wieder leer");
  await alice.toggleUse(0, "gallery");
  assert.match(await alice.value("text"), /Offenes Foto/);
});

test("📎 gesperrte Seite: öffentliche Dateien ohne Passwort gelistet, gelöscht wird erst entsperrt", { skip: NO_PROJECT }, () => {
  const dir = "assets/images/projekte/" + PLAIN_PROJECT.path.replace(/^_projects\/|\.md$/g, "") + "/";
  const jpg = { base64: Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 0xff, 0xd9]).toString("base64") };
  return withMixedPage(async ({ page, block }) => {
    const alice = await env.person("token-alice");
    await alice.openEdit(page.url);
    assert.match(await fileRow(alice, "97.jpg"), /schon auf der Seite/, "ohne Passwort gelistet");
    await fileButton(alice, "97.jpg");
    assert.doesNotMatch(await alice.value("text"), /97\.jpg/);
    assert.match(await fileRow(alice, "97.jpg"), /Datei bleibt.*entsperren/);
    await fileButton(alice, "97.jpg"); // ↩︎
    assert.match(await alice.value("text"), /97\.jpg/);
    await fileButton(alice, "97.jpg");
    const pr = await send(alice);
    assert.ok(savedFile(page).includes(block), "verschlüsselter Block verändert");
    assert.deepEqual(pr.files.filter((f) => f.status === "removed"), [], "gesperrt darf nichts gelöscht werden");
    // unlocked, the form knows that nothing needs it any more
    env.reset();
    env.control.seed({ files: { [page.path]: fs.readFileSync(path.join(ROOT, "_site/source", page.path), "utf8"), [dir + "97.jpg"]: jpg } });
    const bob = await env.person("token-alice");
    await bob.openEdit(page.url);
    await unlock(bob);
    await fileButton(bob, "97.jpg");
    assert.match(await fileRow(bob, "97.jpg"), /wird mit dem Pull Request gelöscht/);
    assert.deepEqual((await send(bob)).files.filter((f) => f.status === "removed").map((f) => f.filename), [dir + "97.jpg"]);
  }, { body: (block) => "\nÖffentlich.\n\n![Offen](/" + dir + "97.jpg)\n{: .gallery}\n\n" + block + "\n", files: { [dir + "97.jpg"]: jpg } });
});

test("⚠️ ✏️ mehrere verschlüsselte Blöcke: Warnung statt Editoren, neuer Titel lässt den Text Byte für Byte stehen", { skip: NO_PROJECT }, () => withMixedPage(async ({ page, body }) => {
  const alice = await env.person("token-alice");
  await alice.openEdit(page.url);
  await alice.page.waitForSelector("#neu-dialog [data-crypto-mixed]");
  assert.deepEqual(await parts(alice), {});
  assert.equal(await alice.value("text"), null);
  await alice.fill({ title: "Neuer Titel" });
  await send(alice);
  const md = savedFile(page);
  assert.match(md, /^title: .*Neuer Titel/m);
  assert.ok(md.endsWith("\n---\n" + body), "Text wurde verändert");
}, { body: (block) => "\nDavor.\n\n" + block + "\n\n" + block + "\n" }));

test("💾 Entwurf einer neuen gemischten Seite: nach dem Neuladen öffentlicher Text da, geheimer erst mit Passwort", { skip: !NEW_PROJECT && "keine Seite mit ➕ Projekt" }, async () => {
  const alice = await env.person("token-alice");
  await alice.openNew(NEW_PROJECT.url, "projekt");
  await alice.fill({ title: "E2E Entwurf", text: "Für alle.", secret: "Nur Eingeweihte." });
  await alice.page.fill("#neu-dialog [data-crypto-pw]", PASSWORD);
  await alice.page.waitFor(() => Object.values(localStorage).some((v) => /encrypted-data/.test(v)), [], { timeout: 20000, message: "Entwurf ohne verschlüsselten Block" });
  assert.doesNotMatch(await drafts(alice), /Eingeweihte/);
  await alice.openNew(NEW_PROJECT.url, "projekt");
  assert.equal(await alice.value("text"), "Für alle.");
  assert.equal(await alice.value("secret"), null);
  await alice.submit();
  await alice.waitStatus(/Entwurf.*entsperren/);
  await unlock(alice);
  assert.equal(await alice.value("secret"), "Nur Eingeweihte.");
  const pr = await send(alice);
  const md = env.control.readFile({ ref: pr.head.ref, path: pr.files[0].filename }).text;
  assert.match(bodyOf(md), /^\n*Für alle\.\n\n<script/);
  assert.equal((await secretOf(md)).trim(), "Nur Eingeweihte.");
});

test("🔀 gleichzeitig geändert: öffentlicher Text auf main, geheimer im Formular → beides zusammengeführt", { skip: NO_PROJECT }, () => withMixedPage(async ({ page, source }) => {
  const alice = await env.person("token-alice");
  await alice.openEdit(page.url);
  await unlock(alice);
  await alice.fill({ secret: "Geheimer Text, neu von Alice." });
  env.control.commit({ branch: "main", files: { [page.path]: source.replace("Öffentlich danach.", "Danach, neu von Bob.") }, login: "bob" });
  await send(alice);
  const md = savedFile(page);
  assert.match(bodyOf(md), /^\nÖffentlich davor\.\n\n<script[^]*<\/script>\n\nDanach, neu von Bob\.\n$/);
  assert.match(await secretOf(md), /neu von Alice/);
}));

test("🔀 beide ändern den geheimen Text → Konflikt ohne Chiffretext, „Meine Version“ gewinnt", { skip: NO_PROJECT }, () => withMixedPage(async ({ page, source, block }) => {
  const alice = await env.person("token-alice");
  await alice.openEdit(page.url);
  await unlock(alice);
  await alice.fill({ secret: "Fassung Alice." });
  const other = CP.formatEncryptedBody((await CP.encryptPage("Fassung Bob.\n", PASSWORD, [])).payload);
  env.control.commit({ branch: "main", files: { [page.path]: source.replace(block, other) }, login: "bob" });
  await alice.page.waitFor(() => !document.querySelector("#neu-dialog [data-submit]").disabled);
  await alice.submit();
  await alice.page.waitForSelector("#neu-dialog .form-conflicts");
  assert.doesNotMatch(await alice.page.text("#neu-dialog .form-conflicts"), /"data"|encrypted-data/);
  await alice.page.click("#neu-dialog [data-conflicts-apply]");
  await alice.page.waitFor(() => { const e = document.querySelector('#neu-dialog [name="secret"]'); return e && /Fassung Alice/.test(e.value); }, [], { timeout: 20000, message: "eigener Text fehlt" });
  await send(alice);
  assert.match(await secretOf(savedFile(page)), /Fassung Alice/);
}));

test("📎 Datei im verschlüsselten Editor: erst nach dem Entsperren, Name nirgends lesbar, alter Anhang bleibt, öffentlich machen bringt den Namen zurück", { skip: NO_PROJECT }, async () => {
  const dir = "assets/dateien/projekte/" + PLAIN_PROJECT.path.replace(/^_projects\/|\.md$/g, "") + "/", old = "/" + dir + "alt.stl";
  await withMixedPage(async ({ page, source }) => {
    assert.match(source, /alt\.stl\.blob/); // a page from before: readable name
    const gcode = path.join(env.tmp, "quietschente.gcode");
    fs.writeFileSync(gcode, "G28 ; home\n");
    const alice = await env.person("token-alice");
    await alice.openEdit(page.url);
    // locked: only the password field; 📎 Datei and the link option come with the right password
    const extras = () => alice.page.evaluate(() => ["[data-secret-files]", '[name="no_access_link"]', "[data-part-remove]"].map((s) => !!document.querySelector("#neu-dialog " + s)));
    assert.deepEqual(await extras(), [false, false, false]);
    await alice.page.fill("#neu-dialog [data-crypto-unlock-pw]", "falsch");
    await alice.page.click("#neu-dialog [data-crypto-unlock-btn]");
    await alice.page.waitFor(() => { const e = document.querySelector("#neu-dialog [data-crypto-err]"); return e && !e.hidden && e.textContent; });
    assert.deepEqual(await extras(), [false, false, false], "falsches Passwort");
    await unlock(alice);
    assert.deepEqual(await extras(), [true, true, true]);
    // the cursor was last in the public text – the file goes into the encrypted one anyway
    await alice.page.evaluate(() => document.querySelector('#neu-dialog [name="text"]').dispatchEvent(new Event("click", { bubbles: true })));
    alice.page.queueFiles([gcode]);
    await alice.page.click("#neu-dialog [data-secret-files]");
    await alice.page.waitFor(() => /quietschente\.gcode/.test(document.querySelector('#neu-dialog [name="secret"]').value));
    assert.doesNotMatch(await alice.value("text"), /gcode/);
    await alice.page.waitFor(() => /"files": /.test(document.querySelector("#neu-dialog .neu-vorschau").textContent));
    const pr = await send(alice), stored = pr.files.map((f) => f.filename).filter((n) => n !== page.path);
    assert.equal(stored.length, 1);
    assert.match(stored[0], new RegExp("^" + dir + "[0-9a-f]{16}\\.blob$"));
    const md = savedFile(page), payload = CP.parseEncryptedBody(bodyOf(md).match(/<script[^]*?<\/script>/)[0]);
    assert.doesNotMatch(md + JSON.stringify(pr), /quietschente/, "Name in Datei oder Pull Request");
    assert.deepEqual(payload.attachments.map((a) => a.name), [old], "alter Anhang unverändert gelistet");
    const list = (await CP.openPayload(payload, PASSWORD)).attachments;
    assert.deepEqual(list.map((a) => a.name), [old, "/" + dir + "quietschente.gcode"]);
    const bytes = Buffer.from(env.control.readFile({ ref: pr.head.ref, path: stored[0] }).base64, "base64");
    const key = await CP.deriveKey(PASSWORD, Buffer.from(payload.kdf.salt, "base64"), payload.kdf.iterations);
    assert.equal(Buffer.from(await CP.decryptData(bytes.subarray(12), bytes.subarray(0, 12), key)).toString(), "G28 ; home\n");

    // change the text once more: the encrypted list survives, no second blob
    await alice.fill({ secret: (await alice.value("secret")) + "\n\nNoch ein Satz." });
    await alice.page.waitFor(() => !document.querySelector("#neu-dialog [data-submit]").disabled);
    await alice.submit();
    await alice.waitStatus(/Pull Request #1.*ergänzt/, { timeout: 30000 });
    const second = CP.parseEncryptedBody(bodyOf(savedFile(page)).match(/<script[^]*?<\/script>/)[0]);
    assert.deepEqual((await CP.openPayload(second, PASSWORD)).attachments, list);

    // 🌍 make it public: the real name is back, the random blob is gone
    await alice.page.click("#neu-dialog [data-part-remove]");
    await alice.page.click("#neu-dialog [data-part-publish]");
    await alice.page.waitFor(() => !document.querySelector("#neu-dialog [data-submit]").disabled);
    await alice.submit();
    await alice.page.waitFor(() => !/encrypted-data/.test(document.querySelector("#neu-dialog .neu-vorschau").textContent) && /ergänzt/.test(document.querySelector("#neu-dialog [data-status]").textContent), [], { timeout: 30000 });
    const names = env.control.state().pulls[0].files.filter((f) => f.status !== "removed").map((f) => f.filename);
    assert.ok(names.includes(dir + "quietschente.gcode"), names.join());
    assert.ok(!names.some((n) => /\.blob$/.test(n)), names.join());
  }, { attachments: [{ name: old, data: Buffer.from("solid alt"), mime: "model/stl" }] });
});

// an unlocked page with encrypted files: a photo and an STL in the text, one file no text points to, one from another folder
async function withEncryptedFiles(fn) {
  const slug = PLAIN_PROJECT.path.replace(/^_projects\/|\.md$/g, ""), dir = "/assets/dateien/projekte/" + slug + "/";
  const names = { stl: dir + "quietschente.stl", photo: "/assets/images/projekte/" + slug + "/77.jpg", orphan: dir + "vergessen.stl", foreign: "/assets/dateien/projekte/anderes/fremd.stl" };
  const blobs = { stl: dir + "0123456789abcdef.blob", photo: names.photo + ".blob", orphan: dir + "fedcba9876543210.blob", foreign: names.foreign + ".blob" };
  const list = Object.keys(names).map((k) => ({ name: names[k], blob: blobs[k], mime: k === "photo" ? "image/jpeg" : "model/stl", hidden: k === "stl" || k === "orphan" }));
  const secret = "Geheim.\n\n![Ente](" + names.stl + ")\n\n![Foto](" + names.photo + ")\n{: .gallery}\n\n![Fremd](" + names.foreign + ")";
  const enc = await CP.encryptMarkdownPayload(secret, PASSWORD, null, false, list), files = {};
  for (const k of Object.keys(blobs)) files[blobs[k].slice(1)] = { base64: Buffer.from(await CP.encryptBytesToBlob(Buffer.from("Inhalt " + k), enc.key)).toString("base64") };
  await withMixedPage((x) => fn({ ...x, names, blobs, secret }), { body: () => "\nÖffentlich.\n\n" + enc.block + "\n", files });
}
const fileRow = (p, name) => p.page.evaluate((n) => { const li = [...document.querySelectorAll("#neu-dialog [data-existing-file]")].find((e) => e.dataset.existingFile === n); return li && li.textContent; }, name);
const fileButton = (p, name) => p.page.evaluate((n) => { [...document.querySelectorAll("#neu-dialog [data-existing-file]")].find((e) => e.dataset.existingFile === n).querySelector("button").click(); return true; }, name);
const payloadOf = (page) => CP.parseEncryptedBody(bodyOf(savedFile(page)).match(/<script[^]*?<\/script>/)[0]);
const listOf = async (page) => (await CP.openPayload(payloadOf(page), PASSWORD)).attachments.map((a) => a.name).sort();

test("🗑️ verschlüsselte Dateien: erst entsperrt gelistet, ✕ löscht .blob und Eintrag, ↩︎ holt zurück, Name nicht im PR", { skip: NO_PROJECT }, () => withEncryptedFiles(async ({ page, names, blobs }) => {
  const alice = await env.person("token-alice");
  await alice.openEdit(page.url);
  assert.equal(await fileRow(alice, "quietschente.stl"), undefined, "gesperrt: nicht gelistet");
  await unlock(alice);
  await alice.page.waitFor(() => document.querySelectorAll("#neu-dialog [data-existing-file]").length === 4);
  assert.match(await fileRow(alice, "quietschente.stl"), /🔒.*schon auf der Seite/s);
  assert.match(await fileRow(alice, "vergessen.stl"), /steht nicht im Text/);
  // ✕ and back again
  await fileButton(alice, "quietschente.stl");
  assert.doesNotMatch(await alice.value("secret"), /quietschente/);
  assert.match(await fileRow(alice, "quietschente.stl"), /wird mit dem Pull Request gelöscht/);
  await fileButton(alice, "quietschente.stl");
  assert.match(await alice.value("secret"), /!\[Ente\]\(.*quietschente\.stl\)/);
  assert.match(await fileRow(alice, "quietschente.stl"), /schon auf der Seite/);
  // for real: STL with ✕, photo by removing its line, the forgotten one with ✕, the one from another folder stays
  await fileButton(alice, "quietschente.stl");
  await fileButton(alice, "vergessen.stl");
  await alice.fill({ secret: "Geheim." });
  assert.match(await fileRow(alice, "77.jpg"), /wird mit dem Pull Request gelöscht/);
  assert.match(await fileRow(alice, "fremd.stl"), /Datei bleibt/);
  await send(alice);
  const pr = env.control.state().pulls[0], gone = pr.files.filter((f) => f.status === "removed").map((f) => "/" + f.filename).sort();
  assert.deepEqual(gone, [blobs.stl, blobs.photo, blobs.orphan].sort());
  assert.deepEqual(await listOf(page), [names.foreign]);
  assert.doesNotMatch(JSON.stringify(pr) + savedFile(page), /quietschente|vergessen/);
  assert.match(pr.body, /Gelöschte verschlüsselte Dateien:\*\* 3/);
  // still in the form: the deleted ones are no longer offered, a second save keeps the list
  assert.equal(await fileRow(alice, "quietschente.stl"), undefined);
  await alice.fill({ secret: "Geheim, nochmal." });
  await alice.page.waitFor(() => !document.querySelector("#neu-dialog [data-submit]").disabled);
  await alice.submit();
  await alice.waitStatus(/Pull Request #1.*ergänzt/, { timeout: 30000 });
  assert.deepEqual(await listOf(page), [names.foreign]);
}));

test("🗑️ nur eine vergessene verschlüsselte Datei löschen: Text bleibt, ohne ✕ wird nichts gelöscht", { skip: NO_PROJECT }, () => withEncryptedFiles(async ({ page, names, blobs, secret }) => {
  const alice = await env.person("token-alice");
  await alice.openEdit(page.url);
  await unlock(alice);
  await alice.page.waitFor(() => document.querySelectorAll("#neu-dialog [data-existing-file]").length === 4);
  await alice.fill({ text: "Öffentlich, neu." });
  await send(alice);
  assert.deepEqual(env.control.state().pulls[0].files.map((f) => f.filename), [page.path], "nichts gelöscht");
  await alice.page.waitFor(() => document.querySelectorAll("#neu-dialog [data-existing-file]").length === 4);
  await fileButton(alice, "vergessen.stl");
  await alice.page.waitFor(() => !document.querySelector("#neu-dialog [data-submit]").disabled);
  await alice.submit();
  await alice.waitStatus(/Pull Request #1.*ergänzt/, { timeout: 30000 });
  assert.ok(env.control.state().pulls[0].files.some((f) => f.status === "removed" && "/" + f.filename === blobs.orphan));
  assert.deepEqual(await listOf(page), [names.stl, names.photo, names.foreign].sort());
  assert.equal(await secretOf(savedFile(page)), secret);
}));

test("🔑 neues Passwort: vorhandene verschlüsselte Dateien werden neu verschlüsselt, das alte öffnet nichts mehr", { skip: NO_PROJECT }, () => withEncryptedFiles(async ({ page, names, blobs }) => {
  const alice = await env.person("token-alice"), NEW = "neues-passwort-2026";
  await alice.openEdit(page.url);
  await unlock(alice);
  await fileButton(alice, "quietschente.stl");
  await alice.page.fill("#neu-dialog [data-crypto-pw]", NEW);
  await send(alice);
  const pr = env.control.state().pulls[0], payload = payloadOf(page);
  await assert.rejects(CP.openPayload(payload, PASSWORD));
  const list = (await CP.openPayload(payload, NEW)).attachments, key = await CP.deriveKey(NEW, Buffer.from(payload.kdf.salt, "base64"), payload.kdf.iterations);
  assert.deepEqual(list.map((a) => a.name).sort(), [names.photo, names.orphan, names.foreign].sort());
  for (const k of ["photo", "orphan", "foreign"]) {
    const b = Buffer.from(env.control.readFile({ ref: pr.head.ref, path: blobs[k].slice(1) }).base64, "base64");
    assert.equal(Buffer.from(await CP.decryptData(b.subarray(12), b.subarray(0, 12), key)).toString(), "Inhalt " + k);
  }
  assert.ok(pr.files.some((f) => f.status === "removed" && "/" + f.filename === blobs.stl), "gelöschte Datei nicht neu verschlüsselt");
}));
