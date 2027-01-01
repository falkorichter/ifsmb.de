// Tests for assets/js/outing-slip.js (the logic behind /muttizettel/):  node --test _scripts/test_outing_slip.js
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const S = require("../assets/js/outing-slip.js");

const TODAY = "2027-01-01";
const CONFIG = { organizer: "Alex Beispiel", phone: "000 000", organizer_note: "Testverein", group_name: "Test-AG", default_meeting_point: "Raum 1", info_link: "example.org/s/x/" };
const SLIP = { title: "AG-Ausflug", destination: "Museum", access_note: "", date: "2027-01-18", start_time: "15:00", end_time: "18:00", meeting_point: "", meeting_time: "14:45", bring: "Jacke", supervisors: "Alex", ways_extra: "", way_direct: true, way_alone: false, way_pickup: true };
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
  assert.deepEqual(codes({ way_direct: false, way_pickup: false }), ["no_way_home:way_direct"]);
  assert.deepEqual(codes({ way_direct: false, way_pickup: false, ways_extra: "\n geht mit Oma \n" }), []);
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
  assert.deepEqual(m.ways, ["way_direct", "way_pickup"]);
  assert.deepEqual(m.ways_extra, ["geht mit Oma"]);
  assert.equal(S.buildModel({ ...SLIP, meeting_point: "Tor" }, CONFIG).meeting_point, "Tor");
});

test("private Angaben: Export und Import ergeben dasselbe, Fremdes wird abgelehnt oder verworfen", () => {
  assert.deepEqual(S.importConfig(S.exportConfig(CONFIG)), CONFIG);
  for (const bad of ["", "null", "[]", "{}", '{"version":2}', "kein JSON"]) assert.throws(() => S.importConfig(bad));
  const r = S.importConfig('{"version":1,"phone":5,"organizer":"A","extra":"x"}');
  assert.deepEqual([r.phone, r.organizer, "extra" in r], ["", "A", false]);
});
