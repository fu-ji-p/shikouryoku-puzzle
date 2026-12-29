// 大人用の図
(function (g) {
  "use strict";
  var PZ = g.PZ, FIG = PZ.FIG, K = PZ.figKit, s = K.s, svg = K.svg, txt = K.txt, line = K.line, INK = K.INK, RED = "#d94a32";
  FIG.lattice = function (p) { // 道。左下がS、右上がG。nums があれば交差点ごとの数を書く
    var c = Math.min(54, Math.floor(250 / p.w)), ox = 30, oy = 22, gr = svg(p.w * c + 60, p.h * c + 48), cut = {}, x, y;
    var X = function (x) { return ox + x * c; }, Y = function (y) { return oy + (p.h - y) * c; };
    p.blocked.forEach(function (e) { cut[e.join(",")] = true; });
    for (x = 0; x <= p.w; x++) for (y = 0; y <= p.h; y++) {
      [[1, 0, "h"], [0, 1, "v"]].forEach(function (d) {
        if (x + d[0] > p.w || y + d[1] > p.h) return;
        var b = cut[x + "," + y + "," + d[2]], x2 = X(x + d[0]), y2 = Y(y + d[1]);
        line(gr, X(x), Y(y), x2, y2, b ? 1.5 : 3, b ? { stroke: "#b9b3c9", "stroke-dasharray": "4 4" } : null);
        if (b) { var mx = (X(x) + x2) / 2, my = (Y(y) + y2) / 2; line(gr, mx - 6, my - 6, mx + 6, my + 6, 3, { stroke: RED }); line(gr, mx - 6, my + 6, mx + 6, my - 6, 3, { stroke: RED }); }
      });
    }
    for (x = 0; x <= p.w; x++) for (y = 0; y <= p.h; y++) {
      var blk = p.node && p.node[0] === x && p.node[1] === y;
      gr.appendChild(s("circle", { cx: X(x), cy: Y(y), r: blk ? 9 : 4, fill: INK }));
      if (p.nums) { gr.appendChild(s("rect", { x: X(x) + 3, y: Y(y) - 19, width: String(p.nums[x][y]).length * 8 + 6, height: 15, rx: 3, fill: "#fff", opacity: 0.9 })); txt(gr, X(x) + 6, Y(y) - 11, p.nums[x][y], 13, { "text-anchor": "start", "font-weight": 700, fill: "#1c5fb8" }); }
    }
    txt(gr, X(0) - 16, Y(0) + 10, "S", 17, { "font-weight": 900, fill: RED }); txt(gr, X(p.w) + 16, Y(p.h) - (p.nums ? -14 : 8), "G", 17, { "font-weight": 900, fill: RED });
    return gr;
  };
  FIG.views = function (p) { // 真上・正面・右横から見た図
    var c = 24, R = p.top.length, C = p.top[0].length, m = Math.max.apply(null, p.front.concat(p.side)), H = Math.max(m, R) * c, gap = 26, gr = svg(C * c * 2 + R * c + gap * 2 + 8, H + 44);
    var cell = function (x, y) { gr.appendChild(s("rect", { x: x, y: y, width: c, height: c, fill: K.MARK, stroke: INK, "stroke-width": 1.5 })); };
    var x0 = 4, r, q, z;
    for (r = 0; r < R; r++) for (q = 0; q < C; q++) { if (p.top[r][q]) cell(x0 + q * c, 4 + H - (r + 1) * c); else gr.appendChild(s("rect", { x: x0 + q * c, y: 4 + H - (r + 1) * c, width: c, height: c, fill: "none", stroke: "#b9b3c9", "stroke-width": 1, "stroke-dasharray": "3 3" })); }
    txt(gr, x0 + C * c / 2, H + 18, "真上", 13, { "font-weight": 700 }); txt(gr, x0 + C * c / 2, H + 34, "(下が手前)", 10, { fill: K.SUB });
    x0 += C * c + gap;
    p.front.forEach(function (h, q) { for (z = 0; z < h; z++) cell(x0 + q * c, 4 + H - (z + 1) * c); });
    line(gr, x0 - 4, 4 + H, x0 + C * c + 4, 4 + H, 2.5); txt(gr, x0 + C * c / 2, H + 18, "正面", 13, { "font-weight": 700 });
    x0 += C * c + gap;
    p.side.forEach(function (h, q) { for (z = 0; z < h; z++) cell(x0 + q * c, 4 + H - (z + 1) * c); });
    line(gr, x0 - 4, 4 + H, x0 + R * c + 4, 4 + H, 2.5); txt(gr, x0 + R * c / 2, H + 18, "右横", 13, { "font-weight": 700 }); txt(gr, x0 + R * c / 2, H + 34, "(左が手前)", 10, { fill: K.SUB });
    return gr;
  };
})(typeof window !== "undefined" ? window : globalThis);
