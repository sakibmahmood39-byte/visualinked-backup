/* The business card you can turn over.
   Tap it (or press Enter) to flip. Drag sideways to turn it by hand. A mouse tilts it a little.
   Plain script, nothing to install. */
(function () {
  var stage = document.querySelector("[data-card]");
  if (!stage) return;

  var card = stage.querySelector(".card3d-card");
  var front = stage.querySelector(".card3d-front");
  var back = stage.querySelector(".card3d-back");
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var base = 0; // resting angle, always a multiple of 180
  var drag = null; // the finger or mouse that is turning the card
  var justDragged = false;

  function side() {
    return (((Math.round(base / 180) % 2) + 2) % 2) === 0 ? "front" : "back";
  }

  // Turn the card, and slide the band of light across it as it turns.
  function paint(ry, rx, smooth) {
    card.style.transition = smooth && !calm ? "" : "none";
    card.style.setProperty("--ry", ry + "deg");
    card.style.setProperty("--rx", rx + "deg");
    var off = ry - Math.round(ry / 180) * 180; // how far from lying flat, -90 to 90
    card.style.setProperty("--shine", Math.max(0, Math.min(100, 50 + off * 1.1 + rx * 1.5)) + "%");
  }

  function settle() {
    paint(base, 0, true);
    var s = side();
    stage.setAttribute("aria-label", "Business card, " + s + " side. Tap or press Enter to turn it over.");
    stage.setAttribute("aria-pressed", s === "back" ? "true" : "false");
    front.setAttribute("aria-hidden", s === "front" ? "false" : "true");
    back.setAttribute("aria-hidden", s === "back" ? "false" : "true");
  }

  function flip(direction) {
    base += 180 * (direction || 1);
    stage.classList.add("is-touched"); // stops the gentle sway once someone has used it
    settle();
  }

  stage.addEventListener("pointerdown", function (e) {
    if (e.button) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
    stage.classList.add("is-active");
  });

  window.addEventListener("pointermove", function (e) {
    if (drag && e.pointerId === drag.id) {
      var dx = e.clientX - drag.x;
      var dy = e.clientY - drag.y;
      if (!drag.moved) {
        if (Math.abs(dx) < 8) return; // a tap, or the start of a page scroll
        drag.moved = true;
        try { stage.setPointerCapture(e.pointerId); } catch (err) { /* older browsers */ }
      }
      paint(base + dx * 0.6, Math.max(-14, Math.min(14, -dy * 0.12)), false);
    } else if (!drag && e.pointerType === "mouse" && !calm) {
      var r = stage.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
      stage.classList.add("is-active");
      paint(base + ((e.clientX - r.left) / r.width - 0.5) * 18, (0.5 - (e.clientY - r.top) / r.height) * 12, true);
    }
  });

  function release(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag;
    drag = null;
    stage.classList.remove("is-active");
    if (!d.moved) return; // a plain tap: the click below flips it
    justDragged = true;
    setTimeout(function () { justDragged = false; }, 80);
    base = Math.round((base + (e.clientX - d.x) * 0.6) / 180) * 180; // come to rest on the nearer side
    stage.classList.add("is-touched");
    settle();
  }
  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", release);

  stage.addEventListener("pointerleave", function (e) {
    if (!drag && e.pointerType === "mouse") {
      stage.classList.remove("is-active");
      settle();
    }
  });

  stage.addEventListener("click", function () {
    if (!justDragged) flip(1);
  });

  stage.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(1); }
    if (e.key === "ArrowRight") { e.preventDefault(); flip(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); flip(-1); }
  });

  settle();

  // "Share": the phone's own share sheet where there is one, otherwise copy the link.
  var share = document.querySelector("[data-share]");
  if (share) {
    share.addEventListener("click", function () {
      var link = share.getAttribute("data-share") || window.location.href;
      if (navigator.share) {
        navigator.share({ title: document.title, url: link }).catch(function () { /* closed without sharing */ });
        return;
      }
      var label = share.querySelector("[data-share-label]");
      var old = label.textContent;
      var done = function () {
        label.textContent = "Link copied";
        setTimeout(function () { label.textContent = old; }, 2000);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(link).then(done, function () {});
      }
    });
  }
})();
