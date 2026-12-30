// Collapsible sections of team profiles (_includes/profile-section-head.html, assets/js/profile-sections.js):
// long sections start closed, #anchors open their section, and no profile shows a generated section twice.
"use strict";
const { test, before, after, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { startEnv, builtPages } = require("./lib/helpers.js");

let env;
before(async () => { env = await startEnv(); });
after(() => env.close());
afterEach(async (t) => { if (!t.passed) env.logs().forEach((l) => console.log(l)); await env.closePeople(); });

const PROFILES = builtPages("team").map((p) => ({ url: p.url, html: fs.readFileSync(p.file, "utf8") }))
  .filter((p) => p.html.includes('class="profile-section"'));
// a closed section: <details class="profile-section"> without "open"
const CLOSED = PROFILES.map((p) => {
  const m = p.html.match(/<details class="profile-section">\s*<summary><h2 id="([^"]+)"/);
  return m && { url: p.url, id: m[1] };
}).find(Boolean);

test("Teamprofil: langer Abschnitt ist zu, Klick öffnet ihn, #anker öffnet ihn direkt", { skip: !CLOSED && "kein Profil mit langem Abschnitt" }, async () => {
  const alice = await env.person(null);
  const isOpen = () => alice.page.evaluate((id) => document.getElementById(id).closest("details").open, CLOSED.id);
  await alice.open(CLOSED.url);
  assert.equal(await isOpen(), false);
  await alice.page.evaluate((id) => document.getElementById(id).click(), CLOSED.id);
  assert.equal(await isOpen(), true);
  await alice.page.evaluate((id) => document.getElementById(id).click(), CLOSED.id);
  assert.equal(await isOpen(), false);
  await alice.page.evaluate((id) => { location.hash = id; }, CLOSED.id);
  await alice.page.waitFor((id) => document.getElementById(id).closest("details").open, [CLOSED.id]);
});

test("Teamprofil: Termine, Ausstattung und Herausforderungen stehen nur einmal da", { skip: !PROFILES.length && "keine Teamprofile" }, () => {
  for (const p of PROFILES) {
    for (const key of ["calendar.events", "equipment.heading", "challenge.heading"]) {
      const h2 = (p.html.match(new RegExp(`<h2[^>]*data-i18n="${key.replace(".", "\\.")}"`, "g")) || []).length;
      assert.ok(h2 <= 1, `${p.url}: ${key} ${h2}× als Überschrift`);
    }
  }
});
