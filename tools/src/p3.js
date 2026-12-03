
/* =================== AIR WAR =================== */
/* Air Combat Table [9.7]: die 1..7 (7 = 6+1 in round two) x air superiority rating 1..5 */
var ACT = [["—","—","—","—","H"],["—","—","—","H","A"],["—","—","H","A","SH"],["—","H","A","SH","SH"],["H","A","SH","SH","SX"],["A","SH","SH","SX","SX"],["SX","SX","SX","SX","SX"]];
/* Air Defense Fire Table [9.8]: die 1..7 (AA gets +1 in enemy ZOC) x GA, S/I, RC, LS, AA */
var ADF = {GA: ["—","—","—","—","A","SH","SH"], SI: ["—","—","—","—","H","A","A"], RC: ["—","—","—","—","A","SH","SH"], LS: ["—","—","—","—","—","A","A"], AA: ["—","—","—","—","AD","A2D","A2D"]};
var ADFN = {GA: "Ground attack", SI: "Strike/interdiction", RC: "Runway cratering", LS: "Logistical strike", AA: "Airborne assault"};
var RESN = {"—": "No effect", H: "Halved: rating halved for the rest of the turn", A: "Aborted: returns to the flown box", SH: "Shot down and halved: goes to the shot-down box at the end of the round, rating halved", SX: "Shot down immediately",
  AD: "Aborted and disrupted: returns to its start hex with 1 disruption, can't otherwise move or attack this phase", A2D: "Aborted and disrupted twice: returns with 2 disruptions"};
