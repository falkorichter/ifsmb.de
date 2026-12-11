// „💬 Frage oder Kommentar?“ (_includes/comment-button.html). The dialog itself is opened by assets/js/abo.js.
// - On submit: copies the page's Microdata (_includes/microdata.html) as JSON into the hidden field "microdata",
//   so the e-mail says exactly which page (type, address, uuid, name …) the comment is about.
// - <page>#comment-thanks (formsubmit.co redirects there after sending): opens the dialog with a thank-you note.
(function () {
  if (window.ifsmbComment) return;
  window.ifsmbComment = true;

  // Reads the first Microdata item of the page: { type, id, properties: { name: value | [values] } }
  function microdata() {
    var root = document.querySelector('.microdata[itemscope]');
    if (!root) return null;
    var props = {};
    root.querySelectorAll('[itemprop]').forEach(function (el) {
      var name = el.getAttribute('itemprop');
      var value = el.getAttribute('content') || el.getAttribute('href') || el.textContent.trim();
      if (!(name in props)) props[name] = value;
      else props[name] = [].concat(props[name], value);
    });
    return { type: root.getAttribute('itemtype'), id: root.getAttribute('itemid'), properties: props };
  }

  document.querySelectorAll('form.comment-form').forEach(function (form) {
    form.addEventListener('submit', function () {
      var field = form.querySelector('[data-comment-microdata]');
      var data = microdata();
      if (field && data) field.value = JSON.stringify(data, null, 2);
    });
  });

  if (location.hash === '#comment-thanks') {
    var dialog = document.getElementById('comment');
    if (!dialog) return;
    var thanks = dialog.querySelector('.comment-thanks');
    if (thanks) thanks.hidden = false;
    if (typeof dialog.showModal === 'function' && !dialog.open) dialog.showModal();
    // drop the hash so a reload does not thank again
    if (history.replaceState) history.replaceState(null, '', location.pathname + location.search);
  }
})();
