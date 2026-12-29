// 低学年用・幼稚園児用の図。絵文字とSVGだけでかく(画像ファイルは使わない)。
(function (g) {
  "use strict";
  var PZ = g.PZ, FIG = PZ.FIG, K = PZ.figKit, s = K.s, svg = K.svg, txt = K.txt, line = K.line, INK = K.INK;
  var COL = PZ.KIDCOL = { "あか": "#e5533d", "あお": "#3b82d6", "きいろ": "#f5c518", "みどり": "#3aa76d" };

  function shape(gr, kind, cx, cy, r, color) {
    var a = { fill: COL[color], stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }, pts = [], i, q;
    if (kind === "まる") { a.cx = cx; a.cy = cy; a.r = r; gr.appendChild(s("circle", a)); return; }
    if (kind === "しかく") { a.x = cx - r * 0.88; a.y = cy - r * 0.88; a.width = a.height = r * 1.76; gr.appendChild(s("rect", a)); return; }
    if (kind === "さんかく") pts = [[0, -r], [r, r * 0.8], [-r, r * 0.8]];
    else for (i = 0; i < 10; i++) { q = i % 2 ? r * 0.48 : r * 1.1; pts.push([q * Math.sin(i * Math.PI / 5), -q * Math.cos(i * Math.PI / 5)]); } // ほし
    a.points = pts.map(function (p) { return (cx + p[0]) + "," + (cy + p[1]); }).join(" "); gr.appendChild(s("polygon", a));
  }
  function emoji(gr, x, y, e, size) { txt(gr, x, y + size * 0.06, e, size); }

  FIG["kid-shape"] = function (p) { var gr = svg(64, 64); shape(gr, p.shape, 32, 33, 24, p.color); if (p.dot) gr.appendChild(s("circle", { cx: 32, cy: 35, r: 5.5, fill: "#fff", stroke: INK, "stroke-width": 1.5 })); return gr; };
  FIG.emo = function (p) { var gr = svg(80, 80); emoji(gr, 40, 40, p.e, p.size); return gr; };
  FIG.tiles = function (p) { // 色をぬったマス目
    var n = p.n, c = Math.floor((p.big ? 132 : 72) / n), gr = svg(n * c + 4, n * c + 4);
    p.cells.forEach(function (v, i) { gr.appendChild(s("rect", { x: 2 + (i % n) * c, y: 2 + Math.floor(i / n) * c, width: c, height: c, fill: v ? COL[v] : "#fff", stroke: INK, "stroke-width": 2 })); });
    return gr;
  };
  FIG["poly-one"] = function (p) { var e = K.extent(p.cells), c = p.big ? 34 : 18, gr = svg(e[0] * c + 6, e[1] * c + 6); K.drawCells(gr, p.cells, 3, 3, c, p.big ? K.MARK : "#9cc4f2"); return gr; };
  FIG.hole = function (p) { // 一部がぬけた四角
    var c = 38, gr = svg(p.n * c + 6, p.n * c + 6), has = {};
    p.hole.forEach(function (q) { has[q.join(",")] = true; });
    for (var y = 0; y < p.n; y++) for (var x = 0; x < p.n; x++) {
      var h = has[x + "," + y], a = { x: 3 + x * c, y: 3 + y * c, width: c, height: c, fill: h ? "#fff" : K.MARK, stroke: h ? "#b9b3c9" : INK, "stroke-width": h ? 1 : 2 };
      if (h) a["stroke-dasharray"] = "4 4";
      gr.appendChild(s("rect", a));
    }
    return gr;
  };
  FIG.kid = function (p) { // ぼうし・ふく・めがね のちがう子
    var gr = svg(76, 100);
    gr.appendChild(s("path", { d: "M14 98 Q14 66 38 66 Q62 66 62 98 Z", fill: COL[p.wear], stroke: INK, "stroke-width": 2 }));
    gr.appendChild(s("circle", { cx: 38, cy: 46, r: 22, fill: "#ffe3c8", stroke: INK, "stroke-width": 2 }));
    gr.appendChild(s("path", { d: "M17 35 Q20 6 38 6 Q56 6 59 35 Z", fill: COL[p.hat], stroke: INK, "stroke-width": 2 }));
    line(gr, 11, 35, 65, 35, 5);
    [30, 46].forEach(function (x) {
      gr.appendChild(s("circle", { cx: x, cy: 47, r: 2.4, fill: INK }));
      if (p.glasses) gr.appendChild(s("circle", { cx: x, cy: 47, r: 7, fill: "none", stroke: INK, "stroke-width": 2 }));
    });
    gr.appendChild(s("path", { d: "M32 58 Q38 63 44 58", fill: "none", stroke: INK, "stroke-width": 2 }));
    return gr;
  };
  FIG["emo-row"] = function (p) { // 絵のならび。null は「?」のマス
    var per = 5, c = 58, rows = Math.ceil(p.items.length / per), w = Math.min(per, p.items.length) * c + 4, gr = svg(w, rows * 64 + 4);
    p.items.forEach(function (e, i) {
      var x = 2 + (i % per) * c + c / 2, y = 2 + Math.floor(i / per) * 64 + 30;
      if (e === null) { gr.appendChild(s("rect", { x: x - 23, y: y - 23, width: 46, height: 46, rx: 8, fill: "#fff", stroke: "#d94a32", "stroke-width": 3 })); txt(gr, x, y + 1, "?", 28, { "font-weight": 900, fill: "#d94a32" }); }
      else emoji(gr, x, y, e, 38);
    });
    return gr;
  };
  FIG.scatter = function (p) { // ばらばらにおいた絵。pos はマスの番号とずらし方
    var c = 56, rows = Math.ceil(p.slots / 5), gr = svg(5 * c + 8, rows * c + 8);
    p.items.forEach(function (it) { emoji(gr, 4 + (it[1] % 5) * c + c / 2 + it[2], 4 + Math.floor(it[1] / 5) * c + c / 2 + it[3], it[0], 34); });
    return gr;
  };
  FIG.seesaw = function (p) { // 重いほうが下がる
    var rowH = 100, gr = svg(280, p.list.length * rowH);
    p.list.forEach(function (q, i) {
      var y0 = i * rowH + 62, leftDown = q.left === q.heavy, t = leftDown ? 17 : -17;
      line(gr, 50, y0 + t, 230, y0 - t, 6);
      gr.appendChild(s("polygon", { points: "140," + (y0 + 2) + " 124," + (y0 + 30) + " 156," + (y0 + 30), fill: K.MARK, stroke: INK, "stroke-width": 2 }));
      emoji(gr, 66, y0 + t * 0.82 - 24, q.left, 40); emoji(gr, 214, y0 - t * 0.82 - 24, q.right, 40);
    });
    return gr;
  };
  FIG.amida = function (p) {
    var n = p.tops.length, gap = Math.min(80, 250 / (n - 1)), x0 = 32, top = 52, rh = 26, bot = top + (p.rungs.length + 1) * rh, gr = svg((n - 1) * gap + 64, bot + 50);
    p.tops.forEach(function (e, i) { var x = x0 + i * gap; line(gr, x, top, x, bot, 4); if (e) emoji(gr, x, 25, e, 34); emoji(gr, x, bot + 25, p.bottoms[i], 34); });
    p.rungs.forEach(function (c, i) { var y = top + (i + 1) * rh; line(gr, x0 + c * gap, y, x0 + (c + 1) * gap, y, 4); });
    return gr;
  };
  FIG.pyramid = function (p) { // たし算のつみき。上の段から
    var c = 62, h = 44, n = p.rows.length, gr = svg(n * c + 6, n * h + 6);
    p.rows.forEach(function (r, i) {
      r.forEach(function (v, j) {
        var x = 3 + (n - i - 1) * c / 2 + j * c, y = 3 + i * h, q = v === "?";
        gr.appendChild(s("rect", { x: x, y: y, width: c, height: h, fill: q ? "#fff3cf" : v === "" ? "#fff" : K.SOFT, stroke: q ? "#d94a32" : INK, "stroke-width": q ? 3 : 2 }));
        txt(gr, x + c / 2, y + h / 2, v, 21, { "font-weight": 700, fill: q ? "#d94a32" : INK });
      });
    });
    return gr;
  };
  FIG.cubes = function (p) { // つみき。h[おく行き][横] = つんだ数
    var R = p.h.length, C = p.h[0].length, m = 0, w = 27, d = 15, H = 30;
    p.h.forEach(function (r) { r.forEach(function (v) { m = Math.max(m, v); }); });
    var ox = R * w + 4, oy = m * H + 4, gr = svg((R + C) * w + 8, (R + C) * d + m * H + 8);
    function face(pts, fill) { gr.appendChild(s("polygon", { points: pts.map(function (q) { return q.join(","); }).join(" "), fill: fill, stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "round" })); }
    for (var r = 0; r < R; r++) for (var c = 0; c < C; c++) for (var z = 0; z < p.h[r][c]; z++) {
      var x = ox + (c - r) * w, y = oy + (c + r) * d - z * H; // 立方体の下の面のおくの角
      face([[x, y - H], [x + w, y + d - H], [x, y + 2 * d - H], [x - w, y + d - H]], "#ffe9a8");
      face([[x - w, y + d - H], [x, y + 2 * d - H], [x, y + 2 * d], [x - w, y + d]], "#ffc93c");
      face([[x + w, y + d - H], [x, y + 2 * d - H], [x, y + 2 * d], [x + w, y + d]], "#e0a21c");
    }
    return gr;
  };
  FIG.punch = function (p) { // あなをあけた紙。folded はおった形(右のふちが、おり目)
    var c = p.folded ? 34 : 19, W = p.w * c, H = p.h * c, pad = p.folded ? 12 : 3, gr = svg(W + pad * 2, H + pad * 2);
    if (p.folded) gr.appendChild(s("rect", { x: pad - 5, y: pad + 5, width: W + 5, height: H, fill: "#cfe0f5", stroke: INK, "stroke-width": 1.5 }));
    gr.appendChild(s("rect", { x: pad, y: pad, width: W, height: H, fill: K.SOFT, stroke: INK, "stroke-width": 2 }));
    var fx = p.folded ? pad + W : pad + W / 2; line(gr, fx, pad, fx, pad + H, p.folded ? 4 : 2, { stroke: "#d94a32", "stroke-dasharray": "5 5" });
    p.holes.forEach(function (q) { gr.appendChild(s("circle", { cx: pad + (q[0] + 0.5) * c, cy: pad + (q[1] + 0.5) * c, r: c * 0.32, fill: INK })); });
    return gr;
  };
  FIG.robot = function (p) {
    var c = 46, n = p.n, per = 6, rows = Math.ceil(p.moves.length / per), gr = svg(Math.max(n * c, per * 40) + 6, n * c + 14 + rows * 42), CH = { U: "↑", D: "↓", L: "←", R: "→" }, i;
    var ox = (Math.max(n * c, per * 40) - n * c) / 2 + 3;
    for (i = 0; i < n * n; i++) gr.appendChild(s("rect", { x: ox + (i % n) * c, y: 3 + Math.floor(i / n) * c, width: c, height: c, fill: "#fff", stroke: INK, "stroke-width": 1.5 }));
    if (p.robot) emoji(gr, ox + (p.robot[1] + 0.5) * c, 3 + (p.robot[0] + 0.5) * c, "🤖", 32);
    if (p.goal) emoji(gr, ox + (p.goal[1] + 0.5) * c, 3 + (p.goal[0] + 0.5) * c, "🏠", 32);
    p.marks.forEach(function (q) { txt(gr, ox + (q[1] + 0.5) * c, 3 + (q[0] + 0.5) * c, q[2], 21, { "font-weight": 700, fill: "#1c5fb8" }); });
    p.moves.split("").forEach(function (m, k) {
      var x = 3 + (k % per) * 40, y = n * c + 14 + Math.floor(k / per) * 42;
      gr.appendChild(s("rect", { x: x + 2, y: y, width: 36, height: 36, rx: 7, fill: K.MARK, stroke: INK, "stroke-width": 1.5 })); txt(gr, x + 20, y + 18, CH[m], 22, { "font-weight": 700 });
    });
    return gr;
  };
  FIG.people = function (p) { // 人のならび。marks は [左からの番号, 名前]
    var c = Math.min(30, Math.floor(296 / p.n)), gr = svg(p.n * c + 34, 62), nm = {};
    p.marks.forEach(function (q) { nm[q[0]] = q[1]; });
    txt(gr, 14, 20, "まえ", 11, { fill: K.SUB });
    for (var i = 1; i <= p.n; i++) {
      var x = 30 + (i - 0.5) * c;
      gr.appendChild(s("circle", { cx: x, cy: 20, r: c * 0.4, fill: nm[i] ? K.MARK : "#fff", stroke: INK, "stroke-width": 1.5 }));
      if (nm[i]) txt(gr, x, 48, nm[i], 13, { "font-weight": 700 });
    }
    return gr;
  };
  FIG["emo-groups"] = function (p) {
    var c = 54, w = 0; p.groups.forEach(function (q) { w = Math.max(w, q.length); });
    var gr = svg(w * c + 6, p.groups.length * 62 + 4);
    p.groups.forEach(function (q, i) {
      gr.appendChild(s("rect", { x: 2, y: 2 + i * 62, width: q.length * c + 2, height: 56, rx: 12, fill: "#fff", stroke: INK, "stroke-width": 1.5 }));
      q.forEach(function (e, j) { if (p.card) txt(gr, 3 + (j + 0.5) * c, 31 + i * 62, e, 30, { "font-weight": 700 }); else emoji(gr, 3 + (j + 0.5) * c, 30 + i * 62, e, 36); });
    });
    return gr;
  };
})(typeof window !== "undefined" ? window : globalThis);