function rollN(n){ var a = []; for(var i = 0; i < n; i++) a.push(d6()); return a; }
TABS.air = function(el){
  var st = store.get("air", {ac: {rat: 3, rd: 1}, ad: {m: "GA", zoc: false}, hv: {r: 3, aw: false, wx: "clear", h: 0}, si: {r: 2, n: 2}, ls: {r: 2}, rc: {r: 2}, mt: {r: 4, n: 3}, sf: {t: 2, bsf: false}});
  function save(){ store.set("air", st); }
  function sel(id, v, opts){ return "<select data-m='" + id + "'>" + opts.map(function(o){ return "<option value='" + o[0] + "'" + (String(o[0]) === String(v) ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select>"; }
  function inp(id, v, lab, mn, mx){ return "<label class='f'>" + lab + "<input type='number' min='" + mn + "' max='" + mx + "' data-m='" + id + "' value='" + v + "'></label>"; }
  function card(id, title, ch, ref, body, btn){ return "<div class='card'><h2>" + title + " " + refA(ref) + " " + (ch ? chartA(ch, "chart") : "") + "</h2>" + body + "<div class='row' style='margin-top:8px'><button class='btn primary' data-roll='" + id + "'>" + (btn || "Roll") + "</button></div><div data-out='" + id + "' style='margin-top:6px'></div></div>"; }
  function render(){
    var h = "<div class='grid'>";
    h += card("ac", "Air combat", "air-combat", "9.7",
      "<div class='row'>" + inp("ac.rat", st.ac.rat, "Firing unit's air superiority rating (after halving)", 0, 5) + "<label class='f'>Round" + sel("ac.rd", st.ac.rd, [[1, "First round (air superiority vs air superiority)"], [2, "Second round (+1, vs strike/GA units)"]]) + "</label></div>" +
      "<p class='small muted'>Highest rating fires first; equal ratings fire simultaneously. Two results on one unit combine (two H = quartered; SH + A in round two = SX) " + refA("9.7.3") + ". Stealth F-19/F-117 must be detected first.</p>", "Roll 1d6");
    h += card("ad", "Air defense fire", "air-defense", "9.8",
      "<div class='row'><label class='f'>Mission" + sel("ad.m", st.ad.m, Object.keys(ADFN).map(function(k){ return [k, ADFN[k]]; })) + "</label>" +
      "<label class='chk'><input type='checkbox' data-m='ad.zoc'" + (st.ad.zoc ? " checked" : "") + "> Airborne assault landing in an enemy ZOC (+1) " + refA("12.4.2") + "</label></div>", "Roll 1d6");
    h += card("st", "Stealth detection (F-19 / F-117)", null, "9.12.1", "<p class='small muted'>Roll whenever the Pact fires at a stealth unit, in air combat or air defense fire. 1-3 undetected (can't be fired on), 4-6 detected.</p>", "Roll 1d6");
    h += "<div class='card'><h2>Rating after weather and hits " + refA("14.2") + " " + refA("9.7.3") + "</h2><div class='row'>" + inp("hv.r", st.hv.r, "Printed rating", 0, 9) +
      "<label class='chk'><input type='checkbox' data-m='hv.aw'" + (st.hv.aw ? " checked" : "") + "> All-weather (circled)</label>" +
      "<label class='f'>Weather" + sel("hv.wx", st.hv.wx, [["clear","Clear"],["over","Overcast"],["storm","Storm"],["severe","Severe storm"]]) + "</label>" +
      inp("hv.h", st.hv.h, "Other halvings (H, SH, woods)", 0, 4) + "</div><div data-out='hv' style='margin-top:6px'></div></div>";
    h += card("si", "Strike/interdiction damage", null, "9.5.3.2",
      "<div class='row'>" + inp("si.r", st.si.r, "Strike rating (final)", 0, 9) + inp("si.n", st.si.n, "Ground units in the hex", 1, 12) + "</div><p class='small muted'>Each unit is attacked: roll the strike rating in dice, each 5 or 6 = 1 disruption. Leave a strike marker of that value in the hex for a full turn; units entering it are attacked too and lose 1 MP per hit.</p>", "Roll the strike");
    h += card("ls", "Logistical strike", null, "9.5.3.1.1", "<div class='row'>" + inp("ls.r", st.ls.r, "Strike rating (final)", 0, 9) + "</div><p class='small muted'>Roll the strike rating in dice, total ÷ 2 rounded down = enemy stacking points unsupplied in that theater.</p>", "Roll the strike");
    h += card("rc", "Runway cratering", null, "9.5.3.1.2", "<div class='row'>" + inp("rc.r", st.rc.r, "Strike rating (final)", 0, 9) + "</div><p class='small muted'>Each 4 or 5 = 1 crater; each 6 = 1 air unit destroyed on the runway (taken at random from the available box next maintenance phase).</p>", "Roll the strike");
    h += card("mt", "Maintenance rolls", null, "9.2", "<div class='row'>" + inp("mt.r", st.mt.r, "Maintenance rating", 0, 6) + inp("mt.n", st.mt.n, "Units with that rating in the flown box", 1, 30) + "</div><p class='small muted'>Roll ≤ rating: back to the available box.</p>", "Roll maintenance");
    h += card("sf", "Sixth Fleet withdrawal", null, "9.12.3", "<div class='row'>" + inp("sf.t", st.sf.t, "War turn", 2, 20) + "<label class='chk'><input type='checkbox' data-m='sf.bsf'" + (st.sf.bsf ? " checked" : "") + "> Black Sea Fleet has sortied (−1)</label></div>", "Roll 1d6");
    h += "<div class='card'><h2>Air tables</h2>" + ["air-combat", "air-defense", "weather", "nuclear-war", "unit-id"].map(function(c){ return chartA(c); }).join("") +
      "<h3>Mission sequencing</h3><ul class='why'><li>Strikes " + refA("9.6.1") + ": Pact strikes + escorts, NATO intercepts; NATO strikes + escorts, Pact intercepts.</li><li>Ground attack " + refA("9.6.2") + ": Pact GA + top cover, NATO GA + top cover, then Pact top cover if it sent nothing in step 1.</li><li>Air superiority in a theater = 2 units per air superiority mission, otherwise 1 " + refA("9.4") + ".</li></ul></div>";
    el.innerHTML = h + "</div>"; info();
  }
  function info(){
    var o = el.querySelector("[data-out='hv']"); if(!o) return;
    var r = num(st.hv.r), lines = [];
    if(st.hv.wx === "severe"){ o.innerHTML = pillOut(false, "No missions at all in severe storms") + " " + refA("14.2.3"); return; }
    if(st.hv.wx === "storm" && !st.hv.aw){ o.innerHTML = pillOut(false, "Storm: only all-weather ratings may fly") + " " + refA("14.2.2"); return; }
    if(st.hv.wx === "over" && !st.hv.aw){ r = Math.floor(r / 2); lines.push("Overcast halves it first, fractions down: " + r); }
    var n = num(st.hv.h); if(n && r > 0){ var x = r / Math.pow(2, n); r = roundHalfUp(x); lines.push(n + " halving" + (n > 1 ? "s" : "") + ": " + fr(x) + " rounds to " + r + " (.5 up)"); }
    o.innerHTML = pillOut(r > 0 ? true : false, "Final rating " + r + (r > 0 ? "" : ": can't fly that mission")) + (lines.length ? "<div class='small muted'>" + lines.join("; ") + "</div>" : "");
  }
  function out(id, html){ var o = el.querySelector("[data-out='" + id + "']"); if(o) o.innerHTML = html; }
  el.addEventListener("input", function(e){ var t = e.target, k = t.dataset.m; if(!k) return; var p = k.split("."), v = t.type === "checkbox" ? t.checked : t.type === "number" ? num(t.value) : (/^\d+$/.test(t.value) ? +t.value : t.value); st[p[0]][p[1]] = v; save(); info(); });
  el.addEventListener("click", function(e){
    var b = e.target.closest("[data-roll]"); if(!b) return; var id = b.dataset.roll;
    if(id === "ac"){ var r = num(st.ac.rat), d = d6(), m = d + (st.ac.rd == 2 ? 1 : 0); spin($("hdrDieVal"), d); if(r < 1){ out(id, pillOut(false, "Rating 0: can't fire")); return; }
      var res = ACT[Math.min(7, m) - 1][Math.min(5, r) - 1]; out(id, pillOut(res === "—" ? false : true, "Rolled " + d + (m !== d ? "+1=" + m : "") + " at rating " + r + ": " + res) + "<div class='small'>" + RESN[res] + "</div>"); logRoll("Air combat r" + r, d + " → " + res); }
    else if(id === "ad"){ var d2 = d6(), m2 = d2 + (st.ad.m === "AA" && st.ad.zoc ? 1 : 0), res2 = ADF[st.ad.m][Math.min(7, m2) - 1]; spin($("hdrDieVal"), d2);
      out(id, pillOut(res2 === "—" ? true : false, "Rolled " + d2 + (m2 !== d2 ? "+1=" + m2 : "") + " vs " + ADFN[st.ad.m] + ": " + res2) + "<div class='small'>" + RESN[res2] + (res2 === "H" || res2 === "SH" ? "; the mission is performed at half rating" : "") + "</div>"); logRoll("Air defense " + st.ad.m, d2 + " → " + res2); }
    else if(id === "st"){ var d3 = d6(); spin($("hdrDieVal"), d3); out(id, pillOut(d3 <= 3 ? null : true, "Rolled " + d3 + ": " + (d3 <= 3 ? "not detected, may not be fired on" : "detected, fire normally"))); logRoll("Stealth detection", d3); }
    else if(id === "si"){ var n = Math.max(1, num(st.si.n)), r4 = num(st.si.r), rows = [];
      for(var u = 0; u < n; u++){ var rr = rollN(r4), hits = rr.filter(function(x){ return x >= 5; }).length; rows.push("<div>Unit " + (u + 1) + ": " + (rr.join(" ") || "no dice") + " → <b>" + hits + " disruption" + (hits === 1 ? "" : "s") + "</b></div>"); }
      out(id, rows.join("") + "<div class='small muted'>Place a strike marker of " + r4 + " in the hex.</div>"); logRoll("Strike/interdiction ×" + n, "rating " + r4); }
    else if(id === "ls"){ var a = rollN(num(st.ls.r)), s = a.reduce(function(x, y){ return x + y; }, 0); out(id, pillOut(true, a.join(" + ") + " = " + s + " → " + Math.floor(s / 2) + " stacking points unsupplied")); logRoll("Logistical strike", s + " → " + Math.floor(s / 2) + " SP"); }
    else if(id === "rc"){ var c = rollN(num(st.rc.r)), cr = c.filter(function(x){ return x === 4 || x === 5; }).length, ds = c.filter(function(x){ return x === 6; }).length; out(id, pillOut(true, c.join(" ") + " → " + cr + " crater" + (cr === 1 ? "" : "s") + ", " + ds + " destroyed on runway")); logRoll("Runway cratering", cr + " craters, " + ds + " destroyed"); }
    else if(id === "mt"){ var m3 = rollN(Math.max(1, num(st.mt.n))), ok = m3.filter(function(x){ return x <= num(st.mt.r); }).length; out(id, pillOut(true, m3.join(" ") + " → " + ok + " of " + m3.length + " to the available box")); logRoll("Maintenance r" + num(st.mt.r), ok + "/" + m3.length); }
    else if(id === "sf"){ var t = num(st.sf.t), d5 = d6(), m5 = d5 - (st.sf.bsf ? 1 : 0), need = t >= 5 ? 2 : 1, gone = t >= 2 && m5 <= need; spin($("hdrDieVal"), d5);
      out(id, t < 2 ? pillOut(null, "No check on War Turn 1") : pillOut(gone ? false : true, "Rolled " + d5 + (st.sf.bsf ? "−1=" + m5 : "") + " vs " + need + " or less: " + (gone ? "the F-14 is withdrawn" : "the F-14 stays"))); logRoll("Sixth Fleet withdrawal", d5); }
  });
  render();
};
