/*
 * Page glue for /muttizettel/: form, live preview, local storage, import/export and printing. Logic: OutingSlip
 * (assets/js/outing-slip.js). Sends nothing anywhere. Contains no visible text: it comes from the page (labels, template,
 * data-msg-* attributes). Values reach the page through textContent/value, never as HTML; only the free text is
 * Markdown, reduced to plain text formatting (formatted()).
 */
(function () {
  "use strict";
  const root = document.getElementById("outing-slip");
  if (!root || !window.OutingSlip || !window.SafeMarkdown) return;

  const DRAFT_KEY = "ifsmb-outing-slip-draft", CONFIG_KEY = "ifsmb-outing-slip-config";
  const q = (sel) => root.querySelector(sel);
  const slipForm = q("[data-slip-form]"), configForm = q("[data-config-form]");
  const eventSelect = q("[data-event]"), eventHint = q("[data-event-hint]"), eventWarning = q("[data-event-warning]"), configBox = q("[data-config-box]");
  const preview = q("[data-preview]"), problemBox = q("[data-problems]"), printButton = q("[data-print]");
  const configStatus = q("[data-config-status]"), slipStatus = q("[data-slip-status]"), paper = q("[data-paper]"), waysBox = q("[data-ways-box]");
  const wayTemplate = q("[data-way-template]"), template = q("[data-slip-template]");

  // <body> is a flex column with header, page and footer – the sheet to print lives beside them
  const printArea = document.createElement("div");
  printArea.className = "outing-slip-print";
  document.body.append(printArea);
  const pageRule = document.createElement("style");
  document.head.append(pageRule);

  const message = (name, values) => (root.dataset[name] || "").replace(/\{(\w+)\}/g, (_, k) => (values && values[k]) || "");
  const load = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } };
  const save = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage unavailable */ } };
  const remove = (key) => { try { localStorage.removeItem(key); } catch (e) { /* storage unavailable */ } };

  function today() {
    const d = new Date(), two = (n) => String(n).padStart(2, "0");
    return d.getFullYear() + "-" + two(d.getMonth() + 1) + "-" + two(d.getDate());
  }

  function read(form) {
    const values = {};
    for (const el of form.elements) if (el.name) values[el.name] = el.value;
    return values;
  }

  // the tick boxes have no name: they come from the settings, the slip only remembers which ones are off
  function readSlip() {
    const off = [...waysBox.querySelectorAll("input")].filter((el) => !el.checked).map((el) => el.value);
    return Object.assign(read(slipForm), { ways_off: off });
  }

  function drawWays(off) {
    waysBox.replaceChildren(...OutingSlip.list(configForm.elements.ways_home.value).map((way) => {
      const row = wayTemplate.content.firstElementChild.cloneNode(true), box = row.querySelector("input");
      box.value = way; box.checked = !off.includes(way);
      row.querySelector("[data-label]").textContent = way;
      return row;
    }));
  }

  function write(form, values) {
    for (const el of form.elements) {
      const value = el.name && values ? values[el.name] : undefined;
      if (Array.isArray(value)) el.value = value.join("\n");
      else if (typeof value === "string" && (el.tagName !== "SELECT" || value)) el.value = value;
    }
  }

  const labelOf = (field) => {
    const el = slipForm.elements[field] || configForm.elements[field];
    return el ? el.closest("label").querySelector("[data-label]").textContent : field;
  };

  const TEXT_TAGS = new Set(["P", "STRONG", "EM", "DEL", "CODE", "PRE", "UL", "OL", "LI", "H1", "H2", "H3", "H4", "H5", "H6", "BR", "HR",
    "BLOCKQUOTE", "TABLE", "THEAD", "TBODY", "TR", "TH", "TD", "INPUT"]);

  /**
   * Markdown → text formatting only. Built in a <template>, which loads nothing, then everything else goes: a slip file
   * from someone else must not fetch images from a foreign server. Links become "text (address)" – it is for paper.
   */
  function formatted(markdown) {
    const box = document.createElement("template");
    box.innerHTML = SafeMarkdown.render(markdown);
    box.content.querySelectorAll(".post-dateien").forEach((el) => el.remove());
    box.content.querySelectorAll("*").forEach((el) => {
      if (el.tagName === "A") {
        const label = el.textContent, address = (el.getAttribute("href") || "").replace(/^(https?:\/\/|mailto:)/, "");
        el.replaceWith(label === address || el.getAttribute("href") === label || !address ? label : label + " (" + address + ")");
      } else if (!TEXT_TAGS.has(el.tagName)) el.replaceWith(el.getAttribute("alt") || el.textContent);
      else [...el.attributes].forEach((a) => { if (!["type", "checked", "disabled"].includes(a.name)) el.removeAttribute(a.name); });
    });
    return box.content;
  }

  // one slip from the template: [data-slot] gets the value, [data-if] disappears without one
  function makeSlip(model) {
    const slip = template.content.firstElementChild.cloneNode(true);
    slip.querySelectorAll("[data-slot]").forEach((el) => { el.textContent = model[el.dataset.slot]; });
    slip.querySelectorAll("[data-if]").forEach((el) => { if (!model[el.dataset.if]) el.remove(); });
    slip.querySelector("[data-ways]").replaceChildren(...model.ways.map((way) => { const li = document.createElement("li"); li.textContent = way; return li; }));
    const free = slip.querySelector("[data-free-text]");
    if (free) free.replaceChildren(formatted(model.free_text));
    return slip;
  }

  function scalePreview() {
    const slip = preview.firstElementChild;
    if (!slip) return;
    const factor = Math.min(1, preview.clientWidth / slip.offsetWidth);
    slip.style.transform = "scale(" + factor + ")";
    preview.style.height = slip.offsetHeight * factor + "px";
  }

  function update() {
    const slip = readSlip(), config = read(configForm), model = OutingSlip.buildModel(slip, config);
    slipForm.elements.meeting_point.placeholder = config.default_meeting_point.trim();
    q("[data-weekday]").textContent = model.date;

    const sheet = makeSlip(model);
    preview.replaceChildren(sheet);
    // a full slip first gets smaller type and spacing; only what still does not fit is refused below
    const overflows = () => sheet.scrollHeight > sheet.clientHeight + 1 || sheet.scrollWidth > sheet.clientWidth + 1;
    const compact = overflows();
    sheet.classList.toggle("is-compact", compact);
    scalePreview();

    const problems = OutingSlip.validate(slip, config, today());
    const lines = problems.filter((p) => p.code !== "missing").map((p) => message("msg" + p.code.replace(/(^|_)(\w)/g, (_, a, c) => c.toUpperCase())));
    const missing = problems.filter((p) => p.code === "missing").map((p) => labelOf(p.field));
    if (missing.length) lines.unshift(message("msgMissing", { fields: missing.join(", ") }));
    // the strip sits below the top half and must never be pushed off the paper
    if (overflows()) lines.push(message("msgTooLong"));

    problemBox.replaceChildren(...lines.map((line) => { const li = document.createElement("li"); li.textContent = line; return li; }));
    problemBox.hidden = !lines.length;
    printButton.disabled = lines.length > 0;

    // printing with Ctrl/⌘+P while something is missing prints the reason instead of a half-filled slip
    const a4 = paper.value === "a4";
    pageRule.textContent = "@page { size: " + (a4 ? "A4 portrait" : "A5 landscape") + "; margin: 0; }";
    printArea.classList.toggle("is-a4", a4);
    if (lines.length) { printArea.textContent = lines.join(" "); return; }
    printArea.replaceChildren(sheet.cloneNode(true));
    if (a4) printArea.append(sheet.cloneNode(true));
    printArea.querySelectorAll(".slip").forEach((el) => el.removeAttribute("style")); // the preview is scaled
  }

  // --- events ---
  const events = OutingSlip.upcoming(JSON.parse(q("[data-events]").textContent), today());
  events.forEach((event, i) => {
    const when = event.date_label || OutingSlip.formatDate(event.date);
    eventSelect.append(new Option(when + " – " + event.title, String(i)));
  });
  q("[data-event-row]").hidden = !events.length;

  // what nobody typed: the defaults of the form, later the values of the chosen event
  const defaults = () => ({ title: slipForm.elements.title.defaultValue });
  let untouched = defaults(), chosen = "";

  function closeWarning() { eventWarning.hidden = true; eventSelect.value = chosen; }
  function forgetEvent() { untouched = defaults(); chosen = ""; closeWarning(); eventHint.hidden = true; }

  function useEvent(overwrite) {
    const event = events[eventSelect.value], values = OutingSlip.fromEvent(event);
    write(slipForm, OutingSlip.mergeEvent(readSlip(), values, untouched, overwrite).merged);
    untouched = values; chosen = eventSelect.value;
    eventWarning.hidden = true;
    eventHint.hidden = !!values.date;
    if (!values.date) eventHint.textContent = message("msgDateOpen", { label: event.date_label || OutingSlip.formatDate(event.date) + " – " + OutingSlip.formatDate(event.end_date) });
    save(DRAFT_KEY, readSlip());
    update();
  }

  eventSelect.addEventListener("change", () => {
    const event = events[eventSelect.value];
    if (!event) { chosen = ""; eventWarning.hidden = true; eventHint.hidden = true; return; }
    const { conflicts } = OutingSlip.mergeEvent(readSlip(), OutingSlip.fromEvent(event), untouched, true);
    if (!conflicts.length) { useEvent(true); return; }
    q("[data-event-warning-text]").textContent = message("msgEventOverwrites", { fields: conflicts.map(labelOf).join(", ") });
    eventWarning.hidden = false;
  });
  q("[data-event-overwrite]").addEventListener("click", () => useEvent(true));
  q("[data-event-fill]").addEventListener("click", () => useEvent(false));
  q("[data-event-cancel]").addEventListener("click", closeWarning);

  // --- form, draft and private settings ---
  slipForm.addEventListener("input", () => { save(DRAFT_KEY, readSlip()); slipStatus.textContent = ""; update(); });
  configForm.addEventListener("input", () => { drawWays(readSlip().ways_off); save(CONFIG_KEY, OutingSlip.cleanConfig(read(configForm))); configStatus.textContent = ""; update(); });
  [slipForm, configForm].forEach((form) => form.addEventListener("submit", (e) => e.preventDefault()));
  // outside the form element (form="…"), so its events do not bubble through the form
  paper.addEventListener("change", () => { save(DRAFT_KEY, readSlip()); update(); });

  q("[data-clear-slip]").addEventListener("click", () => {
    slipForm.reset(); forgetEvent(); slipStatus.textContent = "";
    drawWays([]); remove(DRAFT_KEY); update();
  });
  q("[data-clear-config]").addEventListener("click", () => {
    configForm.reset(); drawWays(readSlip().ways_off); remove(CONFIG_KEY);
    configStatus.textContent = message("msgConfigCleared"); update();
  });

  // --- files: one for the private settings, one for the slip ---
  function download(name, json) {
    const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url; link.download = name; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function onFile(button, input, status, use) {
    q(button).addEventListener("click", () => q(input).click());
    q(input).addEventListener("change", async () => {
      const file = q(input).files[0];
      q(input).value = "";
      if (!file) return;
      try { use(await file.text()); status.textContent = message("msgImported"); }
      catch (e) { status.textContent = message("msgImportFailed"); }
      update();
    });
  }

  q("[data-export]").addEventListener("click", () => download(root.dataset.configFile, OutingSlip.exportConfig(read(configForm))));
  onFile("[data-import]", "[data-import-file]", configStatus, (json) => {
    const config = OutingSlip.importConfig(json), off = readSlip().ways_off;
    write(configForm, config); drawWays(off);
    save(CONFIG_KEY, OutingSlip.cleanConfig(read(configForm)));
  });

  q("[data-export-slip]").addEventListener("click", () => {
    const slip = readSlip();
    download(OutingSlip.slipFileName(root.dataset.slipFile, slip), OutingSlip.exportSlip(slip, read(configForm)));
  });
  onFile("[data-import-slip]", "[data-import-slip-file]", slipStatus, (json) => {
    const slip = OutingSlip.importSlip(json, read(configForm));
    write(slipForm, slip); drawWays(slip.ways_off);
    forgetEvent();
    save(DRAFT_KEY, readSlip());
  });

  printButton.addEventListener("click", () => window.print());
  window.addEventListener("resize", scalePreview);

  const draft = load(DRAFT_KEY), storedConfig = load(CONFIG_KEY);
  write(configForm, storedConfig);
  write(slipForm, draft);
  drawWays(OutingSlip.list(draft && draft.ways_off));
  configBox.open = !storedConfig;
  update();
})();
