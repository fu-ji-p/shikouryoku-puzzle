// T07 立体・空間: 箱を転がす、積み木をぬる、立方体をくりぬく
(function (g) {
  "use strict";
  var PZ = g.PZ;

  // ---------- 箱を転がす ----------
  var DIRS = {
    R: { d: [1, 0], name: "右", src: "左" }, L: { d: [-1, 0], name: "左", src: "右" },
    F: { d: [0, 1], name: "手前", src: "おく" }, B: { d: [0, -1], name: "おく", src: "手前" }
  };
  // 箱の向き s = [上, 下, 手前, おく, 左, 右]
  function roll(s, dir) {
    if (dir === "R") return [s[4], s[5], s[2], s[3], s[1], s[0]];
    if (dir === "L") return [s[5], s[4], s[2], s[3], s[0], s[1]];
    if (dir === "F") return [s[3], s[2], s[0], s[1], s[4], s[5]];
    return [s[2], s[3], s[1], s[0], s[4], s[5]];
  }
  function genRoll(level, rng) {
    var lenRange = { basic: [4, 5], standard: [7, 9], challenge: [11, 13] }[level];
    var runsN = { basic: 2, standard: 3, challenge: rng.pick([4, 5]) }[level];
    for (;;) {
      var cells = [[0, 0]], moves = [], dir = rng.pick(["R", "L", "F", "B"]), ok = true, r, i;
      var target = rng.range(lenRange[0], lenRange[1]);
      for (r = 0; r < runsN && ok; r++) {
        if (r > 0) dir = rng.pick(dir === "R" || dir === "L" ? ["F", "B"] : ["R", "L"]);
        var remainRuns = runsN - r - 1, left = target - moves.length - remainRuns;
        var len = remainRuns === 0 ? left : rng.range(1, Math.min(4, left));
        if (len < 1) { ok = false; break; }
        for (i = 0; i < len && ok; i++) {
          var last = cells[cells.length - 1], nx = last[0] + DIRS[dir].d[0], ny = last[1] + DIRS[dir].d[1];
          // 前のマス以外とふれると道が分かりにくくなるので、さける
          for (var t = 0; t < cells.length - 1; t++) if (Math.abs(cells[t][0] - nx) + Math.abs(cells[t][1] - ny) <= 1) ok = false;
          cells.push([nx, ny]); moves.push(dir);
        }
      }
      if (!ok || moves.length !== target) continue;
      var minX = Math.min.apply(null, cells.map(function (c) { return c[0]; })), minY = Math.min.apply(null, cells.map(function (c) { return c[1]; }));
      var path = cells.map(function (c) { return [c[0] - minX, c[1] - minY]; });
      var cols = Math.max.apply(null, path.map(function (c) { return c[0]; })) + 1, rows = Math.max.apply(null, path.map(function (c) { return c[1]; })) + 1;
      if (cols > 6 || rows > 5) continue;
      var pairs = rng.shuffle([["赤", "青"], ["黄", "緑"], ["黒", "白"]]).map(function (p) { return rng.shuffle(p); });
      var s = [pairs[0][0], pairs[0][1], pairs[1][0], pairs[1][1], pairs[2][1], pairs[2][0]];
      var start = s.slice(), tops = [];
      moves.forEach(function (m) { s = roll(s, m); tops.push(s[0]); });
      var runs = []; moves.forEach(function (m, k) { if (!runs.length || runs[runs.length - 1].dir !== m) runs.push({ dir: m, tops: [] }); runs[runs.length - 1].tops.push(tops[k]); });
      var d0 = DIRS[moves[0]];
      var exp = ["右にたおすと左の面が、左にたおすと右の面が上に来る。手前にたおすとおくの面が、おくにたおすと手前の面が上に来る。見えない面の色は、「うら」の関係から分かる。"];
      runs.forEach(function (run) { exp.push(DIRS[run.dir].name + "へ" + run.tops.length + "マス:上は" + run.tops.join("、") + (run.tops.length > 1 ? "の順。" : "。")); });
      exp.push("答えは" + tops[tops.length - 1] + "。");
      return {
        skills: ["頭の中で転がす"],
        question: "6つの面に色をぬった箱があります。スタートのマスでは、上が" + start[0] + "、手前が" + start[2] + "、右が" + start[5] + "です。" + start[0] + "のうらは" + start[1] + "、" + start[2] + "のうらは" + start[3] + "、" + start[5] + "のうらは" + start[4] + "です。この箱を、すべらせずに、マスにそってパタンパタンとたおしながらゴールまで進めます。ゴールのマスで、上になっている面は何色ですか。",
        conditions: [],
        figure: { kind: "roll-path", params: { path: path, faces: { top: start[0], front: start[2], right: start[5] } } },
        answer: { format: "choice", choices: ["赤", "青", "黄", "緑", "黒", "白"], correct: [tops[tops.length - 1]] },
        hints: [
          "1マス進むごとに、上になった色をマスに書きこんでいきましょう。下の色や横の色も、いっしょにメモすると安心です。",
          "最初は" + d0.name + "にたおします。" + d0.name + "にたおすと、" + d0.src + "の面が上に来ます。スタートで" + d0.src + "の面は何色ですか。",
          "最初の" + runs[0].tops.length + "マスで、上は" + runs[0].tops.join("、") + (runs[0].tops.length > 1 ? "の順に変わります。" : "になります。") + "同じ向きに2回たおすと、最初に上だった面が下になります。"
        ],
        explanation: exp,
        check: { kind: "roll", start: { top: start[0], bottom: start[1], front: start[2], back: start[3], left: start[4], right: start[5] } }
      };
    }
  }

  // ---------- 積み木をぬる ----------
  function genPaint(level, rng) {
    for (;;) {
      var W, D, H, bottom;
      if (level === "basic") { var b = rng.pick([[3, 3, 1], [4, 3, 1], [3, 2, 2], [4, 2, 2], [2, 2, 3], [5, 2, 1], [4, 4, 1], [5, 3, 1], [3, 2, 3], [2, 2, 4], [5, 2, 2]]); W = b[0]; D = b[1]; H = b[2]; bottom = rng.chance(0.7); }
      else if (level === "standard") { W = rng.range(3, 5); D = rng.range(2, 3); H = rng.range(2, 3); bottom = rng.chance(0.6); if (W * D * H > 30) continue; }
      else { W = rng.range(4, 5); D = rng.range(3, 4); H = rng.range(3, 4); bottom = rng.chance(0.3); }
      var counts = {}, layers = [], x, y, z;
      for (z = H - 1; z >= 0; z--) {
        var lc = {};
        for (x = 0; x < W; x++) for (y = 0; y < D; y++) {
          var f = (x === 0) + (x === W - 1) + (y === 0) + (y === D - 1) + (z === H - 1) + (bottom && z === 0 ? 1 : 0);
          counts[f] = (counts[f] || 0) + 1; lc[f] = (lc[f] || 0) + 1;
        }
        layers.push(lc);
      }
      var total = W * D * H, ks = Object.keys(counts).map(Number).filter(function (k) { return counts[k] >= 2 && counts[k] < total; });
      if (level === "challenge" && counts[0] === undefined) continue;
      if (ks.length < 2) continue;
      var k = rng.pick(ks), ans = counts[k];
      if (level !== "basic" && k >= 3 && ans === 8) continue; // かどを数えるだけの問題はさける
      var layerName = function (i) { return H === 1 ? "1だんだけ" : i === 0 ? "いちばん上のだん" : i === H - 1 ? "いちばん下のだん" : "上から" + (i + 1) + "だん目"; };
      var askText = k === 0 ? "1つの面もぬられていない積み木" : "ちょうど" + k + "つの面がぬられている積み木";
      var exp = ["だんごとに、真上から見た図(横" + W + "こ、たて" + D + "こ)をかいて、1こずつぬられる面の数を調べる。かど、へり、中で分けて考えるとよい。"];
      layers.forEach(function (lc, i) {
        exp.push(layerName(i) + ":" + Object.keys(lc).map(Number).sort(function (a, c) { return c - a; }).map(function (f) { return f + "面が" + lc[f] + "こ"; }).join("、") + "。");
      });
      var parts = layers.map(function (lc) { return lc[k] || 0; });
      exp.push(askText + "は、" + (H > 1 ? parts.join("+") + "=" : "") + ans + "。答えは" + ans + "こ。");
      return {
        skills: ["場所ごとに分けて調べる"],
        question: "同じ大きさの積み木" + total + "こを、横" + W + "こ、おく行き" + D + "こ、高さ" + H + "だんにぴったり積んで、箱の形を作りました。" + (bottom ? "この箱の外側を、底もふくめて全部ペンキでぬります。" : "この箱をゆかに置いたまま、外から見える面を全部ペンキでぬります(底はぬれません)。") + "そのあとバラバラにすると、" + askText + "は何こありますか。",
        conditions: [],
        figure: { kind: "iso-box", params: { dims: [W, D, H] } },
        answer: { format: "number", unit: "こ", correct: [String(ans)] },
        hints: [
          "だんごとに、真上から見た図(横" + W + "こ、たて" + D + "こ)をかいて考えましょう。",
          "いちばん上のだんの積み木は、どれも上の面がぬられます。あとは横の面です。かどの積み木は横が2面、かど以外のへりは1面、中は0面です。" + (H === 1 && bottom ? "1だんだけなので、底の面もぬられます。" : ""),
          layerName(0) + "には、" + askText + "が" + parts[0] + "こあります。" + (H > 1 ? "ほかのだんも調べましょう。" : "")
        ],
        explanation: exp,
        check: { kind: "paint", dims: [W, D, H], bottom: bottom, k: k }
      };
    }
  }

  // ---------- 立方体をくりぬく ----------
  function genDrill(level, rng) {
    var n = level === "challenge" ? 4 : 3;
    for (;;) {
      var nL = { basic: rng.range(1, 2), standard: rng.range(2, 3), challenge: rng.range(2, 3) }[level];
      var nT = { basic: 1, standard: 2, challenge: rng.range(2, 3) }[level], nR = level === "challenge" ? 2 : 0;
      var cellsAll = []; for (var a = 0; a < n; a++) for (var b = 0; b < n; b++) cellsAll.push([a, b]);
      var L = rng.shuffle(cellsAll).slice(0, nL), T = rng.shuffle(cellsAll).slice(0, nT), R = rng.shuffle(cellsAll).slice(0, nR);
      var has = function (list, p, q) { return list.some(function (m) { return m[0] === p && m[1] === q; }); };
      var layers = [], total = 0, x, y, z;
      for (z = 0; z < n; z++) {
        var c = 0;
        for (x = 0; x < n; x++) for (y = 0; y < n; y++) if (has(L, x, z) || has(T, x, y) || has(R, y, z)) c++;
        layers.push(c); total += c;
      }
      var simple = (nL + nT + nR) * n, overlap = simple - total;
      if (level === "basic" && overlap > 1) continue;
      if (level !== "basic" && overlap < 1) continue;
      if (total >= n * n * n * 0.7) continue;
      var sortM = function (list) { return list.slice().sort(function (p, q) { return p[0] - q[0] || p[1] - q[1]; }); };
      L = sortM(L); T = sortM(T); R = sortM(R);
      var exp = ["下から1だんずつ、真上から見た図(" + n + "×" + n + ")をかいて、なくなる立方体に印を付ける。左の面からの穴は、その高さのだんで1列分がなくなる。上の面からの穴は、どのだんでも同じ場所がなくなる。" + (nR ? "右の面からの穴も、その高さのだんで1列分がなくなる。" : "")];
      layers.forEach(function (c2, i) { exp.push("下から" + (i + 1) + "だん目:" + c2 + "こ。"); });
      exp.push(layers.join("+") + "=" + total + "。答えは" + total + "こ。" + (overlap ? "(穴の数×" + n + "の" + simple + "こから、2つの穴が交わる所の重なりを引いても同じ数になる。)" : "(穴どうしは交わらないので、穴の数×" + n + "でも求められる。)"));
      return {
        skills: ["だんごとに分けて考える", "重なりを引く"],
        question: "小さい立方体" + (n * n * n) + "こをのりでくっつけて、大きい立方体を作りました。図で色のついたマスから、反対側までまっすぐにくりぬきます。左の面からは" + nL + "か所、上の面からは" + nT + "か所" + (nR ? "、右の面からは" + nR + "か所" : "") + "です。くりぬかれる小さい立方体は、全部で何こですか。",
        conditions: [],
        figure: { kind: "iso-box", params: { dims: [n, n, n], leftMarks: L, topMarks: T, rightMarks: R, faceLabels: true } },
        answer: { format: "number", unit: "こ", correct: [String(total)] },
        hints: [
          "1か所くりぬくと、小さい立方体が" + n + "こなくなります。ただし、2つの穴が交わる所は、2回数えないように気をつけましょう。",
          "下から1だんずつ、真上から見た図(" + n + "×" + n + ")をかいて、なくなる所に印を付けてみましょう。",
          "いちばん下のだんでなくなるのは、" + layers[0] + "こです。ほかのだんも同じように調べましょう。"
        ],
        explanation: exp,
        check: { kind: "drill" }
      };
    }
  }

  PZ.register({
    id: "space", name: "立体・空間", trendId: "T07", subs: ["roll", "paint", "drill"],
    subNames: { roll: "箱を転がす", paint: "積み木をぬる", drill: "立方体をくりぬく" },
    generate: function (level, rng, sub) {
      return sub === "roll" ? genRoll(level, rng) : sub === "paint" ? genPaint(level, rng) : genDrill(level, rng);
    }
  });
})(typeof window !== "undefined" ? window : globalThis);
