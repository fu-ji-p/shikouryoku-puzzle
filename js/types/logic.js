// T01 条件の推理: ならび順、1まいだけまちがったメモ、組み合わせ表
(function (g) {
  "use strict";
  var PZ = g.PZ;

  // ---------- ならび順 ----------
  var ORDER_THEMES = [
    { items: ["星", "魚", "虫", "花", "鳥", "石"], intro: function (n, list) { return "本だなに" + list + "の" + n + "冊の図かんを、横一列にならべます。"; }, ask: "左から順に、どの図かんがならんでいますか。" },
    { items: ["赤", "青", "黄", "緑", "白", "黒"], intro: function (n, list) { return "たなに" + list + "の" + n + "この花びんが、横一列にならんでいます。"; }, ask: "左から順に、何色の花びんがならんでいますか。" },
    { items: ["犬", "ねこ", "馬", "牛", "羊", "鳥"], intro: function (n, list) { return "かべに" + list + "の" + n + "まいの写真を、横一列にはります。"; }, ask: "左から順に、どの写真がならんでいますか。" },
    { items: ["もも", "なし", "かき", "くり", "うめ", "びわ"], intro: function (n, list) { return "たなに" + list + "の" + n + "このかんづめが、横一列にならんでいます。"; }, ask: "左から順に、どのかんづめがならんでいますか。" }
  ];
  function posName(p, n) { return p === 0 ? "左はし" : (p === n - 1 ? "右はし" : "左から" + (p + 1) + "番目"); }
  function q(x) { return "「" + x + "」"; }

  var CLUE = {
    notEnds: { test: function (c, pos) { return pos[c.a] !== 0 && pos[c.a] !== c.n - 1; }, text: function (c) { return q(c.a) + "は、左はしでも右はしでもない。"; } },
    rightOf: { test: function (c, pos) { return pos[c.a] === pos[c.b] + 1; }, text: function (c) { return q(c.a) + "は、" + q(c.b) + "のすぐ右にある。"; } },
    leftOf: { test: function (c, pos) { return pos[c.a] < pos[c.b]; }, text: function (c) { return q(c.a) + "は、" + q(c.b) + "より左にある。"; } },
    notAdj: { test: function (c, pos) { return Math.abs(pos[c.a] - pos[c.b]) !== 1; }, text: function (c) { return q(c.a) + "と" + q(c.b) + "は、となりどうしではない。"; } },
    adj: { test: function (c, pos) { return Math.abs(pos[c.a] - pos[c.b]) === 1; }, text: function (c) { return q(c.a) + "と" + q(c.b) + "は、となりどうしである。"; } },
    gap: { test: function (c, pos) { return Math.abs(pos[c.a] - pos[c.b]) === 2; }, text: function (c) { return q(c.a) + "と" + q(c.b) + "の間には、ちょうど1つある。"; } },
    notPos: { test: function (c, pos) { return pos[c.a] !== c.p; }, text: function (c) { return q(c.a) + "は、" + posName(c.p, c.n) + "ではない。"; } }
  };
  function toPos(arr) { var pos = {}; arr.forEach(function (x, i) { pos[x] = i; }); return pos; }
  function holds(c, pos) { return CLUE[c.k].test(c, pos); }

  function genOrder(level, rng) {
    var n = { basic: 4, standard: 5, challenge: 6 }[level];
    var range = { basic: [3, 3], standard: [4, 5], challenge: [5, 6] }[level];
    var theme = rng.pick(ORDER_THEMES);
    for (;;) {
      var items = rng.shuffle(theme.items).slice(0, n);
      var sol = rng.shuffle(items), sp = toPos(sol);
      var all = PZ.perms(items).map(function (a) { return { arr: a, pos: toPos(a) }; });
      // 正解に当てはまる条件をすべて作る
      var pool = [];
      items.forEach(function (a) {
        if (n >= 4) pool.push({ k: "notEnds", a: a, n: n });
        for (var p = 0; p < n; p++) pool.push({ k: "notPos", a: a, p: p, n: n });
        items.forEach(function (b) {
          if (a === b) return;
          pool.push({ k: "rightOf", a: a, b: b, n: n }); pool.push({ k: "leftOf", a: a, b: b, n: n });
          if (a < b) { pool.push({ k: "notAdj", a: a, b: b, n: n }); pool.push({ k: "adj", a: a, b: b, n: n }); pool.push({ k: "gap", a: a, b: b, n: n }); }
        });
      });
      pool = rng.shuffle(pool.filter(function (c) { return holds(c, sp); }));
      var chosen = [], cand = all, kinds = {};
      while (cand.length > 1 && chosen.length < range[1]) {
        var best = null, bestN = cand.length;
        for (var i = 0; i < pool.length && i < 14; i++) {
          var c = pool[i], lim = { rightOf: 1, adj: 1, gap: 1, notEnds: 1, notPos: 2, leftOf: 2, notAdj: 2 }[c.k];
          if ((kinds[c.k] || 0) >= lim) continue;
          var m = cand.filter(function (x) { return holds(c, x.pos); }).length;
          // いちばんよくしぼれる条件ばかりにならないよう、少しゆるい条件もまぜる
          if (m < bestN && (m > 0) && (best === null || rng.chance(0.6))) { best = c; bestN = m; }
        }
        if (!best) break;
        chosen.push(best); kinds[best.k] = (kinds[best.k] || 0) + 1;
        pool.splice(pool.indexOf(best), 1);
        cand = cand.filter(function (x) { return holds(best, x.pos); });
      }
      if (cand.length !== 1) continue;
      // いらない条件を取りのぞく
      for (var j = chosen.length - 1; j >= 0; j--) {
        var rest = chosen.filter(function (_, t) { return t !== j; });
        if (all.filter(function (x) { return rest.every(function (c2) { return holds(c2, x.pos); }); }).length === 1) chosen = rest;
      }
      if (chosen.length < range[0] || chosen.length > range[1]) continue;
      if (level !== "basic" && !chosen.some(function (c) { return c.k === "leftOf" || c.k === "notAdj" || c.k === "notPos" || c.k === "notEnds"; })) continue;
      chosen = rng.shuffle(chosen);
      return buildOrder(theme, items, sol, chosen, all, n, rng);
    }
  }

  function buildOrder(theme, items, sol, clues, all, n, rng) {
    var listed = items.map(q).join("");
    var labels = []; for (var i = 0; i < n; i++) labels.push(i === 0 ? "左はし" : (i === n - 1 ? "右はし" : (i + 1) + "番目"));
    // 場合分けの中心にするものを決める
    var block = clues.filter(function (c) { return c.k === "rightOf"; })[0];
    var unary = clues.filter(function (c) { return c.k === "notEnds" || c.k === "notPos"; });
    var anchor, anchorName, places;
    function unaryOk(item, p) { var pos = {}; pos[item] = p; return unary.every(function (c) { return c.a !== item || CLUE[c.k].test(c, pos); }); }
    if (block) {
      anchor = block.b; anchorName = q(block.b) + "・" + q(block.a) + "のまとまり";
      places = []; for (var p = 0; p < n - 1; p++) if (unaryOk(block.b, p) && unaryOk(block.a, p + 1)) places.push(p);
    } else {
      var bestItem = null, bestPl = null, bestScore = 99;
      items.forEach(function (it) {
        var pl = []; for (var p2 = 0; p2 < n; p2++) if (unaryOk(it, p2)) pl.push(p2);
        var used = clues.filter(function (c) { return c.a === it || c.b === it; }).length;
        var score = pl.length - used * 0.5;
        if (score < bestScore) { bestScore = score; bestItem = it; bestPl = pl; }
      });
      anchor = bestItem; anchorName = q(bestItem); places = bestPl;
    }
    function placeText(p) { return block ? "左から" + (p + 1) + "・" + (p + 2) + "番目" : posName(p, n); }
    function caseResult(p) {
      var c0 = all.filter(function (x) { return x.pos[anchor] === p; });
      if (c0.filter(function (x) { return clues.every(function (c) { return holds(c, x.pos); }); }).length) return { ok: true };
      for (var k = 0; k < clues.length; k++) {
        var others = clues.filter(function (_, t) { return t !== k; });
        if (c0.some(function (x) { return others.every(function (c) { return holds(c, x.pos); }); })) return { ok: false, clue: k + 1 };
      }
      return { ok: false, clue: 0 };
    }
    var results = places.map(function (p) { return { p: p, r: caseResult(p) }; });
    var fail = results.filter(function (x) { return !x.r.ok; });
    var exp = [];
    exp.push((block ? q(block.a) + "は" + q(block.b) + "のすぐ右なので、2つをひとまとめにして考える。" : anchorName + "に注目する。") +
      "入る場所は、" + places.map(placeText).join("、") + "の" + places.length + "通り。");
    results.forEach(function (x) {
      if (x.r.ok) exp.push(placeText(x.p) + "のとき:残りを条件に合わせて入れると、" + sol.join("・") + "の順になり、すべての条件に合う。");
      else exp.push(placeText(x.p) + "のとき:" + (x.r.clue ? "残りをどう入れても、" + x.r.clue + "つ目の条件に合わなくなる。" : "残りをどう入れても、条件をすべてみたすことはできない。"));
    });
    exp.push("答えは、左から " + sol.join("・") + "。");
    var hint3 = fail.length
      ? anchorName + "が" + placeText(fail[0].p) + "だとすると、" + (fail[0].r.clue ? fail[0].r.clue + "つ目の条件に合わなくなります。" : "どうしても合わない条件が出てきます。") + "ほかの場所も調べましょう。"
      : anchorName + "は、" + placeText(sp(anchor)) + "に入ります。残りを条件に合わせて入れましょう。";
    function sp(x) { return sol.indexOf(x); }
    return {
      skills: ["条件を整理する", "場合に分けて確かめる"],
      question: theme.intro(n, listed) + "次の" + clues.length + "つのことが分かっています。" + theme.ask,
      conditions: clues.map(function (c) { return CLUE[c.k].text(c); }),
      figure: { kind: "slots", params: { labels: labels } },
      answer: { format: "order", items: items.slice().sort(), labels: labels, correct: sol },
      hints: [
        block ? q(block.b) + "と" + q(block.a) + "は、いつもくっついています。2つをひとまとめにして考えましょう。" : "条件にたくさん出てくる" + anchorName + "に注目しましょう。入れる場所をしぼれます。",
        anchorName + "が入れる場所は、" + places.map(placeText).join("、") + "の" + places.length + "通りです。1つずつ試して、条件に合うか調べましょう。",
        hint3
      ],
      explanation: exp,
      check: { kind: "order", items: items, clues: clues }
    };
  }

  // ---------- 1まいだけまちがったメモ ----------
  var MEMO_THEMES = [
    { place: "ロッカー", thing: "かぎ", verb: "が入っています", unit: "番" },
    { place: "箱", thing: "当たりのカード", verb: "が入っています", unit: "番" },
    { place: "引き出し", thing: "手紙", verb: "が入っています", unit: "番" }
  ];
  function memoText(m, thing) {
    var nums = function (a, sep) { return a.map(function (x) { return x + "番"; }).join(sep); };
    if (m.k === "in") return thing + "は、" + nums(m.s, "か") + "にある。";
    if (m.k === "notIn") return thing + "は、" + (m.s.length === 1 ? m.s[0] + "番にはない。" : nums(m.s, "にも") + "にもない。");
    if (m.k === "less") return thing + "は、" + m.t + "番より小さい番号にある。";
    return thing + "は、" + m.t + "番より大きい番号にある。";
  }
  function memoTrue(m, k) {
    if (m.k === "in") return m.s.indexOf(k) >= 0;
    if (m.k === "notIn") return m.s.indexOf(k) < 0;
    if (m.k === "less") return k < m.t;
    return k > m.t;
  }
  function genMemo(level, rng) {
    var n = { basic: 4, standard: 5, challenge: 6 }[level], m = { basic: 3, standard: rng.pick([4, 5]), challenge: rng.pick([5, 6]) }[level];
    var theme = rng.pick(MEMO_THEMES), nums = []; for (var i = 1; i <= n; i++) nums.push(i);
    for (;;) {
      var memos = [], sigs = {};
      while (memos.length < m) {
        var kind = rng.pick(["in", "in", "notIn", "notIn", "less", "more"]), mm;
        if (kind === "in") mm = { k: "in", s: rng.shuffle(nums).slice(0, rng.pick(n >= 5 ? [2, 3] : [1, 2, 2])).sort(function (a, b) { return a - b; }) };
        else if (kind === "notIn") mm = { k: "notIn", s: rng.shuffle(nums).slice(0, rng.pick([1, 2])).sort(function (a, b) { return a - b; }) };
        else if (kind === "less") mm = { k: "less", t: rng.range(3, n) };
        else mm = { k: "more", t: rng.range(1, n - 2) };
        var sig = nums.map(function (k) { return memoTrue(mm, k) ? 1 : 0; }).join("");
        var cnt = sig.split("1").length - 1;
        if (sigs[sig] || cnt === 0 || cnt === n) continue;
        sigs[sig] = 1; memos.push(mm);
      }
      var sols = [];
      nums.forEach(function (k) {
        var wrong = []; memos.forEach(function (mm2, idx) { if (!memoTrue(mm2, k)) wrong.push(idx); });
        if (wrong.length === 1) sols.push([k, wrong[0]]);
      });
      if (sols.length !== 1) continue;
      var key = sols[0][0], liar = sols[0][1];
      // 「全部正しい」と考えても答えが出てしまう問題はさける
      if (nums.some(function (k) { return memos.every(function (mm3) { return memoTrue(mm3, k); }); })) continue;
      var names = PZ.KANA.slice(0, m);
      var exp = [], firstClear = null;
      memos.forEach(function (mm4, idx) {
        var A = nums.filter(function (k) { return memos.every(function (o, j) { return j === idx || memoTrue(o, k); }); });
        var line = "メモ" + names[idx] + "がまちがいだとすると:";
        if (idx === liar) line += "ほかのメモが全部正しくなるのは" + key + "番だけ。" + key + "番ならメモ" + names[idx] + "だけがまちがいになり、問題に合う。";
        else if (!A.length) { line += "ほかのメモを全部正しくする番号がない。だからメモ" + names[idx] + "は正しい。"; if (firstClear === null) firstClear = idx; }
        else line += "ほかのメモが全部正しくなるのは" + A.join("番、") + "番。でもその番号ではメモ" + names[idx] + "も正しくなり、まちがいが0まいになってしまう。";
        exp.push(line);
      });
      exp.push("答えは、" + theme.thing + "は" + key + "番、まちがっているのはメモ" + names[liar] + "。");
      var probe = firstClear !== null ? firstClear : (liar === 0 ? 1 : 0);
      return {
        skills: ["仮定して矛盾をさがす"],
        question: "1番から" + n + "番までの" + n + "つの" + theme.place + "のどれか1つに、" + theme.thing + theme.verb + "。" + m + "まいのメモがありますが、1まいだけ、書いてあることがまちがっています。" + theme.thing + "は何番の" + theme.place + "にありますか。また、まちがっているメモはどれですか。",
        conditions: memos.map(function (mm5, idx) { return "メモ" + names[idx] + ":" + memoText(mm5, theme.thing); }),
        plainConditions: true,
        figure: { kind: "slots", params: { labels: nums.map(function (k) { return k + "番"; }) } },
        answer: {
          format: "multi",
          fields: [{ label: theme.thing + "のある" + theme.place, options: nums.map(function (k) { return k + "番"; }) }, { label: "まちがっているメモ", options: names }],
          correct: [key + "番", names[liar]]
        },
        hints: [
          "「まちがいは1まいだけ」を使います。メモを1まい選んで「これがまちがい」と考え、残りのメモが全部正しくなれるかを調べましょう。",
          "メモごとに、正しくなる番号に○を付けた表を作ると調べやすくなります。○がちょうど" + (m - 1) + "こ付く番号をさがしましょう。",
          "メモ" + names[probe] + "をまちがいだと考えると、うまくいきません。" + (probe === liar ? "" : "メモ" + names[probe] + "は正しいメモです。") + "ほかのメモも同じように調べましょう。"
        ],
        explanation: exp,
        check: { kind: "memo", n: n, memos: memos }
      };
    }
  }

  // ---------- 組み合わせ表 ----------
  var KIDS = ["はると", "みお", "そうた", "りん", "あおい", "けんた", "ゆい"];
  var MATCH_THEMES = [
    { things: ["ピアノ", "たいこ", "ふえ", "ギター", "ハープ"], intro: function (names, things, n) { return names + "の" + n + "人が、音楽会で" + things + "を1人1つずつ、ちがう楽器でえんそうします。"; }, ask: "だれがどの楽器かを当てましょう。" },
    { things: ["図書係", "生き物係", "新聞係", "体育係", "保健係"], intro: function (names, things, n) { return names + "の" + n + "人が、" + things + "のどれかを1人1つずつ、ちがう係でたんとうします。"; }, ask: "だれがどの係かを当てましょう。" },
    { things: ["国語", "算数", "理科", "社会", "音楽"], intro: function (names, things, n) { return names + "の" + n + "人に、いちばん好きな教科を聞くと、" + things + "で、全員ちがっていました。"; }, ask: "だれがどの教科かを当てましょう。" },
    { things: ["りんご", "みかん", "ぶどう", "もも", "なし"], intro: function (names, things, n) { return names + "の" + n + "人が、" + things + "を1人1つずつ、ちがうくだものを選びました。"; }, ask: "だれがどのくだものを選んだかを当てましょう。" }
  ];
  // ×の表から、「1つしか残らない所」を順に決めていく。決めた順番が解説になる。
  function propagate(n, X) {
    var x = X.map(function (r) { return r.slice(); }), rowOf = [], colOf = [], steps = [], i, j;
    for (i = 0; i < n; i++) { rowOf.push(-1); colOf.push(-1); }
    var done = 0;
    for (;;) {
      var found = null;
      for (j = 0; j < n && !found; j++) {
        if (colOf[j] >= 0) continue;
        var rs = []; for (i = 0; i < n; i++) if (rowOf[i] < 0 && !x[i][j]) rs.push(i);
        if (rs.length === 1) found = { i: rs[0], j: j, by: "col" };
        if (rs.length === 0) return null;
      }
      for (i = 0; i < n && !found; i++) {
        if (rowOf[i] >= 0) continue;
        var cs = []; for (j = 0; j < n; j++) if (colOf[j] < 0 && !x[i][j]) cs.push(j);
        if (cs.length === 1) found = { i: i, j: cs[0], by: "row" };
        if (cs.length === 0) return null;
      }
      if (!found) break;
      rowOf[found.i] = found.j; colOf[found.j] = found.i; steps.push(found); done++;
      if (done === n) return steps;
    }
    return null;
  }
  function genMatch(level, rng) {
    var n = { basic: 3, standard: 4, challenge: 5 }[level];
    var range = { basic: [2, 3], standard: [4, 5], challenge: [5, 7] }[level];
    var theme = rng.pick(MATCH_THEMES);
    for (;;) {
      var kids = rng.shuffle(KIDS).slice(0, n), things = rng.shuffle(theme.things).slice(0, n);
      var sol = rng.shuffle(things.map(function (_, i) { return i; })); // sol[人] = もの
      var clues = [], usedKid = {}, usedThing = {}, i, tries = 0;
      var nNeg = rng.range(Math.max(1, range[0] - 1), range[1] - 1), nEither = level === "basic" ? rng.pick([0, 1]) : rng.pick([1, 1, 2]);
      while (clues.filter(function (c) { return c.k === "neg"; }).length < Math.min(nNeg, n) && tries++ < 50) {
        var kid = rng.int(n); if (usedKid[kid]) continue;
        var wrongs = rng.shuffle(things.map(function (_, t) { return t; }).filter(function (t) { return t !== sol[kid]; })).slice(0, Math.min(n - 2, rng.pick([1, 2, 2]))).sort();
        if (!wrongs.length) continue;
        usedKid[kid] = 1; clues.push({ k: "neg", kid: kid, things: wrongs });
      }
      tries = 0;
      while (clues.filter(function (c) { return c.k === "either"; }).length < nEither && tries++ < 50) {
        var th = rng.int(n); if (usedThing[th]) continue;
        var owner = sol.indexOf(th), other = rng.pick(kids.map(function (_, t) { return t; }).filter(function (t) { return t !== owner; }));
        usedThing[th] = 1; clues.push({ k: "either", thing: th, kids: [owner, other].sort() });
      }
      var grid = function (cl) {
        var X = []; for (var a = 0; a < n; a++) { X.push([]); for (var b = 0; b < n; b++) X[a].push(false); }
        cl.forEach(function (c) {
          if (c.k === "neg") c.things.forEach(function (t) { X[c.kid][t] = true; });
          else for (var a2 = 0; a2 < n; a2++) if (c.kids.indexOf(a2) < 0) X[a2][c.thing] = true;
        });
        return X;
      };
      if (!propagate(n, grid(clues))) continue;
      for (i = clues.length - 1; i >= 0; i--) {
        var rest = clues.filter(function (_, t) { return t !== i; });
        if (propagate(n, grid(rest))) clues = rest;
      }
      if (clues.length < range[0] || clues.length > range[1]) continue;
      var steps = propagate(n, grid(clues));
      if (level !== "basic" && !steps.some(function (s) { return s.by === "col"; })) continue;
      clues = rng.shuffle(clues).sort(function (a, b) { return (a.k === "either") - (b.k === "either"); });
      var X0 = grid(clues);
      var text = clues.map(function (c) {
        if (c.k === "neg") return kids[c.kid] + "は、" + (c.things.length === 1 ? things[c.things[0]] + "ではない。" : c.things.map(function (t) { return things[t]; }).join("でも") + "でもない。");
        return things[c.thing] + "は、" + kids[c.kids[0]] + "か" + kids[c.kids[1]] + "のどちらかである。";
      });
      var stepText = function (s) {
        return s.by === "col" ? things[s.j] + "に○が付けられるのは、" + kids[s.i] + "だけ。" + kids[s.i] + "は" + things[s.j] + "。"
          : kids[s.i] + "に残っているのは、" + things[s.j] + "だけ。" + kids[s.i] + "は" + things[s.j] + "。";
      };
      var exp = ["表を作り、条件から「ちがう」と分かる所に×を付ける。「" + "AかBのどちらか" + "」という条件は、ほかの人に×を付けられる。"];
      steps.forEach(function (s) { exp.push(stepText(s)); });
      exp.push("答えは、" + kids.map(function (k, a) { return k + "=" + things[sol[a]]; }).join("、") + "。");
      var s0 = steps[0];
      void X0;
      return {
        skills: ["表で消していく"],
        question: theme.intro(PZ.join(kids), PZ.join(things), n) + "次の" + clues.length + "つのことから、" + theme.ask,
        conditions: text,
        figure: { kind: "ox-table", params: { rows: kids, cols: things } },
        answer: { format: "multi", fields: kids.map(function (k) { return { label: k, options: things }; }), correct: kids.map(function (_, a) { return things[sol[a]]; }) },
        hints: [
          "表を使い、ちがうと分かった所に×を付けましょう。たて1列に○は1つ、横1列にも○は1つです。",
          s0.by === "col" ? "×を付け終わったら、" + things[s0.j] + "のたての列を見ましょう。×が付いていない人は何人いますか。" : "×を付け終わったら、" + kids[s0.i] + "の横の列を見ましょう。×が付いていない所はいくつありますか。",
          stepText(s0) + "○が決まったら、同じたての列と横の列の残りに×を付けて、次をさがしましょう。"
        ],
        explanation: exp,
        check: { kind: "match", n: n, clues: clues }
      };
    }
  }

  PZ.register({
    id: "logic", name: "条件の推理", trendId: "T01", subs: ["order", "memo", "match"],
    subNames: { order: "ならび順", memo: "まちがったメモ", match: "組み合わせ表" },
    generate: function (level, rng, sub) {
      return sub === "order" ? genOrder(level, rng) : sub === "memo" ? genMemo(level, rng) : genMatch(level, rng);
    }
  });
})(typeof window !== "undefined" ? window : globalThis);
