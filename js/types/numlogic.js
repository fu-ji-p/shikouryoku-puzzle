// T02 数の推理: 数の手がかりから当てる、ちがいに注目する、てんびん
(function (g) {
  "use strict";
  var PZ = g.PZ;
  var KIDS = ["あおい", "はると", "みお", "けんた", "ゆい", "そうた", "りん", "だいち"];

  // ---- 「候補の中から、ちがう値を1つずつ入れる」問題の共通部分 ----
  // 条件 = { vars: 使う変数の番号, test: 値の配列を受けて合うかどうか, text: 問題文, kind: 種類 }
  function assigns(n, domain, clues, limit) {
    var out = [], cur = new Array(n), used = {};
    clues.forEach(function (c) { c.last = Math.max.apply(null, c.vars); });
    (function rec(i) {
      if (out.length >= limit) return;
      if (i === n) { out.push(cur.slice()); return; }
      for (var d = 0; d < domain.length; d++) {
        var v = domain[d]; if (used[v]) continue;
        cur[i] = v; used[v] = true;
        var ok = true;
        for (var c = 0; c < clues.length && ok; c++) if (clues[c].last === i && !clues[c].test(cur)) ok = false;
        if (ok) rec(i + 1);
        used[v] = false;
      }
    })(0);
    return out;
  }
  function choose(rng, n, domain, pool, range, limits) {
    var chosen = [], cnt = {}, count = assigns(n, domain, [], 99999).length, cand = rng.shuffle(pool), i;
    for (i = 0; i < cand.length && count > 1; i++) {
      var c = cand[i];
      if ((cnt[c.kind] || 0) >= (limits[c.kind] === undefined ? 9 : limits[c.kind])) continue;
      var k = assigns(n, domain, chosen.concat([c]), 99999).length;
      if (k < count) { chosen.push(c); cnt[c.kind] = (cnt[c.kind] || 0) + 1; count = k; }
    }
    if (count !== 1) return null;
    for (i = chosen.length - 1; i >= 0; i--) { // なくても答えが決まる条件はのぞく
      var rest = chosen.slice(0, i).concat(chosen.slice(i + 1));
      if (assigns(n, domain, rest, 2).length === 1) chosen = rest;
    }
    return chosen.length >= range[0] && chosen.length <= range[1] ? chosen : null;
  }
  function tuples(cl, domain) { // その条件だけに合う値の組
    var out = [], cur = [], vs = cl.vars, used = {};
    (function rec(i) {
      if (i === vs.length) { if (cl.test(cur)) out.push(vs.map(function (v) { return cur[v]; })); return; }
      for (var d = 0; d < domain.length; d++) {
        if (used[domain[d]]) continue;
        cur[vs[i]] = domain[d]; used[domain[d]] = true; rec(i + 1); used[domain[d]] = false;
      }
    })(0);
    return out;
  }
  function fixClue(vars, vals) { return { vars: vars, kind: "fix", test: function (a) { for (var i = 0; i < vars.length; i++) if (a[vars[i]] !== vals[i]) return false; return true; } }; }
  // 候補がいちばん少ない条件から始めて、1組ずつたしかめる解説を作る
  function explain(n, names, domain, clues, sol, unit) {
    var best = null;
    clues.forEach(function (cl, idx) { var list = tuples(cl, domain); if (!best || list.length < best.list.length) best = { cl: cl, idx: idx, list: list }; });
    if (best.list.length > 8) return null;
    var head = "(" + best.cl.vars.map(function (v) { return names[v]; }).join("、") + ")", show = function (t) { return "(" + t.join("、") + ")"; };
    var lines = [(best.idx + 1) + "つ目の条件に合う組をまず全部書き出す。" + head + "=" + best.list.map(show).join("、") + "の" + best.list.length + "通り。"], wrong = null;
    best.list.forEach(function (t) {
      var fix = fixClue(best.cl.vars, t);
      if (assigns(n, domain, clues.concat([fix]), 1).length) { lines.push(head + "=" + show(t) + "のとき:残りも決まり、すべての条件に合う。"); return; }
      var why = "ほかの条件を全部みたす入れ方がない";
      for (var j = 0; j < clues.length; j++) if (j !== best.idx && !assigns(n, domain, [clues[j], fix], 1).length) { why = (j + 1) + "つ目の条件に合わない"; break; }
      lines.push(head + "=" + show(t) + "のとき:" + why + "。");
      if (!wrong) wrong = head + "=" + show(t) + "だとすると、" + why + "ことが分かります。";
    });
    lines.push("答えは、" + names.map(function (nm, i) { return nm + "=" + sol[i] + unit; }).join("、") + "。");
    return {
      lines: lines,
      hints: [
        (best.idx + 1) + "つ目の条件に注目しましょう。この条件に合う組は少ないので、全部書き出せます。",
        (best.idx + 1) + "つ目の条件に合う組は、" + head + "=" + best.list.map(show).join("、") + "の" + best.list.length + "通りです。1組ずつ、ほかの条件に合うか調べましょう。",
        wrong ? wrong + "残りの組も調べましょう。" : names[best.cl.vars[0]] + "は" + sol[best.cl.vars[0]] + unit + "です。ここから残りを決めましょう。"
      ]
    };
  }

  // ---------- 数の手がかりから当てる ----------
  function genGuess(level, rng) {
    var n = level === "challenge" ? 4 : 3, max = level === "basic" ? 6 : 9, range = { basic: [2, 3], standard: [3, 3], challenge: [4, 5] }[level];
    var theme = rng.pick([
      { act: "ふくろからビー玉を取りました。取った数", unit: "こ", ask: "それぞれ、何こ取りましたか。" },
      { act: "輪投げをしました。入った輪の数", unit: "こ", ask: "それぞれ、何こ入りましたか。" },
      { act: "おはじきを持っています。持っている数", unit: "こ", ask: "それぞれ、何こ持っていますか。" }
    ]);
    for (;;) {
      var names = rng.shuffle(KIDS).slice(0, n), domain = [], i, j;
      for (i = 1; i <= max; i++) domain.push(i);
      var sol = rng.shuffle(domain).slice(0, n), pool = [];
      for (i = 0; i < n; i++) for (j = 0; j < n; j++) {
        if (i === j) continue;
        (function (i, j) {
          if (i < j) {
            var P = sol[i] * sol[j], S = sol[i] + sol[j];
            pool.push({ kind: "prod", vars: [i, j], test: function (a) { return a[i] * a[j] === P; }, text: names[i] + "と" + names[j] + "の数をかけると、" + P + "になる。" });
            pool.push({ kind: "sum", vars: [i, j], test: function (a) { return a[i] + a[j] === S; }, text: names[i] + "と" + names[j] + "の数をたすと、" + S + "になる。" });
          }
          var d = sol[i] - sol[j];
          if (d > 0) pool.push({ kind: "more", vars: [i, j], test: function (a) { return a[i] - a[j] === d; }, text: names[i] + "の数は、" + names[j] + "の数より" + d + "大きい。" });
          var k = sol[i] / sol[j];
          if (k === 2 || k === 3 || k === 4) pool.push({ kind: "times", vars: [i, j], test: function (a) { return a[i] === k * a[j]; }, text: names[i] + "の数は、" + names[j] + "の数の" + k + "倍である。" });
        })(i, j);
      }
      var T = PZ.sum(sol), all = []; for (i = 0; i < n; i++) all.push(i);
      pool.push({ kind: "total", vars: all, test: function (a) { return PZ.sum(a) === T; }, text: n + "人の数を全部たすと、" + T + "になる。" });
      var clues = choose(rng, n, domain, pool, range, { prod: 2, sum: 2, more: level === "challenge" ? 2 : 1, times: 1, total: 1 });
      if (!clues) continue;
      if (level !== "basic" && !clues.some(function (c) { return c.kind === "prod" || c.kind === "sum"; })) continue;
      var ex = explain(n, names, domain, clues, sol, "");
      if (!ex || (level !== "basic" && ex.lines.length < 4)) continue;
      return {
        skills: ["ありうる組を書き出す", "条件でしぼる"],
        question: names.join("、") + "の" + n + "人が、" + theme.act + "は1から" + max + "までのどれかで、" + n + "人ともちがいます。次の" + clues.length + "つのことが分かっています。" + theme.ask,
        conditions: clues.map(function (c) { return c.text; }),
        figure: { kind: "count-table", params: { cols: names, blankRows: 3 } },
        answer: { format: "multi", fields: names.map(function (nm) { return { label: nm, unit: theme.unit }; }), correct: sol.map(String) },
        hints: ex.hints, explanation: ex.lines
      };
    }
  }

  // ---------- ちがいに注目する ----------
  var GOODS = [
    { items: [["ノート", "さつ"], ["えん筆", "本"], ["消しゴム", "こ"]], unit: "円", lo: 4, hi: 18, more: "高い", ask: "1つ分のねだんは、それぞれ何円ですか。", scene: "文ぼう具店で買い物をしました。" },
    { items: [["りんご", "こ"], ["みかん", "こ"], ["かき", "こ"]], unit: "g", lo: 8, hi: 30, more: "重い", ask: "1こ分の重さは、それぞれ何gですか。", scene: "くだものの重さをはかりました。同じ種類のくだものは、どれも同じ重さです。" },
    { items: [["大きい箱", "箱"], ["小さい箱", "箱"], ["ふくろ", "ふくろ"]], unit: "こ", lo: 3, hi: 15, more: "多い", ask: "1つ分に入っているあめは、それぞれ何こですか。", scene: "あめを箱とふくろに分けて入れました。同じ入れ物には、同じ数ずつ入っています。", step: 1 }
  ];
  function genDiff(level, rng) {
    for (;;) {
      var th = rng.pick(GOODS), step = th.step || 10, order = rng.shuffle([0, 1, 2]);
      var it = order.map(function (i) { return th.items[i]; }), u = th.unit, vals = [], i;
      while (vals.length < 3) { var v = rng.range(th.lo, th.hi) * step; if (vals.indexOf(v) < 0) vals.push(v); }
      var X = vals[0], Y = vals[1], Z = vals[2];
      var one = function (k) { return it[k][0] + "1" + it[k][1]; }, cnt = function (k, c) { return it[k][0] + c + it[k][1]; };
      var line = function (parts, total) { return parts.map(function (p) { return cnt(p[0], p[1]); }).join("と") + "で、" + total + u + "。"; };
      var conds, names, sol, hints, exp;
      if (level === "basic") {
        var a = rng.range(1, 3), b = rng.range(1, 2), d = rng.range(2, 3), T1 = a * X + b * Y, T2 = a * X + (b + d) * Y;
        conds = [line([[0, a], [1, b]], T1), line([[0, a], [1, b + d]], T2)]; names = [it[0], it[1]]; sol = [X, Y];
        hints = ["2つをくらべましょう。" + it[0][0] + "の数は同じです。ちがうのは何ですか。", it[1][0] + "が" + d + it[1][1] + "ふえると、" + (T2 - T1) + u + "ふえています。", it[1][0] + "1" + it[1][1] + "は、" + (T2 - T1) + "÷" + d + "=" + Y + u + "です。これを使って" + it[0][0] + "を出しましょう。"];
        exp = ["2つをくらべると、" + it[0][0] + "の数は同じで、" + it[1][0] + "だけ" + d + it[1][1] + "多い。", "ふえた分は " + T2 + "−" + T1 + "=" + (T2 - T1) + u + "。だから" + one(1) + "は " + (T2 - T1) + "÷" + d + "=" + Y + u + "。", "1つ目から、" + cnt(0, a) + "は " + T1 + "−" + (b * Y) + "=" + (a * X) + u + "。" + one(0) + "は " + (a * X) + "÷" + a + "=" + X + u + "。", "答えは、" + it[0][0] + "=" + X + u + "、" + it[1][0] + "=" + Y + u + "。"];
      } else if (level === "standard" && rng.chance(0.5)) {
        if (Y <= X) continue;
        var c = Y - X, a2 = rng.range(2, 4), b2 = rng.range(2, 3), T = a2 * X + b2 * Y;
        conds = [one(1) + "は、" + one(0) + "より" + c + u + th.more + "。", line([[0, a2], [1, b2]], T)]; names = [it[0], it[1]]; sol = [X, Y];
        hints = [it[1][0] + "を全部" + it[0][0] + "に取りかえたら、どうなるかを考えましょう。", it[1][0] + cnt(1, b2).slice(it[1][0].length) + "を" + it[0][0] + "に取りかえると、" + c + "×" + b2 + "=" + (c * b2) + u + "へります。", "すると" + cnt(0, a2 + b2) + "で " + T + "−" + (c * b2) + "=" + (T - c * b2) + u + "です。"];
        exp = [it[1][0] + "を全部" + it[0][0] + "に取りかえて考える。1" + it[1][1] + "につき" + c + u + "へるので、" + b2 + it[1][1] + "で " + c + "×" + b2 + "=" + (c * b2) + u + "へる。", "すると" + cnt(0, a2 + b2) + "で " + T + "−" + (c * b2) + "=" + (T - c * b2) + u + "。" + one(0) + "は " + (T - c * b2) + "÷" + (a2 + b2) + "=" + X + u + "。", one(1) + "は " + X + "+" + c + "=" + Y + u + "。", "答えは、" + it[0][0] + "=" + X + u + "、" + it[1][0] + "=" + Y + u + "。"];
      } else if (level === "standard") {
        conds = [line([[0, 1], [1, 1]], X + Y), line([[1, 1], [2, 1]], Y + Z), line([[0, 1], [1, 1], [2, 1]], X + Y + Z)]; names = it; sol = [X, Y, Z];
        hints = ["3つ目(3種類を1つずつ)と、1つ目をくらべましょう。ちがうのは何ですか。", "3つ目から1つ目を引くと、" + one(2) + "だけが残ります。" + (X + Y + Z) + "−" + (X + Y) + "を計算しましょう。", one(2) + "は" + Z + u + "です。同じように、3つ目から2つ目を引くと" + one(0) + "が分かります。"];
        exp = ["3つ目と1つ目をくらべると、ちがいは" + one(2) + "だけ。" + (X + Y + Z) + "−" + (X + Y) + "=" + Z + u + "。", "3つ目と2つ目をくらべると、ちがいは" + one(0) + "だけ。" + (X + Y + Z) + "−" + (Y + Z) + "=" + X + u + "。", one(1) + "は、1つ目から " + (X + Y) + "−" + X + "=" + Y + u + "。", "答えは、" + it[0][0] + "=" + X + u + "、" + it[1][0] + "=" + Y + u + "、" + it[2][0] + "=" + Z + u + "。"];
      } else {
        var all = 2 * (X + Y + Z);
        conds = [line([[0, 1], [1, 1]], X + Y), line([[1, 1], [2, 1]], Y + Z), line([[2, 1], [0, 1]], Z + X)]; names = it; sol = [X, Y, Z];
        hints = ["3つを全部たすと、どの種類も2つずつになります。", "全部たすと " + (X + Y) + "+" + (Y + Z) + "+" + (Z + X) + "=" + all + u + "。これは3種類を2つずつ合わせた分です。", "3種類を1つずつ合わせると " + all + "÷2=" + (all / 2) + u + "です。ここから1つ目を引くと、" + one(2) + "が分かります。"];
        exp = ["3つを全部たすと " + (X + Y) + "+" + (Y + Z) + "+" + (Z + X) + "=" + all + u + "。これは3種類を2つずつ合わせた分。", "3種類を1つずつ合わせると " + all + "÷2=" + (all / 2) + u + "。", one(2) + "は " + (all / 2) + "−" + (X + Y) + "=" + Z + u + "。" + one(0) + "は " + (all / 2) + "−" + (Y + Z) + "=" + X + u + "。" + one(1) + "は " + (all / 2) + "−" + (Z + X) + "=" + Y + u + "。", "答えは、" + it[0][0] + "=" + X + u + "、" + it[1][0] + "=" + Y + u + "、" + it[2][0] + "=" + Z + u + "。"];
      }
      return {
        skills: ["ちがいに注目する"], plainConditions: true,
        question: th.scene + "次のことが分かっています。" + names.map(function (nm) { return nm[0]; }).join("、") + "の" + th.ask,
        conditions: conds, figure: null,
        answer: { format: "multi", fields: names.map(function (nm) { return { label: nm[0], unit: u }; }), correct: sol.map(String) },
        hints: hints, explanation: exp
      };
    }
  }

  // ---------- てんびん ----------
  function genScale(level, rng) {
    var n = level === "challenge" ? 4 : 3, nd = level === "basic" ? 3 : n + 1, range = { basic: [2, 2], standard: [2, 3], challenge: [3, 4] }[level];
    var names = PZ.KANA.slice(0, n);
    for (;;) {
      var domain = [], i, j, k;
      while (domain.length < nd) { var v = rng.range(1, 9) * 10; if (domain.indexOf(v) < 0) domain.push(v); }
      domain.sort(function (a, b) { return a - b; });
      var sol = rng.shuffle(domain).slice(0, n), pool = [];
      for (i = 0; i < n; i++) for (j = 0; j < n; j++) {
        if (i === j) continue;
        (function (i, j) {
          if (sol[i] > sol[j]) pool.push({ kind: "gt", vars: [i, j], test: function (a) { return a[i] > a[j]; }, text: names[i] + "は、" + names[j] + "より重い。", pic: { left: [names[i]], right: [names[j]], state: ">" } });
          if (sol[i] === 2 * sol[j]) pool.push({ kind: "eq2", vars: [i, j], test: function (a) { return a[i] === 2 * a[j]; }, text: names[i] + "1こは、" + names[j] + "2ことつり合う。", pic: { left: [names[i]], right: [names[j], names[j]], state: "=" } });
        })(i, j);
        for (k = 0; k < n; k++) {
          if (k === i || k === j || i > j) continue;
          (function (i, j, k) {
            if (sol[i] + sol[j] === sol[k]) pool.push({ kind: "bal", vars: [i, j, k], test: function (a) { return a[i] + a[j] === a[k]; }, text: names[i] + "と" + names[j] + "をいっしょにのせると、" + names[k] + "1ことつり合う。", pic: { left: [names[i], names[j]], right: [names[k]], state: "=" } });
            if (sol[i] + sol[j] < sol[k]) pool.push({ kind: "lt", vars: [i, j, k], test: function (a) { return a[i] + a[j] < a[k]; }, text: names[i] + "と" + names[j] + "をいっしょにのせても、" + names[k] + "1このほうが重い。", pic: { left: [names[i], names[j]], right: [names[k]], state: "<" } });
          })(i, j, k);
        }
      }
      if (n === 4) [[0, 1, 2, 3], [0, 2, 1, 3], [0, 3, 1, 2]].forEach(function (q) {
        if (sol[q[0]] + sol[q[1]] === sol[q[2]] + sol[q[3]]) pool.push({ kind: "bal2", vars: q, test: function (a) { return a[q[0]] + a[q[1]] === a[q[2]] + a[q[3]]; }, text: names[q[0]] + "と" + names[q[1]] + "をいっしょにのせると、" + names[q[2]] + "と" + names[q[3]] + "をいっしょにのせたものとつり合う。", pic: { left: [names[q[0]], names[q[1]]], right: [names[q[2]], names[q[3]]], state: "=" } });
      });
      var clues = choose(rng, n, domain, pool, range, { gt: level === "basic" ? 2 : 1, eq2: 1, bal: 2, lt: 1, bal2: 1 });
      if (!clues) continue;
      if (level !== "basic" && !clues.some(function (c) { return c.kind !== "gt"; })) continue;
      var ex = explain(n, names, domain, clues, sol, "g");
      if (!ex || (level !== "basic" && ex.lines.length < 4)) continue;
      return {
        skills: ["大小をくらべる", "候補を試す"],
        question: names.join("、") + "の" + n + "このおもりがあります。重さは" + domain.map(function (d) { return d + "g"; }).join("、") + "のどれかで、" + n + "こともちがいます。てんびんにのせると、図のようになりました。それぞれ何gですか。",
        conditions: clues.map(function (c) { return c.text; }),
        figure: { kind: "scales", params: { list: clues.map(function (c) { return c.pic; }) } },
        answer: { format: "multi", fields: names.map(function (nm) { return { label: nm, options: domain.map(function (d) { return d + "g"; }) }; }), correct: sol.map(function (s) { return s + "g"; }) },
        hints: ex.hints, explanation: ex.lines
      };
    }
  }

  PZ.register({
    id: "numlogic", name: "数の推理", trendId: "T02", trial: true, // お試し中: 「今日の5問」には出さない。保護者の確認が済んだらこの印を外す
    subs: ["guess", "diff", "scale"],
    subNames: { guess: "数の手がかり", diff: "ちがいに注目", scale: "てんびん" },
    generate: function (level, rng, sub) { return sub === "guess" ? genGuess(level, rng) : sub === "diff" ? genDiff(level, rng) : genScale(level, rng); }
  });
})(typeof window !== "undefined" ? window : globalThis);
