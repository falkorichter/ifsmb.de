// assets/js/markdown-blocks.js
// "➕ Baustein" in the Markdown editor of the ➕/✏️ forms (neu.js): inserts blocks that have no button in OverType's
// toolbar – collapsible block, table, anchor on a heading, table of contents, tip, todo marker.
// Every block is a pure function (value, from, to) → { value, from, to } (new text and selection), so they run in Node
// too; the browser part (build) draws the panel and applies the change with undo (⌘Z). 0 dependencies.
(function (root, factory) {
  if (typeof module !== "undefined" && module.exports) module.exports = factory();
  else root.MarkdownBlocks = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  function t(key, fallback) {
    var F = typeof window !== "undefined" && window.Formular;
    return F && F.t ? F.t("form.blocks." + key, null, fallback) : fallback;
  }

  // ---------- text helpers ----------
  // Without a selection a block goes below the paragraph the cursor is in, never into the middle of it.
  function endOfParagraph(value, pos) {
    var start = value.lastIndexOf("\n", pos - 1) + 1, end = value.indexOf("\n", pos);
    if (!value.slice(start, end < 0 ? value.length : end).trim()) return pos;
    var gap = /\n[ \t]*(?=\n)/g;
    gap.lastIndex = pos;
    var m = gap.exec(value);
    return m ? m.index : value.length;
  }
  // Puts block between blank lines; mark is the part of it that ends up selected, ready to be typed over.
  function putBlock(value, from, to, block, mark) {
    if (from === to) from = to = endOfParagraph(value, from);
    var before = value.slice(0, from).replace(/\s+$/, ""), after = value.slice(to).replace(/^\s+/, "");
    var head = before ? before + "\n\n" : "", start = head.length + block.indexOf(mark);
    return { value: head + block + "\n" + (after ? "\n" + after : ""), from: start, to: start + mark.length };
  }

  // Heading → id: lower case, umlauts spelled out, only a–z, 0–9 and "-" (safe-markdown.js reads those too)
  function slug(text) {
    var s = text.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");
    if (s.normalize) s = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    s = s.replace(/['’"]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    return /^[a-z]/.test(s) ? s : "abschnitt" + (s ? "-" + s : "");
  }
  function plain(text) {
    return text.replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/<[^>]+>/g, "").replace(/[*`~]/g, "").replace(/[\[\]]/g, "").trim();
  }
  // All headings outside of code blocks. The id is either at the end of the line ({#id}) or in the line below ({: #id}).
  function headings(value) {
    var lines = value.split("\n"), pos = 0, fence = false, out = [];
    lines.forEach(function (line, i) {
      if (/^\s*(```|~~~)/.test(line)) fence = !fence;
      var m = !fence && /^(#{1,6})[ \t]+(.*?)[ \t]*$/.exec(line);
      if (m) {
        var own = /\s*\{#([\w:-]+)\}$/.exec(m[2]), below = /^\{:[^}]*#([\w:-]+)[^}]*\}\s*$/.exec(lines[i + 1] || "");
        out.push({ level: m[1].length, text: plain(own ? m[2].slice(0, own.index) : m[2]), id: own ? own[1] : below ? below[1] : "",
          start: pos, end: pos + line.replace(/\s+$/, "").length });
      }
      pos += line.length + 1;
    });
    return out;
  }
  function freeId(text, list) {
    var base = slug(text), id = base, n = 2;
    while (list.some(function (h) { return h.id === id; })) id = base + "-" + n++;
    return id;
  }

  // ---------- blocks ----------
  // Placeholders to type over follow the language of the UI; labels that stay in the text are German like the content.
  function collapsible(open) {
    return function (value, from, to) {
      var title = t("collapsible_title", "Titel zum Anklicken"), body = value.slice(from, to).trim() || t("collapsible_body", "Text, der auf- und zuklappt.");
      return putBlock(value, from, to, '<details class="collapsible"' + (open ? " open" : "") + ' markdown="1">\n<summary>' + title + "</summary>\n\n" + body + "\n\n</details>", title);
    };
  }
  function table(value, from, to) {
    var col = t("table_column", "Spalte"), first = col + " 1";
    return putBlock(value, to, to, "| " + first + " | " + col + " 2 | " + col + " 3 |\n|---|---|---|\n|  |  |  |\n|  |  |  |", first);
  }
  // The heading the cursor is in (or the last one above it) gets an id; the id is selected, to shorten it.
  function anchor(value, from, to) {
    var all = headings(value), h = all.filter(function (x) { return x.start <= from; }).pop();
    if (!h) {
      var title = t("anchor_heading", "Überschrift");
      return putBlock(value, to, to, "## " + title + " {#" + freeId(title, all) + "}", title);
    }
    if (h.id) {
      var at = value.indexOf("#" + h.id, h.start + h.level) + 1;
      return { value: value, from: at, to: at + h.id.length };
    }
    var id = freeId(h.text, all), start = h.end + 3;
    return { value: value.slice(0, h.end) + " {#" + id + "}" + value.slice(h.end), from: start, to: start + id.length };
  }
  // One line with jump links to all "##" headings; those without an id get one. An existing line is updated: its label
  // and link texts stay, new headings join in the order of the page.
  function contents(value, from, to) {
    var line = /^\*\*[^*\n]+\*\*[ \t]*\[[^\]\n]+\]\(#[^)\n]+\).*$/m.exec(value), MARK = "\u0000";
    var label = "**Inhalt:**", old = [];
    if (line) {
      label = /^\*\*[^*]+\*\*/.exec(line[0])[0];
      line[0].replace(/\[([^\]]+)\]\(#([^)]+)\)/g, function (_, text, id) { old.push({ text: text, id: id }); return ""; });
      value = value.slice(0, line.index) + MARK + value.slice(line.index + line[0].length);
    } else {
      if (!headings(value).some(function (h) { return h.level === 2; })) return null;
      var put = putBlock(value, to, to, MARK, MARK);
      value = put.value;
    }
    function known(id) { return old.filter(function (o) { return o.id === id; })[0]; }
    var all = headings(value), links = [], shift = 0;
    all.forEach(function (h) {
      if (h.level !== 2 && !(h.id && known(h.id))) return;
      if (!h.id) {
        h.id = freeId(h.text, all);
        var add = " {#" + h.id + "}";
        value = value.slice(0, h.end + shift) + add + value.slice(h.end + shift);
        shift += add.length;
      }
      var before = known(h.id);
      links.push({ text: before ? before.text : h.text, id: h.id });
    });
    old.forEach(function (o) { if (!links.some(function (l) { return l.id === o.id; })) links.push(o); });
    var text = label + " " + links.map(function (l) { return "[" + l.text + "](#" + l.id + ")"; }).join(" · "), at = value.indexOf(MARK);
    return { value: value.slice(0, at) + text + value.slice(at + 1), from: at, to: at + text.length };
  }
  function tip(value, from, to) {
    var label = "💡 Tipp:", body = value.slice(from, to).trim() || t("tip_body", "Was man sich merken sollte.");
    return putBlock(value, from, to, "**" + label + "** " + body, body);
  }
  function todo(value, from, to) {
    var OPEN = '<span class="todo">', body = value.slice(from, to) || t("todo_body", "hier ergänzen");
    return { value: value.slice(0, from) + OPEN + body + "</span>" + value.slice(to), from: from + OPEN.length, to: from + OPEN.length + body.length };
  }

  // ---------- link inside the site ("Seite dieser Website verlinken" in the toolbar, neu.js) ----------
  // What a link would replace: the selection without the spaces around it – and if the selection (or the cursor) is in an
  // existing link, the whole link. → { from, to, label }
  function linkRange(value, from, to) {
    var re = /(!?)\[([^\[\]\n]*)\]\((?:\{\{[^}\n]*\}\}|[^()\n])*\)/g, m;
    while ((m = re.exec(value)) && m.index <= from) {
      if (!m[1] && to <= m.index + m[0].length && (from < to || (from > m.index && to < m.index + m[0].length))) return { from: m.index, to: m.index + m[0].length, label: m[2] };
    }
    var text = value.slice(from, to), start = from + /^\s*/.exec(text)[0].length;
    text = text.trim();
    return { from: text ? start : from, to: text ? start + text.length : to, label: text };
  }
  // name: the resource, used as text if nothing is selected
  function link(value, from, to, target, name) {
    var r = linkRange(value, from, to), label = r.label || String(name).replace(/[\[\]]/g, "").replace(/\s*\|+\s*/g, " – ");
    var text = "[" + label + "](" + target + ")", end = r.from + text.length;
    return { value: value.slice(0, r.from) + text + value.slice(r.to), from: end, to: end };
  }

  // html: true → the encrypted text can't show it (safe-markdown.js escapes HTML)
  // video: true → asks for an address first, then options.insertVideo (neu.js) does the rest
  var BLOCKS = [
    { name: "collapsible", icon: "▸", html: true, apply: collapsible(false), title: "Aufklappbarer Block", help: "Zeigt nur den Titel, ein Klick öffnet den Rest. Markierter Text kommt hinein." },
    { name: "collapsible_open", icon: "▾", html: true, apply: collapsible(true), title: "Aufklappbar, anfangs offen", help: "Derselbe Block, aber schon geöffnet." },
    { name: "table", icon: "▦", apply: table, title: "Tabelle", help: "Drei Spalten, zwei Zeilen – weitere Zeilen einfach darunter schreiben." },
    { name: "contents", icon: "☰", apply: contents, title: "Inhaltsverzeichnis", help: "Eine Zeile mit Links zu allen Überschriften 2 (##). Noch einmal klicken aktualisiert sie." },
    { name: "anchor", icon: "#", apply: anchor, title: "Sprungmarke", help: "Gibt der Überschrift am Cursor einen Namen. Link dorthin: [Text](#name)" },
    { name: "youtube", icon: "▶", video: true, title: "YouTube-Video", help: "Link einfügen – Vorschaubild und Titel kommen automatisch dazu." },
    { name: "tip", icon: "💡", apply: tip, title: "Tipp", help: "Absatz mit Symbol und fettem Stichwort am Anfang." },
    { name: "todo", icon: "✎", html: true, apply: todo, title: "Noch offen", help: "Markiert eine Stelle, an der noch etwas fehlt." }
  ];

  // ---------- browser ----------
  // Replaces only the part that differs; insertText keeps undo (⌘Z) working, with a fallback for browsers without it.
  function applyEdit(ta, next) {
    var old = ta.value, value = next.value, a = 0, b = 0, max = Math.min(old.length, value.length);
    while (a < max && old[a] === value[a]) a++;
    while (b < max - a && old[old.length - 1 - b] === value[value.length - 1 - b]) b++;
    ta.focus();
    if (old !== value) {
      var piece = value.slice(a, value.length - b);
      ta.setSelectionRange(a, old.length - b);
      if (!(document.execCommand && document.execCommand("insertText", false, piece)) || ta.value !== value) {
        ta.value = value;
        ta.dispatchEvent(new Event("input", { bubbles: true }));
      }
    }
    ta.setSelectionRange(next.from, next.to);
  }

  // Button and panel for one editor: head = the row above the text field, getTextarea = its current textarea
  // options.insertVideo(address, again) → Promise<message> ("" = inserted); again() repeats it once GitHub is connected
  function build(head, getTextarea, options) {
    var esc = window.Formular.esc, id = "form-blocks-" + (options.name || "text");
    var button = document.createElement("button"), panel = document.createElement("div");
    button.type = "button";
    button.className = "btn btn-ghost btn-small form-blocks-toggle";
    button.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-controls", id);
    button.title = t("button_title", "Aufklappbare Blöcke, Tabellen, Inhaltsverzeichnis … einfügen");
    button.textContent = t("button", "➕ Baustein");
    panel.className = "form-blocks";
    panel.id = id;
    panel.hidden = true;
    var blocks = BLOCKS.filter(function (b) { return !(b.html && options.encrypted) && !(b.video && !options.insertVideo); });
    panel.innerHTML = blocks.map(function (b) {
      return '<button type="button" class="form-block" data-block="' + b.name + '"><span class="form-block-icon" aria-hidden="true">' + b.icon + "</span><span><strong>"
        + esc(t(b.name, b.title)) + "</strong><small>" + esc(t(b.name + "_help", b.help)) + "</small></span></button>";
    }).join("") + '<div class="form-block-video" hidden><input type="text" inputmode="url" autocomplete="off" placeholder="https://www.youtube.com/watch?v=…" aria-label="'
      + esc(t("youtube_label", "Adresse des YouTube-Videos")) + '"><button type="button" class="btn btn-small">' + esc(t("youtube_insert", "Einfügen")) + "</button><small>"
      + esc(t("youtube_privacy", "Holt Bild und Titel einmal von YouTube. Auf der Seite liegt dann nur das Bild, das Video ist verlinkt.")) + '</small></div><p class="form-hilfe" role="status" hidden></p>';
    var note = panel.querySelector("[role=status]");
    var video = panel.querySelector(".form-block-video"), address = video.querySelector("input"), insert = video.querySelector("button");
    function say(text) { note.textContent = text; note.hidden = !text; }
    function insertVideo() {
      if (insert.disabled) return;
      insert.disabled = true;
      say(t("youtube_loading", "⏳ Hole Vorschaubild und Titel …"));
      options.insertVideo(address.value, insertVideo).then(function (message) {
        insert.disabled = false;
        say(message);
        if (!message) { address.value = ""; show(false); }
      });
    }
    insert.addEventListener("click", insertVideo);
    address.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); insertVideo(); } });
    function show(open) {
      panel.hidden = !open;
      note.hidden = video.hidden = true;
      button.setAttribute("aria-expanded", String(open));
    }
    button.addEventListener("click", function () { show(panel.hidden); });
    panel.addEventListener("click", function (e) {
      var item = e.target.closest("[data-block]"), ta = getTextarea();
      if (!item || !ta) return;
      var block = blocks.filter(function (b) { return b.name === item.getAttribute("data-block"); })[0];
      if (block.video) { say(""); video.hidden = false; address.focus(); return; }
      video.hidden = true;
      var next = block.apply(ta.value, ta.selectionStart, ta.selectionEnd);
      if (!next) {
        say(t("contents_empty", "Dafür braucht der Text mindestens eine Überschrift 2 (## Überschrift)."));
        return;
      }
      show(false);
      applyEdit(ta, next);
    });
    // Escape closes only the panel, not the whole form
    [button, panel].forEach(function (el) {
      el.addEventListener("keydown", function (e) {
        if (e.key !== "Escape" || panel.hidden) return;
        e.preventDefault(); e.stopPropagation();
        show(false); button.focus();
      });
    });
    head.insertBefore(button, head.querySelector(".form-md-toggle"));
    head.insertAdjacentElement("afterend", panel);
  }

  return { build: build, applyEdit: applyEdit, link: link, linkRange: linkRange, blocks: BLOCKS, headings: headings, slug: slug };
});
