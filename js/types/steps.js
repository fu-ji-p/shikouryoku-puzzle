// T09 手順・操作: 矢印のマス、ランプとスイッチ、計算ボタン
(function (g) {
  "use strict";
  var PZ = g.PZ;
  var DIR = { U: [-1, 0, "上"], D: [1, 0, "下"], L: [0, -1, "左"], R: [0, 1, "右"] }, KEYS = ["U", "D", "L", "R"];

  // ---------- 矢印のマス ----------
  // スタートから矢印どおりに進んだ結果を返す
  function walk(arrows, rows, cols, goal, r, c) {
    var seen = {}, moves = [];
    for (;;) {
      if (r === goal[0] && c === goal[1]) return { end: "goal", moves: moves };
      if (seen[r + "," + c]) return { end: "loop", moves: moves };
      seen[r + "," + c] = true;
      var d = DIR[arrows[r][c]]; moves.push(d[2]); r += d[0]; c += d[1];
      if (r < 0 || c < 0 || r >= rows || c >= cols) return { end: "out", moves: moves };
    }
  }
  function genArrows(level, rng) {
    var size = { basic: 4, standard: 5, challenge: 6 }[level], lenR = { basic: [4, 5], standard: [6, 8], challenge: [9, 12] }[level], nStart = level === "challenge" ? 5 : 4;
    for (;;) {
      var rows = size, cols = size, arrows = [], r, c, i;
      for (r = 0; r < rows; r++) { arrows.push([]); for (c = 0; c < cols; c++) arrows[r].push(rng.pick(KEYS)); }
      var goal = [rng.int(rows), rng.int(cols)], L = rng.range(lenR[0], lenR[1]), path = [goal], used = {}; used[goal.join()] = true;
      var ok = true;
      for (i = 0; i < L && ok; i++) { // ゴールから逆向きに道をのばす
        var cur = path[path.length - 1], opts = [];
        KEYS.forEach(function (k) { var nr = cur[0] - DIR[k][0], nc = cur[1] - DIR[k][1]; if (nr >= 0 && nc >= 0 && nr < rows && nc < cols && !used[nr + "," + nc]) opts.push([nr, nc, k]); });
        if (!opts.length) { ok = false; break; }
        var o = rng.pick(opts); arrows[o[0]][o[1]] = o[2]; used[o[0] + "," + o[1]] = true; path.push([o[0], o[1]]);
      }
      if (!ok) continue;
      var start = path[path.length - 1], others = [];
      for (r = 0; r < rows; r++) for (c = 0; c < cols; c++) {
        if (r === goal[0] && c === goal[1]) continue;
        var w = walk(arrows, rows, cols, goal, r, c);
        if (w.end !== "goal" && w.moves.length >= (level === "basic" ? 2 : 3)) others.push([r, c]);
      }
      if (others.length < nStart - 1) continue;
      var starts = rng.shuffle(others).slice(0, nStart - 1).concat([start]).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
      var labels = PZ.KANA.slice(0, nStart), correct = "", outcomes = [];
      starts.forEach(function (s, k) {
        var w2 = walk(arrows, rows, cols, goal, s[0], s[1]);
        if (w2.end === "goal") correct = labels[k];
        outcomes.push(labels[k] + "から:" + w2.moves.join("→") + (w2.end === "goal" ? "と進んで、★に着く。" : w2.end === "out" ? "と進んで、わくの外に出てしまう。" : "と進むと、前に通ったマスにもどり、同じ所を回り続ける。"));
      });
      var gd = arrows[path[1][0]][path[1][1]], side = { U: "下", D: "上", L: "右", R: "左" }[gd], full = walk(arrows, rows, cols, goal, start[0], start[1]).moves;
      // ★のとなりで★を指す矢印が1つだけだと、逆にたどりやすい。2つ以上あるときは説明を変える
      var into = 0; KEYS.forEach(function (k) { var nr = goal[0] - DIR[k][0], nc = goal[1] - DIR[k][1]; if (nr >= 0 && nc >= 0 && nr < rows && nc < cols && arrows[nr][nc] === k) into++; });
      return {
        skills: ["逆から考える"],
        question: "マスにかかれた矢印の向きに、1マスずつ進みます。" + labels[0] + "〜" + labels[nStart - 1] + "の" + nStart + "つのスタートのうち、★のマスに着けるのはどれですか。ほかのスタートは、わくの外に出るか、同じ所を回り続けます。",
        conditions: [],
        figure: { kind: "arrow-grid", params: { rows: rows, cols: cols, arrows: arrows.map(function (row) { return row.join(""); }), goal: goal, starts: starts.map(function (s, k) { return [s[0], s[1], labels[k]]; }) } },
        answer: { format: "choice", choices: labels, correct: [correct] },
        hints: [
          "スタートを1つずつ試すより、★から逆にたどるほうが早く見つかります。★のとなりのマスで、★を指している矢印をさがしましょう。",
          "★のすぐ" + side + "のマスの矢印(" + DIR[gd][2] + "向き)が、★を指しています。" + (into > 1 ? "★を指す矢印はほかにもあるので、それぞれ逆にたどりましょう。" : "次は、そのマスを指している矢印をさがしましょう。"),
          "正しい道の最後は、「" + full.slice(-3).join("→") + "」と進んで★に着きます。"
        ],
        explanation: ["★から逆にたどる。★を指している矢印のマスをさがし、次にそのマスを指している矢印をさがす、とくり返すと、スタートの" + correct + "に行き着く。"].concat(outcomes).concat(["答えは" + correct + "。"])
      };
    }
  }

  // ---------- ランプとスイッチ ----------
  function genLights(level, rng) {
    var n = { basic: rng.pick([4, 6]), standard: rng.pick([6, 7]), challenge: rng.pick([9, 10]) }[level], kR = { basic: [2, 2], standard: [3, 4], challenge: [4, 6] }[level];
    for (;;) {
      var press = [], i, k = rng.range(kR[0], kR[1]), idx = rng.shuffle(Array.apply(null, { length: n }).map(function (_, j) { return j; })).slice(0, k);
      for (i = 0; i < n; i++) press.push(idx.indexOf(i) >= 0 ? 1 : 0);
      var on = []; for (i = 0; i < n; i++) on.push((press[i] + (i > 0 ? press[i - 1] : 0) + (i < n - 1 ? press[i + 1] : 0)) % 2);
      var lit = PZ.sum(on); if (lit < 2 || lit === n) continue;
      // 1番のスイッチを「おす」「おさない」で分けて、左から順に決める
      var chase = function (x1) {
        var x = [x1], parts = [];
        for (var j = 0; j < n - 1; j++) {
          x.push((on[j] + x[j] + (j > 0 ? x[j - 1] : 0)) % 2);
          parts.push((j + 2) + "番は" + (x[j + 1] ? "おす" : "おさない"));
        }
        var lastOk = (x[n - 1] + x[n - 2]) % 2 === on[n - 1];
        return { x: x, text: parts.join("、"), ok: lastOk };
      };
      var A = chase(press[0]), B = chase(1 - press[0]);
      if (!A.ok || B.ok) continue; // 答えが1つに決まることをたしかめる
      var name = function (v) { return v ? "おす" : "おさない"; }, sol = []; for (i = 0; i < n; i++) if (press[i]) sol.push(String(i + 1));
      var caseText = function (ch) { return "1番を" + name(ch.x[0]) + "とすると:1番のランプから順に消えるように決めていくと、" + ch.text + "。" + (ch.ok ? "最後の" + n + "番のランプも消えて、全部消える。" : "ところが、最後の" + n + "番のランプがついたままになる。"); };
      return {
        skills: ["場合を分けて順に決める", "試行錯誤"],
        question: "ランプが横に" + n + "こならび、それぞれにスイッチがあります。スイッチをおすと、そのランプと両どなりのランプが切りかわります(ついていれば消え、消えていればつきます)。はしのスイッチは、自分ととなりの1こだけが切りかわります。今、黄色のランプがついています。全部のランプを消すには、どのスイッチをおせばよいですか。同じスイッチは2回おしません。おすスイッチを全部選びましょう。",
        conditions: [],
        figure: { kind: "lights", params: { on: on } },
        answer: { format: "pick", choices: on.map(function (_, j) { return String(j + 1); }), unit: "番", correct: sol },
        hints: [
          "おす順番は関係ありません。それぞれのスイッチを「おす」か「おさない」かだけを決めます。まず、左はしの1番のランプに注目しましょう。",
          "1番のランプを切りかえられるのは、1番と2番のスイッチだけです。1番のスイッチを「おす」と決めたら、2番はどうなりますか。次に2番のランプを見て、3番を決めます。",
          "1番のスイッチは「" + name(press[0]) + "」が正解です。ここから、左のランプから順に消えるように決めていきましょう。"
        ],
        explanation: [
          "おす順番は関係がなく、同じスイッチは1回までなので、スイッチごとに「おす」「おさない」を決めればよい。",
          "1番のランプを切りかえられるのは1番と2番のスイッチだけ。1番のスイッチを決めると2番が決まり、2番のランプを見ると3番が決まる。こうして左から順に全部決まる。",
          caseText(A), caseText(B),
          "答えは、" + sol.join("番、") + "番のスイッチ。"
        ]
      };
    }
  }

  // ---------- 計算ボタン ----------
  var OPS = [
    [{ t: "2倍する", f: function (x) { return x * 2; }, inv: "÷2" }, { t: "1をたす", f: function (x) { return x + 1; }, inv: "−1" }],
    [{ t: "2倍する", f: function (x) { return x * 2; }, inv: "÷2" }, { t: "3をたす", f: function (x) { return x + 3; }, inv: "−3" }],
    [{ t: "3倍する", f: function (x) { return x * 3; }, inv: "÷3" }, { t: "1をたす", f: function (x) { return x + 1; }, inv: "−1" }],
    [{ t: "3倍する", f: function (x) { return x * 3; }, inv: "÷3" }, { t: "2をたす", f: function (x) { return x + 2; }, inv: "−2" }],
    [{ t: "2倍する", f: function (x) { return x * 2; }, inv: "÷2" }, { t: "5をたす", f: function (x) { return x + 5; }, inv: "−5" }]
  ];
  function genButtons(level, rng) {
    var stepR = { basic: [3, 4], standard: [5, 6], challenge: [7, 9] }[level], cap = { basic: 40, standard: 150, challenge: 500 }[level];
    for (;;) {
      var oi = rng.int(OPS.length), ops = OPS[oi], s = rng.range(1, 3), dist = {}, prev = {}, q = [s], levels = [[s]]; dist[s] = 0;
      while (q.length) {
        var x = q.shift();
        ops.forEach(function (op, k) { var y = op.f(x); if (y <= cap && dist[y] === undefined) { dist[y] = dist[x] + 1; prev[y] = [x, k]; q.push(y); (levels[dist[y]] = levels[dist[y]] || []).push(y); } });
      }
      var want = rng.range(stepR[0], stepR[1]), cands = (levels[want] || []).filter(function (v) { return v >= cap / 4; });
      if (!cands.length) continue;
      var t = rng.pick(cands), seq = [], v = t;
      while (v !== s) { seq.unshift({ from: prev[v][0], op: ops[prev[v][1]], to: v }); v = prev[v][0]; }
      if (!seq.some(function (e) { return e.op === ops[0]; }) || !seq.some(function (e) { return e.op === ops[1]; })) continue; // 両方のボタンを使う問題にする
      var pathText = s + seq.map(function (e) { return " →(" + e.op.t + ")→ " + e.to; }).join("");
      var before = levels.slice(0, want).reduce(function (a, l) { return a + l.length; }, 0);
      var proof = before <= 28
        ? "これより少ない回数では作れない。作れる数を回数ごとに書き出すと、" + levels.slice(1, want).map(function (l, i) { return (i + 1) + "回で" + l.slice().sort(function (a, b) { return a - b; }).join("、"); }).join("。") + "。この中に" + t + "はない。"
        : "これより少ない回数で作れる数を、1回、2回…と順に全部書き出しても、" + t + "は出てこない(" + t + "より大きくなった数は、もうもどせないので調べなくてよい)。";
      var last = seq[seq.length - 1];
      return {
        skills: ["逆から考える", "回数の少ない方法をさがす"],
        question: "計算ロボットに、はじめ" + s + "を入れます。ロボットには「" + ops[0].t + "」ボタンと「" + ops[1].t + "」ボタンがあります。ボタンを何回かおして、ちょうど" + t + "にします。いちばん少なくて、何回おせばよいですか。",
        conditions: [], figure: null,
        answer: { format: "number", unit: "回", correct: [String(want)] },
        hints: [
          t + "から逆に考えましょう。最後におしたボタンが「" + ops[0].t + "」なら、その前の数は" + t + ops[0].inv + "、「" + ops[1].t + "」なら" + t + ops[1].inv + "です。",
          "数を早く大きくできるのは「" + ops[0].t + "」です。逆にたどるときは、わり切れる所でわると、回数が少なくなりやすいです。ただし、ほかの道もくらべましょう。",
          "いちばん少ない方法の最後は、" + last.from + " →(" + last.op.t + ")→ " + t + " です。" + last.from + "を作る方法を、同じように逆から考えましょう。"
        ],
        explanation: [
          t + "から逆にたどって考える。1つ前の数は、" + ops[0].inv + "した数か、" + ops[1].inv + "した数のどちらか。",
          "いちばん少ない方法の1つは、" + pathText + " で、" + want + "回。",
          proof, "答えは" + want + "回。"
        ],
        check: { ops: oi }
      };
    }
  }

  PZ.register({
    id: "steps", name: "手順・操作", trendId: "T09", trial: true, // お試し中: 「今日の5問」には出さない。保護者の確認が済んだらこの印を外す
    subs: ["arrows", "lights", "buttons"],
    subNames: { arrows: "矢印のマス", lights: "ランプとスイッチ", buttons: "計算ボタン" },
    generate: function (level, rng, sub) { return sub === "arrows" ? genArrows(level, rng) : sub === "lights" ? genLights(level, rng) : genButtons(level, rng); }
  });
})(typeof window !== "undefined" ? window : globalThis);
