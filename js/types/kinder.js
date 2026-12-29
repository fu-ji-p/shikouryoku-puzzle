// 幼稚園児用の型。文は全部ひらがなで、絵をえらんで答える。
(function (g) {
  "use strict";
  var PZ = g.PZ, P = PZ.poly;
  var LAB = ["あ", "い", "う", "え", "お", "か", "き", "く", "け"], COLORS = ["あか", "あお", "きいろ", "みどり"], SHAPES = ["まる", "しかく", "さんかく", "ほし"];
  var FOOD = [["🍎", "りんご"], ["🍌", "ばなな"], ["🍇", "ぶどう"], ["🍓", "いちご"], ["🍊", "みかん"], ["🍉", "すいか"], ["🍑", "もも"], ["🍩", "どうなつ"]];
  var ANIMAL = [["🐶", "いぬ"], ["🐱", "ねこ"], ["🐰", "うさぎ"], ["🐵", "さる"], ["🐼", "ぱんだ"], ["🐷", "ぶた"], ["🐸", "かえる"], ["🐥", "ひよこ"]];
  function Q(s) { return "「" + s + "」"; } // 記号を文の中に書くときは、かぎかっこで囲む
  function lv(level, a, b, c) { return level === "basic" ? a : level === "standard" ? b : c; }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  // 絵の中から1つえらぶ答え方
  function picAnswer(figs, at) { var labels = LAB.slice(0, figs.length); return { format: "choice", choices: labels, choiceFigs: figs, correct: [labels[at]] }; }
  function numChoices(rng, ans, n, lo) { var from = Math.max(lo, ans - rng.range(0, n - 1)), out = []; for (var i = 0; i < n; i++) out.push(String(from + i)); return out; }
  function prob(skill, question, figure, answer, hints, explanation, extra) {
    var p = { skills: [skill], question: question, conditions: [], figure: figure, answer: answer, hints: hints, explanation: explanation };
    if (extra) Object.keys(extra).forEach(function (k) { p[k] = extra[k]; });
    return p;
  }

  // ---------- みつける ----------
  function genOdd(level, rng) {
    var sh = rng.shuffle(SHAPES), co = rng.shuffle(COLORS), items = [], odd, what, i;
    if (level === "basic") {
      for (i = 0; i < 3; i++) items.push({ shape: sh[0], color: co[0], dot: false });
      what = rng.pick(["かたち", "いろ"]); odd = what === "かたち" ? { shape: sh[1], color: co[0], dot: false } : { shape: sh[0], color: co[1], dot: false };
    } else if (level === "standard") {
      what = rng.pick(["かたち", "いろ"]);
      // いろ(またはかたち)は2しゅるいまざっているが、もう片方は1つだけちがう
      for (i = 0; i < 5; i++) items.push(what === "かたち" ? { shape: sh[0], color: co[i < 3 ? 0 : 1], dot: false } : { shape: sh[i < 3 ? 0 : 1], color: co[0], dot: false });
      odd = what === "かたち" ? { shape: sh[1], color: co[1], dot: false } : { shape: sh[1], color: co[1], dot: false };
    } else {
      for (i = 0; i < 8; i++) items.push({ shape: sh[i % 2], color: co[(i >> 1) % 2], dot: false });
      what = rng.pick(["かたち", "いろ", "もよう"]); odd = { shape: sh[rng.int(2)], color: co[rng.int(2)], dot: false };
      if (what === "かたち") odd.shape = sh[2]; else if (what === "いろ") odd.color = co[2]; else odd.dot = true;
    }
    var all = rng.shuffle(items.concat([odd])), at = all.indexOf(odd);
    var why = what === "かたち" ? "かたちが " + odd.shape + "なのは" : what === "いろ" ? "いろが " + odd.color + "なのは" : "なかに しろい まるが あるのは";
    return prob("ちがいを みつける", "ひとつだけ ほかと ちがう ものが あるよ。どれかな。", null,
      picAnswer(all.map(function (q) { return { kind: "kid-shape", params: q }; }), at),
      ["いろと かたちを、ひとつずつ よく みよう。", "ちがうのは、" + what + "だよ。", what === "もよう" ? "まんなかを よく みてね。" : what + "だけを みて、ひとつずつ くらべよう。"],
      ["いろや かたちを ひとつずつ くらべるよ。", why + " " + Q(LAB[at]) + "だけ。だから こたえは " + Q(LAB[at]) + "だよ。"]);
  }
  function genWho(level, rng) {
    var n = lv(level, 4, 6, 6), k = lv(level, 2, 3, 3);
    for (;;) {
      var kids = [], keys = {};
      while (kids.length < n) { var q = { hat: COLORS[rng.int(3)], wear: COLORS[rng.int(3)], glasses: rng.chance(0.5) }, key = JSON.stringify(q); if (!keys[key]) { keys[key] = true; kids.push(q); } }
      var at = rng.int(n), t = kids[at];
      var pos = [["ぼうしは " + t.hat + "だよ。", function (q) { return q.hat === t.hat; }], ["ふくは " + t.wear + "だよ。", function (q) { return q.wear === t.wear; }],
        [t.glasses ? "めがねを かけているよ。" : "めがねは かけていないよ。", function (q) { return q.glasses === t.glasses; }]];
      var neg = [];
      COLORS.slice(0, 3).forEach(function (c) {
        if (c !== t.hat) neg.push(["ぼうしは " + c + "じゃ ないよ。", function (q) { return q.hat !== c; }]);
        if (c !== t.wear) neg.push(["ふくは " + c + "じゃ ないよ。", function (q) { return q.wear !== c; }]);
      });
      var clues = level === "challenge" ? rng.shuffle(rng.shuffle(neg).slice(0, 2).concat(rng.shuffle(pos).slice(0, k - 2))) : rng.shuffle(pos).slice(0, k);
      var left = function (cs) { return kids.filter(function (q) { return cs.every(function (c) { return c[1](q); }); }); };
      if (left(clues).length !== 1) continue;
      if (clues.some(function (_, i) { return left(clues.filter(function (_, j) { return j !== i; })).length === 1; })) continue; // いらない手がかりがある
      var steps = clues.map(function (c, i) {
        var rest = LAB.slice(0, n).filter(function (_, j) { return clues.slice(0, i + 1).every(function (d) { return d[1](kids[j]); }); });
        return "「" + c[0].replace("。", "") + "」で のこるのは、" + rest.map(Q).join("、") + "。";
      });
      return prob("てがかりで しぼる", "さがしている こは だれかな。てがかりを よんで、えらんでね。", null, picAnswer(kids.map(function (q) { return { kind: "kid", params: q }; }), at),
        ["てがかりを ひとつずつ たしかめよう。", "ちがう こに ゆびで ばつを つけていこう。", steps[0]], steps.concat(["ぜんぶ あうのは " + Q(LAB[at]) + "だよ。"]),
        { conditions: clues.map(function (c) { return c[0]; }), plainConditions: true });
    }
  }

  // ---------- ならびかた ----------
  function fits(seq) { // くり返しになっているか
    for (var p = 1; p <= 4; p++) if (seq.length >= 2 * p && seq.every(function (v, i) { return i < p || v === seq[i - p]; })) return true;
    return false;
  }
  function genPattern(level, rng) {
    for (;;) {
      var unit = rng.pick(lv(level, ["AB", "AAB"], ["ABC", "AAB", "ABB"], ["AABB", "ABAC", "ABCB", "AABC"])), pool = rng.shuffle(rng.chance(0.5) ? FOOD : ANIMAL).slice(0, 3);
      var len = Math.max(unit.length * 2 + 1, lv(level, 6, 8, 10)) + rng.range(0, 1); len = Math.min(len, 10);
      var full = []; for (var i = 0; i < len; i++) full.push(pool["ABC".indexOf(unit.charAt(i % unit.length))][0]);
      var at = level === "challenge" ? rng.range(2, len - 2) : len - 1, ans = full[at], items = full.slice(); items[at] = null;
      var ch = pool.map(function (q) { return q[0]; });
      if (ch.filter(function (c) { var t = full.slice(); t[at] = c; return fits(t); }).length !== 1) continue;
      var name = function (e) { return pool.filter(function (q) { return q[0] === e; })[0][1]; }, un = full.slice(0, unit.length).map(name).join("、");
      return prob("くりかえしを みつける", "えが きまった じゅんに ならんでいるよ。「?」に はいるのは どれかな。", { kind: "emo-row", params: { items: items } },
        { format: "choice", big: true, choices: rng.shuffle(ch), correct: [ans] },
        ["ひだりから じゅんに、こえに だして よんでみよう。", "おなじ ならびが くりかえしているよ。", "「" + un + "」が くりかえしているよ。"],
        ["「" + un + "」が くりかえしているよ。", "だから、「?」に はいるのは " + name(ans) + "だよ。"]);
    }
  }
  function genSize(level, rng) {
    var n = lv(level, 3, 4, 5), e = rng.pick(FOOD.concat(ANIMAL)), all = lv(level, [24, 42, 64], [22, 34, 48, 66], [18, 28, 40, 53, 68]), big = rng.chance(0.5), rank = lv(level, 1, 2, rng.pick([2, 3, 4]));
    var sizes = rng.shuffle(all), sorted = sizes.slice().sort(function (a, b) { return big ? b - a : a - b; }), at = sizes.indexOf(sorted[rank - 1]), w = big ? "おおきい" : "ちいさい";
    var order = sorted.map(function (v) { return LAB[sizes.indexOf(v)]; });
    return prob("おおきさを くらべる", (rank === 1 ? "いちばん " : rank + "ばんめに ") + w + " " + e[1] + "は どれかな。", null, picAnswer(sizes.map(function (v) { return { kind: "emo", params: { e: e[0], size: v } }; }), at),
      ["ぜんぶの おおきさを よく みよう。", "いちばん " + w + "のは " + (rank === 1 ? "どれか、ふたつずつ くらべよう。" : Q(order[0]) + "だよ。"), w + " じゅんに、ゆびで さしてみよう。"],
      [w + " じゅんに ならべると、" + order.map(Q).join("、") + "。", "だから こたえは " + Q(LAB[at]) + "だよ。"]);
  }

  // ---------- かず ----------
  function scatter(rng, list, slots) {
    var at = rng.shuffle(Array.apply(null, { length: slots }).map(function (_, i) { return i; })), items = [];
    list.forEach(function (q) { for (var i = 0; i < q[1]; i++) items.push([q[0], at.pop(), rng.range(-6, 6), rng.range(-6, 6)]); });
    return { kind: "scatter", params: { slots: slots, items: items } };
  }
  function genCount(level, rng) {
    var f = rng.shuffle(FOOD), a = lv(level, rng.range(2, 5), rng.range(5, 9), rng.range(2, 5)), b = lv(level, rng.range(1, 3), rng.range(2, 4), rng.range(2, 5)), c = lv(level, 0, rng.range(2, 4), rng.range(2, 4));
    var two = level === "challenge", ans = two ? a + b : a, slots = lv(level, 10, 20, 20);
    return prob("ひとつずつ かぞえる", two ? f[0][1] + "と " + f[1][1] + "を あわせると、なんこ あるかな。" : f[0][1] + "は なんこ あるかな。", scatter(rng, [[f[0][0], a], [f[1][0], b], [f[2][0], c]], slots),
      { format: "choice", big: true, choices: numChoices(rng, ans, lv(level, 3, 4, 4), 1), correct: [String(ans)] },
      ["かぞえる ものを まちがえないでね。" + (two ? "ふたつの しゅるいを かぞえるよ。" : ""), "かぞえた ものに、「かきこむ」で しるしを つけよう。", two ? f[0][1] + "は " + a + "こ あるよ。つぎは " + f[1][1] + "を かぞえよう。" : "うえの だんから じゅんに かぞえよう。"],
      two ? [f[0][1] + "は " + a + "こ、" + f[1][1] + "は " + b + "こ。", "あわせると " + ans + "こだよ。"] : [f[0][1] + "だけを、しるしを つけながら かぞえるよ。", "ぜんぶで " + ans + "こだよ。"]);
  }
  function genMore(level, rng) {
    var f = rng.shuffle(rng.chance(0.5) ? FOOD : ANIMAL), a, b, d;
    do { a = lv(level, rng.range(1, 5), rng.range(4, 8), rng.range(3, 9)); b = lv(level, rng.range(1, 5), rng.range(4, 8), rng.range(3, 9)); d = Math.abs(a - b); } while (!d || d > lv(level, 3, 2, 5));
    var hi = a > b ? f[0] : f[1], lo = a > b ? f[1] : f[0], less = level !== "challenge" && rng.chance(0.4), fig = scatter(rng, [[f[0][0], a], [f[1][0], b]], lv(level, 10, 20, 20));
    var cnt = f[0][1] + "は " + a + "、" + f[1][1] + "は " + b + "。", hints = ["それぞれ いくつ あるか、かぞえよう。", "ひとつずつ せんで つないでみよう。", f[0][1] + "は " + a + "だよ。" + f[1][1] + "も かぞえよう。"];
    if (level === "challenge") return prob("ふたつの かずを くらべる", hi[1] + "は " + lo[1] + "より いくつ おおいかな。", fig, { format: "choice", big: true, choices: numChoices(rng, d, 4, 1), correct: [String(d)] }, hints, [cnt, "ひとつずつ つなぐと、" + hi[1] + "が " + d + "つ あまる。だから こたえは " + d + "だよ。"]);
    var ans = less ? lo : hi;
    return prob("ふたつの かずを くらべる", f[0][1] + "と " + f[1][1] + "、" + (less ? "すくない" : "おおい") + "のは どちらかな。", fig, { format: "choice", big: true, choices: [f[0][0], f[1][0]], correct: [ans[0]] }, hints, [cnt, (less ? "すくない" : "おおい") + "のは " + ans[1] + "だよ。"]);
  }

  // ---------- かたち ----------
  function genSame(level, rng) {
    var n = lv(level, 2, 3, 3), nc = lv(level, 3, 2, 3), cols = rng.shuffle(COLORS).slice(0, nc), base = [], i;
    do { base = []; for (i = 0; i < n * n; i++) base.push(rng.pick(cols)); } while (base.every(function (v) { return v === base[0]; }));
    var opts = [base], m = lv(level, 3, 4, 4);
    while (opts.length < m) {
      var q = base.slice(), ch = lv(level, 1, rng.range(1, 2), 1);
      for (i = 0; i < ch; i++) { var at = rng.int(q.length); q[at] = rng.pick(cols.filter(function (c) { return c !== q[at]; })); }
      if (!opts.some(function (o) { return same(o, q); })) opts.push(q);
    }
    var sh = rng.shuffle(opts), k = sh.indexOf(base), fig = function (c) { return { kind: "tiles", params: { n: n, cells: c } }; };
    return prob("おなじ ものを みつける", "おてほんと おなじ もようは どれかな。", { kind: "tiles", params: { n: n, cells: base, big: true } }, picAnswer(sh.map(fig), k),
      ["いろの ばしょを よく みよう。", "うえの だんから、ひとつずつ くらべよう。", "うえの だんは、ひだりから " + base.slice(0, n).join("、") + "だよ。"],
      ["ひとつずつ いろを くらべるよ。", "ぜんぶの いろが おなじなのは " + Q(LAB[k]) + "だけ。ほかは ちがう いろの ところが あるよ。"]);
  }
  function genPiece(level, rng) {
    var n = lv(level, 3, 4, 4), m = lv(level, 3, 4, 5), cnt = lv(level, 3, 4, 4);
    var orient = function (k) { return rng.pick(P.orients(P.parse(k), false)); };
    for (;;) {
      var key = rng.pick(P.all(m)), shape = orient(key), mx = Math.max.apply(null, shape.map(function (c) { return c[0]; })), my = Math.max.apply(null, shape.map(function (c) { return c[1]; }));
      if (mx >= n || my >= n) continue;
      var dx = rng.range(0, n - 1 - mx), dy = rng.range(0, n - 1 - my), hole = shape.map(function (c) { return [c[0] + dx, c[1] + dy]; });
      var opts = [shape], tries = 0;
      while (opts.length < cnt && tries++ < 200) {
        // やさしい・ふつうは形のちがうもの。むずかしいは、むきだけちがうものもまぜる
        var q = level === "challenge" && opts.length < 3 ? rng.pick(P.orients(shape, false)) : orient(rng.pick(P.all(level === "basic" ? rng.range(2, 4) : m)));
        if (level !== "challenge" && P.canon(q) === key) continue;
        if (!opts.some(function (o) { return P.key(o) === P.key(q); })) opts.push(P.norm(q));
      }
      if (opts.length < cnt) continue;
      var sh = rng.shuffle(opts), k = sh.indexOf(shape);
      return prob("かたちを あてはめる", "あいている ところに ぴったり はまるのは どれかな。むきは かえないよ。", { kind: "hole", params: { n: n, hole: hole } },
        picAnswer(sh.map(function (c) { return { kind: "poly-one", params: { cells: c } }; }), k),
        ["しろい ところの かたちを、ゆびで なぞってみよう。", "しろい しかくは " + m + "つ あるよ。", "しろい ところの いちばん うえの だんを みて、おなじ かたちを さがそう。"],
        ["しろい しかくは " + m + "つ。ならびかたも おなじ ものを さがすよ。", "ぴったり はまるのは " + Q(LAB[k]) + "だよ。"]);
    }
  }

  // ---------- かんがえる ----------
  function genWeigh(level, rng) {
    var n = lv(level, 3, 3, 4), a = rng.shuffle(ANIMAL.slice(0, 5)).slice(0, n), pairs = [], heavy = level === "basic" || rng.chance(0.5), i; // a[0] がいちばん重い
    if (level === "basic") pairs = [[0, 1], [0, 2]]; else for (i = 0; i < n - 1; i++) pairs.push([i, i + 1]);
    var ans = a[heavy ? 0 : n - 1], w = heavy ? "おもい" : "かるい";
    var list = rng.shuffle(pairs).map(function (q) { var h = a[q[0]][0], l = a[q[1]][0], s = rng.chance(0.5); return { heavy: h, left: s ? h : l, right: s ? l : h }; });
    var exp = pairs.map(function (q) { return a[q[0]][1] + "は " + a[q[1]][1] + "より おもい。"; });
    if (level !== "basic") exp.push("おもい じゅんに、" + a.map(function (q) { return q[1]; }).join("、") + "。");
    return prob("くらべて じゅんばんを かんがえる", "おもい ほうが したに さがるよ。いちばん " + w + "のは だれかな。", { kind: "seesaw", params: { list: list } },
      { format: "choice", big: true, choices: rng.shuffle(a.map(function (q) { return q[0]; })), correct: [ans[0]] },
      ["からだの おおきさでは きめないで、えを よく みよう。", "したに さがっている ほうが おもいよ。", exp[0]], exp.concat(["いちばん " + w + "のは " + ans[1] + "だよ。"]));
  }
  function genAmida(level, rng) {
    var n = lv(level, 3, 3, 4), m = lv(level, 2, 4, 6), need = lv(level, 1, 2, 3);
    for (;;) {
      var rungs = [], i; for (i = 0; i < m; i++) { var c; do { c = rng.int(n - 1); } while (i && n > 2 && c === rungs[i - 1]); rungs.push(c); }
      var st = rng.int(n), x = st, turns = 0;
      rungs.forEach(function (c) { if (c === x) { x++; turns++; } else if (c === x - 1) { x--; turns++; } });
      if (turns < need) continue;
      var an = rng.pick(ANIMAL), f = rng.shuffle(FOOD).slice(0, n), tops = f.map(function (_, i) { return i === st ? an[0] : ""; });
      return prob("みちを じゅんばんに たどる", an[1] + "が うえから したへ すすむよ。よこの みちに きたら、かならず まがるよ。どの たべものに つくかな。",
        { kind: "amida", params: { tops: tops, bottoms: f.map(function (q) { return q[0]; }), rungs: rungs } },
        { format: "choice", big: true, choices: f.map(function (q) { return q[0]; }), correct: [f[x][0]] },
        ["ゆびで みちを なぞってみよう。", "よこの みちに きたら、かならず となりへ いくよ。となりに ついたら、また したへ すすもう。", "ぜんぶで " + turns + "かい まがるよ。"],
        [an[1] + "から ゆびで なぞって、よこの みちで かならず まがるよ。", turns + "かい まがって、" + f[x][1] + "に つくよ。"]);
    }
  }

  function reg(id, name, trend, subs, gens) {
    PZ.register({ id: id, name: name, course: "kinder", trendId: trend, subs: Object.keys(subs), subNames: subs, generate: function (level, rng, sub) { return gens[sub](level, rng); } });
  }
  reg("k_find", "みつける", "K1", { odd: "ひとつだけ ちがう", who: "だれかな" }, { odd: genOdd, who: genWho });
  reg("k_order", "ならびかた", "K2", { pattern: "つぎは なにかな", size: "おおきさくらべ" }, { pattern: genPattern, size: genSize });
  reg("k_num", "かず", "K3", { count: "いくつかな", more: "どちらが おおい" }, { count: genCount, more: genMore });
  reg("k_shape", "かたち", "K4", { same: "おなじ もよう", piece: "ぴったり はまる" }, { same: genSame, piece: genPiece });
  reg("k_think", "かんがえる", "K5", { weigh: "おもさくらべ", amida: "あみだくじ" }, { weigh: genWeigh, amida: genAmida });
})(typeof window !== "undefined" ? window : globalThis);
