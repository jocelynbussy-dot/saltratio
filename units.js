// Shared helpers: everything is computed in grams, then shown in the unit the reader picked.
var TO_G = { g: 1, kg: 1000, oz: 28.3495, lb: 453.592 };
// Water: 1 ml weighs 1 g at kitchen temperature (close enough for brine).
var WATER_TO_G = { ml: 1, l: 1000, cup: 236.588, qt: 946.353, gal: 3785.41 };
// Grams of salt in one teaspoon (approximate, grains differ by brand). Weighing is always better.
// Grams of salt in one teaspoon, by type of grain (approximate: grains differ by brand). Weighing is always better.
// 02.12.2026 (Jocelyn): types you can recognise by looking at the salt, brands only as examples.
var SALT_G_PER_TSP = {
  table: { name: "fine salt", g: 6.0 },
  morton: { name: "small-crystal salt", g: 4.8 },
  diamond: { name: "flaky salt", g: 2.8 }
};
var SALT_OPTIONS = '<option value="table">Fine grains: table salt, fine sea salt</option>' +
  '<option value="morton">Small crystals: coarse kosher salt (e.g. Morton in the US)</option>' +
  '<option value="diamond">Light flakes: flaky salt, flaky kosher salt (e.g. Diamond Crystal)</option>';
document.addEventListener("DOMContentLoaded", function () {
  var s = document.getElementById("salt");
  if (s && !s.options.length) {
    s.innerHTML = SALT_OPTIONS;
    var h = document.createElement("p"); h.className = "hint";
    h.textContent = "Pick by the look of the grain (ground rock salt counts as fine). Only the spoons change: the grams are the same for any salt.";
    s.parentNode.insertBefore(h, s.nextSibling);
  }
});

function num(id) {
  var v = parseFloat(String(document.getElementById(id).value).replace(",", "."));
  return isFinite(v) && v > 0 ? v : 0;
}
function val(id) { return document.getElementById(id).value; }
function fmtG(g) {
  if (g >= 1000) return (g / 1000).toFixed(2).replace(/\.?0+$/, "") + " kg";
  if (g >= 100) return Math.round(g) + " g";
  return g.toFixed(1).replace(/\.0$/, "") + " g";
}
// Spoons rounded to the nearest quarter and written as kitchen fractions (ergonomics pass, 02.12.2026).
function qtr(x) {
  var q = Math.round(x * 4) / 4, w = Math.floor(q), f = ["", "1/4", "1/2", "3/4"][Math.round((q - w) * 4)];
  return (w ? w + (f ? " " : "") : "") + (f || (w ? "" : "1/4"));
}
function fmtSpoons(g, saltKey) {
  var tsp = g / SALT_G_PER_TSP[saltKey].g, n = SALT_G_PER_TSP[saltKey].name;
  if (tsp >= 9) {
    var tbsp = tsp / 3;
    if (tbsp >= 8) { var c = tbsp / 16; return "about " + qtr(c) + (c > 1.125 ? " cups of " : " cup of ") + n; }
    return "about " + qtr(tbsp) + " tablespoons of " + n;
  }
  return "about " + qtr(tsp) + (tsp > 1.125 ? " teaspoons of " : " teaspoon of ") + n;
}
function presets(groupId, onPick) {
  var g = document.getElementById(groupId);
  g.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    g.querySelectorAll("button").forEach(function (x) { x.classList.remove("on"); });
    b.classList.add("on");
    onPick(b.dataset);
  });
}
function live(ids, fn) {
  ids.forEach(function (id) {
    var el = document.getElementById(id);
    el.addEventListener("input", fn);
    el.addEventListener("change", fn);
  });
  fn();
}
