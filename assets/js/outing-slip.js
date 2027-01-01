/*
 * Outing slip ("Muttizettel"): the logic behind /muttizettel/ – take over an event, validate, build the slip, read and
 * write the two files (private settings, slip). Both halves of the slip come from the same model, so they cannot contradict each other.
 *
 * Pure functions, no DOM and no visible text: works in the browser (window.OutingSlip) and in Node (require).
 */
(function (root) {
  "use strict";

  const VERSION = 1;
  const CONFIG_KIND = "outing-slip-config", SLIP_KIND = "outing-slip";
  const MAX_LENGTH = 300, MAX_LINES = 20, MAX_FREE_TEXT = 1500;
  const CONFIG_FIELDS = ["group_name", "organizer", "organizer_note", "phone", "default_meeting_point", "info_link"];
  const SLIP_FIELDS = ["title", "destination", "access_note", "date", "start_time", "end_time", "meeting_point", "meeting_time",
    "bring", "supervisors", "paper"];
  const REQUIRED_SLIP = ["title", "destination", "date", "start_time", "end_time", "meeting_point", "meeting_time", "supervisors"];
  const REQUIRED_CONFIG = ["organizer", "phone"];

  const text = (v) => (typeof v === "string" ? v.trim() : "");

  /** One entry per line (textarea) or a list (JSON) → clean list without blanks and duplicates. */
  function list(v) {
    const lines = Array.isArray(v) ? v : typeof v === "string" ? v.split("\n") : [];
    return [...new Set(lines.map((l) => text(l).replace(/\s+/g, " ").slice(0, MAX_LENGTH)).filter(Boolean))].slice(0, MAX_LINES);
  }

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

  /**
   * Brings the values of an event into a slip that may already hold typed ones. `untouched` = values nobody typed (the
   * defaults, or what the last event filled in): those are replaced silently, even by nothing. Typed values are only
   * replaced with `overwrite`, and never by an empty one. conflicts = typed fields the event has another value for.
   */
  function mergeEvent(slip, values, untouched, overwrite) {
    const merged = {}, conflicts = [];
    Object.keys(values).forEach((f) => {
      const current = text(slip[f]), typed = current && current !== text(untouched[f]);
      if (typed && values[f] && values[f] !== current) conflicts.push(f);
      merged[f] = typed && !(overwrite && values[f]) ? current : values[f];
    });
    return { merged, conflicts };
  }

  const meetingPoint = (slip, config) => text(slip.meeting_point) || text(config.default_meeting_point);

  const freeText = (slip) => text(slip.free_text).slice(0, MAX_FREE_TEXT); // Markdown, keeps its line breaks

  /**
   * The ways home on this slip: those from the settings except the unticked ones (ways_off), then the extra ones.
   * Storing what is off – not what is on – keeps a way that is added or reworded in the settings ticked.
   */
  function waysHome(slip, config) {
    const off = list(slip.ways_off);
    return list(list(config.ways_home).filter((w) => !off.includes(w)).concat(list(slip.ways_extra)));
  }

  /** Everything that keeps the slip from being printed: [{ code, field }], empty = ready. */
  function validate(slip, config, today) {
    const problems = [];
    const values = Object.assign({}, slip, { meeting_point: meetingPoint(slip, config) });
    REQUIRED_SLIP.forEach((field) => { if (!text(values[field])) problems.push({ code: "missing", field }); });
    REQUIRED_CONFIG.forEach((field) => { if (!text(config[field])) problems.push({ code: "missing", field }); });
    if (!waysHome(slip, config).length) problems.push({ code: "no_way_home", field: "ways_home" });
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
    model.ways = waysHome(slip, config);
    model.free_text = freeText(slip);
    return model;
  }

  function pick(fields, data) {
    const values = {};
    fields.forEach((f) => { values[f] = text(data && data[f]).slice(0, MAX_LENGTH); });
    return values;
  }

  /** ways_home only when the data has it, so that settings saved without it keep the defaults of the page. */
  function cleanConfig(data) {
    const config = pick(CONFIG_FIELDS, data);
    if (data && data.ways_home !== undefined) config.ways_home = list(data.ways_home);
    return config;
  }

  const toFile = (kind, values) => JSON.stringify(Object.assign({ kind, version: VERSION }, values), null, 2) + "\n";

  function fromFile(kind, json) {
    const data = JSON.parse(json);
    if (!data || data.kind !== kind || data.version !== VERSION) throw new Error("not a file of kind " + kind);
    return data;
  }

  const exportConfig = (config) => toFile(CONFIG_KIND, cleanConfig(config));

  /** Reads an exported file; throws on anything that is not one. Unknown keys are dropped. */
  const importConfig = (json) => cleanConfig(fromFile(CONFIG_KIND, json));

  /**
   * The slip file stands on its own: meeting point and ways home are written out, so the slip looks the same for someone
   * with other settings. It holds nothing else from the settings, in particular no phone number.
   */
  function exportSlip(slip, config) {
    return toFile(SLIP_KIND, Object.assign(pick(SLIP_FIELDS, slip), { meeting_point: meetingPoint(slip, config), ways_home: waysHome(slip, config), free_text: freeText(slip) }));
  }

  /** Splits the ways home of the file again into those of the own settings (on/off) and extra ones. */
  function importSlip(json, config) {
    const data = fromFile(SLIP_KIND, json), ways = list(data.ways_home), own = list(config.ways_home);
    return Object.assign(pick(SLIP_FIELDS, data), {
      ways_off: own.filter((w) => !ways.includes(w)),
      ways_extra: ways.filter((w) => !own.includes(w)),
      free_text: freeText(data)
    });
  }

  const slipFileName = (base, slip) => base + (parseDate(slip.date) ? "-" + text(slip.date) : "") + ".json";

  const api = { list, parseDate, formatDate, upcoming, fromEvent, mergeEvent, waysHome, validate, buildModel, cleanConfig, exportConfig, importConfig, exportSlip, importSlip, slipFileName };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.OutingSlip = api;
})(typeof self !== "undefined" ? self : this);
