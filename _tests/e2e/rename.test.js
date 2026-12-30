// "🔀 Adresse ändern" in the ✏️ form: the file moves, the old address goes into old_urls, references in other files are
// rewritten in the same commit – and the form follows files that were renamed elsewhere (EDITING_CONFLICTS.md K33, K36).
"use strict";
const { test, before, after, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { startEnv, findEditPage, ROOT, SITE } = require("./lib/helpers.js");

let env;
before(async () => { env = await startEnv(); });
after(() => env.close());
beforeEach(() => env.reset());
afterEach(async (t) => { if (!t.passed) env.logs().forEach((l) => console.log(l)); await env.closePeople(); });

const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const slugOf = (p) => path.basename(p, ".md");
const index = JSON.parse(fs.readFileSync(path.join(SITE, "source/references.json"), "utf8"));
const NEW = "e2e-neuer-name";
const plain = (p) => !/^encrypted: true/m.test(read(p.path)) && !/^old_urls:/m.test(read(p.path));
// a project whose event_tag is its file name and that other files use as a tag
const project = findEditPage("projekt", (p) => plain(p) && new RegExp("^event_tag: " + slugOf(p.path) + "\\s*$", "m").test(read(p.path)) && index.tags[slugOf(p.path)]);
const post = findEditPage("beitrag", plain);
const skip = project ? false : "kein Projekt mit eigenem Stichwort, das andere Seiten nutzen";

async function rename(person, name) {
  await person.page.waitFor(() => !!document.querySelector('#neu-dialog [data-rename="open"]'), [], { message: "🔀 fehlt" });
  await person.page.click('#neu-dialog [data-rename="open"]');
  await person.page.fill("#neu-dialog [data-rename-name]", name);
  await person.page.click('#neu-dialog [data-rename="apply"]');
}
const applied = (person) => person.page.waitFor(() => !!document.querySelector('#neu-dialog [data-rename="undo"]'), [], { message: "Umbenennung nicht übernommen" });
const seed = (p) => {
  const slug = slugOf(p.path), all = [].concat(index.projects[slug] || [], index.tags[slug] || [], index.urls[p.url] || []);
  const paths = [...new Set([p.path, ...all])].filter((f) => fs.existsSync(path.join(ROOT, f)));
  env.seedSource(paths);
  return paths;
};

test("Projekt umbenennen: Datei, old_urls, event_tag und Verweise in einem Commit", { skip }, async () => {
  seed(project);
  const old = slugOf(project.path), moved = "_projects/" + NEW + ".md";
  const alice = await env.person("token-alice");
  await alice.openEdit(project.url);
  await rename(alice, "E2E neuer Name");
  await applied(alice);
  assert.equal(await alice.value("datei"), NEW + ".md");
  await alice.submit();
  await alice.waitStatus(/Pull Request #1.*angelegt/, { timeout: 30000 });

  const pr = env.control.state().pulls[0];
  const main = pr.files.find((f) => f.filename === moved);
  assert.equal(main.status, "renamed"); assert.equal(main.previous_filename, project.path);
  const text = env.control.readFile({ ref: pr.head.ref, path: moved }).text;
  assert.ok(text.includes("old_urls: [" + project.url + "]"), text);
  assert.match(text, new RegExp("^event_tag: " + NEW + "$", "m"));
  const tagged = index.tags[old].filter((f) => f !== project.path && /^_/.test(f) && f.endsWith(".md"));
  assert.ok(tagged.length, "Beispiel hat Verweise");
  for (const f of tagged) {
    const line = env.control.readFile({ ref: pr.head.ref, path: f }).text.match(/^tags:.*(?:\n\s*- .*)*/m)[0];
    assert.ok(line.includes(NEW), f + ": " + line);
  }
  assert.match(pr.body, /\*\*Umbenannt:\*\*/);

  // the form stays in the pull request, under the new name
  await alice.fill({ title: "E2E Titel danach" });
  await alice.submit();
  await alice.waitStatus(/Pull Request #1.*ergänzt/, { timeout: 30000 });
  assert.equal(env.control.readFile({ ref: pr.head.ref, path: project.path }), null, "alte Datei kommt nicht zurück");
  assert.match(env.control.readFile({ ref: pr.head.ref, path: moved }).text, /E2E Titel danach/);
});

test("Name vergeben, rückgängig, Beitrag behält sein Datum", { skip: !post && "kein Beitrag" }, async () => {
  const date = path.basename(post.path).slice(0, 11), taken = "_posts/" + date + "vergeben.md";
  env.seedSource([post.path]);
  env.control.commit({ files: { [taken]: "---\ntitle: x\n---\n" }, login: "bob", message: "x" });
  const alice = await env.person("token-alice");
  await alice.openEdit(post.url);
  await rename(alice, "vergeben");
  await alice.page.waitFor(() => /gibt es schon/.test(document.querySelector("#neu-dialog [data-rename-box]").textContent));
  await alice.page.fill("#neu-dialog [data-rename-name]", NEW);
  await alice.page.click('#neu-dialog [data-rename="apply"]');
  await applied(alice);
  assert.equal(await alice.value("datei"), date + NEW + ".md");
  assert.match(await alice.preview(), /old_urls: \[\/news\//);
  await alice.page.click('#neu-dialog [data-rename="undo"]');
  assert.doesNotMatch(await alice.preview(), /old_urls/);
  assert.equal(await alice.page.evaluate(() => document.querySelector("#neu-dialog [data-submit]").disabled), true, "nichts mehr geändert");
});

test("K33: in einem eigenen PR umbenannt → ✏️ auf der alten Seite arbeitet an der neuen Datei weiter", { skip }, async () => {
  env.seedSource([project.path]);
  const moved = "_projects/" + NEW + ".md";
  env.control.commit({ branch: "web/alice-x", from: env.fake.control.state().base, files: { [project.path]: null, [moved]: read(project.path) }, login: "alice", message: "umbenannt" });
  env.control.openPull({ head: "web/alice-x", title: "Umbenannt", login: "alice" });
  const alice = await env.person("token-alice");
  await alice.openEdit(project.url);
  await alice.page.waitFor((m) => { const b = document.querySelector("#neu-dialog .form-pr-notice"); return b && b.textContent.includes(m); }, [moved], { message: "Hinweis auf den neuen Namen fehlt" });
  await alice.fill({ title: "E2E K33" });
  await alice.submit();
  await alice.waitStatus(/Pull Request #1.*ergänzt/, { timeout: 30000 });
  assert.match(env.control.readFile({ ref: "web/alice-x", path: moved }).text, /E2E K33/);
  assert.equal(env.control.readFile({ ref: "web/alice-x", path: project.path }), null);
});

test("K36: auf main umbenannt, während das Formular offen ist → Änderung landet in der neuen Datei", { skip }, async () => {
  env.seedSource([project.path]);
  const moved = "_projects/" + NEW + ".md";
  const alice = await env.person("token-alice");
  await alice.openEdit(project.url);
  await alice.fill({ title: "E2E K36" });
  env.control.commit({ files: { [project.path]: null, [moved]: read(project.path) }, login: "bob", message: "umbenannt" });
  await alice.submit();
  await alice.waitStatus(/Pull Request #1.*angelegt/, { timeout: 30000 });
  const pr = env.control.state().pulls[0];
  assert.deepEqual(pr.files.map((f) => [f.filename, f.status]), [[moved, "modified"]]);
});

test("PR mit Umbenennung geschlossen → neuer PR benennt wieder um", { skip }, async () => {
  seed(project);
  const moved = "_projects/" + NEW + ".md";
  const alice = await env.person("token-alice");
  await alice.openEdit(project.url);
  await rename(alice, NEW); await applied(alice);
  await alice.submit();
  await alice.waitStatus(/Pull Request #1.*angelegt/, { timeout: 30000 });
  env.control.closePull({ number: 1 });
  await alice.fill({ title: "E2E nochmal" });
  await alice.submit();
  await alice.page.waitFor(() => !!document.querySelector("#neu-dialog [data-pr-new]"));
  await alice.page.click("#neu-dialog [data-pr-new]");
  await alice.waitStatus(/neuer Pull Request/);
  await alice.submit();
  await alice.waitStatus(/Pull Request #2.*angelegt/, { timeout: 30000 });
  const pr = env.control.state().pulls.find((p) => p.number === 2);
  assert.ok(pr.files.some((f) => f.filename === moved && f.previous_filename === project.path), JSON.stringify(pr.files));
  assert.ok(pr.files.length > 1, "Verweise wieder angepasst");
});

const tagsOf = (ref, f) => env.control.readFile({ ref, path: f }).text.match(/^tags:.*(?:\n\s*- .*)*/m)[0];
const taggedPosts = () => index.tags[slugOf(project.path)].filter((f) => f !== project.path && /^_/.test(f) && f.endsWith(".md"));
const oldUrlsLine = (ref, f) => (env.control.readFile({ ref, path: f }).text.match(/^old_urls:.*$/m) || [""])[0];

test("zweimal im selben PR umbenannt → Verweise nennen den letzten Namen, alte Adresse bleibt", { skip }, async () => {
  seed(project);
  const alice = await env.person("token-alice");
  await alice.openEdit(project.url);
  await rename(alice, NEW); await applied(alice);
  await alice.submit();
  await alice.waitStatus(/Pull Request #1.*angelegt/, { timeout: 30000 });
  await rename(alice, NEW + "-2"); await applied(alice);
  await alice.submit();
  await alice.waitStatus(/Pull Request #1.*ergänzt/, { timeout: 30000 });
  const ref = env.control.state().pulls[0].head.ref, last = "_projects/" + NEW + "-2.md";
  // the name in between was never on the website: no redirect needed
  assert.equal(oldUrlsLine(ref, last), "old_urls: [" + project.url + "]");
  assert.equal(env.control.readFile({ ref, path: "_projects/" + NEW + ".md" }), null);
  for (const f of taggedPosts()) assert.ok(tagsOf(ref, f).includes(NEW + "-2"), f + ": " + tagsOf(ref, f));
});

test("nach dem Mergen nochmal umbenannt → beide alten Adressen in old_urls, Verweise angepasst", { skip }, async () => {
  seed(project);
  const alice = await env.person("token-alice");
  await alice.openEdit(project.url);
  await rename(alice, NEW); await applied(alice);
  await alice.submit();
  await alice.waitStatus(/Pull Request #1.*angelegt/, { timeout: 30000 });
  env.control.mergePull({ number: 1 });
  await alice.fill({ title: "E2E nochmal" });
  await alice.submit();
  await alice.page.waitFor(() => !!document.querySelector("#neu-dialog [data-pr-new]"));
  await alice.page.click("#neu-dialog [data-pr-new]");
  await alice.waitStatus(/neuer Pull Request/);
  await rename(alice, NEW + "-2"); await applied(alice);
  await alice.submit();
  await alice.waitStatus(/Pull Request #2.*angelegt/, { timeout: 30000 });
  const ref = env.control.state().pulls.find((p) => p.number === 2).head.ref;
  assert.equal(oldUrlsLine(ref, "_projects/" + NEW + "-2.md"), "old_urls: [" + project.url + ", /projects/" + NEW + "/]");
  for (const f of taggedPosts()) assert.ok(tagsOf(ref, f).includes(NEW + "-2"), f + ": " + tagsOf(ref, f));
});

test("ohne Verbindung fragt 🔀 nach GitHub", { skip }, async () => {
  const guest = await env.person(null);
  await guest.openEdit(project.url);
  await guest.page.click('#neu-dialog [data-rename="open"]');
  await guest.page.waitFor(() => { const g = document.getElementById("github-connect"); return g && g.open; });
});
