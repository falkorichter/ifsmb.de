// Tests for assets/js/outing-slip.js (the logic behind /muttizettel/):  node --test _scripts/test_outing_slip.js
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const S = require("../assets/js/outing-slip.js");

const TODAY = "2027-01-01";
const CONFIG = { organizer: "Alex Beispiel", phone: "000 000", organizer_note: "Testverein", group_name: "Test-AG", default_meeting_point: "Raum 1", info_link: "example.org/s/x/", ways_home: ["allein", "abgeholt"] };
const SLIP = { title: "AG-Ausflug", destination: "Museum", access_note: "", date: "2027-01-18", start_time: "15:00", end_time: "18:00", meeting_point: "", meeting_time: "14:45", bring: "Jacke", supervisors: "Alex", paper: "a4", ways_extra: "", ways_off: [] };
const codes = (slip, config = {}) => S.validate({ ...SLIP, ...slip }, { ...CONFIG, ...config }, TODAY).map((p) => p.code + ":" + p.field);

test("Wochentag wird berechnet, auch an Jahreswechsel und Schalttag", () => {
  assert.equal(S.formatDate("2027-01-18"), "Montag, 18.01.2027");
  assert.equal(S.formatDate("2026-12-31"), "Donnerstag, 31.12.2026");
  assert.equal(S.formatDate("2027-01-01"), "Freitag, 01.01.2027");
  assert.equal(S.formatDate("2028-02-29"), "Dienstag, 29.02.2028");
  for (const bad of ["2027-02-29", "2027-13-01", "18.01.2027", "", undefined]) assert.equal(S.formatDate(bad), "");
});

test("Termin mit Uhrzeit füllt Datum und Zeiten", () => {
  const r = S.fromEvent({ title: "T", location: "Ort", date: "2027-01-19", end_date: "2027-01-19", all_day: false, start_time: "16:00", end_time: "18:00", date_label: null, supervisors: "A, B" });
  assert.deepEqual(r, { title: "T", destination: "Ort", date: "2027-01-19", start_time: "16:00", end_time: "18:00", supervisors: "A, B" });
});

test("vorläufiges Datum (date_label) und mehrtägige Termine füllen das Datum nicht", () => {
  const event = { title: "T", location: "Ort", date: "2027-01-04", end_date: "2027-01-04", all_day: false, start_time: "10:00", end_time: "11:00" };
  for (const e of [{ ...event, date_label: "Januar 2027 – genauer Termin folgt" }, { ...event, end_date: "2027-01-31" }]) {
    const r = S.fromEvent(e);
    assert.deepEqual([r.date, r.start_time, r.end_time], ["", "", ""]);
  }
});

test("ganztägiger Termin füllt das Datum, aber keine Uhrzeit 00:00", () => {
  const r = S.fromEvent({ title: "T", date: "2027-03-01", end_date: "2027-03-01", all_day: true, start_time: "00:00", end_time: null });
  assert.deepEqual([r.date, r.start_time, r.end_time, r.destination], ["2027-03-01", "", "", ""]);
});

test("Termin über Eingetipptem: nur Eingetipptes zählt als Konflikt, Leeres überschreibt nie", () => {
  const values = { title: "Besuch", destination: "Werkstatt", date: "", supervisors: "A" };
  const slip = { title: "AG-Ausflug", destination: "Museum", date: "2027-01-18", supervisors: "" };
  const untouched = { title: "AG-Ausflug" };
  assert.deepEqual(S.mergeEvent(slip, values, untouched, true), { conflicts: ["destination"], merged: { title: "Besuch", destination: "Werkstatt", date: "2027-01-18", supervisors: "A" } });
  assert.equal(S.mergeEvent(slip, values, untouched, false).merged.destination, "Museum");
  // switching from one event to the next: nothing typed, so no conflict, and its date goes
  const other = { title: "Anderer", destination: "Ort", date: "2027-02-01", supervisors: "B" };
  assert.deepEqual(S.mergeEvent(other, values, other, true), { conflicts: [], merged: values });
});

test("nur kommende Termine, heutige und laufende eingeschlossen, nach Datum", () => {
  const e = (date, end_date) => ({ date, end_date });
  const r = S.upcoming([e("2027-02-01"), e("2026-12-31"), e("2027-01-01"), e("2026-12-30", "2027-01-02")], TODAY);
  assert.deepEqual(r.map((x) => x.date), ["2026-12-30", "2027-01-01", "2027-02-01"]);
});

test("vollständiger Zettel ist druckfertig", () => assert.deepEqual(codes({}), []));

