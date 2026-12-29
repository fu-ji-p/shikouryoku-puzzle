// T03 数の当てはめ: 合計の表、三角形の丸、買い物のこ数
(function (g) {
  "use strict";
  var PZ = g.PZ;

  // ---------- 合計の表 ----------
  var GRID_THEMES = [
    { intro: function (n, v) { return (n * n) + "こに仕切ったたなに、あめのふくろを1つずつ置きます。ふくろは、" + v.map(function (x) { return x + "こ入り"; }).join("、") + "の3種類です。"; }, ask: "それぞれの場所に、何こ入りのふくろがありますか。" },
    { intro: function (n, v) { return (n * n) + "このマスに、おはじきの小ぶくろを1つずつ置きます。小ぶくろは、" + v.map(function (x) { return x + "こ入り"; }).join("、") + "の3種類です。"; }, ask: "それぞれのマスに、何こ入りの小ぶくろがありますか。" },
    { intro: function (n, v) { return (n * n) + "このマスに、荷物を1つずつ置きます。荷物の重さは、" + v.map(function (x) { return x + "kg"; }).join("、") + "の3種類です。"; }, ask: "それぞれのマスに、何kgの荷物がありますか。" }
  ];
  var VALUE_SETS = [[1, 4, 6], [2, 3, 7], [1, 5, 8], [2, 5, 6], [3, 4, 8], [1, 3, 7], [2, 4, 9], [1, 2, 5]];

  function countGrid(n, vals, rs, cs, given, limit) {
    var cell = new Array(n * n), cnt = 0, first = null, rsum = new Array(n).fill(0), csum = new Array(n).fill(0);
    var mn = vals[0], mx = vals[vals.length - 1], fixed = {};
    given.forEach(function (q) { fixed[q[0] * n + q[1]] = q[2]; });
    (function rec(i) {
      if (cnt >= limit) return;
      if (i === n * n) { cnt++; if (!first) first = cell.slice(); return; }
      var r = Math.floor(i / n), c = i % n, opts = fixed[i] != null ? [fixed[i]] : vals;
      for (var t = 0; t < opts.length; t++) {
        var v = opts[t], nr = rsum[r] + v, nc = csum[c] + v, leftR = n - 1 - c, leftC = n - 1 - r;
        if (nr + leftR * mn > rs[r] || nr + leftR * mx < rs[r]) continue;
        if (nc + leftC * mn > cs[c] || nc + leftC * mx < cs[c]) continue;
        cell[i] = v; rsum[r] = nr; csum[c] = nc;
        rec(i + 1);
        rsum[r] -= v; csum[c] -= v;
      }
    })(0);
    return { count: cnt, first: first };
  }
  function combos(vals, k, total) {
    var out = [];
    (function rec(start, cur, sum) {
      if (cur.length === k) { if (sum === total) out.push(cur.slice()); return; }
      for (var i = start; i < vals.length; i++) { cur.push(vals[i]); rec(i, cur, sum + vals[i]); cur.pop(); }
    })(0, [], 0);
    return out;
  }
  function genGrid(level, rng) {
    var n = level === "challenge" ? 4 : 3;
    var gRange = { basic: [2, 3], standard: [0, 1], challenge: [2, 4] }[level];
    var theme = rng.pick(GRID_THEMES);
    for (;;) {
      var vals = rng.pick(VALUE_SETS), cells = [], i, r, c;
      for (i = 0; i < n * n; i++) cells.push(rng.pick(vals));
      var cnt = {}; cells.forEach(function (v) { cnt[v] = (cnt[v] || 0) + 1; });
      if (vals.some(function (v) { return !cnt[v] || cnt[v] > n * n / 2; })) continue;
      var rs = [], cs = [];
      for (r = 0; r < n; r++) { rs.push(0); cs.push(0); }
      for (i = 0; i < n * n; i++) { rs[Math.floor(i / n)] += cells[i]; cs[i % n] += cells[i]; }
      // 3つとも同じ数になる列があると、やさしくなりすぎるのでさける
      var flat = false;
      for (r = 0; r < n; r++) {
        var rowSet = {}, colSet = {};
        for (c = 0; c < n; c++) { rowSet[cells[r * n + c]] = 1; colSet[cells[c * n + r]] = 1; }
        if (Object.keys(rowSet).length < 2 || Object.keys(colSet).length < 2) flat = true;
      }
      if (flat && level !== "basic") continue;
      var order = rng.shuffle(cells.map(function (_, k) { return k; })), given = [], ng = rng.range(gRange[0], gRange[1]);
      for (i = 0; i < ng; i++) given.push([Math.floor(order[i] / n), order[i] % n, cells[order[i]]]);
      if (countGrid(n, vals, rs, cs, given, 2).count !== 1) continue;
      // 基礎と挑戦では、教える数がなくても決まる問題をさける(教える数にいみを持たせる)
      var grid = []; for (r = 0; r < n; r++) grid.push(cells.slice(r * n, r * n + n));
      var rowName = n === 3 ? ["上の段", "中の段", "下の段"] : ["1段目", "2段目", "3段目", "4段目"];
      var fmt = function (cb) { return cb.map(function (x) { return "(" + x.join("と") + ")"; }).join("か"); };
      var lineInfo = [];
      rs.forEach(function (s, k) { lineInfo.push({ name: "横の" + rowName[k] + "(合計" + s + ")", cb: combos(vals, n, s) }); });
      cs.forEach(function (s, k) { lineInfo.push({ name: "たての左から" + (k + 1) + "列目(合計" + s + ")", cb: combos(vals, n, s) }); });
      var single = lineInfo.filter(function (x) { return x.cb.length === 1; });
      var focus = single.length ? single[0] : lineInfo.slice().sort(function (a, b) { return a.cb.length - b.cb.length; })[0];
      var open = order[ng], or = Math.floor(open / n), oc = open % n;
      var exp = ["それぞれの列について、" + PZ.join(vals) + "から" + n + "つ選んで(同じ数を何回使ってもよい)その合計になる組を書き出す。"];
      exp.push(lineInfo.map(function (x) { return x.name + "は" + fmt(x.cb); }).join("。") + "。");
      exp.push("組が1通りの列では、どの数が何こ入るかが決まる。たてと横の両方に合う場所をさがして、決まる所から埋めていく。");
      exp.push("答えは、" + grid.map(function (row, k) { return rowName[k] + "が" + row.join("・"); }).join("、") + "。");
      return {
        skills: ["必ず決まる所から埋める"],
        question: theme.intro(n, vals) + "横にならぶ" + n + "つの合計と、たてにならぶ" + n + "つの合計が、図の数になりました。" + (given.length ? "いくつかの場所は、もう分かっています。" : "") + theme.ask,
        conditions: [],
        figure: { kind: "sum-grid", params: { size: n, rowSums: rs, colSums: cs, values: vals, given: given } },
        answer: { format: "grid", size: n, values: vals, given: given, rowSums: rs, colSums: cs, correct: grid },
        hints: [
          PZ.join(vals) + "から" + n + "つ選んでたすと、その合計になる組を考えます(同じ数を何回使ってもかまいません)。組が少ない列をさがしましょう。",
          focus.name + "に入る組は、" + fmt(focus.cb) + (focus.cb.length === 1 ? "しかありません。" : "です。") + "ほかの列も書き出しましょう。",
          rowName[or] + "の左から" + (oc + 1) + "番目は、" + cells[open] + "です。ここから、まわりを決めていきましょう。"
        ],
        explanation: exp,
        check: { kind: "grid" }
      };
    }
  }

  // ---------- 三角形の丸 ----------
  var TRI_CACHE = {};
  function triSolutions(per, nums) {
    var key = per + ":" + nums.join(",");
    if (TRI_CACHE[key]) return TRI_CACHE[key];
    var N = per * 3, out = [], used = new Array(nums.length).fill(false), a = new Array(N);
    var side = function (s) { var t = 0; for (var k = 0; k <= per; k++) t += a[(s * per + k) % N]; return t; };
    (function rec(i) {
      if (i === N) { var S = side(0); if (side(1) === S && side(2) === S) out.push({ a: a.slice(), S: S }); return; }
      for (var k = 0; k < nums.length; k++) {
        if (used[k]) continue;
        used[k] = true; a[i] = nums[k];
        rec(i + 1);
        used[k] = false;
      }
    })(0);
    TRI_CACHE[key] = out; return out;
  }
  function genTriangle(level, rng) {
    var per = level === "challenge" ? 3 : 2, N = per * 3;
    for (;;) {
      var base = per === 2 ? rng.range(1, 4) : 1, nums = [];
      for (var i = 0; i < N; i++) nums.push(base + i);
      var all = triSolutions(per, nums), pick = rng.pick(all), S = pick.S;
      var same = all.filter(function (x) { return x.S === S; });
      var ng = { basic: 3, standard: 2, challenge: rng.pick([3, 4]) }[level];
      var idx = rng.shuffle(pick.a.map(function (_, k) { return k; })).slice(0, ng);
      var match = same.filter(function (x) { return idx.every(function (k) { return x.a[k] === pick.a[k]; }); });
      if (match.length !== 1) continue;
      // 1つの辺が全部分かっている問題や、頂点だけ・辺の中だけにかたよった問題をさける
      var sides = [0, 1, 2].map(function (s) { var t = []; for (var k = 0; k <= per; k++) t.push((s * per + k) % N); return t; });
      if (sides.some(function (sd) { return sd.every(function (k) { return idx.indexOf(k) >= 0; }); })) continue;
      var nodes = [], blanks = [], kana = 0;
      for (i = 0; i < N; i++) { if (idx.indexOf(i) >= 0) nodes.push(pick.a[i]); else { nodes.push(PZ.KANA[kana++]); blanks.push(i); } }
      var rest = nums.filter(function (v) { return idx.every(function (k) { return pick.a[k] !== v; }); });
      var info = sides.map(function (sd) {
        var known = sd.filter(function (k) { return idx.indexOf(k) >= 0; }), unk = sd.filter(function (k) { return idx.indexOf(k) < 0; });
        var need = S - PZ.sum(known.map(function (k) { return pick.a[k]; })), sets = [];
        (function rec(start, cur, sum) {
          if (cur.length === unk.length) { if (sum === need) sets.push(cur.slice()); return; }
          for (var t = start; t < rest.length; t++) { cur.push(rest[t]); rec(t + 1, cur, sum + rest[t]); cur.pop(); }
        })(0, [], 0);
        return { known: known, unk: unk, need: need, sets: sets, name: sd.map(function (k) { return nodes[k]; }).join("・") };
      });
      var withKnown = info.filter(function (x) { return x.known.length && x.unk.length; }).sort(function (a, b) { return a.sets.length - b.sets.length || b.known.length - a.known.length; });
      if (!withKnown.length) continue;
      var f = withKnown[0];
      var setsText = function (x) { return x.sets.map(function (st) { return "(" + st.join("と") + ")"; }).join("、"); };
      var exp = ["まだ使っていない数は、" + PZ.join(rest) + "。"];
      withKnown.forEach(function (x) {
        exp.push("辺(" + x.name + ")は、分からない" + x.unk.length + "つをたすと" + x.need + "。当てはまる組は" + setsText(x) + (x.sets.length === 1 ? "だけ。" : "。"));
      });
      exp.push("2つの辺の両方にある丸には、両方の組に出てくる数が入る。同じ数は1回しか使えないことにも気をつけて決めていく。");
      exp.push("答えは、" + blanks.map(function (k) { return nodes[k] + "=" + pick.a[k]; }).join("、") + "。どの辺も合計は" + S + "。");
      return {
        skills: ["手がかりの多い所から決める"],
        question: "三角形の辺の上に、丸が" + N + "こあります。丸に" + nums[0] + "から" + nums[N - 1] + "までの数を1回ずつ入れて、どの辺も、ならんだ" + (per + 1) + "つの数の合計が" + S + "になるようにします。色のついた丸の数は、もう入っています。" + nodes[blanks[0]] + "〜" + nodes[blanks[blanks.length - 1]] + "に入る数は何ですか。",
        conditions: [],
        figure: { kind: "triangle", params: { nodes: nodes, sum: S } },
        answer: { format: "multi", fields: blanks.map(function (k) { return { label: nodes[k], options: rest.map(String) }; }), correct: blanks.map(function (k) { return String(pick.a[k]); }) },
        hints: [
          "まだ使っていない数は、" + PZ.join(rest) + "です。分かっている数がある辺に注目しましょう。",
          "辺(" + f.name + ")は、分からない" + f.unk.length + "つをたすと" + f.need + "になります。残りの数から、たして" + f.need + "になる組をさがしましょう。",
          "辺(" + f.name + ")に当てはまる組は、" + setsText(f) + "です。ほかの辺でも同じように組をさがし、両方の辺にある丸を決めましょう。"
        ],
        explanation: exp,
        check: { kind: "triangle", per: per, nums: nums }
      };
    }
  }

  // ---------- 買い物のこ数 ----------
  var SHOP_THEMES = [
    { shop: "文ぼう具店", items: [["えん筆", "本"], ["消しゴム", "こ"], ["ノート", "さつ"]] },
    { shop: "くだもの店", items: [["みかん", "こ"], ["りんご", "こ"], ["なし", "こ"]] },
    { shop: "おかし店", items: [["あめ", "こ"], ["ガム", "こ"], ["チョコ", "こ"]] },
    { shop: "花屋", items: [["カーネーション", "本"], ["ガーベラ", "本"], ["バラ", "本"]] }
  ];
  function genShop(level, rng) {
    var kinds = level === "basic" ? 2 : 3, theme = rng.pick(SHOP_THEMES);
    for (;;) {
      var prices = rng.shuffle([20, 30, 40, 50, 60, 70, 80, 90, 120, 150]).slice(0, kinds).sort(function (a, b) { return a - b; });
      var total = { basic: rng.range(6, 10), standard: rng.range(8, 10), challenge: rng.range(12, 16) }[level];
      var cnt = [], left = total - kinds, i;
      for (i = 0; i < kinds; i++) cnt.push(1);
      for (i = 0; i < left; i++) cnt[rng.int(kinds)]++;
      var money = 0; for (i = 0; i < kinds; i++) money += cnt[i] * prices[i];
      var sols = [];
      (function rec(k, cur, n, m) {
        if (k === kinds - 1) { var last = total - n; if (last >= 1 && m + last * prices[k] === money) sols.push(cur.concat([last])); return; }
        for (var c = 1; n + c <= total - (kinds - 1 - k); c++) rec(k + 1, cur.concat([c]), n + c, m + c * prices[k]);
      })(0, [], 0, 0);
      if (sols.length !== 1) continue;
      if (level !== "basic" && cnt.every(function (c) { return c === cnt[0]; })) continue;
      var items = theme.items.slice(0, kinds), unit = function (k, c) { return c + items[k][1]; };
      var one = PZ.sum(prices), restN = total - kinds, restM = money - one, allCheap = restN * prices[0], short = restM - allCheap;
      var diffs = prices.slice(1).map(function (p) { return p - prices[0]; });
      var exp = [kinds + "種類を1つずつ買うと、" + kinds + "こで" + one + "円。残りは" + restN + "こで" + restM + "円。"];
      exp.push("残りの" + restN + "こが全部" + items[0][0] + "だとすると" + allCheap + "円。" + (short ? restM + "円には" + short + "円足りない。" : "ちょうど" + restM + "円になる。"));
      if (kinds === 2) {
        if (short) exp.push(items[0][0] + "1つを" + items[1][0] + "にかえると、" + diffs[0] + "円ふえる。" + short + "÷" + diffs[0] + "=" + (short / diffs[0]) + "なので、" + (short / diffs[0]) + "こをかえる。");
      } else {
        exp.push(items[0][0] + "1つを" + items[1][0] + "にかえると" + diffs[0] + "円、" + items[2][0] + "にかえると" + diffs[1] + "円ふえる。" + (short ? diffs[0] + "円と" + diffs[1] + "円を合わせて" + restN + "回以内で" + short + "円にするには、" + diffs[0] + "円を" + (cnt[1] - 1) + "回、" + diffs[1] + "円を" + (cnt[2] - 1) + "回しかない。" : "だから、かえる必要はない。"));
      }
      exp.push("最初の1つずつを合わせて、" + items.map(function (it, k) { return it[0] + unit(k, cnt[k]); }).join("、") + "。たしかめ:" + cnt.map(function (c, k) { return c * prices[k]; }).join("+") + "=" + money + "円。");
      return {
        skills: ["必ず必要な分を先に取りのぞく"],
        question: theme.shop + "で、" + items.map(function (it, k) { return "1" + it[1] + prices[k] + "円の" + it[0]; }).join("、") + "を買いました。" + (kinds === 2 ? "どちらも" : "3種類とも") + "1つ以上買い、全部で" + total + "こ、代金はちょうど" + money + "円でした。それぞれ、いくつ買いましたか。",
        conditions: [],
        figure: { kind: "count-table", params: { cols: items.map(function (it, k) { return it[0] + " " + prices[k] + "円"; }).concat(["合計"]), blankRows: 2, rowLabels: ["こ数", "代金"] } },
        answer: { format: "multi", fields: items.map(function (it) { return { label: it[0], unit: it[1] }; }), correct: cnt.map(String) },
        hints: [
          (kinds === 2 ? "どちらも" : "3種類とも") + "1つは買っています。まず、1つずつ買った分を取りのぞきましょう。",
          "1つずつで" + kinds + "こ、" + one + "円です。残りは" + restN + "こで" + restM + "円になります。",
          "残りの" + restN + "こが全部" + items[0][0] + "なら" + allCheap + "円" + (short ? "で、" + short + "円足りません。" : "です。") + items[0][0] + "1つを" + items[1][0] + "にかえると" + diffs[0] + "円" + (kinds === 3 ? "、" + items[2][0] + "にかえると" + diffs[1] + "円" : "") + "ふえます。"
        ],
        explanation: exp,
        check: { kind: "shop", prices: prices, total: total, money: money }
      };
    }
  }

  PZ.register({
    id: "fit", name: "数の当てはめ", trendId: "T03", subs: ["grid", "triangle", "shop"],
    subNames: { grid: "合計の表", triangle: "三角形の丸", shop: "買い物のこ数" },
    generate: function (level, rng, sub) {
      return sub === "grid" ? genGrid(level, rng) : sub === "triangle" ? genTriangle(level, rng) : genShop(level, rng);
    }
  });
})(typeof window !== "undefined" ? window : globalThis);
