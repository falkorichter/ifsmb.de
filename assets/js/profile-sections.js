// Team profile: opens the collapsed section (<details class="profile-section">) that contains the target of the
// address, e.g. /team/<name>/#persoenlicher-blog or #abonnieren (dialog inside the events section).
(function () {
  function openTarget() {
    var id = location.hash.slice(1), target;
    try { target = id && document.getElementById(decodeURIComponent(id)); } catch (e) { return; }
    var section = target && target.closest("details.profile-section");
    if (!section || section.open) return;
    section.open = true;
    if (!target.closest("dialog")) target.scrollIntoView();
  }
  window.addEventListener("hashchange", openTarget);
  openTarget();
})();
