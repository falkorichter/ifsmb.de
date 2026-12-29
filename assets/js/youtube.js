// YouTube videos for the ➕/✏️ forms ("➕ Baustein" → YouTube, neu.js): reads the video id from any kind of YouTube
// address and gets preview image and title in the browser. The website itself never loads anything from YouTube: the
// preview is stored as a photo of the page, the video is only linked. YouTube is asked once, when the editor clicks
// "Einfügen" (described in the Impressum). YouTube allows both requests from other websites (CORS).
(function (root, factory) {
  if (typeof module !== "undefined" && module.exports) module.exports = factory();
  else root.YouTubeVideo = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var WIDTH = 1280, THUMB = 600, QUALITY = 0.82, TIMEOUT = 10000;
  // biggest first; maxres and sd don't exist for every video, hq always does
  var SIZES = ["maxresdefault", "sddefault", "hqdefault"];

  // "1h2m3s", "199s", "199" → seconds
  function seconds(v) {
    var m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(v || "");
    return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0;
  }
  // watch?v=…, youtu.be/…, /shorts/…, /live/…, /embed/… (also m., music., nocookie, without https://)
  // → { id, url } with a clean address: only the video and the start time, no tracking (si, pp …); null if it is no video
  function parse(input) {
    var u, text = String(input || "").trim();
    try { u = new URL(/^https?:\/\//i.test(text) ? text : "https://" + text); } catch (e) { return null; }
    var host = u.hostname.replace(/^(www|m|music)\./, ""), path = u.pathname.split("/"), id = null;
    if (host === "youtu.be") id = path[1];
    else if (host === "youtube.com" || host === "youtube-nocookie.com") {
      id = /^(shorts|live|embed|v)$/.test(path[1]) ? path[2] : path[1] === "watch" ? u.searchParams.get("v") : null;
    }
    if (!/^[\w-]{11}$/.test(id || "")) return null;
    var start = seconds(u.searchParams.get("t") || u.searchParams.get("start"));
    return { id: id, url: "https://www.youtube.com/watch?v=" + id + (start ? "&t=" + start + "s" : "") };
  }

  // Titles are free text: without the characters that mean something in Markdown, kramdown ("|" would start a table) or Liquid
  function clean(text) {
    return String(text || "").replace(/\s*\|+\s*/g, " – ").replace(/[\[\]{}<>\\`*]/g, "").replace(/\s+/g, " ").trim();
  }
  // German like the content: this text stays on the page
  function description(meta) {
    var title = clean(meta && meta.title), author = clean(meta && meta.author);
    return title ? "Video „" + title + "“" + (author ? " von " + author : "") : "Vorschaubild des Videos";
  }
  // _plugins/galerie.rb and safe-markdown.js turn this line into the preview with "▶ Video auf YouTube ansehen"
  function markdown(alt, image, url) { return "[![" + alt + "](" + image + ")](" + url + ")"; }

  // null: YouTube says no (e.g. there is no preview in this size); rejects if it can't be reached
  function get(url) {
    var ctrl = new AbortController(), timer = setTimeout(function () { ctrl.abort(); }, TIMEOUT);
    var done = function () { clearTimeout(timer); };
    var p = fetch(url, { signal: ctrl.signal, credentials: "omit", referrerPolicy: "no-referrer" }).then(function (r) { return r.ok ? r.blob() : null; });
    p.then(done, done);
    return p;
  }
  // { title, author }, or null – the video can be linked without it
  function meta(id) {
    return get("https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent("https://www.youtube.com/watch?v=" + id))
      .then(function (b) { return b && b.text(); })
      .then(function (s) { var o = s && JSON.parse(s); return o ? { title: o.title, author: o.author_name } : null; })
      .catch(function () { return null; });
  }
  // Drawn anew at 16:9: sd and hq are 4:3 with black bars, and the canvas drops all metadata
  function draw(img, width) {
    var w = Math.min(img.width, img.height * 16 / 9), h = w * 9 / 16, c = document.createElement("canvas");
    c.width = Math.round(Math.min(width, w)); c.height = Math.round(c.width * 9 / 16);
    var ctx = c.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, (img.width - w) / 2, (img.height - h) / 2, w, h, 0, 0, c.width, c.height);
    return new Promise(function (ok, no) { c.toBlob(function (b) { if (b) ok(b); else no(new Error("toBlob")); }, "image/jpeg", QUALITY); });
  }
  // → { full, thumb } (JPEG blobs like PhotoEditor's), or null if there is no such video
  function preview(id) {
    var failed = null;
    return SIZES.reduce(function (chain, size) {
      return chain.then(function (found) {
        return found || get("https://i.ytimg.com/vi/" + id + "/" + size + ".jpg").catch(function (err) { failed = err; return null; });
      });
    }, Promise.resolve(null)).then(function (blob) {
      if (!blob) { if (failed) throw failed; return null; }
      return createImageBitmap(blob).then(function (img) {
        return Promise.all([draw(img, WIDTH), draw(img, THUMB)]).then(function (r) { return { full: r[0], thumb: r[1] }; });
      });
    });
  }

  return { parse: parse, description: description, markdown: markdown, meta: meta, preview: preview };
});
