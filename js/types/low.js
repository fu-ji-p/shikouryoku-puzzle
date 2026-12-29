// 低学年用の型。漢字は1年生で習うものだけ、計算はたしざんとひき算だけを使う。
(function (g) {
  "use strict";
  var PZ = g.PZ, P = PZ.poly, LAB = ["あ", "い", "う", "え", "お"];
  var KIDS = ["はる", "ゆい", "そう", "みお", "れん", "あん"];
  function Q(s) { return "「" + s + "」"; }
  function lv(level, a, b, c) { return level === "basic" ? a : level === "standard" ? b : c; }
  function prob(skill, question, conditions, figure, answer, hints, explanation, extra) {
    var p = { skills: [skill], question: question, conditions: conditions, figure: figure, answer: answer, hints: hints, explanation: explanation };
    if (extra) Object.keys(extra).forEach(function (k) { p[k] = extra[k]; });
    return p;
  }
  function numAns(v, unit) { return { format: "number", unit: unit, correct: [String(v)] }; }
  function picAnswer(figs, at) { var labels = LAB.slice(0, figs.length); return { format: "choice", choices: labels, choiceFigs: figs, correct: [labels[at]] }; }

  // ---------- 手がかりから決める(順番と組み合わせで共通) ----------
  // 候補 all を手がかりでしぼる。いらない手がかりは入れない。facts は「もう決まったこと」を文にする
  function pickClues(rng, all, cands, lo, hi) {
    var left = all, used = [];
    rng.shuffle(cands).forEach(function (c) { if (left.length > 1) { var nx = left.filter(c[1]); if (nx.length < left.length) { left = nx; used.push(c); } } });
    if (left.length !== 1) return null;
    for (var i = used.length - 1; i >= 0; i--) { var rest = used.filter(function (_, j) { return j !== i; }); if (all.filter(function (a) { return rest.every(function (c) { return c[1](a); }); }).length === 1) used = rest; }
    return used.length >= lo && used.length <= hi ? used : null;
  }
  function narrate(all, clues, fact) {
    var left = all, rest = clues.slice(), known = {}, lines = [];
    while (rest.length) {
      rest.sort(function (a, b) { return left.filter(a[1]).length - left.filter(b[1]).length; });
      var c = rest.shift(); left = left.filter(c[1]);
      var now = fact(left).filter(function (f) { return !known[f]; }); now.forEach(function (f) { known[f] = true; });
      lines.push("「" + c[0].replace("。", "") + "」" + (now.length ? "から、" + now.join("、") + "と きまる。" : "で、のこりは " + left.length + "とおりに なる。"));
    }
    return lines;
  }
  function genOrder(level, rng) {
    var n = lv(level, 3, 4, 5);
    for (;;) {
      var names = rng.shuffle(KIDS).slice(0, n), all = PZ.perms(names), t = rng.pick(all), at = function (o, x) { return o.indexOf(x); }, cands = [], direct = [];
      names.forEach(function (a) {
        direct.push([a + "さんは " + (at(t, a) + 1) + "ばん目だった。", function (o) { return at(o, a) === at(t, a); }]);
        if (at(t, a) > 0) cands.push([a + "さんは 1ばん目では ない。", function (o) { return at(o, a) !== 0; }]);
        if (at(t, a) < n - 1) cands.push([a + "さんは さいごでは ない。", function (o) { return at(o, a) !== n - 1; }]);
        names.forEach(function (b) {
          if (at(t, a) < at(t, b)) cands.push([a + "さんは " + b + "さんより 先に ゴールした。", function (o) { return at(o, a) < at(o, b); }]);
          if (at(t, b) - at(t, a) === 1) cands.push([b + "さんは " + a + "さんの すぐ つぎに ゴールした。", function (o) { return at(o, b) - at(o, a) === 1; }]);
        });
      });
      var clues = pickClues(rng, all, cands.concat(rng.shuffle(direct).slice(0, 1)), lv(level, 2, 3, 4), lv(level, 2, 3, 5));
      if (!clues) continue;
      var labels = names.map(function (_, i) { return (i + 1) + "ばん目"; });
      var exp = narrate(all, clues, function (left) { return names.filter(function (x) { return left.every(function (o) { return at(o, x) === at(left[0], x); }); }).map(function (x) { return x + "さんは " + (at(left[0], x) + 1) + "ばん目"; }); });
      return prob("手がかりから じゅんばんを きめる", n + "人で かけっこを しました。1ばん目から じゅんに 名まえを 入れましょう。", clues.map(function (c) { return c[0]; }), { kind: "slots", params: { labels: labels } },
        { format: "order", items: rng.shuffle(names), labels: labels, correct: t },
        ["いちばん よく わかる 手がかりから つかいましょう。", "わかった ことを、えに かきこみましょう。", exp[0]], exp.concat(["じゅんばんは、" + t.join(" → ") + "。"]));
    }
  }
  function genMatch(level, rng) {
    var n = lv(level, 3, 3, 4), th = rng.pick([{ q: "かっている どうぶつ", v: ["犬", "ねこ", "うさぎ", "金ぎょ"], yes: "を かっている。", no: "を かって いない。" }, { q: "すきな くだもの", v: ["りんご", "みかん", "ぶどう", "もも"], yes: "が すき。", no: "は すきでは ない。" }, { q: "もっている ふうせんの いろ", v: ["赤", "青", "白", "みどり"], yes: "を もっている。", no: "を もって いない。" }]);
    for (;;) {
      var names = rng.shuffle(KIDS).slice(0, n), vals = rng.shuffle(th.v.slice(0, n)), all = PZ.perms(vals), t = rng.pick(all), yes = [], no = [];
      names.forEach(function (a, i) {
        yes.push([a + "さんは " + t[i] + th.yes, function (o) { return o[i] === t[i]; }]);
        vals.forEach(function (v) { if (v !== t[i]) no.push([a + "さんは " + v + th.no, function (o) { return o[i] !== v; }]); });
      });
      var clues = pickClues(rng, all, no.concat(lv(level, rng.shuffle(yes).slice(0, 1), [], rng.shuffle(yes).slice(0, 1))), lv(level, 2, 3, 4), lv(level, 2, 3, 6));
      if (!clues || (level === "basic" && !clues.some(function (c) { return yes.indexOf(c) >= 0; }))) continue;
      var exp = narrate(all, clues, function (left) { return names.filter(function (_, i) { return left.every(function (o) { return o[i] === left[0][i]; }); }).map(function (x) { return x + "さんは " + left[0][names.indexOf(x)]; }); });
      return prob("ひょうを つかって きめる", n + "人の " + th.q + "は、みんな ちがいます。だれが どれか、こたえましょう。", clues.map(function (c) { return c[0]; }), { kind: "ox-table", params: { cols: vals, rows: names } },
        { format: "multi", fields: names.map(function (a) { return { label: a + "さん", options: vals }; }), correct: t },
        ["ひょうに ○と ×を かきこんで かんがえましょう。", "1つに ○が ついたら、その たてと よこの ほかの ますは ×に なります。", exp[0]], exp.concat(["こたえは、" + names.map(function (a, i) { return a + "さんが " + t[i]; }).join("、") + "。"]));
    }
  }

  // ---------- かず ----------
  function genLine(level, rng) {
    var nm = rng.shuffle(KIDS), A = nm[0] + "さん", B = nm[1] + "さん", a, b, n;
    if (level === "basic") {
      a = rng.range(2, 6); b = rng.range(2, 6); n = a + b - 1;
      return prob("えに かいて かぞえる", "子どもが 一れつに ならんでいます。" + A + "は まえから " + a + "ばん目、うしろから " + b + "ばん目です。みんなで なん人 いますか。", [], null, numAns(n, "人"),
        ["○を かいて、ならんでいる ようすを えに しましょう。", A + "の まえには " + (a - 1) + "人 います。", A + "の うしろには " + (b - 1) + "人 います。" + A + "も わすれずに かぞえましょう。"],
        [A + "の まえに " + (a - 1) + "人、うしろに " + (b - 1) + "人 いる。", (a - 1) + "+" + (b - 1) + "+1=" + n + "。" + A + "を 2かい かぞえないように する。", "こたえは " + n + "人。"], { explainFigure: { kind: "people", params: { n: n, marks: [[a, nm[0]]] } } });
    }
    if (level === "standard") {
      n = rng.range(8, 15); a = rng.range(3, n - 2); b = n - a + 1;
      return prob("えに かいて かぞえる", "子どもが " + n + "人、一れつに ならんでいます。" + A + "は まえから " + a + "ばん目です。" + A + "は うしろから なんばん目ですか。", [], null, numAns(b, "ばん目"),
        ["○を " + n + "こ かいて、" + A + "の ところに しるしを つけましょう。", A + "の うしろに なん人 いるかを かんがえましょう。", A + "の うしろには " + n + "-" + a + "=" + (n - a) + "人 います。"],
        [A + "の うしろには " + n + "-" + a + "=" + (n - a) + "人 いる。", "うしろから かぞえると、" + (n - a) + "人の つぎが " + A + "。", (n - a) + "+1=" + b + "で、こたえは " + b + "ばん目。"], { explainFigure: { kind: "people", params: { n: n, marks: [[a, nm[0]]] } } });
    }
    do { n = rng.range(10, 18); a = rng.range(2, 7); b = rng.range(2, 7); } while (n - a - b < 1);
    var mid = n - a - b;
    return prob("えに かいて かぞえる", "子どもが " + n + "人、一れつに ならんでいます。" + A + "は まえから " + a + "ばん目、" + B + "は うしろから " + b + "ばん目です。" + A + "は " + B + "より まえに います。2人の あいだには なん人 いますか。", [], null, numAns(mid, "人"),
      ["○を " + n + "こ かいて、2人の ところに しるしを つけましょう。", "まえから " + A + "までは " + a + "人です。", "うしろから " + B + "までは " + b + "人です。のこりが あいだの 人です。"],
      ["まえから " + A + "までで " + a + "人。うしろから " + B + "までで " + b + "人。", "のこりが あいだの 人。" + n + "-" + a + "-" + b + "=" + mid + "。", "こたえは " + mid + "人。"], { explainFigure: { kind: "people", params: { n: n, marks: [[a, nm[0]], [n - b + 1, nm[1]]] } } });
  }
  function genPyramid(level, rng) {
    var n = lv(level, 3, 3, 4), base = [], rows, i, hi = lv(level, 5, 7, 5);
    for (i = 0; i < n; i++) base.push(rng.range(1, hi));
    rows = [base]; while (rows[0].length > 1) rows.unshift(rows[0].slice(1).map(function (v, k) { return v + rows[0][k]; }));
    var full = rows, show, ans, steps;
    if (level === "basic") {
      show = [["?"], ["", ""], base]; ans = full[0][0];
      steps = [base[0] + "+" + base[1] + "=" + full[1][0] + "。" + base[1] + "+" + base[2] + "=" + full[1][1] + "。", full[1][0] + "+" + full[1][1] + "=" + ans + "。"];
    } else if (level === "standard") {
      var flip = rng.chance(0.5), p = full[1], x = base[1];
      show = [[""], p, flip ? ["?", "", base[2]] : [base[0], "", "?"]]; ans = flip ? base[0] : base[2];
      steps = flip ? [p[1] + "-" + base[2] + "=" + x + "。これが 下の まん中。", p[0] + "-" + x + "=" + ans + "。"] : [p[0] + "-" + base[0] + "=" + x + "。これが 下の まん中。", p[1] + "-" + x + "=" + ans + "。"];
    } else {
      show = [[""], [full[1][0], ""], [full[2][0], "", full[2][2]], [base[0], "", "", "?"]]; ans = base[3];
      steps = ["左の 下から、" + full[2][0] + "-" + base[0] + "=" + base[1] + "。これが いちばん 下の 左から 2ばん目。", "左の 上から、" + full[1][0] + "-" + full[2][0] + "=" + full[2][1] + "。これが 下から 2だん目の まん中。",
        full[2][1] + "-" + base[1] + "=" + base[2] + "。これが いちばん 下の 左から 3ばん目。", full[2][2] + "-" + base[2] + "=" + ans + "。"];
    }
    return prob("わかる ところから じゅんに きめる", "となりどうしの 2つの かずを たすと、その 上の かずに なります。「?」に 入る かずは いくつですか。", [], { kind: "pyramid", params: { rows: show.map(function (r) { return r.map(String); }) } }, numAns(ans, ""),
      [level === "basic" ? "まず、下の だんの となりどうしを たしましょう。" : "2つの かずが わかっている ところを さがしましょう。", level === "basic" ? "まん中の だんの 左は " + full[1][0] + "です。" : "上の かずから 下の かずを ひくと、もう 1つの 下の かずが わかります。", steps[0]], steps.concat(["「?」は " + ans + "。"]));
  }

  // ---------- かぞえる ----------
  function genCubes(level, rng) {
    for (;;) {
      var R = 2, C = lv(level, rng.pick([2, 3]), 3, 3), m = lv(level, rng.pick([2, 3]), 3, 4), h = [], r, c, sum = 0;
      if (level !== "basic") R = level === "challenge" ? 3 : rng.pick([2, 3]);
      for (r = 0; r < R; r++) { h.push([]); for (c = 0; c < C; c++) { var top = Math.min(r ? h[r - 1][c] : m, c ? h[r][c - 1] : m); h[r].push(rng.range(level === "basic" ? 0 : Math.max(0, top - 2), top)); sum += h[r][c]; } }
      var lo = lv(level, 4, 8, 14), hi = lv(level, 9, 14, 24); if (sum < lo || sum > hi || h[0][0] < 2) continue;
      var layers = [], z; for (z = 1; z <= h[0][0]; z++) { var k = 0; h.forEach(function (row) { row.forEach(function (v) { if (v >= z) k++; }); }); layers.push(k); }
      return prob("だんごとに わけて かぞえる", "おなじ 大きさの つみ木を、すきまなく つみました。つみ木は ぜんぶで なんこ ありますか。上に つみ木が あれば、その 下にも かならず つみ木が あります。", [], { kind: "cubes", params: { h: h } }, numAns(sum, "こ"),
        ["見えて いない つみ木も あります。1だんずつ わけて かぞえましょう。", "いちばん 下の だんには " + layers[0] + "こ あります。", "下から 2だん目には " + layers[1] + "こ あります。" + (layers.length > 2 ? "その 上の だんも かぞえましょう。" : "")],
        layers.map(function (v, i) { return "下から " + (i + 1) + "だん目は " + v + "こ。"; }).concat([layers.join("+") + "=" + sum + "。こたえは " + sum + "こ。"]));
    }
  }
  function genWays(level, rng) {
    var FOOD = rng.shuffle(["🍎", "🍌", "🍇", "🍓", "🍊", "🍉", "🍑"]), DRINK = rng.shuffle(["🥛", "🍵", "☕"]), a, b, i, j, s;
    if (level === "basic") {
      a = rng.range(2, 4); b = rng.range(2, 3); s = []; for (i = 0; i < a; i++) s.push(b);
      return prob("おちや かさなりが ないように かぞえる", "くだものを 1つと、のみものを 1つ えらびます。くだものは " + a + "しゅるい、のみものは " + b + "しゅるい あります。えらびかたは ぜんぶで なんとおり ありますか。", [], { kind: "emo-groups", params: { groups: [FOOD.slice(0, a), DRINK.slice(0, b)] } }, numAns(a * b, "とおり"),
        ["くだものを 1つ きめて、のみものを じゅんに かえてみましょう。", "くだものと のみものを、せんで むすんで みましょう。", "1つの くだものに、のみものの えらびかたは " + b + "とおり あります。"],
        ["1つの くだものに、のみものは " + b + "とおり。", "くだものは " + a + "しゅるい あるので、" + s.join("+") + "=" + a * b + "。", "こたえは " + a * b + "とおり。"]);
    }
    if (level === "standard") {
      a = rng.range(3, 5); s = []; for (i = a - 1; i > 0; i--) s.push(i); var tot = PZ.sum(s);
      return prob("おちや かさなりが ないように かぞえる", a + "しゅるいの くだものから、ちがう 2つを えらびます。えらびかたは ぜんぶで なんとおり ありますか。えらぶ じゅんばんは かんがえません。", [], { kind: "emo-groups", params: { groups: [FOOD.slice(0, a)] } }, numAns(tot, "とおり"),
        ["2つを せんで むすんで、せんの かずを かぞえましょう。", "1つ目の くだものから じゅんに、あい手を きめて いきましょう。", "いちばん 左の くだものと くむ あい手は " + (a - 1) + "とおり あります。"],
        ["左の くだものから じゅんに、まだ くんで いない あい手を かぞえる。", s.join("+") + "=" + tot + "。", "こたえは " + tot + "とおり。"]);
    }
    var zero = rng.chance(0.4), k = zero ? 4 : rng.pick([3, 4]), ds = rng.shuffle(["1", "2", "3", "4", "5", "6", "7", "8", "9"]).slice(0, zero ? k - 1 : k); if (zero) ds.push("0"); ds.sort();
    var heads = ds.filter(function (d) { return d !== "0"; }), cnt = 0, lines = [];
    heads.forEach(function (d) { var l = ds.filter(function (e) { return e !== d; }).map(function (e) { return d + e; }); cnt += l.length; lines.push("十のくらいが " + d + "の とき、" + l.join("、") + "。"); });
    return prob("おちや かさなりが ないように かぞえる", ds.join("、") + "の カードが 1まいずつ あります。2まいを ならべて、2けたの かずを つくります。ぜんぶで なんとおり できますか。", [], { kind: "emo-groups", params: { card: true, groups: [ds] } }, numAns(cnt, "とおり"),
      ["左の カードを 1つ きめて、右の カードを じゅんに かえましょう。", zero ? "0を 左に おくと、2けたの かずに なりません。" : "おなじ カードは 2かい つかえません。", lines[0]], lines.concat(["ぜんぶで " + cnt + "とおり。"]));
  }

  // ---------- かたち ----------
  function genFold(level, rng) {
    var k = lv(level, 2, 2, 3), h = lv(level, 2, 3, 3), m = lv(level, 1, 2, 3), nOpt = lv(level, 3, 4, 4), W = 2 * k;
    var open = function (hs, wrong) { var o = []; hs.forEach(function (q) { o.push(q); o.push([wrong ? q[0] + k : W - 1 - q[0], q[1]]); }); return o; };
    var key = function (o) { return o.map(function (q) { return q.join(","); }).sort().join(";"); };
    for (;;) {
      var cells = []; for (var x = 0; x < k; x++) for (var y = 0; y < h; y++) cells.push([x, y]);
      var hs = rng.shuffle(cells).slice(0, m), good = open(hs), cand = [open(hs, true), hs.slice(), hs.map(function (q) { return [q[0], h - 1 - q[1]]; }).reduce(function (o, q) { return o.concat([q, [W - 1 - q[0], q[1]]]); }, [])];
      for (var t = 0; t < 6; t++) cand.push(open(rng.shuffle(cells).slice(0, m)));
      var opts = [good], seen = {}; seen[key(good)] = true;
      cand.forEach(function (o) { if (opts.length < nOpt && !seen[key(o)]) { seen[key(o)] = true; opts.push(o); } });
      if (opts.length < nOpt) continue;
      var sh = rng.shuffle(opts), at = sh.indexOf(good);
      return prob("ひらいた かたちを おもいうかべる", "かみを 右から 左へ はんぶんに おって、あなを あけました。ひらくと どう なりますか。赤い てんせんが おり目です。", [], { kind: "punch", params: { folded: true, w: k, h: h, holes: hs } },
        picAnswer(sh.map(function (o) { return { kind: "punch", params: { w: W, h: h, holes: o } }; }), at),
        ["かみは 2まい かさなって います。あなは いくつに なりますか。", "あなは ぜんぶで " + 2 * m + "こに なります。", "おり目から おなじ だけ はなれた ところに あなが できます。おり目に ちかい あなは、ひらいても おり目の ちかくです。"],
        ["2まい かさなって いるので、あなは " + m + "+" + m + "=" + 2 * m + "こ。", "左の あなを、おり目で かがみに うつしたように、右にも かく。", "そう なっているのは " + Q(LAB[at]) + "。"]);
    }
  }
  function genTurn(level, rng) {
    var n = lv(level, 4, 5, 5), nOpt = lv(level, 3, 4, 4);
    for (;;) {
      var base = rng.pick(P.orients(P.parse(rng.pick(P.all(n))), false)), rot = P.orients(base, true).filter(function (o) { return P.key(o) !== P.key(base); });
      var rk = {}; P.orients(base, true).forEach(function (o) { rk[P.key(o)] = true; });
      var mir = P.orients(base, false).filter(function (o) { return !rk[P.key(o)]; });
      if (!rot.length || (level === "challenge" && !mir.length)) continue;
      var good = rng.pick(rot), opts = [good], seen = {}; seen[P.canon(base)] = true;
      if (level === "challenge") opts.push(rng.pick(mir));
      while (opts.length < nOpt) { var q = P.parse(rng.pick(P.all(n))), c = P.canon(q); if (seen[c]) continue; seen[c] = true; opts.push(rng.pick(P.orients(q, false))); }
      var sh = rng.shuffle(opts), at = sh.indexOf(good), exp = ["かみを まわすつもりで、1つずつ くらべる。", Q(LAB[at]) + "は、まわすと おてほんに ぴったり かさなる。"];
      if (level === "challenge") exp.push(Q(LAB[sh.indexOf(opts[1])]) + "は、うらがえさないと かさならないので ちがう。");
      return prob("まわした かたちを おもいうかべる", "おてほんの かたちを まわすと、ぴったり かさなるのは どれですか。うらがえしては いけません。", [], { kind: "poly-one", params: { cells: base, big: true } },
        picAnswer(sh.map(function (o) { return { kind: "poly-one", params: { cells: o } }; }), at),
        ["まっすぐに ならんだ ますが、いちばん ながい ところを さがしましょう。", "ながい ところの むきを そろえて、のこりの ますが どこに つくかを 見ましょう。", level === "challenge" ? Q(LAB[sh.indexOf(opts[1])]) + "は、うらがえしに なっています。" : "スマホや 本を まわして 見ても いいですよ。"], exp);
    }
  }

  // ---------- きまりと 手じゅん ----------
  function genSeq(level, rng) {
    var n = lv(level, 6, 6, 7), a, d, seq, i, rule, at, e;
    seq = [];
      if (level === "basic") { d = rng.pick([1, 2, 3, 5, 10]); a = rng.range(1, 9); for (i = 0; i < n; i++) seq.push(a + d * i); at = n - 1; rule = d + "ずつ 大きく なっている"; }
      else if (level === "standard") { d = rng.pick([2, 3, 4, 5, 6]) * (rng.chance(0.5) ? 1 : -1); a = d > 0 ? rng.range(2, 20) : rng.range(35, 50); for (i = 0; i < n; i++) seq.push(a + d * i); at = rng.range(1, n - 2); rule = Math.abs(d) + "ずつ " + (d > 0 ? "大きく" : "小さく") + " なっている"; }
      else if (rng.chance(0.5)) { a = rng.range(1, 12); d = rng.range(1, 3); seq = [a]; for (i = 1; i < n; i++) seq.push(seq[i - 1] + d + i - 1); at = rng.range(4, n - 1); rule = "ふえる かずが " + d + "、" + (d + 1) + "、" + (d + 2) + "…と 1ずつ 大きく なっている"; }
      else { d = rng.range(1, 5); do { e = rng.range(1, 5); } while (e === d); a = rng.range(1, 12); seq = [a]; for (i = 1; i < n; i++) seq.push(seq[i - 1] + (i % 2 ? d : e)); at = rng.range(4, n - 1); rule = d + " ふえる、" + e + " ふえる、を くりかえしている"; }
    var show = seq.map(function (v, k) { return k === at ? "?" : String(v); }), ans = seq[at], prev = seq[at - 1], df = ans - prev;
    var k2 = at === 1 ? 2 : 0;
    return prob("かずの ならびの きまりを 見つける", "かずが、ある きまりで ならんでいます。「?」に 入る かずは いくつですか。", [], { kind: "num-table", params: { rows: [show] } }, numAns(ans, ""),
      ["となりの かずと くらべて、いくつ ちがうかを しらべましょう。", seq[k2] + "から " + seq[k2 + 1] + "までは、" + Math.abs(seq[k2 + 1] - seq[k2]) + " " + (seq[k2 + 1] > seq[k2] ? "ふえて" : "へって") + " います。", rule + "ことに 気を つけましょう。"],
      [rule + "。", prev + (df > 0 ? "+" : "-") + Math.abs(df) + "=" + ans + "。「?」は " + ans + "。"]);
  }
  function genRobot(level, rng) {
    var n = lv(level, 4, 5, 5), m = lv(level, 3, 6, 7), D = { U: [-1, 0], D: [1, 0], L: [0, -1], R: [0, 1] }, OP = { U: "D", D: "U", L: "R", R: "L" }, JP = { U: "上", D: "下", L: "左", R: "右" };
    for (;;) {
      var s = [rng.int(n), rng.int(n)], q = s.slice(), mv = "", ok = true;
      while (mv.length < m) { var c = rng.pick(["U", "D", "L", "R"]), nx = [q[0] + D[c][0], q[1] + D[c][1]]; if (nx[0] < 0 || nx[1] < 0 || nx[0] >= n || nx[1] >= n || (mv && OP[c] === mv.charAt(mv.length - 1))) { if (rng.chance(0.05)) { ok = false; break; } continue; } mv += c; q = nx; }
      if (!ok || Math.abs(q[0] - s[0]) + Math.abs(q[1] - s[1]) < 2) continue;
      var back = level === "challenge", target = back ? s : q, other = back ? q : s, spots = [], x, y;
      for (y = 0; y < n; y++) for (x = 0; x < n; x++) { var dist = Math.abs(y - target[0]) + Math.abs(x - target[1]); if (dist > 0 && dist < 4 && !(y === other[0] && x === other[1])) spots.push([y, x]); }
      var pickd = [target].concat(rng.shuffle(spots).slice(0, 3)).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }), at = pickd.indexOf(target), labels = LAB.slice(0, 4);
      var marks = pickd.map(function (p, i) { return [p[0], p[1], labels[i]]; }), way = function (t) { return t.split("").map(function (c) { return JP[c]; }).join("→"); };
      var rev = mv.split("").reverse().map(function (c) { return OP[c]; }).join("");
      return prob(back ? "ぎゃくから たどる" : "めいれいを じゅんに たどる", back ? "ロボットが、下の やじるしの とおりに 左から じゅんに すすむと、いえに つきました。ロボットは はじめ、" + labels.join("・") + "の どこに いましたか。" : "ロボットが、下の やじるしの とおりに 左から じゅんに 1ますずつ すすみます。" + labels.join("・") + "の どこに つきますか。", [],
        { kind: "robot", params: back ? { n: n, goal: q, marks: marks, moves: mv } : { n: n, robot: s, marks: marks, moves: mv } }, { format: "choice", choices: labels, correct: [labels[at]] },
        back ? ["いえから ぎゃくに もどって かんがえましょう。", "さいごの やじるしは「" + JP[mv.charAt(m - 1)] + "」です。もどる ときは、はんたいの「" + JP[rev.charAt(0)] + "」に すすみます。", "いえから「" + way(rev.slice(0, 3)) + "」と もどります。つづきを たどりましょう。"]
          : ["ゆびで 1ますずつ すすんで みましょう。", "はじめは「" + JP[mv.charAt(0)] + "」に 1つ すすみます。", "「" + way(mv.slice(0, m - 1)) + "」まで すすんだら、あと 1つです。"],
        back ? ["いえから、さいごの やじるしを さきに、はんたいむきに もどる。", "「" + way(rev) + "」と もどると、" + Q(labels[at]) + "に つく。", "だから、はじめに いたのは " + Q(labels[at]) + "。"] : ["「" + way(mv) + "」と、1ますずつ すすむ。", "ついた ところは " + Q(labels[at]) + "。"]);
    }
  }

  function reg(id, name, trend, subs, gens) {
    PZ.register({ id: id, name: name, course: "low", trendId: trend, subs: Object.keys(subs), subNames: subs, generate: function (level, rng, sub) { return gens[sub](level, rng); } });
  }
  reg("l_logic", "すいり", "L1", { order: "かけっこの じゅんばん", match: "だれが どれかな" }, { order: genOrder, match: genMatch });
  reg("l_num", "かず", "L2", { line: "れつの なんばん目", pyramid: "たしざんの つみ木" }, { line: genLine, pyramid: genPyramid });
  reg("l_count", "かぞえる", "L3", { cubes: "つみ木は なんこ", ways: "なんとおり" }, { cubes: genCubes, ways: genWays });
  reg("l_shape", "かたち", "L4", { fold: "おって あなを あける", turn: "まわした かたち" }, { fold: genFold, turn: genTurn });
  reg("l_rule", "きまりと 手じゅん", "L5", { seq: "かずの ならび", robot: "ロボットの みち" }, { seq: genSeq, robot: genRobot });
})(typeof window !== "undefined" ? window : globalThis);
