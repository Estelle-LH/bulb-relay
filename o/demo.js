
(function () {
  var cfg = document.getElementById("demo-live"); if (!cfg) return;
  var WORD = {"open": "Needs Attention", "closed": "Taken Care Of"};
  var part = cfg.dataset.part, every = Number(cfg.dataset.every) * 1000, stepLink = cfg.dataset.step || "",
      dataPath = cfg.dataset.data, mailPath = cfg.dataset.mailbox || "", mailRows = null, lastReplies = [];
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text; return e; }
  function clear(id) { var e = document.getElementById(id); if (e) { while (e.firstChild) e.removeChild(e.firstChild); }
    return e; }
  function link(at, kind, text) { if (!stepLink) return el("span", "", text); var a = el("a", "", text);
    a.href = stepLink.replace("AT", encodeURIComponent(at)).replace("KIND", encodeURIComponent(kind)); return a; }
  function when(s) { return (s || "").replace("T", " ").slice(0, 16); }
  function counts(c) { var e = document.getElementById("counts"); if (!e || !c) return;
    var mail = c.emails_total ? c.emails_read + " of " + c.emails_total + " emails read" : c.emails_read + " emails read";
    e.textContent = WORD.open + " " + c.open + " \u00b7 " + WORD.closed + " " + c.closed + " \u00b7 " + c.found + " found so far \u00b7 " + mail; }
  function texts(rows) { var box = clear("texts"); if (!box) return;
    if (!rows.length) { box.appendChild(el("p", "muted", "No texts yet.")); return; }
    rows.forEach(function (t) { var b = el("div", "bubble " + (t.dir === "in" ? "in" : "out"), t.text);
      b.title = when(t.at); box.appendChild(b); }); box.scrollTop = box.scrollHeight; }
  function steps(rows) { var box = clear("steps"); if (!box) return;
    if (!rows.length) { box.appendChild(el("p", "muted", "Nothing read yet.")); return; }
    var ol = el("ol"); rows.slice().reverse().forEach(function (s) { var li = el("li");
      li.appendChild(el("span", "muted", s.when + " ")); li.appendChild(link(s.at, s.kind, s.words)); ol.appendChild(li); });
    box.appendChild(ol); }
  function tracked(rows) { var box = clear("tracked-rows"); if (!box) return;
    if (!rows.length) { box.appendChild(el("p", "muted", "Nothing tracked yet.")); return; }
    var t = el("table"), h = el("tr");
    ["kind", "what", "state", "why", "last changed", "from"].forEach(function (x) { h.appendChild(el("th", "", x)); });
    t.appendChild(h);
    rows.forEach(function (r) { var tr = el("tr", r.state);
      [r.kind, r.what].forEach(function (x) { tr.appendChild(el("td", "", x)); });
      var st = el("td"); st.appendChild(el("b", "", WORD[r.state] || r.state)); tr.appendChild(st);
      tr.appendChild(el("td", "", r.why)); tr.appendChild(el("td", "", when(r.changed)));
      var from = el("td"); (r.sources || []).forEach(function (s, i) { if (!s.at) return;
        if (i) from.appendChild(document.createTextNode(", ")); from.appendChild(link(s.at, "read", s.what)); });
      tr.appendChild(from); t.appendChild(tr); });
    box.appendChild(t); }
  function mail(m, cls) { var d = el("details", "mail " + (cls || "")), s = el("summary");
    s.appendChild(el("span", "when", when(m.at))); s.appendChild(el("b", "", " " + (m.from || m.to || "") + " "));
    s.appendChild(el("span", "", m.subject)); d.appendChild(s);
    if (m.to && cls === "mine") d.appendChild(el("p", "muted", "To: " + m.to));
    d.appendChild(el("pre", "", m.body || "(the words are in the demo Gmail's thread)"));
    (m.attachments || []).forEach(function (a) { d.appendChild(el("p", "attach", "Attached: " + a)); });
    return d; }
  function mailbox() { var box = clear("mailbox"); if (!box) return;
    if (lastReplies.length) { box.appendChild(el("h3", "", "Your replies"));
      lastReplies.slice().reverse().forEach(function (r) { box.appendChild(mail(r, "mine")); }); }
    if (mailRows === null) { box.appendChild(el("p", "muted", "Opening the mailbox\u2026")); return; }
    box.appendChild(el("h3", "", mailRows.length + " emails"));
    mailRows.forEach(function (m) { box.appendChild(mail(m)); }); }
  function suggestions(rows) { var box = clear("suggestions"); if (!box) return;
    box.appendChild(el("h3", "", "bulb's suggestions"));
    var open = rows.filter(function (r) { return r.state === "open"; });
    if (!open.length) { box.appendChild(el("p", "muted", "None yet.")); return; }
    var ul = el("ul"); open.forEach(function (r) { var li = el("li"); li.appendChild(el("b", "", r.what));
      li.appendChild(el("span", "muted", " " + r.why)); ul.appendChild(li); }); box.appendChild(ul); }
  function draw(d) { if (d.error) return; counts(d.counts); suggestions(d.suggestions || []);
    if (part === "demo") { texts(d.texts || []); steps(d.steps || []);
      var r = d.replies || []; if (JSON.stringify(r) !== JSON.stringify(lastReplies)) { lastReplies = r; mailbox(); } }
    tracked(d.tracked || []); document.dispatchEvent(new CustomEvent("demo-data", {detail: d})); }
  function poll() { fetch(dataPath, {cache: "no-store"})
    .then(function (r) { return r.json(); }).then(draw).catch(function () {})
    .then(function () { setTimeout(poll, every); }); }
  function tabs() { var bar = document.getElementById("demo-tabs"); if (!bar) return;
    bar.addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return;
      document.querySelectorAll("#demo-tabs button").forEach(function (x) { x.classList.toggle("on", x === b); });
      document.querySelectorAll(".demo-tab").forEach(function (x) { x.hidden = x.id !== b.dataset.tab; });
      if (b.dataset.tab === "tab-mailbox" && mailRows === null && mailPath) {
        mailbox(); fetch(mailPath, {cache: "no-store"}).then(function (r) { return r.json(); })
          .then(function (rows) { mailRows = rows || []; mailbox(); }).catch(function () { mailRows = []; mailbox(); }); } }); }
  tabs(); poll();
})();

