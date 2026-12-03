
/* =================== RULES =================== */
var RIDX = null;
function rankRules(q, filt, list){
  var idx = list ? list.map(function(s){ return {s: s, t: (s.n + " " + s.t).toLowerCase(), x: s.x.join(" ").toLowerCase()}; }) : (RIDX || (RIDX = R.map(function(s){ return {s: s, t: (s.n + " " + s.t).toLowerCase(), x: s.x.join(" ").toLowerCase()}; })));
  q = q.toLowerCase(); var words = q.split(/\s+/).filter(function(w){ return w.length > 1 || /\d/.test(w); }), hits = [];
  if(!words.length) return hits;
  idx.forEach(function(e){
    if(filt && !filt(e.s)) return;
    var sc = 0, miss = 0; words.forEach(function(w){ var inT = e.t.indexOf(w) >= 0, c = e.x.split(w).length - 1; if(inT) sc += 10; sc += Math.min(c, 8); if(c === 0 && !inT) miss++; });
    if(miss > Math.floor(words.length / 3)) return; sc -= miss * 6;
    if(e.t.indexOf(q) >= 0) sc += 25; if(e.s.n === q) sc += 100; if(sc > 0) hits.push({e: e, sc: sc});
  });
  hits.sort(function(a, b){ return b.sc - a.sc || a.e.s.i - b.e.s.i; });
  return hits;
}
function resHtml(hits, words){
  return hits.slice(0, 40).map(function(hh){
    var s = hh.e.s, txt = s.x.join(" "), lo = txt.toLowerCase(), i = lo.indexOf(words[0]), sn = i < 0 ? txt.slice(0, 160) : (i > 60 ? "…" : "") + txt.slice(Math.max(0, i - 60), i + 140);
    sn = esc(sn); words.forEach(function(w){ sn = sn.replace(new RegExp("(" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig"), "<mark>$1</mark>"); });
    return "<div class='res" + (inPlay(s.n) ? "" : " off") + "' data-n='" + s.n + "'><div class='t'>" + s.n + " " + esc(s.t) + tagHtml(s.n) + " <span class='small muted'>" + (s.b ? "PB " : "") + "p." + s.p + "</span></div><div class='small'>" + sn + "…</div></div>";
  }).join("");
}
function treeHtml(tops, cls){
  return tops.map(function(t){
    return "<details class='ch'" + (cls && cls(t) ? " open" : "") + "><summary class='" + (inPlay(t.n) ? "" : "off") + "'>" + esc(t.n + (t.b ? " " : ". ") + t.t) + tagHtml(t.n) + "</summary><ul>" + [t].concat(kids(t.n)).map(function(k){ var d = k.n.split(".").length - 1; return "<li data-r='" + k.n + "' class='" + (inPlay(k.n) ? "" : "off") + "' style='padding-left:" + (d * 14) + "px'><b>" + k.n + "</b> " + esc(k.t) + (k !== t && tagsOf(k.n) && tagsOf(k.n) !== tagsOf(t.n) && TAGRE.test(k.t) ? tagHtml(k.n) : "") + "</li>"; }).join("") + "</ul></details>";
  }).join("");
}
TABS.rules = function(el){
  el.innerHTML = "<div class='card'><input type='search' id='rq' placeholder='Search the rules, e.g. disruption, top cover, 6.3.4' autocomplete='off'>" +
    "<div class='row small' style='margin-top:6px'><label class='chk'><input type='checkbox' id='rAll'> Include rules not in play</label><label class='chk'><input type='checkbox' id='rPb'> Include the Playbook</label></div><div id='rres' style='margin-top:8px'></div></div>" +
    "<details class='card' id='optBox'><summary><b>Optional rules</b> <span class='small muted' id='optN'></span></summary><p class='small muted'>Ticked optional rules count as in play for search, the rule viewer, the turn tracker, the calculators and Ask.</p><div class='optgrid' id='optG'></div></details>" +
    "<div class='card' id='rtree'></div>" +
    "<details class='card'><summary><b>Game Clarifications</b> <span class='small muted'>(" + ER.length + " entries, rulebook p.41)</span></summary><div id='errL'></div></details>";
  function drawTree(){
    $("rtree").innerHTML = "<h2>Rulebook contents <a class='cref' data-page='rules-1'>Page scans</a> <span class='small muted'>" + esc(gameText()) + "</span></h2>" + treeHtml(RB.filter(function(s){ return s.n.indexOf(".") < 0; }));
    $("optN").textContent = optCount() + " on";
  }
  $("optG").innerHTML = OPTROOTS.map(function(k){ var s = BYN[k]; var t = k === "16.3.1.1" ? "Albanian Neutral Reaction Chits [SF, CG]" : s ? s.t : k; return "<label class='chk small'><input type='checkbox' data-opt='" + k + "'" + (OPT[k] ? " checked" : "") + "> " + k + " " + esc(t) + "</label>"; }).join("");
  $("optG").addEventListener("change", function(e){ var k = e.target.dataset.opt; if(k){ OPT[k] = e.target.checked; modeChanged(); } });
  $("errL").innerHTML = ER.map(function(x){ return "<div class='errbox'><b>" + refA(x.n) + " " + esc(x.k) + "</b><div>" + linkText(x.x) + "</div></div>"; }).join("");
  $("rtree").addEventListener("click", function(e){ var li = e.target.closest("li[data-r]"); if(li) openRule(li.dataset.r); });
  var tm = null;
  $("rq").addEventListener("input", function(){ clearTimeout(tm); tm = setTimeout(search, 120); });
  $("rAll").addEventListener("change", search); $("rPb").addEventListener("change", search);
  $("rres").addEventListener("click", function(e){ var r = e.target.closest(".res"); if(r) openRule(r.dataset.n); });
  function search(){
    var q = $("rq").value.trim().toLowerCase(), o = $("rres"), all = $("rAll").checked, pb = $("rPb").checked; store.set("rq", q);
    if(q.length < 2){ o.innerHTML = ""; return; }
    if(/^\d{1,3}(\.\d{1,2})*\.?$/.test(q) && BYN[q.replace(/\.$/, "")]){ openRule(q.replace(/\.$/, "")); }
    var hits = rankRules(q, function(s){ return (pb || !s.b) && (all || inPlay(s.n)); }), words = q.split(/\s+/).filter(Boolean);
    o.innerHTML = hits.length ? "<div class='small muted'>" + hits.length + " section" + (hits.length === 1 ? "" : "s") + (all ? "" : " in play") + "</div>" + resHtml(hits, words) : "<p class='muted'>Nothing found" + (all ? "" : " in play") + ". Try fewer words" + (all ? "" : ", or tick Include rules not in play") + ".</p>";
  }
  drawTree(); MODEW.push(drawTree); MODEW.push(search);
  var last = store.get("rq", ""); if(last){ $("rq").value = last; search(); }
};

/* =================== PLAYBOOK (scenarios, setups, briefing books) =================== */
TABS.scen = function(el){
  el.innerHTML = "<div class='card'><h2>Playbook <a class='cref' data-page='pb-1'>Page scans</a></h2><p class='small muted'>Briefing books, scenarios, victory conditions and setups for each game. Setup lists read better on the page scans; every section has a page link.</p>" +
    "<input type='search' id='sq' placeholder='Search the Playbook, e.g. victory conditions, Berlin, Iraq' autocomplete='off'><div id='sres' style='margin-top:8px'></div></div><div class='card' id='ptree'></div>";
  function draw(){ var g = GB[GAME][3]; $("ptree").innerHTML = "<h2>Contents <span class='small muted'>your game's chapter is open</span></h2>" + treeHtml(PB.filter(function(s){ return /^\d{3}$/.test(s.n); }), function(t){ return t.n === g; }); }
  $("ptree").addEventListener("click", function(e){ var li = e.target.closest("li[data-r]"); if(li) openRule(li.dataset.r); });
  $("sres").addEventListener("click", function(e){ var r = e.target.closest(".res"); if(r) openRule(r.dataset.n); });
  $("sq").addEventListener("input", function(){ var q = $("sq").value.trim().toLowerCase(); if(q.length < 2){ $("sres").innerHTML = ""; return; }
    var hits = rankRules(q, function(s){ return !!s.b; }); $("sres").innerHTML = hits.length ? resHtml(hits, q.split(/\s+/)) : "<p class='muted'>Nothing found.</p>"; });
  draw(); MODEW.push(draw);
};

/* =================== ASK =================== */
var CHAT = [], SAMPLE = null, ABUSY = false;
function apiKey(){ try{ return ["twra", "rsra", "nwra", "trlra", "gcacwra", "gtsra", "ocsra", "bcsra", "aslra"].map(function(p){ return localStorage.getItem(p + ":apikey"); }).filter(Boolean)[0] || ""; }catch(e){ return ""; } }
function mdHtml(t){
  var lines = String(t).split(/\n/), out = [], inL = false;
  function fmt(s){ return s.replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<i>$2</i>"); }
  lines.forEach(function(l){ var m = l.match(/^\s*[-*•]\s+(.*)$/);
    if(m){ if(!inL){ out.push("<ul>"); inL = true; } out.push("<li>" + fmt(m[1]) + "</li>"); return; }
    if(inL){ out.push("</ul>"); inL = false; } if(l.trim()) out.push("<p>" + fmt(l.replace(/^#+\s*/, "")) + "</p>"); });
  if(inL) out.push("</ul>"); return out.join("");
}
function findChart(q){ q = String(q).toLowerCase(); return CH.filter(function(c){ return c.id === q || c.t.toLowerCase() === q; })[0] || CH.filter(function(c){ return (c.t + " " + c.id).toLowerCase().indexOf(q) >= 0; })[0]; }
function citeChip(c){
  c = String(c).trim(); var m;
  if(BYN[c]) return refA(c);
  if((m = /^(?:clarification|gc)\s+(\d+(?:\.\d+)*)$/i.exec(c)) && ERB[m[1]]) return refA(m[1], "Clarification " + m[1]);
  if((m = /^chart\s+(.+)$/i.exec(c))){ var ch = findChart(m[1]); if(ch) return chartA(ch.id, ch.t); }
  return null;
}
function answerHtml(text){
  var keep = [];
  var t = esc(String(text)).replace(/\[([^\]\n]{1,90})\]/g, function(m, inner){
    var parts = inner.replace(/&amp;/g, "&").split(/\s*[;,]\s*/), any = false;
    var out = parts.map(function(p){ var h = citeChip(p); if(h){ any = true; return h; } return esc(p); });
    if(!any) return m; keep.push(out.join(" ")); return "\u0001" + (keep.length - 1) + "\u0001";
  });
  return mdHtml(t).replace(/\u0001(\d+)\u0001/g, function(m, i){ return keep[+i]; });
}
function ruleObj(cite, n){
  cite = String(cite || "").trim().replace(/^\[|\]$/g, ""); var m;
  if((m = /^(?:clarification|gc)\s+(\d+(?:\.\d+)*)$/i.exec(cite))){ var es = ERB[m[1]]; if(!es) return {cite: cite, note: "No clarification for that rule."};
    return {cite: "Clarification " + m[1], source: "Game Clarifications, rulebook p.41", text: es.map(function(e){ return e.k + ": " + e.x; }).join("\n\n")}; }
  var r = BYN[cite.replace(/\.$/, "")];
  if(!r) return {cite: cite, note: "No such rule or playbook section. Use search_rules."};
  var ks = kids(r.n), body = r.x.join("\n");
  if(ks.length && ks.length <= 14) body += "\n\n" + ks.map(function(k){ return k.n + " " + k.t + ": " + k.x.join("\n"); }).join("\n\n");
  var o = {cite: r.n, title: r.t, source: r.b ? "Playbook page " + r.p : "Rulebook page " + r.p, text: body.slice(0, n), subsections: ks.length ? ks.slice(0, 40).map(function(k){ return k.n + " " + k.t + (inPlay(k.n) ? "" : " (not in play)"); }) : undefined,
    charts: chartsFor(r.n).map(function(c){ return c.t; }) };
  if(!inPlay(r.n)) o.note = "NOT IN PLAY: " + whyNot(r.n) + ".";
  if(ERB[r.n]) o.clarification = ERB[r.n].map(function(e){ return e.k + ": " + e.x; }).join(" | ");
  return o;
}
function searchAll(q, n){
  var g = GB[GAME][3];
  var hits = rankRules(q, function(s){ return !s.b && inPlay(s.n); }).slice(0, n).map(function(h){ return ruleObj(h.e.s.n, 1500); });
  var pb = rankRules(q, function(s){ return !!s.b && (!g || s.n.split(".")[0] === g); }).slice(0, 3).map(function(h){ return ruleObj(h.e.s.n, 900); });
  var pbo = rankRules(q, function(s){ return !!s.b && g && s.n.split(".")[0] !== g; }).slice(0, 2).map(function(h){ return {cite: h.e.s.n, title: h.e.s.t, note: "Playbook section for another game"}; });
  var notInPlay = rankRules(q, function(s){ return !s.b && !inPlay(s.n); }).slice(0, 3).map(function(h){ return {cite: h.e.s.n, title: h.e.s.t, why: whyNot(h.e.s.n)}; });
  return {rules: hits, playbook_this_game: pb, playbook_other_games: pbo, not_in_play_matches: notInPlay};
}
function directSample(msgs, opts){
  var key = apiKey(); if(!key) return Promise.reject({code: "no_key", message: "Add your Anthropic API key below first."});
  var model = ($("apiModel") && $("apiModel").value) || "claude-sonnet-5-5";
  var tools = opts.tools.map(function(t){ return {name: t.name, description: t.description, input_schema: t.inputSchema}; });
  var convo = msgs.map(function(m){ return {role: m.role, content: m.content}; }), text = "", rounds = 0;
  function call(){
    return fetch("https://api.anthropic.com/v1/messages", {method: "POST",
      headers: {"content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true"},
      body: JSON.stringify({model: model, max_tokens: 2000, tools: tools, messages: convo})})
    .then(function(r){ return r.json().then(function(j){ if(!r.ok) throw {code: r.status === 429 ? "rate_limited" : "api", message: (j.error && j.error.message) || ("HTTP " + r.status)}; return j; }); })
    .then(function(j){
      var parts = j.content || [], uses = parts.filter(function(c){ return c.type === "tool_use"; });
      text = parts.filter(function(c){ return c.type === "text"; }).map(function(c){ return c.text; }).join("\n").trim() || text;
      if(j.stop_reason !== "tool_use" || !uses.length || ++rounds > 8) return {text: text};
      if(text && opts.onText) opts.onText({text: text});
      convo.push({role: "assistant", content: parts});
      convo.push({role: "user", content: uses.map(function(u){ var t = opts.tools.filter(function(x){ return x.name === u.name; })[0], out;
        try{ out = t ? t.execute(u.input || {}) : {error: "unknown tool"}; }catch(e){ out = {error: String(e && e.message || e)}; }
        return {type: "tool_result", tool_use_id: u.id, content: JSON.stringify(out)}; })});
      return call();
    });
  }
  return call();
}
TABS.ask = function(el){
  el.innerHTML = "<div class='card'><h2>Ask the rules</h2><p class='small muted' id='askInfo'></p><div class='thread' id='askThread'></div>" +
    "<form id='askF'><textarea class='ask' id='askQ' placeholder='Ask a rules question… (Ctrl/Cmd+Enter to send)' aria-label='Your question'></textarea>" +
    "<div class='row' style='margin-top:8px'><button class='btn primary' id='askB'>Ask</button><button type='button' class='btn sm' id='askClr'>New conversation</button>" +
    "<label class='chk'><input type='checkbox' id='askGrump'> Grumpy grognard voice</label></div></form><div class='row' id='askEx' style='margin-top:10px'></div>" +
    "<p class='small muted' id='askNote'></p>" +
    "<details id='apiBox' style='margin-top:8px'><summary class='small' style='cursor:pointer'>Claude API key (needed outside the Claude app)</summary>" +
    "<div class='row' style='margin-top:8px'><label class='f' style='flex:1 1 260px'>Anthropic API key<input type='password' id='apiKey' autocomplete='off' placeholder='sk-ant-...'></label>" +
    "<label class='f'>Model<select id='apiModel'><option value='claude-sonnet-5-5'>Sonnet 5.5 (fast, cheap)</option><option value='claude-opus-5-5'>Opus 5.5 (smartest)</option><option value='claude-haiku-5-5'>Haiku 5.5 (cheapest)</option></select></label>" +
    "<button type='button' class='btn sm' id='apiSave' style='margin-top:14px'>Save</button></div>" +
    "<p class='small muted' id='apiMsg'>Kept only in this browser on this device and sent only to api.anthropic.com. Each question bills your Anthropic account a few cents. A key saved in any of the other rules assistants on this site is reused.</p></details></div>";
  function info(){
    var opts = OPTROOTS.filter(function(k){ return OPT[k]; });
    $("askInfo").innerHTML = "Answers come only from the Designer Signature Edition rules in play (" + esc(gameText()) + ", optional rules on: " + (opts.length ? opts.join(", ") : "none") + "), the Game Clarifications and the Playbook. Change the game and optional rules at the top.";
    var ex = ["How are combat odds and proficiency modifiers worked out?", "What happens when a unit retreats through an enemy ZOC?", "How does top cover protect a ground attack mission?", "When can NATO units move in the reserve impulse?"];
    var g = GB[GAME][3]; if(g) ex.push("What are the victory conditions for the " + GB[GAME][1] + " standard game?");
    $("askEx").innerHTML = ex.map(function(q){ return "<button class='pillbtn' type='button' data-q='" + esc(q) + "'>" + esc(q) + "</button>"; }).join(" ");
  }
  info(); MODEW.push(info);
  function draw(){
    $("askThread").innerHTML = CHAT.map(function(m){
      if(m.role === "user") return "<div class='qq'>" + esc(m.content) + "</div>";
      return "<div class='aa rt" + (m.err ? " err" : "") + "'>" + (m.content ? answerHtml(m.content) : "<p class='muted'>Checking the rules…</p>") +
        (m.used && m.used.length ? "<p class='small muted'>Looked up: " + m.used.slice(0, 16).map(function(r){ return citeChip(r) || esc(r); }).join(" ") + "</p>" : "") + "</div>";
    }).join("");
  }
  function ask(){
    var q = $("askQ").value.trim(); if(!q || ABUSY) return;
    if(!SAMPLE && !apiKey()){ $("askNote").textContent = "Add your Anthropic API key below to use Ask here. Everything else works without it."; $("apiBox").open = true; return; }
    var run = SAMPLE || directSample; ABUSY = true; $("askB").disabled = true; $("askQ").value = "";
    CHAT.push({role: "user", content: q}); var ans = {role: "assistant", content: "", used: []}; CHAT.push(ans); draw();
    var opts = OPTROOTS.filter(function(k){ return OPT[k]; }).map(function(k){ return k + " " + (BYN[k] ? BYN[k].t : ""); });
    var tr = store.get("turn", null), g = GB[GAME];
    var brief = "You are the rules referee for The Third World War, Compass Games Designer Signature Edition (2021) of Frank Chadwick's GDW series: Battle for Germany, Southern Front, Arctic Front, Persian Gulf and the Combined Game. Hexes, 1 turn = 1 week, six-sided dice.\n" +
      "Sources: the rulebook (cite bare numbers like [6.3.4.2]), its Game Clarifications (cite [Clarification 6.6.1]) and the Playbook (scenarios, special rules, victory conditions, setups; cite section numbers like [101.2.2.2]).\n" +
      "Game being played: " + g[1] + (g[3] ? " (its Playbook chapter is " + g[3] + ")" : "") + ". Rules tagged with other games' codes, e.g. [AF, CG], don't apply; search results already filter them.\n" +
      "Optional rules in play: " + (opts.length ? opts.join("; ") : "none") + ".\n" +
      (tr ? "Turn tracker: " + (tr.war ? "war" : "pre-war") + " turn " + tr.gt + ".\n" : "") +
      "Charts are images on the Charts tab; you cannot read them, except the CRT, proficiency, air combat and air defense tables which are also in the app's calculators. When an answer needs a value from a chart, name it, e.g. [chart Terrain Effects Chart].\n" +
      "Precedence: the scenario's Playbook special rules beat the rulebook for that scenario; the Game Clarifications amend the rule they name.\n" +
      "Answer ONLY from what your tools return. Search first; search again with other words or rule numbers if needed; use get_rule for full text and subsections.\n" +
      "Rules marked NOT IN PLAY don't apply; if the answer needs one, say what to switch on (the optional rule, or the game).\n" +
      "Cite each rule in square brackets with its exact cite. If the rules don't settle it, say so; never invent a ruling.\n" +
      "Text was extracted from the PDFs and may have small glitches (table layout); numbers and wording are the book's.\n" +
      "Format: the ruling in one or two sentences, then short bullets with reasoning and citations. No preamble." +
      ($("askGrump").checked ? "\nVoice: a cantankerous, profane, snarky old grognard, but the ruling and citations stay exact." : "");
    var msgs = CHAT.slice(0, -1).filter(function(x){ return x.content; }).map(function(x, i, arr){ return {role: x.role, content: x.role === "user" && i === arr.length - 1 ? brief + "\n\nQuestion: " + x.content : x.content}; });
    function note(r){ if(r && ans.used.indexOf(r) < 0) ans.used.push(r); }
    var tools = [
      {name: "search_rules", description: "Search The Third World War rules in play and the Playbook by words or rule number. Returns up to 8 rules (cite, title, text, subsections, charts, notes), Playbook sections for the game being played, a few for other games, and rules that matched but are not in play.",
        inputSchema: {type: "object", properties: {query: {type: "string"}}, required: ["query"]},
        execute: function(x){ var r = searchAll(String(x.query || ""), 8); r.rules.concat(r.playbook_this_game).forEach(function(y){ note(y.cite); }); return r; }},
      {name: "get_rule", description: "Full text of one rule or Playbook section by cite (e.g. 6.3.4.2, 9.7.3, 101.2.2.2) or a game clarification (Clarification 6.6.1). Says if a rule is not in play.",
        inputSchema: {type: "object", properties: {cite: {type: "string"}}, required: ["cite"]},
        execute: function(x){ var r = ruleObj(x.cite, 7000); if(!/^No /.test(r.note || "")) note(r.cite); return r; }},
      {name: "list_charts", description: "List the chart images (title, related rules) so you can point the player at the right one.",
        inputSchema: {type: "object", properties: {}},
        execute: function(){ return CH.map(function(c){ return {title: c.t, rules: c.r}; }); }}
    ];
    run(msgs, {tools: tools, cache: false, modelTier: "default", onText: function(x){ ans.content = x.text; draw(); }})
      .then(function(r){ ans.content = (r && r.text) || ans.content || "No answer came back."; })
      .catch(function(err){ ans.err = true; ans.content = err && err.code === "rate_limited" ? "Too many questions too fast. Give it a minute." : err && err.code === "not_granted" ? "Ask needs your OK to use Claude in this page." : err && err.code === "no_key" ? err.message : "That failed: " + ((err && err.message) || "unknown error"); })
      .then(function(){ ABUSY = false; $("askB").disabled = false; draw(); });
  }
  $("askF").addEventListener("submit", function(e){ e.preventDefault(); ask(); });
  $("askQ").addEventListener("keydown", function(e){ if(e.key === "Enter" && (e.metaKey || e.ctrlKey)) ask(); });
  $("askClr").onclick = function(){ CHAT = []; draw(); };
  $("askGrump").checked = store.get("grump", true); $("askGrump").onchange = function(){ store.set("grump", this.checked); };
  $("askEx").addEventListener("click", function(e){ var b = e.target.closest("[data-q]"); if(b){ $("askQ").value = b.getAttribute("data-q"); $("askQ").focus(); } });
  $("apiKey").value = apiKey();
  try{ $("apiModel").value = localStorage.getItem("twra:apimodel") || "claude-sonnet-5-5"; }catch(e){}
  $("apiSave").onclick = function(){ try{ localStorage.setItem("twra:apikey", $("apiKey").value.trim()); localStorage.setItem("twra:apimodel", $("apiModel").value); }catch(e){} $("apiMsg").textContent = $("apiKey").value.trim() ? "Saved on this device." : "Key removed."; $("askNote").textContent = ""; };
  $("askNote").textContent = SAMPLE ? "" : apiKey() ? "Using your saved API key." : "Outside the Claude app, Ask needs your Anthropic API key (below). Everything else works without it.";
  draw();
};
(function hook(tries){
  if(window.claude && typeof window.claude.use === "function"){ window.claude.use("sample").then(function(s){ SAMPLE = s || null; if(s && $("askNote")) $("askNote").textContent = ""; }).catch(function(){}); }
  else if(tries < 40) setTimeout(function(){ hook(tries + 1); }, 250);
})(0);

/* =================== CHARTS =================== */
TABS.charts = function(el){
  el.innerHTML = "<div class='card row'><input type='search' id='cq' placeholder='Filter charts, e.g. CRT, air, weather' style='flex:1;min-width:200px'><span class='small muted'><a class='cref' data-page='rules-42'>Expanded SoP in the rulebook</a> <a class='cref' data-page='rules-1'>Rulebook scans</a> <a class='cref' data-page='pb-1'>Playbook scans</a></span></div><div class='cgrid' id='cgrid'></div>";
  function draw(){ var q = $("cq").value.trim().toLowerCase();
    $("cgrid").innerHTML = CH.filter(function(c){ return !q || (c.t + " " + c.id + " " + c.r.join(" ")).toLowerCase().indexOf(q) >= 0; }).map(function(c){
      return "<div class='ccard' data-c='" + c.id + "'><img loading='lazy' src='charts/" + c.id + ".webp' alt='" + esc(c.t) + "'><div>" + esc(c.t) + "<small>" + (c.r.length ? "[" + c.r.join("] [") + "]" : "") + "</small></div></div>"; }).join(""); }
  $("cq").addEventListener("input", draw); draw();
};

/* =================== DICE =================== */
TABS.dice = function(el){
  el.innerHTML = "<div class='grid'><div class='card'><h2>Dice</h2><p class='small muted'>The Third World War uses one six-sided die. Strike missions roll the strike rating in dice.</p>" +
    "<div class='row'><button class='btn primary' data-d='1'>1d6</button><button class='btn' data-d='2'>2d6</button><label class='f'>Several d6<input type='number' min='1' max='30' id='nd' value='3'></label><button class='btn' data-d='n'>Roll them</button></div>" +
    "<div class='dice-big' id='dShow' style='margin-top:14px'></div></div><div class='card'><h2>Roll log</h2><div class='log' id='diceLog'>" + logHtml() + "</div></div></div>";
  el.addEventListener("click", function(e){ var b = e.target.closest("[data-d]"); if(!b) return; var k = b.dataset.d, o = $("dShow"), n = k === "1" ? 1 : k === "2" ? 2 : Math.max(1, Math.min(30, Math.round(num($("nd").value, 3)))), a = rollN(n), s = a.reduce(function(x, y){ return x + y; }, 0);
    o.innerHTML = a.map(function(v){ return "<span class='die'>" + v + "</span>"; }).join("") + (n > 1 ? "<span class='big'>= " + s + "</span>" : ""); logRoll(n + "d6", a.join(" ") + (n > 1 ? " = " + s : ""));
    Array.prototype.forEach.call(o.querySelectorAll(".die"), function(d){ d.classList.add("roll"); });
  });
};

/* =================== ABOUT =================== */
TABS.about = function(el){
  el.innerHTML = "<div class='card'><h2>About</h2><p>A table-side helper for <b>The Third World War</b> (Compass Games Designer Signature Edition, 2021): a turn tracker that follows the Expanded Sequence of Play, a ground combat calculator (strength halving, initial odds, terrain, proficiency, ground attack missions, CRT and what the result does to every unit), air war rollers (air combat, air defense fire, strikes, maintenance, weather), the full rulebook and Playbook as searchable text with page scans, and the player aid charts in a floating window.</p>" +
    "<p>The game picker at the top hides rules tagged for other games (e.g. [AF, CG]); combined games count the rules of each game in them, and the Combined Game uses only rules tagged CG. If the app and the book disagree, the book wins.</p>" +
    "<h3>Install it</h3><ul><li><b>iPad / iPhone:</b> open in Safari, tap Share, then <i>Add to Home Screen</i>.</li><li><b>Android:</b> open in Chrome, menu, <i>Install app</i>.</li><li><b>Windows:</b> open in Edge or Chrome and click the install icon in the address bar.</li></ul>" +
    "<p>Once installed it works offline and picks up new versions by itself. <button class='btn sm' id='offline'>Download every page scan for offline now</button> <span id='offMsg' class='small muted'></span></p>" +
    "<h3>Theme</h3><div class='row'><button class='btn sm' data-theme='auto'>Match device</button><button class='btn sm' data-theme='light'>Light</button><button class='btn sm' data-theme='dark'>Dark</button></div>" +
    "<p class='small muted' style='margin-top:14px'>Rules, Playbook and charts © Compass Games and Game Designers' Workshop; The Third World War designed by Frank Chadwick. This is an unofficial player tool. Version " + VERSION + ".</p></div>";
  el.addEventListener("click", function(e){
    var t = e.target.closest("[data-theme]"); if(t){ var v = t.dataset.theme; if(v === "auto") D.documentElement.removeAttribute("data-theme"); else D.documentElement.setAttribute("data-theme", v); store.set("theme", v); }
    if(e.target.id === "offline"){ var files = CH.map(function(c){ return "charts/" + c.id + ".webp"; }), i;
      for(i = 1; i <= PGMAX.rules; i++) files.push("pages/rules-" + pad2(i) + ".webp"); for(i = 1; i <= PGMAX.pb; i++) files.push("pages/pb-" + pad2(i) + ".webp");
      var n = 0; $("offMsg").textContent = "Fetching " + files.length + " files…";
      Promise.all(files.map(function(f){ return fetch(f).then(function(){ n++; $("offMsg").textContent = n + " of " + files.length; }, function(){}); })).then(function(){ $("offMsg").textContent = "Done: " + n + " of " + files.length + " files saved for offline use."; }); }
  });
};

/* ---------- boot ---------- */
(function(){ var t = store.get("theme", "auto"); if(t === "light" || t === "dark") D.documentElement.setAttribute("data-theme", t); })();
show(store.get("tab", "turn"));
if("serviceWorker" in navigator && location.protocol !== "file:"){ window.addEventListener("load", function(){ navigator.serviceWorker.register("sw.js").then(function(r){ try{ r.update(); }catch(e){} }).catch(function(){}); });
  var hadSW = !!navigator.serviceWorker.controller, reloaded = false;
  navigator.serviceWorker.addEventListener("controllerchange", function(){ if(hadSW && !reloaded){ reloaded = true; location.reload(); } }); }
window.TWApp = {openRule: openRule, openChart: openChart, show: show};
})();
