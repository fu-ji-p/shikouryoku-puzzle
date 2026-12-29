// T06 図形の分割: 同じ形に分ける、同じ広さに分ける
(function (g) {
  "use strict";
  var PZ = g.PZ, P = PZ.poly;

  // region(マスの集まり)を、piece と同じ形 k こでぴったりうめる。うめ方を1つ返す(なければ null)
  function tile(cells, piece) {
    var left = {}, n = cells.length, order = cells.slice().sort(function (a, b) { return a[1] - b[1] || a[0] - b[0]; }), ori = P.orients(piece, false), groups = {}, count = 0;
    cells.forEach(function (c) { left[c.join(",")] = true; });
    function rec(placed) {
      if (placed * piece.length === n) return true;
      var first = null;
      for (var i = 0; i < order.length; i++) if (left[order[i].join(",")]) { first = order[i]; break; }
      for (var o = 0; o < ori.length; o++) for (var a = 0; a < ori[o].length; a++) {
        var dx = first[0] - ori[o][a][0], dy = first[1] - ori[o][a][1], put = [], ok = true;
        for (var j = 0; j < ori[o].length; j++) { var k = (ori[o][j][0] + dx) + "," + (ori[o][j][1] + dy); if (!left[k]) { ok = false; break; } put.push(k); }
        if (!ok) continue;
        put.forEach(function (k2) { left[k2] = false; groups[k2] = placed; });
        if (rec(placed + 1)) return true;
        put.forEach(function (k2) { left[k2] = true; });
      }
      count++;
      return false;
    }
    return rec(0) ? groups : null;
  }

  // ---------- 同じ形に分ける ----------
  function genTile(level, rng) {
    var m = level === "challenge" ? 5 : 4, k = { basic: 2, standard: rng.pick([3, 4]), challenge: rng.pick([3, 4]) }[level], box = { basic: 4, standard: 5, challenge: 6 }[level];
    var labels = PZ.KANA.slice(0, 4);
    for (;;) {
      var pieceKey = rng.pick(P.all(m)), piece = P.parse(pieceKey), ori = P.orients(piece, false);
      var occ = {}, cells = [], add = function (shape) { shape.forEach(function (c) { occ[c.join(",")] = true; cells.push(c); }); };
      add(rng.pick(ori));
      var ok = true;
      for (var i = 1; i < k && ok; i++) { // となりにくっつけて置いていく。くっつく辺が多い置き方を選ぶ
        var best = [], bestScore = 0, xs = cells.map(function (c) { return c[0]; }), ys = cells.map(function (c) { return c[1]; });
        var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
        ori.forEach(function (o) {
          for (var dx = x1 - box; dx <= x0 + box; dx++) for (var dy = y1 - box; dy <= y0 + box; dy++) {
            var sc = 0, bad = false, nx0 = x0, nx1 = x1, ny0 = y0, ny1 = y1;
            for (var j = 0; j < o.length && !bad; j++) {
              var x = o[j][0] + dx, y = o[j][1] + dy;
              if (occ[x + "," + y]) bad = true;
              nx0 = Math.min(nx0, x); nx1 = Math.max(nx1, x); ny0 = Math.min(ny0, y); ny1 = Math.max(ny1, y);
              [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { if (occ[(x + d[0]) + "," + (y + d[1])]) sc++; });
            }
            if (bad || sc === 0 || nx1 - nx0 >= box || ny1 - ny0 >= box) continue;
            if (sc > bestScore) { bestScore = sc; best = []; }
            if (sc >= bestScore - 1) best.push(o.map(function (c) { return [c[0] + dx, c[1] + dy]; }));
          }
        });
        if (!best.length) ok = false; else add(rng.pick(best));
      }
      if (!ok) continue;
      cells = P.norm(cells);
      var wrong = rng.shuffle(P.all(m).filter(function (q) { return q !== pieceKey; })).filter(function (q) { return !tile(cells, P.parse(q)); }).slice(0, 3);
      if (wrong.length < 3) continue;
      var groups = tile(cells, piece);
      var opts = rng.shuffle([{ key: pieceKey, right: true }].concat(wrong.map(function (q) { return { key: q, right: false }; })));
      var ans = "", bad1 = "";
      opts.forEach(function (o, idx) { o.cells = rng.pick(P.orients(P.parse(o.key), false)); if (o.right) ans = labels[idx]; else if (!bad1) bad1 = labels[idx]; });
      var N = cells.length;
      return {
        skills: ["広さを先に計算する", "はしから順に入れてみる"],
        question: "色のついた形を、線にそって、同じ形・同じ大きさの" + k + "つに分けます。1つ分の形は、" + labels[0] + "〜" + labels[3] + "のどれですか。形は、回したり裏返したりしてもかまいません。",
        conditions: [],
        figure: { kind: "polys", params: { base: cells, baseLabel: "分ける形", fill: true, options: opts.map(function (o, idx) { return [labels[idx], o.cells]; }) } },
        answer: { format: "choice", choices: labels, correct: [ans] },
        hints: [
          "まず広さを調べましょう。全体は" + N + "マスです。" + k + "つに分けると、1つ分は " + N + "÷" + k + "=" + m + "マス。" + labels[0] + "〜" + labels[3] + "はどれも" + m + "マスなので、広さだけでは決まりません。",
          "分ける形の、かどや出っぱったマスに注目しましょう。そのマスをふくむ置き方は少ししかありません。1つ置いたら、残った所にも同じ形が入るかを調べます。",
          bad1 + "の形は、どう置いても、とちゅうで入らないマスが残ります。ほかの形を試しましょう。"
        ],
        explanation: [
          "全体は" + N + "マス。1つ分は " + N + "÷" + k + "=" + m + "マス。",
          "かどのマスから順に、形を置いてみる。置いたあとに残った所が、同じ形で分けられるかを調べる。",
          ans + "の形なら、図のように" + k + "つに分けられる。ほかの3つは、どう置いても入らないマスが残る。",
          "答えは" + ans + "。"
        ],
        explainFigure: { kind: "cells", params: { cells: cells, groups: cells.map(function (c) { return groups[c.join(",")]; }) } }
      };
    }
  }

  // ---------- 同じ広さに分ける ----------
  function genLine(level, rng) {
    var labels = PZ.KANA;
    for (;;) {
      var w = { basic: 5, standard: rng.pick([6, 7]), challenge: rng.pick([6, 7]) }[level], maxH = { basic: 4, standard: 5, challenge: 5 }[level], hs = [], i;
      for (i = 0; i < w; i++) hs.push(rng.range(1, maxH));
      var H = Math.max.apply(null, hs), total = PZ.sum(hs);
      if (total % 2 || H < 3) continue;
      var half = total / 2, cells = [], x, y;
      for (x = 0; x < w; x++) for (y = H - hs[x]; y < H; y++) cells.push([x, y]);
      var vBal = [], hBal = [], pre = 0;
      for (i = 1; i < w; i++) { pre += hs[i - 1]; if (pre === half) vBal.push(i); }
      var above = function (j) { return cells.filter(function (c) { return c[1] < j; }).length; };
      for (i = 1; i < H; i++) if (above(i) === half) hBal.push(i);
      var vl = [], hl = [], ansKind, ansPos;
      if (level === "challenge") {
        if (vBal.length + hBal.length !== 1) continue;
        ansKind = vBal.length ? "v" : "h"; ansPos = vBal.length ? vBal[0] : hBal[0];
        if (ansKind === "v" && rng.chance(0.6)) continue; // 横の線が答えになる問題を多めにする
      } else { if (vBal.length !== 1) continue; ansKind = "v"; ansPos = vBal[0]; }
      // 候補の線: たては答えの近くから。挑戦では横の線もまぜる
      var nV = level === "challenge" ? 3 : 4, vs = [];
      var center = ansKind === "v" ? ansPos : Math.round(w / 2), lo = Math.max(1, Math.min(center - rng.range(0, nV - 1), w - nV));
      for (i = lo; i < lo + nV && i < w; i++) vs.push(i);
      if (vs.length < nV || (ansKind === "v" && vs.indexOf(ansPos) < 0)) continue;
      var hsel = [];
      if (level === "challenge") {
        var hc = ansKind === "h" ? ansPos : rng.range(1, H - 1), other = hc > 1 && (hc >= H - 1 || rng.chance(0.5)) ? hc - 1 : hc + 1;
        if (other < 1 || other >= H) continue;
        hsel = [hc, other].sort(function (a, b) { return a - b; });
      }
      var li = 0, ans = "", info = [];
      vs.forEach(function (v) { var lab = labels[li++], left = PZ.sum(hs.slice(0, v)); vl.push([v, lab]); info.push(lab + "の線:左が" + left + "マス、右が" + (total - left) + "マス。"); if (ansKind === "v" && v === ansPos) ans = lab; });
      hsel.forEach(function (h) { var lab = labels[li++], up = above(h); hl.push([h, lab]); info.push(lab + "の線:上が" + up + "マス、下が" + (total - up) + "マス。"); if (ansKind === "h" && h === ansPos) ans = lab; });
      var choices = labels.slice(0, li);
      return {
        skills: ["広さを先に計算する"],
        question: "マス目でできた形を、まっすぐな線1本で、同じ広さの2つに分けます。" + choices[0] + "〜" + choices[li - 1] + "のどの線で切ればよいですか。",
        conditions: [],
        figure: { kind: "cells", params: { cells: cells, vlines: vl, hlines: hl } },
        answer: { format: "choice", choices: choices, correct: [ans] },
        hints: [
          "まず、全体が何マスあるかを数えましょう。たての列ごとに数えてたすと、数えやすいです。",
          "全体は" + total + "マスです。同じ広さに分けるので、1つ分は " + total + "÷2=" + half + "マスです。",
          (ansKind === "v" ? "左の列から順にたしていき、ちょうど" + half + "マスになる所をさがしましょう。列のマスの数は、左から" + hs.join("、") + "です。" : "たての線では、ちょうど" + half + "マスに分けられません。横の線で、上の部分が" + half + "マスになる所をさがしましょう。")
        ],
        explanation: ["列ごとのマスの数は、左から" + hs.join("、") + "。全部で" + hs.join("+") + "=" + total + "マス。", "同じ広さに分けるので、1つ分は " + total + "÷2=" + half + "マス。"].concat(info).concat(["ちょうど" + half + "マスずつになるのは" + ans + "の線。答えは" + ans + "。"])
      };
    }
  }

  PZ.register({
    id: "split", name: "図形の分割", trendId: "T06", trial: true, // お試し中: 「今日の5問」には出さない。保護者の確認が済んだらこの印を外す
    subs: ["tile", "line"],
    subNames: { tile: "同じ形に分ける", line: "同じ広さに分ける" },
    generate: function (level, rng, sub) { return sub === "tile" ? genTile(level, rng) : genLine(level, rng); }
  });
})(typeof window !== "undefined" ? window : globalThis);
