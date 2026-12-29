// 振り仮名。低学年用・幼稚園児用の画面で、漢字の上に読みを付ける。
// 読みは前後の文字で変わるので、上から順に見て、最初に合った決まりを使う。
(function (g) {
  "use strict";
  var PZ = g.PZ;
  var DAY = { 1: "ついたち", 2: "ふつか", 3: "みっか", 4: "よっか", 5: "いつか", 6: "むいか", 7: "なのか", 8: "ようか", 9: "ここのか", 10: "とおか", 14: "じゅうよっか", 20: "はつか", 24: "にじゅうよっか" };
  // [形, 読みを付ける部分の読み]。形は、漢字(と読みが一体の数字)だけを取り出す
  var RULES = [
    [/^幼稚園児用/, [["幼稚園児用", "ようちえんじよう"]]], [/^低学年用/, [["低学年用", "ていがくねんよう"]]], [/^高学年用/, [["高学年用", "こうがくねんよう"]]], [/^大人用/, [["大人用", "おとなよう"]]],
    [/^中学生/, [["中学生", "ちゅうがくせい"]]], [/^大人/, [["大人", "おとな"]]], [/^小学/, [["小学", "しょうがく"]]], [/^年生/, [["年生", "ねんせい"]]], [/^方へ/, [["方", "かた"]]],
    [/^月/, [["月", "がつ"]]], [/^日/, [["日", "にち"]]],
    [/^入れ/, [["入", "い"]]], [/^入る/, [["入", "はい"]]],
    [/^名まえ/, [["名", "な"]]], [/^金ぎょ/, [["金", "きん"]]], [/^子ども/, [["子", "こ"]]], [/^一れつ/, [["一", "いち"]]], [/^十の/, [["十", "じゅう"]]],
    [/^大き/, [["大", "おお"]]], [/^小さ/, [["小", "ちい"]]], [/^見/, [["見", "み"]]], [/^気を/, [["気", "き"]]],
    [/^目/, [["目", "め"]]], [/^先/, [["先", "さき"]]], [/^手/, [["手", "て"]]], [/^木/, [["木", "き"]]], [/^本/, [["本", "ほん"]]], [/^中/, [["中", "なか"]]],
    [/^上/, [["上", "うえ"]]], [/^下/, [["下", "した"]]], [/^左/, [["左", "ひだり"]]], [/^右/, [["右", "みぎ"]]],
    [/^犬/, [["犬", "いぬ"]]], [/^赤/, [["赤", "あか"]]], [/^青/, [["青", "あお"]]], [/^白/, [["白", "しろ"]]]
  ];
  var KANJI = /[\u3400-\u9fff々]/;
  // 文字を [もとの字, 読み] に分ける。読みがいらない所は null、決まりにない漢字は "" になる(検査で見つける)
  PZ.rubyParts = function (text) {
    var out = [], plain = "", i = 0, m, k;
    function flush() { if (plain) { out.push([plain, null]); plain = ""; } }
    function put(b, r) { flush(); out.push([b, r]); i += b.length; }
    while (i < text.length) {
      var rest = text.slice(i), prev = text.charAt(i - 1);
      if (!/\d/.test(prev) && (m = /^([12])人/.exec(rest))) { put(m[0], m[1] === "1" ? "ひとり" : "ふたり"); continue; }
      if (prev === "月" && (m = /^(\d+)日/.exec(rest)) && DAY[m[1]]) { put(m[0], DAY[m[1]]); continue; }
      if (rest.charAt(0) === "人") { put("人", /[\dん]/.test(prev) || text === "人" ? "にん" : "ひと"); continue; }
      if (!KANJI.test(rest.charAt(0))) { plain += rest.charAt(0); i++; continue; }
      for (k = 0; k < RULES.length; k++) if (RULES[k][0].test(rest)) break;
      if (k < RULES.length) put(RULES[k][1][0][0], RULES[k][1][0][1]); else put(rest.charAt(0), "");
    }
    flush(); return out;
  };

  function wide(s, size) { var w = 0; for (var i = 0; i < s.length; i++) w += s.charCodeAt(i) < 256 ? 0.6 : 1; return w * size; }
  function svgRuby(t) { // 図の中の文字は、上に小さい字をかき足す
    var size = parseFloat(t.getAttribute("font-size")) || 16, x = parseFloat(t.getAttribute("x")), y = parseFloat(t.getAttribute("y")), s = t.textContent;
    if (t.getAttribute("text-anchor") === "middle") x -= wide(s, size) / 2;
    PZ.rubyParts(s).forEach(function (q) {
      var w = wide(q[0], size);
      if (q[1]) {
        var r = t.cloneNode(false); r.textContent = q[1]; r.setAttribute("class", "rt"); r.setAttribute("text-anchor", "middle");
        r.setAttribute("x", x + w / 2); r.setAttribute("y", y - size * 0.78); r.setAttribute("font-size", Math.max(8, size * 0.5)); t.parentNode.appendChild(r);
      }
      x += w;
    });
    t.setAttribute("data-ruby", "1");
  }
  // root の中の文字に振り仮名を付ける。2回よんでも、二重には付かない
  PZ.addRuby = function (root) {
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), list = [], n;
    while ((n = w.nextNode())) if (KANJI.test(n.data) && !n.parentNode.closest("ruby, [data-ruby], .rt")) list.push(n);
    list.forEach(function (n) {
      var p = n.parentNode;
      if (p.namespaceURI !== "http://www.w3.org/1999/xhtml") { if (p.tagName === "text") svgRuby(p); return; }
      var f = document.createDocumentFragment();
      PZ.rubyParts(n.data).forEach(function (q) {
        if (!q[1]) { f.appendChild(document.createTextNode(q[0])); return; }
        var r = document.createElement("ruby"), rt = document.createElement("rt"); r.appendChild(document.createTextNode(q[0])); rt.textContent = q[1]; r.appendChild(rt); f.appendChild(r);
      });
      // ボタンなどで文字がばらばらに並ばないよう、1つにまとめて入れる
      var box = document.createElement("span"); box.className = "rb"; box.appendChild(f); p.replaceChild(box, n);
    });
  };
})(typeof window !== "undefined" ? window : globalThis);
