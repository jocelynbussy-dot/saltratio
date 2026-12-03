// Salt Ratio, 03.12.2026: keeps the last settings of each calculator on this device, and opens a calculator
// on a choice made on the home page (?pick=Sauerkraut). Loaded after the page script, so it runs once the
// choice buttons exist. Nothing is sent anywhere: one localStorage entry per calculator.
(function () {
  var PREFIX = "saltratio-settings-v1:";
  var KEY = PREFIX + location.pathname.split("/").filter(Boolean).pop();
  var GROUPS = ["how", "what", "when", "machine"]; // choice buttons, in the order the page reads them
  // Amount fields and their unit lists. With a choice from the home page, the unit comes back and the
  // amount the choice proposes is converted into it; the strength and the curing salt always come from
  // the choice itself, never from an older visit.
  var PAIRS = [["amount", "unit"], ["veg", "vegU"], ["water", "waterU"], ["meat", "meatU"]];
  var WITH_PICK = ["salt", "nit"];
  var calc = document.querySelector(".calc");
  if (!calc) return;

  function label(b) {
    var t = b.firstChild && b.firstChild.nodeType === 3 ? b.firstChild.textContent : b.textContent;
    return t.trim();
  }
  function fields() {
    return Array.prototype.filter.call(calc.querySelectorAll("input[id], select[id]"), function (e) { return e.type !== "file"; });
  }
  function read() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      if (!s || typeof s !== "object" || !s.f || typeof s.f !== "object") return null;
      if (!s.b || typeof s.b !== "object") s.b = {};
      return s;
    } catch (e) { return null; }
  }
  function shown(e) { return e && e.offsetParent !== null; }
  function quantity() {
    for (var i = 0; i < PAIRS.length; i++) {
      var a = document.getElementById(PAIRS[i][0]), u = document.getElementById(PAIRS[i][1]);
      if (shown(a) && u && u.selectedOptions[0] && a.value) return a.value + " " + u.selectedOptions[0].textContent;
    }
    return "";
  }
  function save() {
    var s = { t: Date.now(), b: {}, f: {}, q: quantity() };
    GROUPS.forEach(function (g) {
      var el = document.getElementById(g), on = el && el.querySelector("button.on");
      if (on) s.b[g] = label(on);
    });
    fields().forEach(function (e) { s.f[e.id] = e.value; });
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
  }
  function press(g, text, loose) {
    var el = document.getElementById(g), t = String(text || "").toLowerCase(), hit = null;
    if (!el || !t) return false;
    Array.prototype.forEach.call(el.querySelectorAll("button"), function (b) {
      var l = label(b).toLowerCase();
      if (!hit && (l === t || (loose && l.indexOf(t) === 0))) hit = b;
    });
    if (hit && !hit.classList.contains("on")) hit.click();
    return !!hit;
  }
  function has(e, v) { return Array.prototype.some.call(e.options, function (o) { return o.value === v; }); }
  function setField(id, v) {
    var e = document.getElementById(id);
    if (!e || typeof v !== "string" || e.value === v) return;
    if (e.tagName === "SELECT" && !has(e, v)) return;
    e.value = v;
    e.dispatchEvent(new Event("change", { bubbles: true }));
  }
  function tidy(x) {
    return x >= 10 ? String(Math.round(x)) : x >= 1 ? String(Math.round(x * 10) / 10) : String(Math.round(x * 100) / 100);
  }
  function start() {
    var q = new URLSearchParams(location.search), pick = q.get("pick"), s = read(), picked = false;
    // A choice from the home page always wins: the strength and the curing salt never come back with it,
    // even when it is the same choice as last time (fresh reviewer, 03.12.2026).
    var same = pick && s && typeof s.b.what === "string" && s.b.what.toLowerCase().indexOf(pick.toLowerCase()) === 0;
    if (pick) {
      if (q.get("how")) press("how", q.get("how"), true); else if (s && s.b.how) press("how", s.b.how);
      if (s && s.b.machine) press("machine", s.b.machine);
      picked = press("what", pick, true);
    }
    if (picked) {
      if (s) {
        WITH_PICK.forEach(function (id) { setField(id, s.f[id]); });
        PAIRS.forEach(function (p) {
          var a = document.getElementById(p[0]), u = document.getElementById(p[1]), want = s.f[p[1]];
          if (same && typeof s.f[p[0]] === "string" && u && has(u, want)) { setField(p[1], want); setField(p[0], s.f[p[0]]); return; }
          if (!a || !u || typeof want !== "string" || u.value === want || !has(u, want)) return;
          var t = TO_G[u.value] && TO_G[want] ? TO_G : WATER_TO_G[u.value] && WATER_TO_G[want] ? WATER_TO_G : null;
          var v = parseFloat(String(a.value).replace(",", "."));
          if (!t || !isFinite(v)) return;
          a.value = tidy(v * t[u.value] / t[want]);
          u.value = want;
          u.dispatchEvent(new Event("change", { bubbles: true }));
        });
      }
      // On a phone, bring the first amount to fill into view; the result sits just below it.
      if (window.innerWidth < 700) {
        for (var i = 0; i < PAIRS.length; i++) {
          var f = document.getElementById(PAIRS[i][0]);
          if (shown(f)) { window.scrollTo(0, f.getBoundingClientRect().top + window.pageYOffset - 140); break; }
        }
      }
      save();
    } else if (s) {
      GROUPS.forEach(function (g) { if (s.b[g]) press(g, s.b[g]); });
      // Lists first (a unit list can depend on the method), then the numbers.
      fields().forEach(function (e) { if (e.tagName === "SELECT") setField(e.id, s.f[e.id]); });
      fields().forEach(function (e) { if (e.tagName !== "SELECT") setField(e.id, s.f[e.id]); });
      note("Your last settings are back. They stay on this device only.");
    }
    calc.addEventListener("click", function (e) { if (e.target.closest(".presets button")) setTimeout(save, 0); });
    calc.addEventListener("input", save);
    calc.addEventListener("change", save);
  }
  function note(text) {
    var p = document.createElement("p");
    p.className = "kept";
    p.appendChild(document.createTextNode(text + " "));
    var b = document.createElement("button");
    b.type = "button"; b.textContent = "Start fresh";
    b.onclick = function () { try { localStorage.removeItem(KEY); } catch (e) {} location.href = location.pathname; };
    p.appendChild(b);
    calc.insertBefore(p, calc.firstChild);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
