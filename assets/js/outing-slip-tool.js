/*
 * Page glue for /muttizettel/: form, live preview, local storage, import/export and printing. Logic: OutingSlip
 * (assets/js/outing-slip.js). Sends nothing anywhere. Contains no visible text: it comes from the page (labels, template,
 * data-msg-* attributes). Values only ever reach the page through textContent/value, never as HTML.
 */
(function () {
  "use strict";
  const root = document.getElementById("outing-slip");
  if (!root || !window.OutingSlip) return;

  const DRAFT_KEY = "ifsmb-outing-slip-draft", CONFIG_KEY = "ifsmb-outing-slip-config";
  const q = (sel) => root.querySelector(sel);
  const slipForm = q("[data-slip-form]"), configForm = q("[data-config-form]");
  const eventSelect = q("[data-event]"), eventHint = q("[data-event-hint]"), configBox = q("[data-config-box]");
  const preview = q("[data-preview]"), problemBox = q("[data-problems]"), printButton = q("[data-print]");
  const configStatus = q("[data-config-status]"), fileInput = q("[data-import-file]"), paper = q("[data-paper]");
  const template = q("[data-slip-template]");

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
    for (const el of form.elements) if (el.name) values[el.name] = el.type === "checkbox" ? el.checked : el.value;
    return values;
  }

  function write(form, values) {
    for (const el of form.elements) {
      if (!el.name || !values || !(el.name in values)) continue;
      if (el.type === "checkbox") el.checked = values[el.name] === true;
      else if (typeof values[el.name] === "string") el.value = values[el.name];
    }
  }

  const labelOf = (field) => {
    const el = slipForm.elements[field] || configForm.elements[field];
    return el ? el.closest("label").querySelector("[data-label]").textContent : field;
  };

  // one slip from the template: [data-slot] gets the value, [data-if] disappears without one
  function makeSlip(model) {
    const slip = template.content.firstElementChild.cloneNode(true);
    slip.querySelectorAll("[data-slot]").forEach((el) => { el.textContent = model[el.dataset.slot]; });
    slip.querySelectorAll("[data-if]").forEach((el) => { if (!model[el.dataset.if]) el.remove(); });
    slip.querySelectorAll("[data-way]").forEach((el) => { if (!model.ways.includes(el.dataset.way)) el.remove(); });
    const list = slip.querySelector("[data-ways]");
    model.ways_extra.forEach((way) => { const li = document.createElement("li"); li.textContent = way; list.append(li); });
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
    const slip = read(slipForm), config = read(configForm), model = OutingSlip.buildModel(slip, config);
    slipForm.elements.meeting_point.placeholder = config.default_meeting_point.trim();
    q("[data-weekday]").textContent = model.date;

    const sheet = makeSlip(model);
    preview.replaceChildren(sheet);
    scalePreview();

    const problems = OutingSlip.validate(slip, config, today());
    const lines = problems.filter((p) => p.code !== "missing").map((p) => message("msg" + p.code.replace(/(^|_)(\w)/g, (_, a, c) => c.toUpperCase())));
    const missing = problems.filter((p) => p.code === "missing").map((p) => labelOf(p.field));
    if (missing.length) lines.unshift(message("msgMissing", { fields: missing.join(", ") }));
    // the strip sits below the top half and must never be pushed off the paper
    if (sheet.scrollHeight > sheet.clientHeight + 1 || sheet.scrollWidth > sheet.clientWidth + 1) lines.push(message("msgTooLong"));

    problemBox.replaceChildren(...lines.map((line) => { const li = document.createElement("li"); li.textContent = line; return li; }));
    problemBox.hidden = !lines.length;
    printButton.disabled = lines.length > 0;

    // printing with Ctrl/⌘+P while something is missing prints the reason instead of a half-filled slip
    const a4 = paper.value === "a4";
    pageRule.textContent = "@page { size: " + (a4 ? "A4 portrait" : "A5 landscape") + "; margin: 0; }";
    printArea.classList.toggle("is-a4", a4);
    if (lines.length) { printArea.textContent = lines.join(" "); return; }
    printArea.replaceChildren(makeSlip(model));
    if (a4) printArea.append(makeSlip(model));
  }

  // --- events ---
  const events = OutingSlip.upcoming(JSON.parse(q("[data-events]").textContent), today());
  events.forEach((event, i) => {
    const when = event.date_label || OutingSlip.formatDate(event.date);
    eventSelect.append(new Option(when + " – " + event.title, String(i)));
  });
  q("[data-event-row]").hidden = !events.length;

  eventSelect.addEventListener("change", () => {
    const event = events[eventSelect.value];
    eventHint.hidden = true;
    if (!event) return;
    const values = OutingSlip.fromEvent(event);
    write(slipForm, values);
    if (!values.date) {
      eventHint.textContent = message("msgDateOpen", { label: event.date_label || OutingSlip.formatDate(event.date) + " – " + OutingSlip.formatDate(event.end_date) });
      eventHint.hidden = false;
    }
    save(DRAFT_KEY, read(slipForm));
    update();
  });

  // --- form, draft and private settings ---
  slipForm.addEventListener("input", () => { save(DRAFT_KEY, read(slipForm)); update(); });
  configForm.addEventListener("input", () => { save(CONFIG_KEY, OutingSlip.cleanConfig(read(configForm))); configStatus.textContent = ""; update(); });
  [slipForm, configForm].forEach((form) => form.addEventListener("submit", (e) => e.preventDefault()));
  paper.addEventListener("change", update);

  q("[data-clear-slip]").addEventListener("click", () => {
    slipForm.reset(); eventSelect.value = ""; eventHint.hidden = true;
    remove(DRAFT_KEY); update();
  });
  q("[data-clear-config]").addEventListener("click", () => {
    configForm.reset(); remove(CONFIG_KEY);
    configStatus.textContent = message("msgConfigCleared"); update();
  });

  q("[data-export]").addEventListener("click", () => {
    const url = URL.createObjectURL(new Blob([OutingSlip.exportConfig(read(configForm))], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url; link.download = root.dataset.exportName; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  q("[data-import]").addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", async () => {
    const file = fileInput.files[0];
    fileInput.value = "";
    if (!file) return;
    try {
      const config = OutingSlip.importConfig(await file.text());
      write(configForm, config); save(CONFIG_KEY, config);
      configStatus.textContent = message("msgImported");
    } catch (e) { configStatus.textContent = message("msgImportFailed"); }
    update();
  });

  printButton.addEventListener("click", () => window.print());
  window.addEventListener("resize", scalePreview);

  write(slipForm, load(DRAFT_KEY));
  const storedConfig = load(CONFIG_KEY);
  write(configForm, storedConfig);
  configBox.open = !storedConfig;
  update();
})();
