// 大人用の型。場合分け・逆算・しらみつぶしを、筋道を立てて行う問題。
(function (g) {
  "use strict";
  var PZ = g.PZ, PEOPLE = ["A", "B", "C", "D", "E", "F", "G"];
  function lv(level, a, b, c) { return level === "basic" ? a : level === "standard" ? b : c; }
  function prob(skills, question, conditions, figure, answer, hints, explanation, extra) {
    var p = { skills: skills, question: question, conditions: conditions, figure: figure, answer: answer, hints: hints, explanation: explanation };
    if (extra) Object.keys(extra).forEach(function (k) { p[k] = extra[k]; });
    return p;
  }
  function numAns(v, unit) { return { format: "number", unit: unit, correct: [String(v)] }; }
  function uniq(a) { return a.filter(function (v, i) { return a.indexOf(v) === i; }); }
  // 候補 all を手がかりでしぼる。いらない手がかりは入れない
  function pickClues(rng, all, cands, lo, hi) {
    var left = all, used = [];
    rng.shuffle(cands).forEach(function (c) { if (left.length > 1) { var nx = left.filter(c[1]); if (nx.length < left.length) { left = nx; used.push(c); } } });
    if (left.length !== 1) return null;
    for (var i = used.length - 1; i >= 0; i--) { var rest = used.filter(function (_, j) { return j !== i; }); if (all.filter(function (a) { return rest.every(function (c) { return c[1](a); }); }).length === 1) used = rest; }
    return used.length >= lo && used.length <= hi ? used : null;
  }
  // しぼりやすい手がかりから順にならべる
  function byPower(all, clues) {
    var left = all, rest = clues.slice(), out = [];
    while (rest.length) { rest.sort(function (a, b) { return left.filter(a[1]).length - left.filter(b[1]).length; }); var c = rest.shift(); left = left.filter(c[1]); out.push([c, left]); }
    return out;
  }

  // ---------- 論理: うそつき ----------
  function genLiar(level, rng) {
    var n = lv(level, 4, 5, 5), names = PEOPLE.slice(0, n);
    for (;;) {
      var st = [], i, k = lv(level, 1, rng.pick([1, 2]), rng.pick([2, 3]));
      for (i = 0; i < n; i++) {
        var others = names.map(function (_, j) { return j; }).filter(function (j) { return j !== i; }), x = rng.pick(others), y = rng.pick(others.filter(function (j) { return j !== x; }));
        st.push({ kind: rng.pick(lv(level, [0, 0, 1, 2], [0, 1, 2, 3, 4], [0, 2, 3, 4, 5, 5])), x: x, y: y, neg: rng.chance(0.5) });
      }
      if (st.some(function (s) { return s.kind === 5 && st[s.x].kind === 5; })) continue;
      var truth = function (i, c) {
        var s = st[i];
        return s.kind === 0 ? c === s.x : s.kind === 1 ? c !== i : s.kind === 2 ? c !== s.x : s.kind === 3 ? c === s.x || c === s.y : s.kind === 4 ? c === i || c === s.x : truth(s.x, c) !== s.neg;
      };
      var text = st.map(function (s, i) {
        var X = names[s.x] + "さん", Y = names[s.y] + "さん";
        return [ "当たりは" + X + "です。", "私は当たりではありません。", X + "は当たりではありません。", "当たりは" + X + "か" + Y + "です。", "当たりは私か" + X + "です。", X + "の言っていることは" + (s.neg ? "うそ" : "本当") + "です。" ][s.kind];
      });
      if (uniq(text).length < n - (level === "basic" ? 1 : 0)) continue;
      var who = names.map(function (_, c) { return names.filter(function (_, i) { return truth(i, c); }); }), hits = who.filter(function (w) { return w.length === k; });
      if (hits.length !== 1 || uniq(who.map(function (w) { return w.length; })).length < 2) continue;
      var ans = who.indexOf(hits[0]);
      var line = function (c) { var w = who[c]; return "当たりが" + names[c] + "さんだとすると、本当のことを言っているのは" + (w.length ? w.join("、") + "の" + w.length + "人" : "0人") + "。" + (w.length === k ? "条件に合う。" : k + "人ではないので合わない。"); };
      return prob(["1人ずつ仮定して確かめる"], n + "人のうち1人だけが当たりくじを引きました。" + n + "人は次のように言っています。本当のことを言っているのは" + k + "人だけで、ほかの人はうそを言っています。当たりくじを引いたのはだれですか。",
        text.map(function (t, i) { return names[i] + "さん「" + t + "」"; }), null, { format: "choice", choices: names, correct: [names[ans]] },
        ["「当たりはこの人」と1人ずつ仮定して、それぞれの発言が本当かうそかを表にしましょう。", "本当の発言がちょうど" + k + "人になる仮定をさがします。", line(ans === 0 ? 1 : 0)],
        names.map(function (_, c) { return line(c); }).concat(["答えは" + names[ans] + "さん。"]), { plainConditions: true });
    }
  }
  // ---------- 論理: ならび順 ----------
  function genOrder(level, rng) {
    var n = lv(level, 5, 6, 7), names = PEOPLE.slice(0, n), all = PZ.perms(names), P = function (o, x) { return o.indexOf(x); };
    for (;;) {
      var t = rng.pick(all), cands = [], direct = [];
      names.forEach(function (a) {
        var pa = P(t, a);
        direct.push([a + "は左から" + (pa + 1) + "番目です。", function (o) { return P(o, a) === pa; }]);
        if (pa > 0 && pa < n - 1) cands.push([a + "は、左はしでも右はしでもありません。", function (o) { var q = P(o, a); return q > 0 && q < n - 1; }]);
        names.forEach(function (b) {
          var d = Math.abs(P(t, b) - pa);
          if (a < b) {
            if (d === 1) cands.push([a + "と" + b + "は、となりどうしです。", function (o) { return Math.abs(P(o, a) - P(o, b)) === 1; }]);
            else { cands.push([a + "と" + b + "は、となりどうしではありません。", function (o) { return Math.abs(P(o, a) - P(o, b)) !== 1; }]); cands.push([a + "と" + b + "の間には、ちょうど" + (d - 1) + "人います。", function (o) { return Math.abs(P(o, a) - P(o, b)) === d; }]); }
          }
          if (a !== b && P(t, b) - pa >= 2) cands.push([a + "は" + b + "より左にいます。", function (o) { return P(o, a) < P(o, b); }]);
        });
      });
      var clues = pickClues(rng, all, cands.concat(level === "basic" ? rng.shuffle(direct).slice(0, 1) : []), lv(level, 3, 4, 5), lv(level, 4, 5, 7));
      if (!clues) continue;
      var known = {}, exp = byPower(all, clues).map(function (q) {
        var left = q[1], now = names.filter(function (x) { return !known[x] && left.every(function (o) { return P(o, x) === P(left[0], x); }); });
        now.forEach(function (x) { known[x] = true; });
        return "「" + q[0][0].replace("。", "") + "」" + (now.length ? "から、" + now.map(function (x) { return x + "は左から" + (P(left[0], x) + 1) + "番目"; }).join("、") + "と決まる。" : "で、残りは" + left.length + "通りにしぼられる。");
      });
      var labels = names.map(function (_, i) { return (i + 1) + "番目"; });
      return prob(["強い手がかりから場所を決める", "場合分け"], names.join("、") + "の" + n + "人が横1列にならんでいます。次のことから、左から順にならび方を決めましょう。", clues.map(function (c) { return c[0]; }), { kind: "slots", params: { labels: labels } },
        { format: "order", items: names, labels: labels, correct: t },
        ["「間にちょうど何人」「となりどうし」のように、2人の場所をまとめて決められる手がかりから使いましょう。", "置ける場所が少ない組を先に置き、場合分けして、ほかの手がかりと合わないものを消します。", exp[0]], exp.concat(["左から、" + t.join("、") + "の順。"]));
    }
  }

  // ---------- 数: 数当て ----------
  function genCode(level, rng) {
    var d = lv(level, 3, 3, 4), PL = d === 3 ? ["百の位", "十の位", "一の位"] : ["千の位", "百の位", "十の位", "一の位"], lo = d === 3 ? 100 : 1000, all = [], v;
    var dg = function (v) { return String(v).split("").map(Number); }, rev = function (v) { return Number(String(v).split("").reverse().join("")); }, mul = function (q) { return q.reduce(function (a, b) { return a * b; }, 1); };
    for (v = lo; v < lo * 10; v++) all.push(v);
    for (;;) {
      var N = rng.range(lo, lo * 10 - 1), ds = dg(N), cands = [], S = PZ.sum(ds), Pr = mul(ds);
      cands.push(["各位の数の和は" + S + "です。", function (v) { return PZ.sum(dg(v)) === S; }]);
      if (Pr > 0) cands.push(["各位の数の積は" + Pr + "です。", function (v) { return mul(dg(v)) === Pr; }]);
      ds.forEach(function (_, i) {
        ds.forEach(function (_, j) {
          if (i >= j) return;
          var k = ds[i] - ds[j], hi = k >= 0 ? i : j, lw = k >= 0 ? j : i, ak = Math.abs(k);
          if (k === 0) cands.push([PL[i] + "と" + PL[j] + "は同じ数です。", function (v) { var q = dg(v); return q[i] === q[j]; }]);
          else cands.push([PL[hi] + "は" + PL[lw] + "より" + ak + "大きい数です。", function (v) { var q = dg(v); return q[hi] - q[lw] === ak; }]);
          if (ds[lw] > 0 && ds[hi] === 2 * ds[lw]) cands.push([PL[hi] + "は" + PL[lw] + "の2倍です。", function (v) { var q = dg(v); return q[hi] === 2 * q[lw]; }]);
        });
      });
      [3, 4, 6, 7, 8, 9, 11, 13].forEach(function (m) { if (N % m === 0) cands.push(["この数は" + m + "の倍数です。", function (v) { return v % m === 0; }]); });
      if (uniq(ds).length === d) cands.push(["各位の数はすべてちがいます。", function (v) { return uniq(dg(v)).length === d; }]);
      if (ds[d - 1] > 0) { var D = rev(N) - N; cands.push([D === 0 ? "数字を逆の順にならべても、同じ数になります。" : "数字を逆の順にならべた数は、もとの数より" + Math.abs(D) + (D > 0 ? "大きく" : "小さく") + "なります。", function (v) { return rev(v) - v === D; }]); }
      if (level !== "challenge") { var w = rng.pick([200, 300]), X = Math.max(lo - 1, N - rng.range(1, w - 1)), Y = X + w; cands.push(["この数は" + X + "より大きく、" + Y + "より小さい数です。", function (v) { return v > X && v < Y; }]); }
      var clues = pickClues(rng, all, cands, lv(level, 2, 3, 4), lv(level, 3, 4, 5));
      if (!clues) continue;
      var exp = byPower(all, clues).map(function (q, i) { var l = q[1]; return (i ? "そのうち" : "") + "「" + q[0][0].replace("。", "") + "」に" + (i ? "も" : "") + "合う数は" + l.length + "こ" + (l.length <= 8 ? "(" + l.join("、") + ")" : "") + "。"; });
      return prob(["条件の強いものからしぼる", "書き出して確かめる"], d + "けたの整数があります。次のことがすべて成り立つとき、この整数はいくつですか。", clues.map(function (c) { return c[0]; }), null, numAns(N, ""),
        ["いちばん候補を減らせる条件から使いましょう。", exp[0], exp.length > 2 ? exp[1] : "残った候補を書き出し、ほかの条件に合うかを1つずつ確かめましょう。"], exp.concat(["答えは" + N + "。"]));
    }
  }
  // ---------- 数: 3種類の組み合わせ ----------
  function genMix(level, rng) {
    var th = rng.pick([
      { names: ["子ども", "学生", "大人"], u: "人", each: "円", vals: [[300, 500, 800], [200, 500, 900], [400, 600, 1100], [300, 700, 1200]],
        q: function (p, N, T) { return "ある博物館の入場料は、子ども" + p[0] + "円、学生" + p[1] + "円、大人" + p[2] + "円です。ある日の入場者は合わせて" + N + "人で、入場料の合計は" + T + "円でした。子ども、学生、大人はそれぞれ1人以上います。それぞれ何人でしたか。"; } },
      { names: ["小箱", "中箱", "大箱"], u: "箱", each: "こ", vals: [[4, 6, 9], [3, 5, 8], [6, 8, 12], [5, 8, 12]],
        q: function (p, N, T) { return "おかしを箱につめました。小箱には" + p[0] + "こ、中箱には" + p[1] + "こ、大箱には" + p[2] + "こ入ります。箱は合わせて" + N + "箱で、どの箱もいっぱいにつめると、おかしはちょうど" + T + "こ入りました。小箱、中箱、大箱はそれぞれ1箱以上あります。それぞれ何箱ですか。"; } }
    ]), nm = th.names, u = th.u;
    for (;;) {
      var p = rng.pick(th.vals), N = lv(level, rng.range(8, 12), rng.range(10, 18), rng.range(12, 25)), a = rng.range(1, N - 2), b = rng.range(1, N - 1 - a), cnt = [a, b, N - a - b], T = cnt[0] * p[0] + cnt[1] * p[1] + cnt[2] * p[2];
      var rels = [];
      [[0, 1], [0, 2], [1, 2], [1, 0], [2, 0], [2, 1]].forEach(function (ij) {
        var i = ij[0], j = ij[1], k = cnt[j] - cnt[i], m = cnt[i] + cnt[j];
        if (level === "basic") {
          if (i < j && k === 0) rels.push([nm[i] + "と" + nm[j] + "は同じ数です。", function (c) { return c[i] === c[j]; }]);
          if (cnt[j] === 2 * cnt[i]) rels.push([nm[j] + "は" + nm[i] + "のちょうど2倍です。", function (c) { return c[j] === 2 * c[i]; }]);
        } else if (level === "standard") {
          if (k > 0) rels.push([nm[j] + "は" + nm[i] + "より" + k + u + "多い。", function (c) { return c[j] - c[i] === k; }]);
          if (i < j) rels.push([nm[i] + "と" + nm[j] + "を合わせると" + m + u + "です。", function (c) { return c[i] + c[j] === m; }]);
        }
      });
      if (level !== "challenge" && !rels.length) continue;
      var rel = level === "challenge" ? null : rng.pick(rels), d1 = p[1] - p[0], d2 = p[2] - p[0], base = p[0] * N, diff = T - base, E = [], y, x;
      for (y = 0; y * d2 <= diff; y++) { x = (diff - y * d2) / d1; if (x === Math.floor(x) && N - x - y >= 0) E.push([N - x - y, x, y]); }
      var ok = function (c) { return c[0] > 0 && c[1] > 0 && c[2] > 0 && (!rel || rel[1](c)); }, pos = E.filter(function (c) { return c[0] > 0 && c[1] > 0 && c[2] > 0; });
      if (E.length > 8 || E.filter(ok).length !== 1 || (rel ? pos.length < 2 : E.length < 3)) continue;
      var exp = ["全部が" + nm[0] + "だとすると、" + p[0] + "×" + N + "=" + base + th.each + "。実際との差は " + T + "-" + base + "=" + diff + th.each + "。",
        nm[0] + "1" + u + "を" + nm[1] + "に変えると" + d1 + th.each + "、" + nm[2] + "に変えると" + d2 + th.each + "ふえる。" + d1 + "×(" + nm[1] + "の数)+" + d2 + "×(" + nm[2] + "の数)=" + diff + " になる組を、" + nm[2] + "の数が小さい順に全部調べる。"];
      E.forEach(function (c) { exp.push(nm[2] + c[2] + "、" + nm[1] + c[1] + "、" + nm[0] + c[0] + " → " + (c[0] && c[1] && c[2] ? (rel && !rel[1](c) ? "「" + rel[0].replace("。", "").replace("です", "") + "」に合わない。" : "すべての条件に合う。") : "0があるので合わない。")); });
      exp.push("答えは、" + nm.map(function (s, i) { return s + cnt[i] + u; }).join("、") + "。");
      return prob(["かりに全部を1種類にして差を考える", "もれなく調べる"], th.q(p, N, T), rel ? [rel[0]] : [], null,
        { format: "multi", fields: nm.map(function (s) { return { label: s, unit: u }; }), correct: cnt.map(String) },
        ["かりに全部が" + nm[0] + "だったとして合計を出し、実際の合計との差を考えましょう。", exp[0], nm[1] + "に変えると" + d1 + th.each + "、" + nm[2] + "に変えると" + d2 + th.each + "ふえます。差の" + diff + th.each + "を作る組み合わせを、全部書き出しましょう。"], exp, { plainConditions: true });
    }
  }

  // ---------- 場合の数: 道順 ----------
  function countPaths(W, H, blocked, node) {
    var cut = {}, n = [], x, y; blocked.forEach(function (e) { cut[e.join(",")] = true; });
    for (x = 0; x <= W; x++) { n.push([]); for (y = 0; y <= H; y++) {
      var v = x === 0 && y === 0 ? 1 : (x > 0 && !cut[(x - 1) + "," + y + ",h"] ? n[x - 1][y] : 0) + (y > 0 && !cut[x + "," + (y - 1) + ",v"] ? n[x][y - 1] : 0);
      n[x].push(node && node[0] === x && node[1] === y ? 0 : v);
    } }
    return n;
  }
  function genPaths(level, rng) {
    var W = lv(level, 4, 4, 5), H = lv(level, 3, 4, 4), nb = lv(level, 1, 2, rng.pick([2, 3])), range = lv(level, [8, 30], [15, 60], [20, 110]);
    for (;;) {
      var blocked = [], seen = {}, node = null;
      while (blocked.length < nb) { var e = rng.chance(0.5) ? [rng.int(W), rng.range(0, H), "h"] : [rng.range(0, W), rng.int(H), "v"]; if (!seen[e.join()]) { seen[e.join()] = true; blocked.push(e); } }
      if (level === "challenge" && rng.chance(0.6)) node = [rng.range(1, W - 1), rng.range(1, H - 1)];
      var n = countPaths(W, H, blocked, node), ans = n[W][H];
      if (ans < range[0] || ans > range[1]) continue;
      // どの通行止めも、答えを変えるものだけにする
      if (blocked.some(function (_, i) { return countPaths(W, H, blocked.filter(function (_, j) { return j !== i; }), node)[W][H] === ans; }) || (node && countPaths(W, H, blocked, null)[W][H] === ans)) continue;
      var mx = Math.floor(W / 2), my = Math.floor(H / 2), fig = { w: W, h: H, blocked: blocked, node: node };
      return prob(["交差点ごとに行き方の数を書きこむ"], "図のような道があります。SからGまで、遠回りをしないで(右か上にだけ進んで)行く行き方は、全部で何通りありますか。赤い×の道は通れません。" + (node ? "黒くぬった交差点も通れません。" : ""), [],
        { kind: "lattice", params: fig }, numAns(ans, "通り"),
        ["それぞれの交差点に、「Sからそこまでの行き方の数」を書きこんでいきましょう。", "ある交差点までの行き方の数は、左の交差点の数と下の交差点の数の和です。通れない道からは足しません。", "Sから右に" + mx + "、上に" + my + "進んだ交差点までは" + n[mx][my] + "通りです。"],
        ["それぞれの交差点に、Sからそこまでの行き方の数を書きこむ。", "ある交差点の数は、左の交差点の数と下の交差点の数の和。通れない道の先からは足さず、通れない交差点は0とする。", "書きこむと下の図のようになり、Gは" + ans + "。答えは" + ans + "通り。"],
        { explainFigure: { kind: "lattice", params: { w: W, h: H, blocked: blocked, node: node, nums: n } } });
    }
  }
  // ---------- 場合の数: ならべ方 ----------
  var CONDS = {
    apart: ["同じ文字がとなり合わないようにならべます。", function (s) { for (var i = 1; i < s.length; i++) if (s[i] === s[i - 1]) return false; return true; }],
    pairA: ["2枚のAがとなり合うようにならべます。", function (s) { return s.indexOf("AA") >= 0; }],
    ends: ["左はしと右はしが同じ文字になるようにならべます。", function (s) { return s[0] === s[s.length - 1]; }],
    notA: ["左はしがAにならないようにならべます。", function (s) { return s[0] !== "A"; }],
    once: ["同じ文字がとなり合う所が、ちょうど1か所だけになるようにならべます。", function (s) { var k = 0; for (var i = 1; i < s.length; i++) if (s[i] === s[i - 1]) k++; return k === 1; }]
  };
  function arrangements(set) {
    var out = [], cnt = {}, ks; set.split("").forEach(function (c) { cnt[c] = (cnt[c] || 0) + 1; }); ks = Object.keys(cnt).sort();
    (function rec(s) { if (s.length === set.length) { out.push(s); return; } ks.forEach(function (c) { if (cnt[c]) { cnt[c]--; rec(s + c); cnt[c]++; } }); })("");
    return out;
  }
  function genArrange(level, rng) {
    for (;;) {
      var set = rng.pick(lv(level, ["AABC", "AABB", "AABBC", "AAABC", "AABCD", "AAABB"], ["AABBC", "AAABC", "AABCD", "AABBCC", "AAABB", "AAABBC", "AABBCD"], ["AABBCC", "AAABBC", "AABBCD", "AAABBCC", "AABBCCD", "AAABCD", "AAABBCD"])), key = rng.pick(lv(level, ["pairA", "notA", "ends", "apart"], ["apart", "pairA", "ends", "once", "notA"], ["apart", "ends", "once"]));
      if (key === "pairA" && set.split("A").length !== 3) continue;
      var allA = arrangements(set), good = allA.filter(CONDS[key][1]), ans = good.length, r = lv(level, [2, 14], [6, 40], [20, 200]);
      if (ans < r[0] || ans > r[1] || ans === allA.length) continue;
      var heads = uniq(set.split("")), by = heads.map(function (h) { return good.filter(function (s) { return s[0] === h; }).length; });
      var parts = heads.map(function (h, i) { return "左はしが" + h + "のとき" + by[i] + "通り"; });
      return prob(["左はしの文字で場合分けする", "もれなく数える"], set.split("").join("、") + "の" + set.length + "枚のカードを横1列にならべます。" + CONDS[key][0] + "ならべ方は全部で何通りありますか。同じ文字のカードは区別しません。", [],
        { kind: "cards", params: { cards: set.split("") } }, numAns(ans, "通り"),
        ["左はしの文字で場合分けして、条件に合うならべ方を順に書き出しましょう。", parts[0] + "あります。", parts.length > 2 ? parts[1] + "あります。" : "条件を考えずにならべると、全部で" + allA.length + "通りあります。"],
        ["条件を考えずにならべると、全部で" + allA.length + "通り。このうち条件に合うものを、左はしの文字で分けて数える。", parts.join("、") + "。" + (ans <= 12 ? "(" + good.join("、") + ")" : ""), by.join("+") + "=" + ans + "。答えは" + ans + "通り。"]);
    }
  }

  // ---------- 図形: 3方向から見た図 ----------
  function minStack(top, front, side) {
    var cells = [], best = null, R = top.length, C = top[0].length;
    top.forEach(function (row, r) { row.forEach(function (v, c) { if (v) cells.push([r, c, Math.min(front[c], side[r])]); }); });
    (function rec(i, cur, sum) {
      if (best && sum + cells.length - i >= best.sum) return;
      if (i === cells.length) {
        for (var c = 0; c < C; c++) { var m = 0; cells.forEach(function (q, k) { if (q[1] === c) m = Math.max(m, cur[k]); }); if (m !== front[c]) return; }
        for (var r = 0; r < R; r++) { var m2 = 0; cells.forEach(function (q, k) { if (q[0] === r) m2 = Math.max(m2, cur[k]); }); if (m2 !== side[r]) return; }
        best = { sum: sum, cur: cur.slice() }; return;
      }
      for (var v = 1; v <= cells[i][2]; v++) { cur.push(v); rec(i + 1, cur, sum + v); cur.pop(); }
    })(0, [], 0);
    var h = top.map(function (row) { return row.map(function () { return 0; }); }); cells.forEach(function (q, k) { h[q[0]][q[1]] = best.cur[k]; });
    return { sum: best.sum, h: h };
  }
  function genViews(level, rng) {
    var R = 3, C = 3, maxH = lv(level, 3, 3, 4), pEmpty = lv(level, 0, 0.15, 0.25);
    for (;;) {
      var h = [], r, c; for (r = 0; r < R; r++) { h.push([]); for (c = 0; c < C; c++) h[r].push(rng.chance(pEmpty) ? 0 : rng.range(1, maxH)); }
      var top = h.map(function (row) { return row.map(function (v) { return v ? 1 : 0; }); }), side = h.map(function (row) { return Math.max.apply(null, row); }), front = [0, 1, 2].map(function (c) { return Math.max(h[0][c], h[1][c], h[2][c]); });
      if (side.indexOf(0) >= 0 || front.indexOf(0) >= 0 || uniq(front.concat(side)).length < 2) continue;
      var maxG = h.map(function (row, r) { return row.map(function (v, c) { return v ? Math.min(front[c], side[r]) : 0; }); }), mx = PZ.sum(maxG.map(PZ.sum)), mn = minStack(top, front, side), spots = PZ.sum(top.map(PZ.sum));
      if (mx === mn.sum || mx - mn.sum < lv(level, 1, 3, 5)) continue;
      var tbl = function (gr) { return { kind: "num-table", params: { rows: gr.slice().reverse().map(function (row) { return row.map(function (v) { return v ? String(v) : "-"; }); }) } }; };
      var intro = "同じ大きさの立方体を積んだ立体を、真上・正面・右横から見ると、図のようになりました。", f = "正面から見た列の高さ(左から" + front.join("、") + ")", s = "右横から見た行の高さ(手前から" + side.join("、") + ")";
      var eMax = ["真上から見て立方体がある場所は" + spots + "か所。それぞれの場所は、" + f + "と、" + s + "の、小さいほうまで積める。", "その高さを全部たすと" + mx + "こ。"];
      var eMin = ["真上から見て立方体がある" + spots + "か所には、少なくとも1こずつ必要。", "各列・各行の高さは、どこか1か所でその高さになっていればよい。同じ高さの列と行は、交わる場所の1か所でかねると少なくてすむ。", "残りの場所を1こにすると、たとえば下の表の積み方になり、" + mn.sum + "こ。(表は真上から見た場所ごとの高さ。上が奥。)"];
      var h1 = "真上から見た図のそれぞれの場所に、積める高さを書きこんで考えましょう。", fig = { kind: "views", params: { top: top, front: front, side: side } };
      if (level === "basic") return prob(["3方向の図を1つの表にまとめる"], intro + "立方体は、いちばん多くて何こ使われていますか。", [], fig, numAns(mx, "こ"),
        [h1, "それぞれの場所は、正面から見た列の高さと、右横から見た行の高さの、小さいほうまで積めます。", "いちばん手前の行は、左から" + maxG[0].map(function (v) { return v + "こ"; }).join("、") + "まで積めます。"], eMax.concat(["答えは" + mx + "こ。(下の表は、真上から見た場所ごとの高さ。上が奥。)"]), { explainFigure: tbl(maxG) });
      if (level === "standard") return prob(["3方向の図を1つの表にまとめる", "かねられる所をさがす"], intro + "立方体は、いちばん少なくて何こ使われていますか。", [], fig, numAns(mn.sum, "こ"),
        [h1, "立方体がある" + spots + "か所には、少なくとも1こずつ必要です。", "列の高さと行の高さが同じ所は、交わる1か所でまとめて高くできます。"], eMin.concat(["答えは" + mn.sum + "こ。"]), { explainFigure: tbl(mn.h) });
      return prob(["3方向の図を1つの表にまとめる", "かねられる所をさがす"], intro + "使われている立方体の数は、いちばん少なくて何こ、いちばん多くて何こですか。", [], fig,
        { format: "multi", fields: [{ label: "いちばん少ない", unit: "こ" }, { label: "いちばん多い", unit: "こ" }], correct: [String(mn.sum), String(mx)] },
        [h1, "多い場合は、それぞれの場所を、列の高さと行の高さの小さいほうまで積みます。全部で" + mx + "こです。", "少ない場合は、列の高さと行の高さが同じ所を、交わる1か所でかねます。"], ["【多い場合】" + eMax[0], eMax[1], "【少ない場合】" + eMin[0], eMin[1], eMin[2], "答えは、いちばん少なくて" + mn.sum + "こ、いちばん多くて" + mx + "こ。"], { explainFigure: tbl(mn.h) });
    }
  }
  // ---------- 図形: 色をぬった直方体 ----------
  function genPaint(level, rng) {
    for (;;) {
      var a = rng.range(3, lv(level, 5, 5, 6)), b = rng.range(3, lv(level, 5, 5, 6)), c = rng.range(3, lv(level, 4, 4, 5)), k = rng.pick(lv(level, [1, 2], [0, 1, 2], [0, 1, 2])), floor = level !== "basic", wall = level === "challenge";
      var layer = [], x, y, z;
      for (z = c - 1; z >= 0; z--) { var n = 0; for (x = 0; x < b; x++) for (y = 0; y < a; y++) {
        var f = (x === 0 && !wall ? 1 : 0) + (x === b - 1 ? 1 : 0) + (y === 0 ? 1 : 0) + (y === a - 1 ? 1 : 0) + (z === c - 1 ? 1 : 0) + (z === 0 && !floor ? 1 : 0);
        if (f === k) n++;
      } layer.push(n); }
      var ans = PZ.sum(layer); if (ans < 2 || (level === "basic" && a === b && b === c)) continue;
      var how = !floor ? "この直方体の表面全部(底の面もふくむ6つの面)に色をぬりました。" : !wall ? "この直方体をゆかに置いたまま、底の面以外の5つの面に色をぬりました。" : "この直方体をゆかに置き、側面の1つ(たて" + a + "こ×高さ" + c + "だんの面)をかべにぴったり付けたまま、外から見える4つの面に色をぬりました。";
      var what = k === 0 ? "どの面にも色がぬられていない小さな立方体" : "ちょうど" + k + "つの面に色がぬられた小さな立方体";
      var lines = layer.map(function (n, i) { return "上から" + (i + 1) + "だん目は" + n + "こ。"; });
      return prob(["段ごとに分けて数える", "角・辺・内側で分ける"], "小さな立方体を、たて" + a + "こ、横" + b + "こ、高さ" + c + "だんにすきまなく積んで、直方体を作りました。" + how + what + "は何こありますか。", [], null, numAns(ans, "こ"),
        ["段ごとに分け、各段を真上から見た図をかいて、それぞれの立方体が何面ぬられるかを書きこみましょう。", lines[0].replace("。", "") + "です。", "上から2だん目は" + layer[1] + "こです。" + (floor ? "いちばん下の段は、底の面がぬられないことに注意しましょう。" : "いちばん下の段は、いちばん上の段と同じ数になります。")],
        ["段ごとに、真上から見た図で角・辺・内側に分けて、色がぬられる面の数を調べる。" + (wall ? "かべに付いた面と底の面は数えない。" : floor ? "底の面は数えない。" : "")].concat(lines).concat([layer.join("+") + "=" + ans + "。答えは" + ans + "こ。"]));
    }
  }

  // ---------- 手順: 水をはかる ----------
  function pour(a, b, c, first) { // first の容器をくんで、もう一方へ移すことをくり返す。[A, B, 操作] の一覧
    var cap = [a, b], w = [0, 0], o = 1 - first, steps = [], nm = function (i) { return cap[i] + "Lの容器"; };
    while (steps.length < 40) {
      var op;
      if (w[first] === 0) { w[first] = cap[first]; op = nm(first) + "をいっぱいにする"; }
      else if (w[o] === cap[o]) { w[o] = 0; op = nm(o) + "の水を全部すてる"; }
      else { var t = Math.min(w[first], cap[o] - w[o]); w[first] -= t; w[o] += t; op = nm(first) + "から" + nm(o) + "へ移す"; }
      steps.push([w[0], w[1], op]);
      if (w[0] === c || w[1] === c) return steps;
    }
    return null;
  }
  function jugBfs(a, b, c) {
    var dist = { "0,0": 0 }, q = [[0, 0]];
    while (q.length) {
      var s = q.shift(), x = s[0], y = s[1], d = dist[x + "," + y]; if (x === c || y === c) return d;
      var t1 = Math.min(x, b - y), t2 = Math.min(y, a - x);
      [[a, y], [x, b], [0, y], [x, 0], [x - t1, y + t1], [x + t2, y - t2]].forEach(function (n) { var k = n[0] + "," + n[1]; if (!(k in dist)) { dist[k] = d + 1; q.push(n); } });
    }
    return null;
  }
  function genJugs(level, rng) {
    var r = lv(level, [4, 5], [6, 8], [9, 14]);
    for (;;) {
      var a = rng.range(3, lv(level, 7, 9, 11)), b = rng.range(a + 1, lv(level, 9, 12, 14)), c = rng.range(1, b - 1);
      if (c === a) continue;
      var s0 = pour(a, b, c, 0), s1 = pour(a, b, c, 1), best = jugBfs(a, b, c);
      if (!s0 || !s1 || best === null || best < r[0] || best > r[1] || Math.min(s0.length, s1.length) !== best || s0.length === s1.length) continue;
      var win = s0.length < s1.length ? s0 : s1, lose = win === s0 ? s1 : s0, st = function (q) { return "(" + q[0] + "L, " + q[1] + "L)"; }, fw = win === s0 ? a : b, fl = win === s0 ? b : a;
      return prob(["決まった操作をくり返して調べる", "2つのやり方をくらべる"], a + "Lの容器と" + b + "Lの容器が1つずつあります。水は水道からいくらでも使えます。次の3種類の操作だけを使って、どちらかの容器にちょうど" + c + "Lの水を作ります。操作は、いちばん少なくて何回必要ですか。",
        ["1つの容器を水でいっぱいにする。", "1つの容器の水を全部すてる。", "一方の容器の水を、もう一方がいっぱいになるか、自分が空になるまで移す。"], null, numAns(best, "回"),
        ["「一方をいっぱいにして、もう一方へ移す。移す先がいっぱいになったらすてる」をくり返します。どちらの容器をくむかで、回数が変わります。", "容器の中身を(" + a + "Lの容器, " + b + "Lの容器)の順に書いて、表にしましょう。" + fw + "Lの容器をくむやり方では、" + win.slice(0, 3).map(st).join("→") + "…と進みます。", fl + "Lの容器をくむやり方では、" + lose.length + "回かかります。もう一方のやり方も調べましょう。"],
        ["容器の中身を(" + a + "Lの容器, " + b + "Lの容器)と書く。むだのないやり方は、「" + a + "Lの容器をくんで移す」か「" + b + "Lの容器をくんで移す」のくり返しの2つ。", fw + "Lの容器をくむやり方: " + win.map(function (q, i) { return (i + 1) + "回目 " + q[2] + st(q); }).join("、") + "。" + win.length + "回で" + c + "Lができる。", fl + "Lの容器をくむやり方では" + lose.length + "回かかる。", "少ないほうは" + best + "回。答えは" + best + "回。"]);
    }
  }
  // ---------- 手順: 石取りゲーム ----------
  function genStones(level, rng) {
    for (;;) {
      var k = rng.range(4, 6), M = lv(level, rng.pick([[1, 2, 3], [1, 2]]), Array.apply(null, { length: k }).map(function (_, i) { return i + 1; }), rng.pick([[1, 3, 4], [1, 2, 5], [1, 4], [1, 2, 4], [1, 4, 5], [1, 3, 6], [1, 2, 6]]));
      var N = lv(level, rng.range(10, 25), rng.range(20, 50), rng.range(15, 40)), mis = level !== "basic" && rng.chance(lv(level, 0, 0.5, 0.35)), win = [mis], n;
      for (n = 1; n <= N; n++) win.push(M.some(function (m) { return m <= n && !win[n - m]; }));
      var first = M.filter(function (m) { return m <= N && !win[N - m]; });
      if (first.length !== 1) continue;
      var lose = []; for (n = 1; n < N; n++) if (!win[n]) lose.push(n);
      var seq = M.length === M[M.length - 1], take = seq ? "1こから" + M.length + "こまでのどれか" : M.map(function (m) { return m + "こ"; }).join("、") + "のどれか";
      var note = seq && !mis ? "(" + (M.length + 1) + "の倍数)" : seq ? "(" + (M.length + 1) + "で割ると1あまる数)" : "";
      return prob(["小さい数から順に調べる", "相手を必ず負ける数に追いこむ"], "石が" + N + "こあります。2人が交代で石を取ります。1回に取れるのは、" + take + "です。最後の石を取った人が" + (mis ? "負け" : "勝ち") + "です。先に取る人が必ず勝つには、最初に何こ取ればよいですか。", [], null, numAns(first[0], "こ"),
        ["石が少ないときから考えます。残り1こ、2こ、3こ…で自分の番が来たとき、勝てるか負けるかを順に調べましょう。", "自分の番で残っていると必ず負ける数は、小さいほうから" + lose.slice(0, 3).join("、") + "…です。", "相手の番に「必ず負ける数」を残せば勝てます。" + N + "こから1回で作れるものをさがしましょう。"],
        ["「自分の番でその数が残っていると、相手がうまく取れば必ず負ける数」を、小さい数から順に調べる。どの取り方をしても相手に「勝てる数」を渡してしまう数が、それに当たる。", "調べると、" + lose.join("、") + note + "。", N + "こから" + first[0] + "こ取ると、相手に" + (N - first[0]) + "こを残せる。" + (M.length > 1 ? "ほかの取り方では、相手に勝てる数を渡してしまう。" : ""), "答えは" + first[0] + "こ。"]);
    }
  }

  function reg(id, name, trend, subs, gens) {
    PZ.register({ id: id, name: name, course: "adult", trendId: trend, subs: Object.keys(subs), subNames: subs, generate: function (level, rng, sub) { return gens[sub](level, rng); } });
  }
  reg("a_logic", "論理", "A1", { liar: "本当とうそ", order: "ならび順" }, { liar: genLiar, order: genOrder });
  reg("a_num", "数", "A2", { code: "数当て", mix: "3種類の組み合わせ" }, { code: genCode, mix: genMix });
  reg("a_count", "場合の数", "A3", { paths: "道順", arrange: "ならべ方" }, { paths: genPaths, arrange: genArrange });
  reg("a_space", "図形・空間", "A4", { views: "3方向から見た図", paint: "色をぬった直方体" }, { views: genViews, paint: genPaint });
  reg("a_steps", "手順・戦略", "A5", { jugs: "水をはかる", stones: "石取りゲーム" }, { jugs: genJugs, stones: genStones });
})(typeof window !== "undefined" ? window : globalThis);