(function () {
  var cfg = document.getElementById("demo-live"); if (!cfg || !document.getElementById("map")) return;
  var WORD = {"open": "Needs Attention", "closed": "Taken Care Of"};
  var NS = "http://www.w3.org/2000/svg", mailRows = null, lastMap = "", lastIds = {}, sel = null, map = null;
  var RIGHT = ["work", "money", "accounts", "tax", "home"];
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text; return e; }
  function sv(tag, a) { var e = document.createElementNS(NS, tag); for (var k in a) e.setAttribute(k, a[k]); return e; }
  function clear(e) { while (e && e.firstChild) e.removeChild(e.firstChild); return e; }
  function when(s) { return (s || "").replace("T", " ").slice(0, 16); }
  function mailbox() { if (mailRows !== null || !cfg.dataset.mailbox) return; mailRows = [];
    fetch(cfg.dataset.mailbox, {cache: "no-store"}).then(function (r) { return r.json(); })
      .then(function (rows) { mailRows = rows || []; panel(sel); }).catch(function () {}); }

  function readbar(c) { var box = clear(document.getElementById("readbar")); if (!box || !c) return;
    var total = c.emails_total || (mailRows && mailRows.length) || 0, read = Math.min(c.emails_read || 0, total || 1e9);
    var line = el("div", "progline"); line.appendChild(el("span", "", total && read >= total ? "All read" : "Reading the Gmail"));
    line.appendChild(el("span", "mono", total ? read + " of " + total + " emails read" : read + " emails read"));
    box.appendChild(line);
    var bar = el("div", "bar"), fill = el("i"); fill.style.width = (total ? Math.round(read / total * 100) : 0) + "%";
    bar.appendChild(fill); box.appendChild(bar);
    var chips = el("div", "kpis"), o = el("span", "kpi open"), d = el("span", "kpi closed");
    o.appendChild(document.createTextNode(WORD.open + " ")); o.appendChild(el("b", "", String(c.open || 0)));
    d.appendChild(document.createTextNode(WORD.closed + " ")); d.appendChild(el("b", "", String(c.closed || 0)));
    chips.appendChild(o); chips.appendChild(d); box.appendChild(chips); }

  function rows(list) { var box = clear(document.getElementById("rows-list")); if (!box) return;
    if (!list.length) { box.appendChild(el("p", "muted", "What bulb finds shows up here as it reads.")); return; }
    var ul = el("ul", "rows");
    list.slice().sort(function (a, b) { return (b.changed || "").localeCompare(a.changed || ""); }).forEach(function (r) {
      var li = el("li"), top = el("div", "rowtop");
      top.appendChild(el("span", "", r.what)); top.appendChild(el("span", "pill " + (r.state === "open" ? "open" : "done"),
        r.state === "open" ? WORD.open : WORD.closed));
      li.appendChild(top); li.appendChild(el("div", "muted small", r.kind + (r.why ? ": " + r.why : "") + " \u00b7 " + when(r.changed)));
      ul.appendChild(li); }); box.appendChild(ul); }

  function subjects(n) { if (!mailRows) return n.emails.map(function () { return ""; });
    var used = {}; return n.emails.map(function (e) {
      for (var i = 0; i < mailRows.length; i++) { var m = mailRows[i];
        if (!used[i] && (m.at || "").slice(0, 10) === e.day && e.from && (m.from || "").indexOf(e.from) >= 0) {
          used[i] = 1; return m.subject || ""; } } return ""; }); }

  function panel(id) { var p = clear(document.getElementById("mappanel")); if (!p || !map) return;
    var byId = {}; map.nodes.forEach(function (n) { byId[n.id] = n; });
    function go(id2, text, title) { var b = el("button", "", text); b.type = "button"; b.dataset.go = id2; if (title) b.title = title; return b; }
    if (!id || !byId[id]) { var open = map.nodes.filter(function (n) { return n.status === "open"; });
      p.appendChild(el("h4", "", WORD.open)); p.appendChild(el("p", "big", open.length + " things bulb is following"));
      var c = el("div", "conn"); open.forEach(function (n) { c.appendChild(go(n.id, n.label)); }); p.appendChild(c);
      p.appendChild(el("p", "muted", "Tap a circle for what bulb concluded and the emails behind it.")); return; }
    var n = byId[id], gname = {}; map.groups.forEach(function (g) { gname[g[0]] = g[1]; });
    p.appendChild(el("h4", "", gname[n.group] || n.group)); p.appendChild(el("p", "big", n.label));
    var meta = el("div", "meta"), st = n.status === "open" ? WORD.open : n.status === "closed" ? WORD.closed : n.status === "in_use" ? "In use" : "Tracked";
    meta.appendChild(el("span", "pill " + (n.status === "open" ? "open" : n.status === "closed" ? "done" : ""), st));
    if (n.amount) meta.appendChild(el("span", "mono", n.amount)); p.appendChild(meta);
    if (n.note) p.appendChild(el("p", "", n.note));
    var ls = map.links.filter(function (l) { return l.a === id || l.b === id; });
    if (ls.length) { p.appendChild(el("h4", "", "Connected to")); var cc = el("div", "conn");
      ls.forEach(function (l) { var o = l.a === id ? l.b : l.a; if (byId[o]) cc.appendChild(go(o, byId[o].label + " \u00b7 " + l.why, l.why)); });
      p.appendChild(cc); }
    p.appendChild(el("h4", "", "Emails bulb read (" + n.emails.length + ")"));
    if (!n.emails.length) { p.appendChild(el("p", "muted", n.group === "accounts" ? "From the bank connection, not email." :
      n.group === "unclaimed" ? "Found on the state's unclaimed-money site, not in email." : "None yet.")); return; }
    var subj = subjects(n), ul = el("ul", "mails");
    n.emails.forEach(function (e, i) { var li = el("li"); li.appendChild(el("span", "mono", e.day + " "));
      li.appendChild(el("span", "", subj[i] || (e.from ? "from " + e.from : e.kind.replace(/_/g, " ")))); ul.appendChild(li); });
    p.appendChild(ul); }

  function draw(m) { var svg = document.getElementById("map"); clear(svg); map = m;
    var count = document.getElementById("mapcount");
    if (count) count.textContent = m.nodes.length ? m.nodes.length + " found so far" : "";
    var order = m.groups.map(function (g) { return g[0]; });
    var nodes = m.nodes.slice().sort(function (a, b) { return order.indexOf(a.group) - order.indexOf(b.group); });
    var right = nodes.filter(function (n) { return RIGHT.indexOf(n.group) >= 0; }),
        left = nodes.filter(function (n) { return RIGHT.indexOf(n.group) < 0; });
    var H = Math.max(560, Math.max(right.length, left.length) * 30 + 80), W = 900;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    var C = {x: W / 2, y: H / 2}, RX = 255, RY = H / 2 - 40;
    function place(list, side) { var slots = [], gi = -1, prev = null;
      list.forEach(function (n) { if (n.group !== prev) { gi++; prev = n.group; } slots.push(slots.length + gi * 0.8); });
      var span = slots[slots.length - 1] || 1, top = C.y - RY * 0.95, h = RY * 1.9;
      list.forEach(function (n, i) { n.y = list.length === 1 ? C.y : top + (slots[i] / span) * h;
        var t = (n.y - C.y) / RY; n.x = C.x + side * RX * Math.sqrt(Math.max(0, 1 - t * t)); n.side = side; }); }
    place(right, 1); place(left, -1);
    var P = {}; m.people.forEach(function (p, i) { P[p.id] = {x: C.x + (m.people.length > 1 ? (i ? 38 : -38) : 0), y: C.y, label: p.label}; });
    var gE = sv("g"), gX = sv("g"), gN = sv("g"), gP = sv("g"); svg.appendChild(gE); svg.appendChild(gX); svg.appendChild(gN); svg.appendChild(gP);
    var byId = {}, ids = {}; nodes.forEach(function (n) { byId[n.id] = n; ids[n.id] = 1;
      var tot = 0; for (var k in n.per) tot += n.per[k]; n.r = 5 + Math.min(7, Math.sqrt(tot || 1) * 1.8); });
    nodes.forEach(function (n) { for (var k in n.per) { var p = P[k] || P[m.people[0].id]; if (!p) continue;
      var w = Math.min(4.5, 0.8 + n.per[k] * 0.35), mx = (p.x + n.x) / 2 + (C.y - n.y) * 0.08, my = (p.y + n.y) / 2 + (n.x - C.x) * 0.08;
      var e = sv("path", {d: "M" + p.x + "," + p.y + " Q" + mx + "," + my + " " + n.x + "," + n.y, "class": "edge", "stroke-width": w});
      e.dataset.n = n.id; gE.appendChild(e); } });
    m.links.forEach(function (l) { var a = byId[l.a], b = byId[l.b]; if (!a || !b) return;
      var mx = (a.x + b.x) / 2 + (C.x - (a.x + b.x) / 2) * 0.35, my = (a.y + b.y) / 2 + (C.y - (a.y + b.y) / 2) * 0.35;
      var e = sv("path", {d: "M" + a.x + "," + a.y + " Q" + mx + "," + my + " " + b.x + "," + b.y, "class": "xedge", "stroke-width": 1.3});
      e.dataset.a = l.a; e.dataset.b = l.b; var t = sv("title"); t.textContent = l.why; e.appendChild(t); gX.appendChild(e); });
    nodes.forEach(function (n) { var g = sv("g", {"class": "n" + (lastMap && !lastIds[n.id] ? " fresh" : ""), tabindex: "0", role: "button"});
      g.setAttribute("aria-label", n.label); g.dataset.id = n.id;
      if (n.status === "open" || n.status === "closed") g.appendChild(sv("circle", {cx: n.x, cy: n.y, r: n.r + 4,
        "class": "ring " + (n.status === "open" ? "o" : "c")}));
      g.appendChild(sv("circle", {cx: n.x, cy: n.y, r: n.r, "class": "nb g-" + n.group}));
      g.appendChild(sv("circle", {cx: n.x, cy: n.y, r: Math.max(2.5, n.r - 4), "class": "nd g-" + n.group}));
      var dx = n.side * (n.r + 8), anchor = n.side > 0 ? "start" : "end";
      var t1 = sv("text", {x: n.x + dx, y: n.y + (n.amount ? 0 : 4), "class": "lbl", "text-anchor": anchor}); t1.textContent = n.label.length > 26 ? n.label.slice(0, 25) + "\u2026" : n.label; g.appendChild(t1);
      if (n.amount) { var t2 = sv("text", {x: n.x + dx, y: n.y + 12, "class": "sub", "text-anchor": anchor}); t2.textContent = n.amount; g.appendChild(t2); }
      g.addEventListener("click", function () { select(n.id); });
      g.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); select(n.id); } });
      gN.appendChild(g); });
    var ids2 = Object.keys(P);
    if (ids2.length > 1) gP.appendChild(sv("line", {x1: P[ids2[0]].x, y1: C.y, x2: P[ids2[1]].x, y2: C.y, "class": "pline"}));
    ids2.forEach(function (k) { var p = P[k];
      gP.appendChild(sv("circle", {cx: p.x, cy: p.y, r: 20, "class": "pc"}));
      var i = sv("text", {x: p.x, y: p.y + 5, "text-anchor": "middle", "class": "initial"}); i.textContent = (p.label || "?")[0]; gP.appendChild(i);
      var l = sv("text", {x: p.x, y: p.y + 38, "text-anchor": "middle", "class": "lbl"}); l.textContent = p.label; gP.appendChild(l); });
    if (!nodes.length) { var e0 = sv("text", {x: C.x, y: C.y + 70, "text-anchor": "middle", "class": "sub"});
      e0.textContent = "The household fills in here as bulb reads."; gP.appendChild(e0); }
    lastIds = ids; focus(sel); }

  function focus(id) { var svg = document.getElementById("map"); if (!svg || !map) return;
    var rel = {}; if (id) { rel[id] = 1; map.links.forEach(function (l) { if (l.a === id) rel[l.b] = 1; if (l.b === id) rel[l.a] = 1; }); }
    svg.querySelectorAll("g.n").forEach(function (g) { g.classList.toggle("dim", !!id && !rel[g.dataset.id]); g.classList.toggle("on", g.dataset.id === id); });
    svg.querySelectorAll("path.edge").forEach(function (e) { e.classList.toggle("dim", !!id && e.dataset.n !== id); e.classList.toggle("hi", !!id && e.dataset.n === id); });
    svg.querySelectorAll("path.xedge").forEach(function (e) { var on = e.dataset.a === id || e.dataset.b === id;
      e.classList.toggle("dim", !!id && !on); e.classList.toggle("hi", !!id && on); }); }
  function select(id) { sel = id; focus(id); panel(id); }

  document.addEventListener("demo-data", function (ev) { var d = ev.detail || {};
    document.body.classList.toggle("has-map", !!d.map); if (!d.map) return;     // OFFICE_MAP off: the page as before
    mailbox(); readbar(d.counts); rows(d.tracked || []);
    var m = d.map, s = JSON.stringify(m);
    if (s !== lastMap) { draw(m); if (sel && !m.nodes.some(function (n) { return n.id === sel; })) sel = null; panel(sel); lastMap = s; } });
  var pn = document.getElementById("mappanel");
  if (pn) pn.addEventListener("click", function (e) { var b = e.target.closest("button[data-go]"); if (b) select(b.dataset.go); });
  var svg0 = document.getElementById("map");
  svg0.addEventListener("click", function (e) { if (e.target === svg0) select(null); });
  var bar = document.getElementById("demo-tabs");
  if (bar) bar.addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b || b.dataset.view !== "map") return;
    var m = document.querySelector(".s-map"); if (m) m.scrollIntoView({block: "start"}); });
})();
