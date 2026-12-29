// T05 図形を見つける: 点から正方形をさがす、長方形を数える、同じ形を見分ける
(function (g) {
  "use strict";
  var PZ = g.PZ, P = PZ.poly;

  // ---------- 点から正方形をさがす ----------
  function squaresOf(cols, rows, off) {
    var has = {}, x, y, a, b, groups = {}, total = 0;
    for (x = 0; x < cols; x++) for (y = 0; y < rows; y++) has[x + "," + y] = true;
    off.forEach(function (q) { delete has[q[0] + "," + q[1]]; });
    var m = Math.max(cols, rows);
    for (x = 0; x < cols; x++) for (y = 0; y < rows; y++) for (a = 1; a < m; a++) for (b = 0; b < m; b++) {
      // 1つの辺が「右へa、下へb」の正方形。4つの頂点が全部点の上にあるか
      if (has[x + "," + y] && has[(x + a) + "," + (y + b)] && has[(x + a - b) + "," + (y + b + a)] && has[(x - b) + "," + (y + a)]) { groups[a + "," + b] = (groups[a + "," + b] || 0) + 1; total++; }
    }
    return { groups: groups, total: total };
  }
  function genSquares(level, rng) {
    var range = { basic: [3, 8], standard: [9, 17], challenge: [18, 34] }[level];
    for (;;) {
      var dim = rng.pick({ basic: [[3, 3], [4, 3], [4, 2]], standard: [[4, 4], [5, 3], [4, 3]], challenge: [[5, 4], [5, 5], [4, 4]] }[level]);
      var cols = dim[0], rows = dim[1], nOff = rng.range(0, { basic: 1, standard: 3, challenge: 4 }[level]), off = [], seen = {};
      while (off.length < nOff) { var q = [rng.int(cols), rng.int(rows)]; if (!seen[q.join()]) { seen[q.join()] = true; off.push(q); } }
      var res = squaresOf(cols, rows, off), keys = Object.keys(res.groups);
      if (res.total < range[0] || res.total > range[1]) continue;
      var tilted = keys.filter(function (k) { return k.split(",")[1] !== "0"; });
      if (tilted.length < { basic: 0, standard: 1, challenge: 2 }[level]) continue;
      keys.sort(function (k1, k2) { var a = k1.split(",").map(Number), b = k2.split(",").map(Number); return (a[1] ? 1 : 0) - (b[1] ? 1 : 0) || a[0] + a[1] - b[0] - b[1] || a[0] - b[0]; });
      var nameOf = function (k) { var v = k.split(",").map(Number); return v[1] === 0 ? "まっすぐな正方形で、1辺が点と点の間" + v[0] + "つ分のもの" : "ななめの正方形で、1つの辺が「右へ" + v[0] + "、下へ" + v[1] + "」進む長さのもの"; };
      var straight = keys.filter(function (k) { return k.split(",")[1] === "0"; }), nTilt = PZ.sum(tilted.map(function (k) { return res.groups[k]; }));
      var exp = ["大きさと向きで分けて、順に数える。"];
      keys.forEach(function (k) { exp.push(nameOf(k) + ":" + res.groups[k] + "こ。"); });
      exp.push(keys.map(function (k) { return res.groups[k]; }).join("+") + "=" + res.total + "。答えは" + res.total + "こ。");
      return {
        skills: ["大きさ・向きごとに分けてさがす"],
        question: "点が図のようにならんでいます。4つの点を頂点にしてできる正方形は、全部でいくつありますか。ななめにかたむいた正方形も数えます。",
        conditions: [],
        figure: { kind: "dots", params: { cols: cols, rows: rows, off: off } },
        answer: { format: "number", unit: "こ", correct: [String(res.total)] },
        hints: [
          "大きさと向きで分けて数えましょう。まず、まっすぐでいちばん小さい正方形を全部数えます。",
          straight.length ? "まっすぐな正方形は、" + straight.map(function (k) { return "1辺が" + k.split(",")[0] + "つ分のものが" + res.groups[k] + "こ"; }).join("、") + "あります。次は、ななめの正方形をさがしましょう。" : "まっすぐな正方形は1つもありません。ななめの正方形をさがしましょう。",
          nTilt ? "ななめの正方形は、全部で" + nTilt + "こあります。小さいものだけでなく、大きくかたむいたものもさがしましょう。" : "この図には、ななめの正方形はありません。まっすぐな正方形を、大きさごとにもれなく数えましょう。"
        ],
        explanation: exp
      };
    }
  }

  // ---------- 長方形を数える ----------
  function rectsOf(cells) {
    var has = {}, mx = 0, my = 0, groups = {}, total = 0;
    cells.forEach(function (c) { has[c.join(",")] = true; mx = Math.max(mx, c[0]); my = Math.max(my, c[1]); });
    for (var x1 = 0; x1 <= mx; x1++) for (var y1 = 0; y1 <= my; y1++) for (var x2 = x1; x2 <= mx; x2++) for (var y2 = y1; y2 <= my; y2++) {
      var ok = true;
      for (var x = x1; x <= x2 && ok; x++) for (var y = y1; y <= y2; y++) if (!has[x + "," + y]) { ok = false; break; }
      if (ok) { var k = (y2 - y1 + 1) + "," + (x2 - x1 + 1); groups[k] = (groups[k] || 0) + 1; total++; }
    }
    return { groups: groups, total: total };
  }
  function connected(cells) {
    var has = {}, seen = {}, st = [cells[0]], n = 0;
    cells.forEach(function (c) { has[c.join(",")] = true; }); seen[cells[0].join(",")] = true;
    while (st.length) { var c = st.pop(); n++; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var k = (c[0] + d[0]) + "," + (c[1] + d[1]); if (has[k] && !seen[k]) { seen[k] = true; st.push([c[0] + d[0], c[1] + d[1]]); } }); }
    return n === cells.length;
  }
  function genRects(level, rng) {
    var range = { basic: [6, 12], standard: [13, 26], challenge: [27, 50] }[level];
    for (;;) {
      var dim = rng.pick({ basic: [[3, 2], [2, 2], [4, 1], [3, 3]], standard: [[3, 3], [4, 3], [4, 2], [5, 2]], challenge: [[4, 4], [5, 3], [4, 3], [5, 4]] }[level]);
      var w = dim[0], h = dim[1], nCut = rng.range(level === "basic" ? 0 : 1, { basic: 2, standard: 3, challenge: 4 }[level]), cut = {}, cells = [], x, y, i;
      for (i = 0; i < nCut; i++) cut[rng.int(w) + "," + rng.int(h)] = true;
      for (x = 0; x < w; x++) for (y = 0; y < h; y++) if (!cut[x + "," + y]) cells.push([x, y]);
      if (cells.length < 3 || !connected(cells) || P.key(cells) !== cells.slice().sort(function (a, b) { return a[1] - b[1] || a[0] - b[0]; }).map(function (c) { return c.join(","); }).join(";")) continue;
      var res = rectsOf(cells);
      if (res.total < range[0] || res.total > range[1]) continue;
      var byH = {}; Object.keys(res.groups).forEach(function (k) { var v = k.split(",").map(Number); (byH[v[0]] = byH[v[0]] || []).push(v); });
      var exp = ["たての長さと横の長さで分けて、順に数える。"], sums = [];
      Object.keys(byH).map(Number).sort(function (a, b) { return a - b; }).forEach(function (hh) {
        var list = byH[hh].sort(function (a, b) { return a[1] - b[1]; }), s = 0;
        exp.push("たて" + hh + "マスの長方形:" + list.map(function (v) { s += res.groups[v.join(",")]; return "横" + v[1] + "マスが" + res.groups[v.join(",")] + "こ"; }).join("、") + "。合わせて" + s + "こ。");
        sums.push(s);
      });
      exp.push(sums.join("+") + "=" + res.total + "。答えは" + res.total + "こ。");
      var one = res.groups["1,1"], big = res.total - one;
      return {
        skills: ["大きさごとに分けてさがす"],
        question: "マス目でできた図の形があります。線にそって見つけられる長方形は、正方形もふくめて全部でいくつありますか。",
        conditions: [],
        figure: { kind: "cells", params: { cells: cells } },
        answer: { format: "number", unit: "こ", correct: [String(res.total)] },
        hints: [
          "大きさで分けて数えましょう。1マスだけのものも、マスをいくつか合わせたものも数えます。",
          "1マスだけの正方形は" + one + "こあります。次は、2マスを合わせた長方形(横長とたて長)を数えましょう。",
          "2マス以上を合わせた長方形は、全部で" + big + "こあります。たての長さが1マスのもの、2マスのもの…と、順に調べましょう。"
        ],
        explanation: exp
      };
    }
  }

  // ---------- 同じ形を見分ける ----------
  function features(cells) {
    var has = {}; cells.forEach(function (c) { has[c.join(",")] = true; });
    var run = 0, ends = 0;
    cells.forEach(function (c) {
      var nb = 0; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { if (has[(c[0] + d[0]) + "," + (c[1] + d[1])]) nb++; });
      if (nb === 1) ends++;
      [[1, 0], [0, 1]].forEach(function (d) { var k = 1; while (has[(c[0] + d[0] * k) + "," + (c[1] + d[1] * k)]) k++; run = Math.max(run, k); });
    });
    return { run: run, ends: ends };
  }
  function genSame(level, rng) {
    var n = { basic: 4, standard: 5, challenge: 6 }[level], noFlip = level === "basic", labels = PZ.KANA.slice(0, 4);
    for (;;) {
      var baseKey = rng.pick(P.all(n)), base = P.parse(baseKey);
      var ori = P.orients(base, noFlip);
      if (ori.length < 4 || (!noFlip && ori.length < 8)) continue;
      base = rng.pick(ori);
      var others = rng.shuffle(ori.filter(function (o) { return P.key(o) !== P.key(base); })).slice(0, 3);
      if (others.length < 3) continue;
      // 1マスだけ動かした、にているがちがう形
      var has = {}, cand = []; base.forEach(function (c) { has[c.join(",")] = true; });
      base.forEach(function (c, i) {
        var rest = base.slice(0, i).concat(base.slice(i + 1));
        rest.forEach(function (r) {
          [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
            var q = [r[0] + d[0], r[1] + d[1]]; if (has[q.join(",")]) return;
            var shape = rest.concat([q]); if (connected(shape) && P.canon(shape) !== P.canon(base)) cand.push(shape);
          });
        });
      });
      if (!cand.length) continue;
      var odd = rng.pick(P.orients(rng.pick(cand), false)), fb = features(base), fo = features(odd);
      if (level !== "basic" && fb.run !== fo.run && rng.chance(0.6)) continue; // 見た目ですぐ分かるものはへらす
      var opts = rng.shuffle(others.map(function (o) { return { cells: o, odd: false }; }).concat([{ cells: odd, odd: true }]));
      var oddLabel = "", rotKeys = {}; P.orients(base, true).forEach(function (o) { rotKeys[P.key(o)] = true; });
      var exp = ["回したり裏返したりしても、マスのつながり方は変わらない。もとの形の特ちょうを調べて、1つずつくらべる。"];
      opts.forEach(function (o, i) { if (o.odd) oddLabel = labels[i]; });
      var diff = fb.run !== fo.run ? "もとの形は、まっすぐならんだマスがいちばん長い所で" + fb.run + "マス。" + oddLabel + "は" + fo.run + "マスなので、ちがう形。"
        : fb.ends !== fo.ends ? "もとの形には、となりのマスが1つだけの「はしのマス」が" + fb.ends + "こある。" + oddLabel + "は" + fo.ends + "こなので、ちがう形。"
          : "まっすぐならんだいちばん長い所(" + fb.run + "マス)をそろえてくらべると、" + oddLabel + "だけ、残りのマスの付く場所が1マスずれている。";
      opts.forEach(function (o, i) { if (!o.odd) exp.push(labels[i] + "は、もとの形を" + (rotKeys[P.key(o.cells)] ? "回した形。" : "裏返してから回した形。")); });
      exp.push(diff); exp.push("答えは" + oddLabel + "。");
      return {
        skills: ["回したり裏返したりして同じ形を見分ける"],
        question: "正方形を" + n + "こつなげた形があります。" + labels[0] + "〜" + labels[3] + "のうち3つは、もとの形を回したり裏返したりしたものです。もとの形と同じにならないものを1つ選びましょう。",
        conditions: [],
        figure: { kind: "polys", params: { base: base, baseLabel: "もとの形", options: opts.map(function (o, i) { return [labels[i], o.cells]; }) } },
        answer: { format: "choice", choices: labels, correct: [oddLabel] },
        hints: [
          "形を回しても裏返しても、マスのつながり方は変わりません。まず、まっすぐならんだマスがいちばん長い所をさがしましょう。",
          "もとの形は、いちばん長い所が" + fb.run + "マスで、となりが1つだけの「はしのマス」が" + fb.ends + "こあります。" + labels[0] + "〜" + labels[3] + "も同じように調べましょう。",
          "いちばん長い所を同じ向きにそろえて、残りのマスがどこに付いているかをくらべましょう。1つだけ、付く場所がちがいます。"
        ],
        explanation: exp
      };
    }
  }

  PZ.register({
    id: "shapes", name: "図形を見つける", trendId: "T05", trial: true, // お試し中: 「今日の5問」には出さない。保護者の確認が済んだらこの印を外す
    subs: ["squares", "rects", "same"],
    subNames: { squares: "点から正方形", rects: "長方形を数える", same: "同じ形を見分ける" },
    generate: function (level, rng, sub) { return sub === "squares" ? genSquares(level, rng) : sub === "rects" ? genRects(level, rng) : genSame(level, rng); }
  });
})(typeof window !== "undefined" ? window : globalThis);
