// T04 場合の数: 色の植え方、合計をちょうどにする組み合わせ、カードで作る数
(function (g) {
  "use strict";
  var PZ = g.PZ;
  var COLORS = ["赤", "黄", "白", "青", "緑", "黒"];

  // ---------- 色の植え方 ----------
  function genColor(level, rng) {
    for (;;) {
      var shape, n, k, extra;
      if (level === "basic") { shape = "row"; n = 3; k = rng.pick([3, 3, 4]); extra = k === 4 ? rng.pick(["fixed", "firstNot"]) : rng.pick(["none", "firstNot", "fixed"]); }
      else if (level === "standard") {
        var s = rng.pick(["row4", "row4", "ring3", "row5k2"]);
        if (s === "row4") { shape = "row"; n = 4; k = 3; extra = rng.pick(["firstNot", "fixed", "none"]); }
        else if (s === "ring3") { shape = "ring"; n = 3; k = 4; extra = rng.pick(["none", "firstNot"]); }
        else { shape = "row"; n = 5; k = 3; extra = "fixed"; }
      } else {
        var c = rng.pick(["ring5", "row5", "ring4k4", "row5b"]);
        if (c === "ring5") { shape = "ring"; n = 5; k = 3; extra = rng.pick(["none", "firstNot"]); }
        else if (c === "row5") { shape = "row"; n = 5; k = 3; extra = rng.pick(["firstNot", "endsDiffer"]); }
        else if (c === "ring4k4") { shape = "ring"; n = 4; k = 4; extra = "fixed"; }
        else { shape = "row"; n = 4; k = 4; extra = "fixed"; }
      }
      var cols = rng.shuffle(COLORS).slice(0, k), banned = rng.pick(cols), fixPos = shape === "ring" ? 0 : rng.int(n), fixCol = rng.pick(cols);
      var ok = function (a) {
        for (var i = 0; i + 1 < n; i++) if (a[i] === a[i + 1]) return false;
        if (shape === "ring" && a[n - 1] === a[0]) return false;
        if (extra === "firstNot" && cols[a[0]] === banned) return false;
        if (extra === "fixed" && cols[a[fixPos]] !== fixCol) return false;
        if (extra === "endsDiffer" && a[0] === a[n - 1]) return false;
        return true;
      };
      var splitPos = (extra === "fixed" && fixPos === 0) ? 1 : 0;
      var total = 0, byFirst = new Array(k).fill(0), a = new Array(n);
      (function rec(i) {
        if (i === n) { if (ok(a)) { total++; byFirst[a[splitPos]]++; } return; }
        for (var c2 = 0; c2 < k; c2++) { a[i] = c2; rec(i + 1); }
      })(0);
      var range = { basic: [4, 27], standard: [6, 24], challenge: [10, 48] }[level];
      if (total < range[0] || total > range[1]) continue;
      var unitName = "花だん";
      var place = function (i) { return shape === "ring" ? (i + 1) + "番" : (i === 0 ? "左はし" : i === n - 1 ? "右はし" : "左から" + (i + 1) + "番目"); };
      var first = place(splitPos), head = place(0);
      var q = shape === "ring"
        ? "円い池のまわりに、1番から" + n + "番まで" + n + "つの花だんが輪になってならんでいます。それぞれの花だんに、" + PZ.join(cols) + "のどれか1色の花を植えます。となりどうしの花だんは、ちがう色にします(" + n + "番と1番もとなりです)。"
        : "横一列にならんだ" + n + "つの花だんに、" + PZ.join(cols) + "のどれか1色の花を植えます。となりどうしの花だんは、ちがう色にします。";
      if (extra === "firstNot") q += "また、" + head + "の花だんには" + banned + "を植えません。";
      if (extra === "fixed") q += "また、" + place(fixPos) + "の花だんは" + fixCol + "に決まっています。";
      if (extra === "endsDiffer") q += "また、左はしと右はしの花だんも、ちがう色にします。";
      q += "使わない色があってもかまいません。植え方は、全部で何通りありますか。";
      var parts = cols.map(function (c3, i) { return { c: c3, m: byFirst[i] }; }).filter(function (x) { return x.m > 0; });
      var exp = [first + "の" + unitName + "の色で場合を分け、ほかの" + unitName + "を順に決めて書き出す。"];
      parts.forEach(function (x) { exp.push(first + "が" + x.c + "のとき:" + x.m + "通り。"); });
      exp.push(parts.map(function (x) { return x.m; }).join("+") + "=" + total + "。答えは" + total + "通り。");
      return {
        skills: ["順番に決めて数える", "場合分けしてもれなく数える"],
        question: q, conditions: [],
        figure: shape === "ring" ? { kind: "ring-boxes", params: { n: n, center: "池" } } : { kind: "row-boxes", params: { labels: a.map(function (_, i) { return i === 0 ? "左はし" : i === n - 1 ? "右はし" : ""; }) } },
        answer: { format: "number", unit: "通り", correct: [String(total)] },
        hints: [
          (splitPos ? "色が決まっている花だんのとなりから順に" : first + "の花だんから順に") + "、色を決めていきましょう。木の枝のような図(じゅ形図)をかくと、もれなく数えられます。",
          first + "に植えられる色は" + parts.length + "通りです。まず" + first + "を" + parts[0].c + "に決めて、残りの植え方を全部書き出しましょう。",
          first + "が" + parts[0].c + "のときは" + parts[0].m + "通りです。ほかの色のときも同じように数えて、合計しましょう。"
        ],
        explanation: exp,
        check: { kind: "color", shape: shape, n: n, k: k, extra: extra, banned: cols.indexOf(banned), fixPos: fixPos, fixCol: cols.indexOf(fixCol) }
      };
    }
  }

  // ---------- 合計をちょうどにする ----------
  var SUM_THEMES = [
    { unit: "g", cnt: "こ", q: function (list, T) { return list + "のおもりが、それぞれたくさんあります。おもりを組み合わせて、合計をちょうど" + T + "gにします。"; }, ask: "おもりのこ数の組み合わせは、全部で何通りありますか。", cap: function (c) { return "同じ重さのおもりは、" + c + "こまでしか使えません。"; } },
    { unit: "L", cnt: "回", q: function (list, T) { return list + "のバケツがあります。バケツで何回か水をくんで、水そうにちょうど" + T + "Lの水を入れます。"; }, ask: "それぞれのバケツを使う回数の組み合わせは、全部で何通りありますか。", cap: function (c) { return "同じバケツは、" + c + "回までしか使えません。"; } },
    { unit: "cm", cnt: "本", q: function (list, T) { return list + "のテープが、それぞれたくさんあります。テープをつなげて、長さをちょうど" + T + "cmにします(つなぎ目の重なりは考えません)。"; }, ask: "テープの本数の組み合わせは、全部で何通りありますか。", cap: function (c) { return "同じ長さのテープは、" + c + "本までしか使えません。"; } }
  ];
  function genSum(level, rng) {
    var theme = rng.pick(SUM_THEMES);
    for (;;) {
      var kinds = level === "basic" ? 2 : 3;
      var ds = rng.shuffle([2, 3, 4, 5, 6, 7, 8, 9]).slice(0, kinds).sort(function (a, b) { return b - a; });
      var T = { basic: rng.range(18, 40), standard: rng.range(22, 40), challenge: rng.range(30, 50) }[level];
      var cap = level === "challenge" && rng.chance(0.5) ? rng.range(3, 5) : 0;
      var list = [];
      (function rec(i, cur, sum) {
        if (i === kinds) { if (sum === T) list.push(cur.slice()); return; }
        for (var c = 0; sum + c * ds[i] <= T && (!cap || c <= cap); c++) { cur.push(c); rec(i + 1, cur, sum + c * ds[i]); cur.pop(); }
      })(0, [], 0);
      var range = { basic: [2, 4], standard: [5, 8], challenge: [8, 13] }[level];
      if (list.length < range[0] || list.length > range[1]) continue;
      var names = ds.map(function (d) { return d + theme.unit; });
      var groups = {}, keys = [];
      list.forEach(function (t) { if (!groups[t[0]]) { groups[t[0]] = []; keys.push(t[0]); } groups[t[0]].push(t); });
      var exp = ["いちばん大きい" + names[0] + "を使う数で場合を分ける。(" + names.join("、") + ")の順に数を書く。"];
      keys.forEach(function (k) {
        exp.push(names[0] + "が" + k + theme.cnt + "のとき:残りは" + (T - k * ds[0]) + theme.unit + "。" + groups[k].map(function (t) { return "(" + t.join(",") + ")"; }).join("、") + "の" + groups[k].length + "通り。");
      });
      exp.push(keys.map(function (k) { return groups[k].length; }).join("+") + "=" + list.length + "。答えは" + list.length + "通り。");
      var k0 = keys[0];
      return {
        skills: ["大きいものから順に決めて数える"],
        question: theme.q(PZ.join(names.slice().reverse()), T) + (cap ? theme.cap(cap) : "") + "使わない種類があってもかまいません。" + theme.ask,
        conditions: [],
        figure: { kind: "count-table", params: { cols: names, blankRows: Math.min(8, list.length + 2) } },
        answer: { format: "number", unit: "通り", correct: [String(list.length)] },
        hints: [
          "いちばん大きい" + names[0] + "を使う数で、場合を分けましょう。表に書いていくと、もれや重なりをふせげます。",
          names[0] + "は、0から" + Math.min(Math.floor(T / ds[0]), cap || 99) + theme.cnt + "まで使えます。まず" + k0 + theme.cnt + "のときを考えましょう。残りは" + (T - k0 * ds[0]) + theme.unit + "です。",
          names[0] + "が" + k0 + theme.cnt + "のときは、" + groups[k0].length + "通りあります。ほかの場合も同じように調べましょう。"
        ],
        explanation: exp,
        check: { kind: "sum", ds: ds, T: T, cap: cap }
      };
    }
  }

  // ---------- カードで作る数 ----------
  function genCards(level, rng) {
    for (;;) {
      var nCards = { basic: rng.pick([3, 4]), standard: 4, challenge: 5 }[level], len = level === "basic" ? 2 : 3;
      var digits = rng.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, nCards).sort(function (a, b) { return a - b; });
      var hasZero = digits[0] === 0;
      if (level !== "basic" && !hasZero && rng.chance(0.6)) continue;
      var kind = rng.pick(level === "basic" ? ["all", "gt"] : ["end05", "even", "gt", "lt"]), thr = 0, condText, test, keyPos;
      var placeName = len === 3 ? ["百の位", "十の位", "一の位"] : ["十の位", "一の位"];
      if (kind === "all") { condText = ""; test = function () { return true; }; keyPos = 0; }
      else if (kind === "end05") { condText = "一の位が0か5になる数(5でわり切れる数)"; test = function (d) { return d[len - 1] === 0 || d[len - 1] === 5; }; keyPos = len - 1; }
      else if (kind === "even") { condText = "一の位が0、2、4、6、8のどれかになる数(2でわり切れる数)"; test = function (d) { return d[len - 1] % 2 === 0; }; keyPos = len - 1; }
      else {
        var mid = digits[rng.range(1, nCards - 1)];
        thr = len === 3 ? mid * 100 + rng.pick([0, 0, 50]) : mid * 10;
        if (kind === "gt") { condText = thr + "より大きい数"; test = function (d, v) { return v > thr; }; }
        else { condText = thr + "より小さい数"; test = function (d, v) { return v < thr; }; }
        keyPos = 0;
      }
      var all = [];
      (function rec(cur, used) {
        if (cur.length === len) { var v = Number(cur.join("")); if (cur[0] !== 0 && test(cur, v)) all.push(cur.slice()); return; }
        for (var i = 0; i < nCards; i++) { if (used[i]) continue; used[i] = true; cur.push(digits[i]); rec(cur, used); cur.pop(); used[i] = false; }
      })([], {});
      var range = { basic: [4, 9], standard: [6, 14], challenge: [12, 30] }[level];
      if (all.length < range[0] || all.length > range[1]) continue;
      var groups = {}, keys = [];
      all.forEach(function (d) { var k = d[keyPos]; if (!groups[k]) { groups[k] = []; keys.push(k); } groups[k].push(d.join("")); });
      keys.sort(function (a, b) { return a - b; });
      if (keys.length < 2) continue;
      var exp = [placeName[keyPos] + "の数字で場合を分けて数える。" + (hasZero ? "いちばん上の位に0は置けないことに気をつける。" : "")];
      keys.forEach(function (k) {
        var gset = groups[k];
        exp.push(placeName[keyPos] + "が" + k + "のとき:" + (gset.length <= 6 ? gset.join("、") + "の" : gset.slice(0, 3).join("、") + "…など") + gset.length + "通り。");
      });
      exp.push(keys.map(function (k) { return groups[k].length; }).join("+") + "=" + all.length + "。答えは" + all.length + "通り。");
      return {
        skills: ["場合分けしてもれなく数える"],
        question: PZ.join(digits) + "の" + nCards + "まいのカードから" + len + "まいを選んでならべ、" + len + "けたの数を作ります。" + (condText ? condText + "は、全部で何通りできますか。" : "全部で何通りの数ができますか。") + (hasZero ? "いちばん上の位に0は置けません。" : ""),
        conditions: [],
        figure: { kind: "cards", params: { cards: digits.map(String) } },
        answer: { format: "number", unit: "通り", correct: [String(all.length)] },
        hints: [
          placeName[keyPos] + "の数字で場合を分けて数えましょう。" + (hasZero ? "0のカードの置き場所に気をつけます。" : "小さい順に書き出すと、もれがなくなります。"),
          placeName[keyPos] + "に置ける数字は、" + PZ.join(keys) + "の" + keys.length + "通りです。まず" + keys[0] + "のときを全部書き出しましょう。",
          placeName[keyPos] + "が" + keys[0] + "のときは" + groups[keys[0]].length + "通りです。ほかの数字のときも同じように数えて、合計しましょう。"
        ],
        explanation: exp,
        check: { kind: "cards", digits: digits, len: len, cond: kind, thr: thr }
      };
    }
  }

  PZ.register({
    id: "count", name: "場合の数", trendId: "T04", subs: ["color", "sum", "cards"],
    subNames: { color: "色の植え方", sum: "ちょうどにする組み合わせ", cards: "カードで作る数" },
    generate: function (level, rng, sub) {
      return sub === "color" ? genColor(level, rng) : sub === "sum" ? genSum(level, rng) : genCards(level, rng);
    }
  });
})(typeof window !== "undefined" ? window : globalThis);
