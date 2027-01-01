/*
 * Outing slip ("Muttizettel"): the logic behind /muttizettel/ – take over an event, validate, build the slip, read and
 * write the private settings. Both halves of the slip come from the same model, so they cannot contradict each other.
 *
 * Pure functions, no DOM and no visible text: works in the browser (window.OutingSlip) and in Node (require).
 */
(function (root) {
  "use strict";

  const CONFIG_VERSION = 1;
  const MAX_LENGTH = 300;
  const CONFIG_FIELDS = ["group_name", "organizer", "organizer_note", "phone", "default_meeting_point", "info_link"];
  const SLIP_FIELDS = ["title", "destination", "access_note", "date", "start_time", "end_time", "meeting_point", "meeting_time",
    "bring", "supervisors", "ways_extra"];
  const WAYS = ["way_direct", "way_alone", "way_pickup"];
  const REQUIRED_SLIP = ["title", "destination", "date", "start_time", "end_time", "meeting_point", "meeting_time", "supervisors"];
  const REQUIRED_CONFIG = ["organizer", "phone"];

  const text = (v) => (typeof v === "string" ? v.trim() : "");

  /** "2027-01-18" → UTC Date, or null if the day does not exist. UTC only, so no time zone can shift the weekday. */
  function parseDate(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text(iso));
    if (!m) return null;
    const d = new Date(Date.UTC(+m[1], m[2] - 1, +m[3]));
    return d.toISOString().slice(0, 10) === m[0] ? d : null;
  }

  /** "2027-01-18" → "Montag, 18.01.2027" */
  function formatDate(iso) {
    const d = parseDate(iso);
    if (!d) return "";
    const weekday = new Intl.DateTimeFormat("de-DE", { weekday: "long", timeZone: "UTC" }).format(d);
    const [y, m, day] = text(iso).split("-");
    return weekday + ", " + day + "." + m + "." + y;
  }

  /** Events that are not over yet, earliest first. */
  function upcoming(events, today) {
    return events.filter((e) => (e.end_date || e.date) >= today).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  }

  /**
   * The fields an event can fill. A provisional date (date_label: "January – day to follow") or a range of days is left
   * empty: the placeholder in `start` looks like a real date. All-day events have no times, not even 00:00.
   */
  function fromEvent(event) {
    const oneDay = !event.end_date || event.end_date === event.date;
    const certain = !event.date_label && oneDay;
    const timed = certain && !event.all_day;
    return {
      title: text(event.title),
      destination: text(event.location),
      date: certain ? text(event.date) : "",
      start_time: timed ? text(event.start_time) : "",
      end_time: timed ? text(event.end_time) : "",
      supervisors: text(event.supervisors)
    };
  }

  const meetingPoint = (slip, config) => text(slip.meeting_point) || text(config.default_meeting_point);
  const extraWays = (slip) => text(slip.ways_extra).split("\n").map(text).filter(Boolean);

  /** Everything that keeps the slip from being printed: [{ code, field }], empty = ready. */
  function validate(slip, config, today) {
    const problems = [];
    const values = Object.assign({}, slip, { meeting_point: meetingPoint(slip, config) });
    REQUIRED_SLIP.forEach((field) => { if (!text(values[field])) problems.push({ code: "missing", field }); });
    REQUIRED_CONFIG.forEach((field) => { if (!text(config[field])) problems.push({ code: "missing", field }); });
    if (!WAYS.some((w) => slip[w]) && !extraWays(slip).length) problems.push({ code: "no_way_home", field: "way_direct" });
    const date = text(slip.date), start = text(slip.start_time), end = text(slip.end_time), meet = text(slip.meeting_time);
    if (date && !parseDate(date)) problems.push({ code: "bad_date", field: "date" });
    else if (date && date < today) problems.push({ code: "past", field: "date" });
    if (start && end && end <= start) problems.push({ code: "end_before_start", field: "end_time" });
    if (start && meet && meet > start) problems.push({ code: "meeting_after_start", field: "meeting_time" });
    return problems;
  }

  /** All values the slip shows; the template places them, some on both halves. */
  function buildModel(slip, config) {
    const model = {};
    SLIP_FIELDS.forEach((f) => { model[f] = text(slip[f]); });
    CONFIG_FIELDS.forEach((f) => { model[f] = text(config[f]); });
    model.meeting_point = meetingPoint(slip, config);
    model.date = formatDate(slip.date);
    model.ways = WAYS.filter((w) => slip[w]);
    model.ways_extra = extraWays(slip);
    return model;
  }

  function cleanConfig(data) {
    const config = {};
    CONFIG_FIELDS.forEach((f) => { config[f] = text(data && data[f]).slice(0, MAX_LENGTH); });
    return config;
  }

  const exportConfig = (config) => JSON.stringify(Object.assign({ version: CONFIG_VERSION }, cleanConfig(config)), null, 2) + "\n";

  /** Reads an exported file; throws on anything that is not one. Unknown keys are dropped. */
  function importConfig(json) {
    const data = JSON.parse(json);
    if (!data || typeof data !== "object" || data.version !== CONFIG_VERSION) throw new Error("unknown version");
    return cleanConfig(data);
  }

  const api = { CONFIG_FIELDS, SLIP_FIELDS, WAYS, parseDate, formatDate, upcoming, fromEvent, validate, buildModel, cleanConfig, exportConfig, importConfig };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.OutingSlip = api;
})(typeof self !== "undefined" ? self : this);