test("jede Druck-Sperre", () => {
  for (const f of ["title", "destination", "date", "start_time", "end_time", "meeting_time", "supervisors"]) assert.deepEqual(codes({ [f]: "  " }), ["missing:" + f]);
  for (const f of ["organizer", "phone"]) assert.deepEqual(codes({}, { [f]: "" }), ["missing:" + f]);
  assert.deepEqual(codes({}, { default_meeting_point: "" }), ["missing:meeting_point"]);
  assert.deepEqual(codes({ ways_off: ["allein", "abgeholt"] }), ["no_way_home:ways_home"]);
  assert.deepEqual(codes({}, { ways_home: [] }), ["no_way_home:ways_home"]);
  assert.deepEqual(codes({ ways_off: ["allein", "abgeholt"], ways_extra: "\n geht mit Oma \n" }), []);
  assert.deepEqual(codes({ date: "2027-02-30" }), ["bad_date:date"]);
  assert.deepEqual(codes({ date: "2026-12-31" }), ["past:date"]);
  assert.deepEqual(codes({ date: TODAY }), []);
  assert.deepEqual(codes({ end_time: "15:00" }), ["end_before_start:end_time"]);
  assert.deepEqual(codes({ meeting_time: "15:01" }), ["meeting_after_start:meeting_time"]);
  assert.deepEqual(codes({ meeting_time: "15:00" }), []);
});

test("Zettel-Modell: Datum mit Wochentag, Heimwege, üblicher Treffpunkt als Rückfall", () => {
  const m = S.buildModel({ ...SLIP, ways_extra: "geht mit Oma\n\n" }, CONFIG);
  assert.equal(m.date, "Montag, 18.01.2027");
  assert.equal(m.meeting_point, "Raum 1");
  assert.deepEqual(m.ways, ["allein", "abgeholt", "geht mit Oma"]);
  assert.equal(S.buildModel({ ...SLIP, meeting_point: "Tor" }, CONFIG).meeting_point, "Tor");
});

test("Heimwege: abgewählte fehlen, umbenannte und neue sind an, Text und Liste gehen beide", () => {
  const slip = { ...SLIP, ways_off: ["allein"], ways_extra: " mit Oma \n\nabgeholt" };
  assert.deepEqual(S.waysHome(slip, CONFIG), ["abgeholt", "mit Oma"]);
  assert.deepEqual(S.waysHome(slip, { ways_home: "allein\nwird abgeholt\nneu" }), ["wird abgeholt", "neu", "mit Oma", "abgeholt"]);
});

test("private Angaben: Export und Import ergeben dasselbe, Fremdes wird abgelehnt oder verworfen", () => {
  assert.deepEqual(S.importConfig(S.exportConfig(CONFIG)), CONFIG);
  assert.deepEqual(S.importConfig(S.exportConfig({ ...CONFIG, ways_home: "allein\nabgeholt" })), CONFIG);
  for (const bad of ["", "null", "[]", "{}", '{"version":1}', '{"kind":"outing-slip-config","version":2}', "kein JSON", S.exportSlip(SLIP, CONFIG)]) assert.throws(() => S.importConfig(bad));
  const r = S.importConfig('{"kind":"outing-slip-config","version":1,"phone":5,"organizer":"A","extra":"x"}');
  assert.deepEqual([r.phone, r.organizer, "extra" in r, "ways_home" in r], ["", "A", false, false]);
});

test("Zettel-Datei: vollständig, ohne Telefonnummer, gleicher Zettel auch mit anderen Angaben", () => {
  const slip = { ...SLIP, ways_off: ["allein"], ways_extra: "mit Oma", paper: "a5", free_text: "**Geld:** 5 Euro\n\n- [ ] isst vegetarisch\n" };
  const json = S.exportSlip(slip, CONFIG);
  assert.ok(!json.includes(CONFIG.phone) && !json.includes(CONFIG.organizer));
  const other = { ...CONFIG, default_meeting_point: "Tor", ways_home: ["mit Oma", "zu Fuß"] };
  for (const config of [CONFIG, other]) {
    const m = S.buildModel(S.importSlip(json, config), config);
    assert.equal(m.free_text, "**Geld:** 5 Euro\n\n- [ ] isst vegetarisch");
    assert.deepEqual([m.meeting_point, m.paper, m.date, [...m.ways].sort()], ["Raum 1", "a5", "Montag, 18.01.2027", ["abgeholt", "mit Oma"]]);
  }
  for (const bad of ["{}", S.exportConfig(CONFIG)]) assert.throws(() => S.importSlip(bad, CONFIG));
  assert.equal(S.slipFileName("zettel", SLIP), "zettel-2027-01-18.json");
  assert.equal(S.slipFileName("zettel", { date: "" }), "zettel.json");
});
