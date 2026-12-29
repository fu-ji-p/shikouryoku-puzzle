// 図の描画。すべてSVGか表で、画像ファイルは使わない。
(function (g) {
  "use strict";
  var PZ = g.PZ, NS = "http://www.w3.org/2000/svg";
  var INK = "#2a2440", MARK = "#ffc93c", SOFT = "#e4eefb", SUB = "#6a6480";

  function s(tag, attrs, text) {
    var e = document.createElementNS(NS, tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (text != null) e.textContent = text;
    return e;
  }
  function h(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function svg(w, ht) { return s("svg", { viewBox: "0 0 " + w + " " + ht, width: w, height: ht, role: "img" }); }
  function txt(gr, x, y, t, size, extra) {
    var a = { x: x, y: y, "text-anchor": "middle", "dominant-baseline": "central", "font-size": size || 16, fill: INK };
    if (extra) Object.keys(extra).forEach(function (k) { a[k] = extra[k]; });
    gr.appendChild(s("text", a, t));
  }
  function table(head, rows, rowHead) {
    var t = h("table", "figtable"), tr = h("tr");
    if (rowHead) tr.appendChild(h("th", null, ""));
    head.forEach(function (c) { tr.appendChild(h("th", null, c)); });
    t.appendChild(tr);
    rows.forEach(function (r, i) {
      var row = h("tr");
      if (rowHead) row.appendChild(h("th", null, rowHead[i]));
      r.forEach(function (v) { row.appendChild(h("td", null, v)); });
      t.appendChild(row);
    });
    return t;
  }

  var FIG = PZ.FIG = {
    "slots": function (p) {
      var n = p.labels.length, c = Math.min(58, Math.floor(320 / n)), w = n * c + 4, gr = svg(w, 88);
      p.labels.forEach(function (lb, i) {
        gr.appendChild(s("rect", { x: 2 + i * c, y: 2, width: c, height: 56, fill: "#fff", stroke: INK, "stroke-width": 1.5 }));
        txt(gr, 2 + i * c + c / 2, 76, lb, 12, { fill: SUB });
      });
      return gr;
    },
    "ring-boxes": function (p) {
      var n = p.n, R = 86, c = 150, gr = svg(300, 300);
      gr.appendChild(s("circle", { cx: c, cy: c, r: 44, fill: SOFT, stroke: INK, "stroke-width": 1.5 }));
      txt(gr, c, c, p.center || "", 14);
      for (var i = 0; i < n; i++) {
        var a = -Math.PI / 2 + i * 2 * Math.PI / n, x = c + R * Math.cos(a), y = c + R * Math.sin(a);
        gr.appendChild(s("circle", { cx: x, cy: y, r: 30, fill: "#fff", stroke: INK, "stroke-width": 1.5 }));
        txt(gr, x, y + 44 * Math.sin(a) + (Math.abs(Math.sin(a)) < 0.3 ? 0 : 0), "", 12);
        txt(gr, c + (R + 42) * Math.cos(a), c + (R + 42) * Math.sin(a), String(i + 1), 13, { fill: SUB });
      }
      return gr;
    },
    "cards": function (p) {
      var c = 52, gap = 10, n = p.cards.length, w = n * c + (n - 1) * gap + 4, gr = svg(w, 78);
      p.cards.forEach(function (v, i) {
        var x = 2 + i * (c + gap);
        gr.appendChild(s("rect", { x: x, y: 2, width: c, height: 72, rx: 8, fill: "#fff", stroke: INK, "stroke-width": 1.5 }));
        txt(gr, x + c / 2, 39, v, 30, { "font-weight": 700 });
      });
      return gr;
    },
    "ox-table": function (p) {
      return table(p.cols, p.rows.map(function () { return p.cols.map(function () { return ""; }); }), p.rows);
    },
    "count-table": function (p) {
      var rows = [];
      for (var i = 0; i < p.blankRows; i++) rows.push(p.cols.map(function () { return ""; }));
      return table(p.cols, rows, p.rowLabels || null);
    },
    "sum-grid": function (p) {
      var n = p.size, c = n > 3 ? 50 : 60, x0 = 6, y0 = 6, w = x0 + (n + 1) * c + 10, ht = y0 + (n + 1) * c + 6, gr = svg(w, ht);
      var given = {};
      (p.given || []).forEach(function (q) { given[q[0] + "," + q[1]] = q[2]; });
      for (var r = 0; r < n; r++) for (var k = 0; k < n; k++) {
        var v = given[r + "," + k];
        gr.appendChild(s("rect", { x: x0 + k * c, y: y0 + r * c, width: c, height: c, fill: v != null ? "#fff3cf" : "#fff", stroke: INK, "stroke-width": 1.5 }));
        if (v != null) txt(gr, x0 + k * c + c / 2, y0 + r * c + c / 2, v, 22, { "font-weight": 700 });
      }
      p.rowSums.forEach(function (v, r) {
        gr.appendChild(s("rect", { x: x0 + n * c + 8, y: y0 + r * c + 8, width: c - 10, height: c - 16, rx: 8, fill: SOFT }));
        txt(gr, x0 + n * c + 8 + (c - 10) / 2, y0 + r * c + c / 2, v, 19, { "font-weight": 700 });
      });
      p.colSums.forEach(function (v, k) {
        gr.appendChild(s("rect", { x: x0 + k * c + 6, y: y0 + n * c + 8, width: c - 12, height: c - 16, rx: 8, fill: SOFT }));
        txt(gr, x0 + k * c + c / 2, y0 + n * c + c / 2, v, 19, { "font-weight": 700 });
      });
      txt(gr, x0 + n * c + 8 + (c - 10) / 2, y0 + n * c + c / 2, "合計", 12, { fill: SUB });
      return gr;
    },
    "triangle": function (p) {
      var per = p.nodes.length / 3, gr = svg(300, 270);
      var V = [[150, 34], [264, 232], [36, 232]], P = [];
      for (var sIdx = 0; sIdx < 3; sIdx++) {
        var a = V[sIdx], b = V[(sIdx + 1) % 3];
        for (var k = 0; k < per; k++) P.push([a[0] + (b[0] - a[0]) * k / per, a[1] + (b[1] - a[1]) * k / per]);
      }
      gr.appendChild(s("polygon", { points: V.map(function (v) { return v.join(","); }).join(" "), fill: "none", stroke: INK, "stroke-width": 2 }));
      var rad = per === 2 ? 26 : 21;
      P.forEach(function (pt, i) {
        var given = typeof p.nodes[i] === "number";
        gr.appendChild(s("circle", { cx: pt[0], cy: pt[1], r: rad, fill: given ? MARK : "#fff", stroke: INK, "stroke-width": 2 }));
        txt(gr, pt[0], pt[1], p.nodes[i], given ? 22 : 17, given ? { "font-weight": 700 } : { fill: "#1c5fb8" });
      });
      return gr;
    },
    "roll-path": function (p) {
      var xs = p.path.map(function (q) { return q[0]; }), ys = p.path.map(function (q) { return q[1]; });
      var cols = Math.max.apply(null, xs) + 1, rows = Math.max.apply(null, ys) + 1;
      var c = Math.min(46, Math.floor(300 / cols)), W = Math.max(cols * c + 16, 300), top = 122, ht = top + rows * c + 30, gr = svg(W, ht);
      var u = 44, ox = W / 2, oy = 24, cx = 0.866 * u, sy = 0.5 * u;
      var pr = function (x, y, z) { return [ox + (x - y) * cx, oy + (x + y) * sy - (z - 1) * u]; };
      var face = function (pts, fill, label) {
        gr.appendChild(s("polygon", { points: pts.map(function (q) { return q.join(","); }).join(" "), fill: fill, stroke: INK, "stroke-width": 1.5, "stroke-linejoin": "round" }));
        var mx = 0, my = 0; pts.forEach(function (q) { mx += q[0] / 4; my += q[1] / 4; });
        txt(gr, mx, my, label, 15, { "font-weight": 700 });
      };
      face([pr(0, 0, 1), pr(1, 0, 1), pr(1, 1, 1), pr(0, 1, 1)], "#ffffff", p.faces.top);
      face([pr(0, 1, 0), pr(1, 1, 0), pr(1, 1, 1), pr(0, 1, 1)], "#eef0f4", p.faces.front);
      face([pr(1, 0, 0), pr(1, 1, 0), pr(1, 1, 1), pr(1, 0, 1)], "#d9dce3", p.faces.right);
      txt(gr, ox - 78, 80, "手前の面", 12, { fill: SUB });
      txt(gr, ox + 74, 80, "右の面", 12, { fill: SUB });
      var x0 = (W - cols * c) / 2;
      p.path.forEach(function (q, i) {
        var last = i === p.path.length - 1;
        gr.appendChild(s("rect", { x: x0 + q[0] * c, y: top + q[1] * c, width: c, height: c, fill: i === 0 ? SOFT : (last ? MARK : "#fff"), stroke: INK, "stroke-width": 1.5 }));
        if (i === 0) txt(gr, x0 + q[0] * c + c / 2, top + q[1] * c + c / 2, "スタート", c < 44 ? 9 : 10);
        if (last) txt(gr, x0 + q[0] * c + c / 2, top + q[1] * c + c / 2, "ゴール", 12, { "font-weight": 700 });
      });
      txt(gr, W / 2, top - 12, "↑おく", 12, { fill: SUB });
      txt(gr, W / 2, top + rows * c + 16, "↓手前", 12, { fill: SUB });
      return gr;
    },
    "iso-box": function (p) {
      var W = p.dims[0], D = p.dims[1], H = p.dims[2];
      var u = Math.min(44, Math.floor(250 / ((W + D) * 0.866)));
      var cx = 0.866 * u, sy = 0.5 * u, pad = 26;
      var ox = pad + D * cx, oy = pad + H * u;
      var w = pad * 2 + (W + D) * cx, ht = pad * 2 + H * u + (W + D) * sy, gr = svg(Math.ceil(w), Math.ceil(ht));
      var pr = function (x, y, z) { return [ox + (x - y) * cx, oy + (x + y) * sy - z * u]; };
      var has = function (list, a, b) { return (list || []).some(function (m) { return m[0] === a && m[1] === b; }); };
      var quad = function (pts, fill) {
        gr.appendChild(s("polygon", { points: pts.map(function (q) { return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join(" "), fill: fill, stroke: INK, "stroke-width": 1.3, "stroke-linejoin": "round" }));
      };
      var i, j, k;
      for (i = 0; i < W; i++) for (j = 0; j < D; j++)
        quad([pr(i, j, H), pr(i + 1, j, H), pr(i + 1, j + 1, H), pr(i, j + 1, H)], has(p.topMarks, i, j) ? MARK : "#ffffff");
      for (i = 0; i < W; i++) for (k = 0; k < H; k++)
        quad([pr(i, D, k), pr(i + 1, D, k), pr(i + 1, D, k + 1), pr(i, D, k + 1)], has(p.leftMarks, i, k) ? MARK : "#eef0f4");
      for (j = 0; j < D; j++) for (k = 0; k < H; k++)
        quad([pr(W, j, k), pr(W, j + 1, k), pr(W, j + 1, k + 1), pr(W, j, k + 1)], has(p.rightMarks, j, k) ? MARK : "#d9dce3");
      if (p.faceLabels) {
        var b = pr(W / 2, D, 0), r = pr(W, D / 2, 0);
        txt(gr, ox + (W - D) * cx / 2, pad - 12, "上の面", 12, { fill: SUB });
        txt(gr, b[0] - cx * 0.7, b[1] + 14, "左の面", 12, { fill: SUB });
        txt(gr, r[0] + cx * 0.7, r[1] + 14, "右の面", 12, { fill: SUB });
      }
      return gr;
    }
  };
  FIG["row-boxes"] = FIG.slots;

  // ---- あとから足した型の図 ----
  var BEAD = { "赤": "#e5533d", "青": "#3b82d6", "黄": "#f5c518", "緑": "#3aa76d", "白": "#ffffff", "黒": "#3a3a3a" };
  var GROUP = ["#ffd9a0", "#bfe3c0", "#c9d8f5", "#f5c6d6", "#e2d2f2", "#d6efef"];
  function line(gr, x1, y1, x2, y2, w, extra) {
    var a = { x1: x1, y1: y1, x2: x2, y2: y2, stroke: INK, "stroke-width": w || 2, "stroke-linecap": "round" };
    if (extra) Object.keys(extra).forEach(function (k) { a[k] = extra[k]; });
    gr.appendChild(s("line", a));
  }
  // マスの集まりを (ox, oy) からかく
  function drawCells(gr, cells, ox, oy, c, fill, groups) {
    var idx = {}; cells.forEach(function (q, i) { idx[q.join(",")] = i; });
    cells.forEach(function (q, i) {
      gr.appendChild(s("rect", { x: ox + q[0] * c, y: oy + q[1] * c, width: c, height: c, fill: groups ? GROUP[groups[i] % GROUP.length] : fill, stroke: INK, "stroke-width": groups ? 0.6 : 1.4 }));
    });
    if (groups) cells.forEach(function (q, i) { // 分け目だけ太い線にする
      [[1, 0], [0, 1], [-1, 0], [0, -1]].forEach(function (d) {
        var j = idx[(q[0] + d[0]) + "," + (q[1] + d[1])];
        if (j !== undefined && groups[j] === groups[i]) return;
        var x = ox + q[0] * c, y = oy + q[1] * c;
        if (d[0] === 1) line(gr, x + c, y, x + c, y + c, 3); else if (d[0] === -1) line(gr, x, y, x, y + c, 3);
        else if (d[1] === 1) line(gr, x, y + c, x + c, y + c, 3); else line(gr, x, y, x + c, y, 3);
      });
    });
  }
  function extent(cells) { var mx = 0, my = 0; cells.forEach(function (q) { mx = Math.max(mx, q[0]); my = Math.max(my, q[1]); }); return [mx + 1, my + 1]; }

  FIG.scales = function (p) {
    var rowH = 92, gr = svg(300, p.list.length * rowH + 8);
    p.list.forEach(function (sc, i) {
      var cy = i * rowH + 54, tilt = sc.state === ">" ? 9 : sc.state === "<" ? -9 : 0, lx = 70, rx = 230;
      txt(gr, 14, cy - 8, (i + 1), 14, { fill: SUB });
      line(gr, lx, cy + tilt, rx, cy - tilt, 3);
      gr.appendChild(s("polygon", { points: "150," + cy + " 138," + (cy + 24) + " 162," + (cy + 24), fill: SOFT, stroke: INK, "stroke-width": 1.5 }));
      var pan = function (labels, cx, y) {
        var w = 30, x0 = cx - labels.length * w / 2;
        labels.forEach(function (lb, k) {
          gr.appendChild(s("rect", { x: x0 + k * w + 1, y: y - 28, width: w - 2, height: 26, rx: 5, fill: MARK, stroke: INK, "stroke-width": 1.5 }));
          txt(gr, x0 + k * w + w / 2, y - 15, lb, 15, { "font-weight": 700 });
        });
      };
      pan(sc.left, lx, cy + tilt); pan(sc.right, rx, cy - tilt);
      txt(gr, 150, cy + 36, sc.state === "=" ? "つり合う" : sc.state === ">" ? "左が重い" : "右が重い", 11, { fill: SUB });
    });
    return gr;
  };
  FIG.chain = function (p) {
    var gr = svg(300, 110), n = p.n, i, x;
    if (p.shape === "square") {
      for (i = 0; i < n; i++) { x = 30 + i * 60; line(gr, x + 4, 25, x + 56, 25, 4); line(gr, x + 4, 85, x + 56, 85, 4); line(gr, x, 29, x, 81, 4); }
      line(gr, 30 + n * 60, 29, 30 + n * 60, 81, 4);
    } else if (p.shape === "triangle") {
      var pts = []; for (i = 0; i <= n + 1; i++) pts.push([40 + i * 34, i % 2 ? 28 : 86]);
      var stick = function (a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], L = Math.sqrt(dx * dx + dy * dy), u = 5 / L; line(gr, a[0] + dx * u, a[1] + dy * u, b[0] - dx * u, b[1] - dy * u, 4); };
      for (i = 0; i <= n; i++) stick(pts[i], pts[i + 1]);
      for (i = 0; i < n; i++) stick(pts[i], pts[i + 2]);
    } else {
      var long = p.shape === "desk6", dw = long ? 76 : 56, x0 = 26, seat = function (cx, cy) { gr.appendChild(s("circle", { cx: cx, cy: cy, r: 8, fill: MARK, stroke: INK, "stroke-width": 1.3 })); };
      for (i = 0; i < n; i++) {
        x = x0 + i * dw;
        gr.appendChild(s("rect", { x: x, y: 36, width: dw, height: 38, fill: SOFT, stroke: INK, "stroke-width": 1.5 }));
        if (long) { seat(x + dw * 0.28, 22); seat(x + dw * 0.72, 22); seat(x + dw * 0.28, 88); seat(x + dw * 0.72, 88); }
        else { seat(x + dw / 2, 22); seat(x + dw / 2, 88); }
      }
      seat(x0 - 14, 55); seat(x0 + n * dw + 14, 55);
    }
    txt(gr, 150, 104, n + (p.cnt || "こ") + "つなげたところ", 11, { fill: SUB });
    return gr;
  };
  FIG["num-table"] = function (p) {
    var t = h("table", "figtable numtable");
    p.rows.forEach(function (r) { var tr = h("tr"); r.forEach(function (v) { tr.appendChild(h("td", null, v)); }); t.appendChild(tr); });
    return t;
  };
  FIG.beads = function (p) {
    var per = 12, c = 24, rowsN = Math.ceil((p.colors.length + 1) / per), gr = svg(300, rowsN * 34 + 6);
    p.colors.forEach(function (col, i) {
      var x = 8 + (i % per) * c + 12, y = Math.floor(i / per) * 34 + 18, dark = col === "黒" || col === "青" || col === "赤" || col === "緑";
      gr.appendChild(s("circle", { cx: x, cy: y, r: 10.5, fill: BEAD[col], stroke: INK, "stroke-width": 1.4 }));
      txt(gr, x, y, col, 11, { fill: dark ? "#fff" : INK, "font-weight": 700 });
    });
    var k = p.colors.length; txt(gr, 8 + (k % per) * c + 12, Math.floor(k / per) * 34 + 18, "…", 16);
    return gr;
  };
  FIG["arrow-grid"] = function (p) {
    var c = Math.min(52, Math.floor(296 / p.cols)), gr = svg(p.cols * c + 4, p.rows * c + 4), CH = { U: "↑", D: "↓", L: "←", R: "→" }, st = {};
    p.starts.forEach(function (q) { st[q[0] + "," + q[1]] = q[2]; });
    for (var r = 0; r < p.rows; r++) for (var k = 0; k < p.cols; k++) {
      var goal = r === p.goal[0] && k === p.goal[1], lab = st[r + "," + k], x = 2 + k * c, y = 2 + r * c;
      gr.appendChild(s("rect", { x: x, y: y, width: c, height: c, fill: goal ? MARK : lab ? SOFT : "#fff", stroke: INK, "stroke-width": 1.4 }));
      if (goal) txt(gr, x + c / 2, y + c / 2, "★", c * 0.5);
      else txt(gr, x + c / 2, y + c / 2 + (lab ? 5 : 0), CH[p.arrows[r].charAt(k)], c * 0.46);
      if (lab) txt(gr, x + 10, y + 11, lab, 13, { "font-weight": 700, fill: "#1c5fb8" });
    }
    return gr;
  };
  FIG.lights = function (p) {
    var n = p.on.length, c = Math.min(42, Math.floor(296 / n)), gr = svg(n * c + 4, 70);
    p.on.forEach(function (v, i) {
      var x = 2 + i * c + c / 2;
      gr.appendChild(s("circle", { cx: x, cy: 24, r: Math.min(15, c / 2 - 2), fill: v ? "#ffd21f" : "#e6e6e6", stroke: INK, "stroke-width": v ? 2.2 : 1.2 }));
      if (!v) txt(gr, x, 24, "×", 12, { fill: SUB });
      txt(gr, x, 54, (i + 1), 14, { "font-weight": 700 });
    });
    return gr;
  };
  FIG.dots = function (p) {
    var c = Math.min(56, Math.floor(270 / Math.max(p.cols - 1, 1))), gr = svg((p.cols - 1) * c + 40, (p.rows - 1) * c + 40), off = {};
    p.off.forEach(function (q) { off[q.join(",")] = true; });
    for (var x = 0; x < p.cols; x++) for (var y = 0; y < p.rows; y++) if (!off[x + "," + y]) gr.appendChild(s("circle", { cx: 20 + x * c, cy: 20 + y * c, r: 5.5, fill: INK }));
    return gr;
  };
  FIG.cells = function (p) {
    var e = extent(p.cells), vl = p.vlines || [], hl = p.hlines || [], padL = hl.length ? 30 : 6, padT = vl.length ? 30 : 6;
    var c = Math.min(44, Math.floor((290 - padL) / e[0])), gr = svg(padL + e[0] * c + 10, padT + e[1] * c + 12);
    drawCells(gr, p.cells, padL, padT, c, SOFT, p.groups);
    vl.forEach(function (v) {
      var x = padL + v[0] * c; line(gr, x, padT - 8, x, padT + e[1] * c + 8, 3, { stroke: "#d94a32", "stroke-dasharray": "7 5" });
      txt(gr, x, 11, v[1], 15, { "font-weight": 700, fill: "#d94a32" });
    });
    hl.forEach(function (v) {
      var y = padT + v[0] * c; line(gr, padL - 8, y, padL + e[0] * c + 6, y, 3, { stroke: "#1c5fb8", "stroke-dasharray": "7 5" });
      txt(gr, 11, y, v[1], 15, { "font-weight": 700, fill: "#1c5fb8" });
    });
    return gr;
  };
  FIG.polys = function (p) {
    var be = extent(p.base), bc = Math.min(30, Math.floor(260 / be[0])), W = 300, top = 20, y = top + be[1] * bc + 22, x = 6, rowH = 0, sc = 19, place = [];
    p.options.forEach(function (o) {
      var e = extent(o[1]), w = e[0] * sc + 18;
      if (x + w > W) { x = 6; y += rowH + 26; rowH = 0; }
      place.push([x, y]); x += w + 10; rowH = Math.max(rowH, e[1] * sc);
    });
    var gr = svg(W, y + rowH + 28);
    txt(gr, W / 2, 9, p.baseLabel, 12, { fill: SUB });
    drawCells(gr, p.base, (W - be[0] * bc) / 2, top, bc, p.fill ? MARK : SOFT);
    p.options.forEach(function (o, i) {
      txt(gr, place[i][0] + 7, place[i][1] + 8, o[0], 15, { "font-weight": 700, fill: "#1c5fb8" });
      drawCells(gr, o[1], place[i][0] + 18, place[i][1] + 2, sc, "#fff");
    });
    return gr;
  };


  PZ.figKit = { s: s, h: h, svg: svg, txt: txt, line: line, drawCells: drawCells, extent: extent, INK: INK, MARK: MARK, SOFT: SOFT, SUB: SUB }; // ほかの図のファイルでも使う部品
  PZ.drawFigure = function (fig) {
    var f = FIG[fig && fig.kind];
    return f ? f(fig.params) : null;
  };
})(typeof window !== "undefined" ? window : globalThis);
