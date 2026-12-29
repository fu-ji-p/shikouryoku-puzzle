// T08 規則を見つける: つなげる、数の表、くり返し
(function (g) {
  "use strict";
  var PZ = g.PZ;

  // ---------- つなげる(1つふえるごとに同じ数ずつふえる) ----------
  var CHAINS = [
    { shape: "square", first: 4, step: 3, thing: "正方形", cnt: "こ", part: "マッチぼう", pu: "本", intro: "マッチぼうで、正方形を横につなげて作ります。", why: "となりの正方形と1本をいっしょに使うから" },
    { shape: "triangle", first: 3, step: 2, thing: "三角形", cnt: "こ", part: "マッチぼう", pu: "本", intro: "マッチぼうで、三角形を横につなげて作ります。", why: "となりの三角形と1本をいっしょに使うから" },
    { shape: "desk4", first: 4, step: 2, thing: "つくえ", cnt: "台", part: "いす", pu: "きゃく", intro: "つくえを横にぴったりつなげて、まわりにいすを置きます。", why: "くっつけた所にはいすを置けないから" },
    { shape: "desk6", first: 6, step: 4, thing: "つくえ", cnt: "台", part: "いす", pu: "きゃく", intro: "長いつくえを横にぴったりつなげて、まわりにいすを置きます。", why: "くっつけた所にはいすを置けないから" }
  ];
  function genChain(level, rng) {
    var c = rng.pick(CHAINS), f = c.first, d = c.step, base = f - d;
    var val = function (n) { return f + (n - 1) * d; };
    var head = c.intro + c.thing + "が1" + c.cnt + "のとき" + c.part + "は" + val(1) + c.pu + "、2" + c.cnt + "のとき" + val(2) + c.pu + "、3" + c.cnt + "のとき" + val(3) + c.pu + "です。";
    var rule = "1" + c.cnt + "ふえるごとに、" + c.part + "は" + d + c.pu + "ずつふえる(" + c.why + ")。";
    var fig = { kind: "chain", params: { shape: c.shape, n: 3, cnt: c.cnt } }, n, t, q, ans, hints, exp;
    if (level === "basic") {
      n = rng.range(6, 12); t = val(n);
      q = head + c.thing + "を" + n + c.cnt + "つなげると、" + c.part + "は何" + c.pu + "ですか。";
      ans = { format: "number", unit: c.pu, correct: [String(t)] };
      hints = ["1" + c.cnt + "ふえると、" + c.part + "は何" + c.pu + "ふえるかを見ましょう。", "1" + c.cnt + "ふえるごとに" + d + c.pu + "ずつふえます。" + n + c.cnt + "目までに、何回ふえますか。", "1" + c.cnt + "目の" + f + c.pu + "に、" + d + c.pu + "を" + (n - 1) + "回たします。"];
      exp = [rule, "1" + c.cnt + "目は" + f + c.pu + "。" + n + c.cnt + "目までに" + (n - 1) + "回ふえる。", f + "+" + d + "×" + (n - 1) + "=" + t + "。答えは" + t + c.pu + "。"];
    } else if (level === "standard") {
      n = rng.range(13, 30); t = val(n);
      q = head + c.part + "をちょうど" + t + c.pu + "使うと、" + c.thing + "は何" + c.cnt + "できますか。";
      ans = { format: "number", unit: c.cnt, correct: [String(n)] };
      hints = ["1" + c.cnt + "ふえると、" + c.part + "は何" + c.pu + "ふえるかを見ましょう。", "1" + c.cnt + "目は" + f + c.pu + "、あとは" + d + c.pu + "ずつです。" + t + "から" + f + "を引いた残りを考えましょう。", "残りは " + t + "−" + f + "=" + (t - f) + c.pu + "。これは" + d + c.pu + "の何回分ですか。"];
      exp = [rule, "1" + c.cnt + "目に" + f + c.pu + "使う。残りは " + t + "−" + f + "=" + (t - f) + c.pu + "。", (t - f) + "÷" + d + "=" + ((t - f) / d) + "。1" + c.cnt + "目のあとに" + ((t - f) / d) + c.cnt + "ふやせる。", "1+" + ((t - f) / d) + "=" + n + "。答えは" + n + c.cnt + "。"];
    } else {
      n = rng.range(15, 40); var extra = rng.range(1, d - 1); t = val(n) + extra;
      if (d < 2) return genChain(level, rng);
      q = head + c.part + "が" + t + c.pu + "あります。" + c.thing + "をできるだけ多く作ると、何" + c.cnt + "できて、" + c.part + "は何" + c.pu + "あまりますか。";
      ans = { format: "multi", fields: [{ label: "できる数", unit: c.cnt }, { label: "あまり", unit: c.pu }], correct: [String(n), String(extra)] };
      hints = ["1" + c.cnt + "ふえると、" + c.part + "は何" + c.pu + "ふえるかを見ましょう。", "1" + c.cnt + "目は" + f + c.pu + "、あとは" + d + c.pu + "ずつです。" + t + "から" + f + "を引いた残りを、" + d + "でわりましょう。", "残りは " + (t - f) + c.pu + "。" + (t - f) + "÷" + d + "=" + (n - 1) + "あまり" + extra + "です。"];
      exp = [rule, "1" + c.cnt + "目に" + f + c.pu + "使う。残りは " + t + "−" + f + "=" + (t - f) + c.pu + "。", (t - f) + "÷" + d + "=" + (n - 1) + "あまり" + extra + "。1" + c.cnt + "目のあとに" + (n - 1) + c.cnt + "ふやせて、" + extra + c.pu + "あまる。", "1+" + (n - 1) + "=" + n + "。答えは" + n + c.cnt + "できて、" + extra + c.pu + "あまる。"];
    }
    return { skills: ["小さい例から決まりを見つける", "逆から計算する"], question: q, conditions: [], figure: fig, answer: ans, hints: hints, explanation: exp, check: { base: base } };
  }

  // ---------- 数の表 ----------
  function genGrid(level, rng) {
    var k = rng.range(4, 7), snake = level === "challenge", rows = [], r, c;
    for (r = 0; r < 3; r++) { rows.push([]); for (c = 0; c < k; c++) rows[r].push(String(r * k + (snake && r % 2 === 1 ? k - c : c + 1))); }
    rows.push(rows[0].map(function () { return "…"; }));
    var intro = "1から順に、数を" + k + "こずつ横にならべた表を作ります。" + (snake ? "1だん目は左から右へ、2だん目は右から左へ、3だん目はまた左から右へと、1だんごとに向きを変えて書きます。" : "どのだんも、左から右へ書きます。");
    var fig = { kind: "num-table", params: { rows: rows } }, q, ans, hints, exp, R, C, N;
    if (level === "basic") {
      R = rng.range(6, 12); C = rng.range(1, k); N = (R - 1) * k + C;
      q = intro + "上から" + R + "だん目の、左から" + C + "番目の数は何ですか。";
      ans = { format: "number", unit: "", correct: [String(N)] };
      hints = ["それぞれのだんの、右はしの数を見ましょう。どんな決まりがありますか。", "右はしの数は、" + k + "、" + (2 * k) + "、" + (3 * k) + "…と" + k + "ずつふえます。" + (R - 1) + "だん目の右はしはいくつですか。", (R - 1) + "だん目の右はしは " + k + "×" + (R - 1) + "=" + ((R - 1) * k) + "。" + R + "だん目はその次の数から始まります。"];
      exp = ["どのだんも" + k + "こずつなので、右はしの数は" + k + "、" + (2 * k) + "、" + (3 * k) + "…と、" + k + "×(だんの数)になる。", (R - 1) + "だん目の右はしは " + k + "×" + (R - 1) + "=" + ((R - 1) * k) + "。", R + "だん目の左から" + C + "番目は " + ((R - 1) * k) + "+" + C + "=" + N + "。答えは" + N + "。"];
    } else {
      R = rng.range(7, snake ? 16 : 20); C = rng.range(1, k); if (!snake && C === k && rng.chance(0.7)) C = rng.range(1, k - 1);
      var posInRow = C; N = (R - 1) * k + posInRow; // posInRow = そのだんで何番目に書くか
      var col = snake && R % 2 === 0 ? k - posInRow + 1 : posInRow;
      q = intro + N + "は、上から何だん目の、左から何番目にありますか。";
      ans = { format: "multi", fields: [{ label: "上から", unit: "だん目" }, { label: "左から", unit: "番目" }], correct: [String(R), String(col)] };
      var div = N + "÷" + k + "=" + Math.floor(N / k) + (N % k ? "あまり" + (N % k) : "");
      hints = ["1だんに" + k + "こずつならびます。" + N + "までに、いっぱいになっただんはいくつありますか。", div + "です。" + (N % k ? "あまりが、次のだんで書く数のこ数です。" : "あまりがないので、そのだんの最後に書く数です。"), N + "は" + R + "だん目の、" + posInRow + "番目に書く数です。" + (snake ? R + "だん目は、左右どちらから書くだんですか。" : "")];
      exp = ["1だんに" + k + "こずつならぶ。" + div + "。", N % k ? Math.floor(N / k) + "だん目までがいっぱいで、" + N + "は" + R + "だん目の" + posInRow + "番目に書く数。" : N + "は" + R + "だん目の最後(" + k + "番目)に書く数。"];
      if (snake) exp.push(R % 2 === 0 ? R + "だん目は右から左へ書くだん(2、4、6…だん目)。右から" + posInRow + "番目は、左から " + k + "−" + posInRow + "+1=" + col + "番目。" : R + "だん目は左から右へ書くだん(1、3、5…だん目)なので、左から" + col + "番目。");
      exp.push("答えは、上から" + R + "だん目の、左から" + col + "番目。");
    }
    return { skills: ["小さい例から決まりを見つける"], question: q, conditions: [], figure: fig, answer: ans, hints: hints, explanation: exp };
  }

  // ---------- くり返し ----------
  var COLS = ["赤", "青", "黄", "緑", "白", "黒"];
  function genCycle(level, rng) {
    for (;;) {
      var len = level === "basic" ? rng.range(3, 4) : rng.range(4, 6), kinds = rng.shuffle(COLS).slice(0, level === "basic" ? rng.range(2, 3) : 3), pat = [], i;
      for (i = 0; i < len; i++) pat.push(rng.pick(kinds));
      if (kinds.some(function (c) { return pat.indexOf(c) < 0; })) continue;
      var shortest = true; // もっと短いくり返しになっていないこと
      for (var d = 1; d < len; d++) if (len % d === 0) { var same = true; for (i = 0; i < len; i++) if (pat[i] !== pat[i % d]) same = false; if (same) shortest = false; }
      if (!shortest) continue;
      var target = rng.pick(kinds), per = pat.filter(function (c) { return c === target; }).length;
      var show = pat.concat(pat).concat(pat.slice(0, Math.max(2, Math.min(len - 1, 14 - 2 * len))));
      var intro = "ご石を、左から「" + pat.join("、") + "」の" + len + "こを1組として、同じ順にくり返しならべます。";
      var fig = { kind: "beads", params: { colors: show } }, q, ans, hints, exp, n, full, rem;
      if (level === "basic") {
        n = rng.range(17, 45); rem = n % len; if (rem === 0 && rng.chance(0.7)) continue; full = Math.floor(n / len);
        var col = pat[(n - 1) % len];
        q = intro + "左から" + n + "番目のご石は何色ですか。";
        ans = { format: "choice", choices: kinds.slice().sort(), correct: [col] };
        hints = [len + "こで1組です。" + n + "番目までに、何組できるかを考えましょう。", n + "÷" + len + "を計算しましょう。あまりが大事です。", n + "÷" + len + "=" + full + (rem ? "あまり" + rem + "。" + (full + 1) + "組目の" + rem + "番目の色です。" : "。あまりがないので、組の最後の色です。")];
        exp = [len + "こで1組のくり返し。" + n + "÷" + len + "=" + full + (rem ? "あまり" + rem : "") + "。", rem ? full + "組ならべたあと、次の組の" + rem + "番目が" + n + "番目になる。1組の" + rem + "番目は" + col + "。" : "ちょうど" + full + "組なので、" + n + "番目は組の最後の色で、" + col + "。", "答えは" + col + "。"];
      } else if (level === "standard") {
        n = rng.range(30, 80); rem = n % len; if (rem === 0) continue; full = Math.floor(n / len);
        var inRem = pat.slice(0, rem).filter(function (c) { return c === target; }).length, total = full * per + inRem;
        q = intro + "左から" + n + "番目までに、" + target + "のご石は全部で何こありますか。";
        ans = { format: "number", unit: "こ", correct: [String(total)] };
        hints = ["1組(" + len + "こ)の中に、" + target + "は何こありますか。", "1組に" + target + "は" + per + "こ。" + n + "÷" + len + "=" + full + "あまり" + rem + "なので、" + full + "組と、あと" + rem + "こです。", full + "組で " + per + "×" + full + "=" + (per * full) + "こ。あまりの" + rem + "この中の" + target + "も数えましょう。"];
        exp = ["1組(" + len + "こ)の中に、" + target + "は" + per + "こ。", n + "÷" + len + "=" + full + "あまり" + rem + "。" + full + "組で " + per + "×" + full + "=" + (per * full) + "こ。", "あまりの" + rem + "こ(「" + pat.slice(0, rem).join("、") + "」)の中に、" + target + "は" + inRem + "こ。", (per * full) + "+" + inRem + "=" + total + "。答えは" + total + "こ。"];
      } else {
        if (per < 2) continue;
        var m = rng.range(12, 40), fullM = Math.floor((m - 1) / per), k = m - fullM * per, pos = 0, seen = 0;
        for (i = 0; i < len; i++) if (pat[i] === target && ++seen === k) { pos = i + 1; break; }
        var ansN = fullM * len + pos;
        q = intro + "左から数えて" + m + "こ目の" + target + "のご石は、左から何番目にありますか。";
        ans = { format: "number", unit: "番目", correct: [String(ansN)] };
        hints = ["1組(" + len + "こ)の中に、" + target + "は何こありますか。", "1組に" + target + "は" + per + "こ。" + m + "こ目の" + target + "は、何組目の何こ目の" + target + "ですか。", (k === per ? m + "÷" + per + "=" + (fullM + 1) + "で、あまりがないので、" + (fullM + 1) + "組目の最後(" + per + "こ目)の" + target : (fullM + 1) + "組目の" + k + "こ目の" + target) + "です。その前に" + fullM + "組(" + (fullM * len) + "こ)あります。"];
        exp = ["1組(" + len + "こ)の中に、" + target + "は" + per + "こ。", fullM + "組で" + target + "は " + per + "×" + fullM + "=" + (per * fullM) + "こ。" + m + "こ目は、次の" + (fullM + 1) + "組目の" + k + "こ目の" + target + "。", "1組の中で" + k + "こ目の" + target + "は、組の" + pos + "番目。", fullM + "組で " + len + "×" + fullM + "=" + (fullM * len) + "こ。" + (fullM * len) + "+" + pos + "=" + ansN + "。答えは" + ansN + "番目。"];
      }
      return { skills: ["くり返しを見つける", "わり算のあまりを使う"], question: q, conditions: [], figure: fig, answer: ans, hints: hints, explanation: exp };
    }
  }

  PZ.register({
    id: "rule", name: "規則を見つける", trendId: "T08", trial: true, // お試し中: 「今日の5問」には出さない。保護者の確認が済んだらこの印を外す
    subs: ["chain", "grid", "cycle"],
    subNames: { chain: "つなげる", grid: "数の表", cycle: "くり返し" },
    generate: function (level, rng, sub) { return sub === "chain" ? genChain(level, rng) : sub === "grid" ? genGrid(level, rng) : genCycle(level, rng); }
  });
})(typeof window !== "undefined" ? window : globalThis);
