// Renaming a page's file in the ✏️ form (assets/js/neu.js, loaded on demand): names, addresses, and the references
// other files hold. No DOM, no network – tested in Node (_scripts/test_rename.js).
//
// A page is connected to others by its address (linked, links in the text), a project also by its file name (part_of,
// related, projects) and by its event_tag in the tags of posts and events. The old address redirects (old_urls,
// _plugins/alte_adressen.rb), but connections are compared by name – so rename() rewrites them.
var PageRename = (function () {
  "use strict";
  var FOLDERS = { _projects: "/projects/", _equipment: "/equipment/", _challenges: "/challenges/" };
  var PROJECT_KEYS = ["part_of", "related", "projects", "projekte"], DATE = /^\d{4}-\d{2}-\d{2}-/;

  // "_posts/2026-12-06-titel.md" → { folder: "_posts", date: "2026-12-06-", slug: "titel", ext: ".md" }
  function split(path) {
    var i = path.lastIndexOf("/"), file = path.slice(i + 1), ext = (file.match(/\.[a-z]+$/i) || [""])[0];
    var name = file.slice(0, file.length - ext.length), folder = path.slice(0, i), date = folder === "_posts" ? (name.match(DATE) || [""])[0] : "";
    return { folder: folder, date: date, slug: name.slice(date.length), ext: ext };
  }
  // the same file with another name; a post keeps the date in front
  function withSlug(path, slug) { var p = split(path); return p.folder + "/" + p.date + slug + p.ext; }
  // address of the page (permalinks in _config.yml); date = the post's `date` (day first), known = its address on the site
  function address(path, date, known) {
    var p = split(path);
    if (known && known.slice(-(p.slug.length + 2)) === "/" + p.slug + "/") return known;
    if (p.folder === "_posts") return "/news/" + (/^\d{4}-\d{2}-\d{2}/.test(date || "") ? date : p.date).slice(0, 10).replace(/-/g, "/") + "/" + p.slug + "/";
    return FOLDERS[p.folder] ? FOLDERS[p.folder] + p.slug + "/" : null;
  }

  function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  // addresses, also with #anchor, ?query, feed.xml or .ics behind – not the end of a longer path or of another website
  function replaceUrl(text, from, to) {
    var re = new RegExp("(^|[^\\w.-])" + escapeRe(from.replace(/\/$/, "")) + "(?=[/.])", "g");
    return text.split("\n").map(function (line) {
      return /^old_urls:/.test(line) ? line : line.replace(re, function (all, before) { return before + to.replace(/\/$/, ""); });
    }).join("\n");
  }
  function replaceName(value, from, to) {
    var comment = (value.match(/(^|\s)#.*$/) || [""])[0], v = value.slice(0, value.length - comment.length);
    return v.replace(new RegExp("(^|[\\s,\\[\"'])" + escapeRe(from) + "(?=$|[\\s,\\]\"'])", "g"), function (all, before) { return before + to; }) + comment;
  }
  // values of these keys: one value, [a, b] (also over several lines) or a list of "- a" lines
  function replaceInKeys(text, keys, from, to) {
    var key = new RegExp("^(\\s*(?:" + keys.join("|") + "):)(.*)$"), inside = null;
    return text.split("\n").map(function (line) {
      var m = line.match(key);
      if (m) {
        inside = /\[[^\]]*$/.test(m[2]) ? "flow" : /^\s*(#.*)?$/.test(m[2]) ? "block" : null;
        return m[1] + replaceName(m[2], from, to);
      }
      if (inside === "flow") { if (line.indexOf("]") >= 0) inside = null; return replaceName(line, from, to); }
      if (inside === "block" && /^\s*- /.test(line)) return replaceName(line, from, to);
      inside = null;
      return line;
    }).join("\n");
  }
  // One file after the rename. change = { url: [from, to], project: [from, to] | null, tag: [from, to] | null }
  function rewrite(path, text, change) {
    var out = change.url ? replaceUrl(text, change.url[0], change.url[1]) : text;
    if (path === "_data/tags.yml") { // display names: "<tag>: <name>"
      var has = change.tag && new RegExp("^" + escapeRe(change.tag[1]) + ":", "m").test(out);
      return change.tag && !has ? out.replace(new RegExp("^" + escapeRe(change.tag[0]) + "(?=:)", "m"), function () { return change.tag[1]; }) : out;
    }
    // names only in the front matter – and in the yaml blocks of todos/todo-<person>.md
    var head = /^todos\//.test(path) ? out : (out.match(/^---\r?\n[\s\S]*?\n---/) || [""])[0], rest = out.slice(head.length);
    if (change.project) head = replaceInKeys(head, PROJECT_KEYS, change.project[0], change.project[1]);
    if (change.tag) head = replaceInKeys(head, ["tags"], change.tag[0], change.tag[1]);
    return head + rest;
  }
  // old_urls after a rename: the address so far comes last, the others keep their order (a post's feed id is its first
  // address). Back to an earlier name: that address is the page again, not a redirect – only a post keeps it, for the id.
  function oldUrls(list, path, url, newUrl) {
    var out = list.filter(function (u) { return u !== newUrl || split(path).folder === "_posts"; });
    if (url && out.indexOf(url) < 0) out.push(url);
    return out.length === 1 && out[0] === newUrl ? [] : out;
  }
  // Files to look at, from /source/references.json (_plugins/reference_index.rb). That index is the one of the live
  // website: after several renames other files may be listed there under an earlier name → former = earlier addresses.
  function candidates(index, change, former) {
    var changes = [change].concat((former || []).map(function (url) {
      var slug = url.replace(/\/$/, "").split("/").pop();
      return { url: [url], project: change.project && [slug], tag: change.tag && [slug] };
    }));
    return changes.reduce(function (all, c) {
      return all.concat(lookUp(index, c).filter(function (p) { return all.indexOf(p) < 0; }));
    }, []);
  }
  function lookUp(index, change) {
    var own = Object.prototype.hasOwnProperty, out = [];
    [["projects", change.project], ["tags", change.tag], ["urls", change.url]].forEach(function (x) {
      var map = index[x[0]] || {}, from = x[1] && x[1][0];
      if (from && own.call(map, from)) map[from].forEach(function (p) { if (out.indexOf(p) < 0) out.push(p); });
    });
    return out;
  }
  return { split: split, withSlug: withSlug, address: address, rewrite: rewrite, oldUrls: oldUrls, candidates: candidates };
})();
if (typeof module !== "undefined") module.exports = PageRename;
