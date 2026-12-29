// 共通部分: 型の登録、乱数、問題の作成。ブラウザでも検査用の Node でも動く。
(function (g) {
  "use strict";
  var PZ = g.PZ = { types: [], byId: {} };

  // 型を足すときは、js/types/ にファイルを足して PZ.register を呼ぶ。出題画面は変えなくてよい。
  PZ.register = function (t) { if (!t.course) t.course = "high"; PZ.types.push(t); PZ.byId[t.id] = t; };

  // 学年のコース。型の course と対応する
  PZ.COURSES = [["kinder", "幼稚園児用", "ようちえん"], ["low", "低学年用", "しょうがく1・2ねんせい"], ["high", "高学年用", "しょうがく4ねんせいから"], ["adult", "大人用", "ちゅうがくせいから"]];
  PZ.courseName = function (c) { return PZ.COURSES.filter(function (x) { return x[0] === c; })[0][1]; };
  PZ.MAX_DIGITS = 4; // 数字で答える欄に入れられるけた数(検査でも、答えがこれを超えないか確かめる)
  PZ.typesOf = function (c) { return PZ.types.filter(function (t) { return t.course === c; }); };

  PZ.LEVELS = [["basic", "基礎"], ["standard", "標準"], ["challenge", "挑戦"]];
  var KID_LEVEL = { basic: "やさしい", standard: "ふつう", challenge: "むずかしい" };
  PZ.levelName = function (lv, course) { if (course === "kinder" || course === "low") return KID_LEVEL[lv] || lv; for (var i = 0; i < 3; i++) if (PZ.LEVELS[i][0] === lv) return PZ.LEVELS[i][1]; return lv; };

  PZ.rng = function (seed) {
    var a = seed >>> 0;
    function next() {
      a = (a + 0x6D2B79F5) >>> 0; var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    var r = {
      next: next,
      int: function (n) { return Math.floor(next() * n); },
      range: function (lo, hi) { return lo + Math.floor(next() * (hi - lo + 1)); },
      pick: function (arr) { return arr[Math.floor(next() * arr.length)]; },
      shuffle: function (arr) {
        var b = arr.slice();
        for (var i = b.length - 1; i > 0; i--) { var j = Math.floor(next() * (i + 1)); var x = b[i]; b[i] = b[j]; b[j] = x; }
        return b;
      },
      chance: function (p) { return next() < p; }
    };
    return r;
  };

  // 型・難しさ・種から問題を1つ作る。同じ引数なら同じ問題になる。
  PZ.make = function (typeId, level, seed, sub) {
    var t = PZ.byId[typeId];
    var rng = PZ.rng(seed);
    if (!sub) sub = rng.pick(t.subs);
    var p = t.generate(level, rng, sub);
    p.id = typeId + "-" + sub + "-" + level + "-" + seed;
    p.type = typeId; p.typeName = t.name; p.trendId = t.trendId; p.sub = sub; p.level = level;
    return p;
  };

  PZ.perms = function (arr) {
    var out = [];
    (function rec(cur, rest) {
      if (!rest.length) { out.push(cur); return; }
      for (var i = 0; i < rest.length; i++) rec(cur.concat([rest[i]]), rest.slice(0, i).concat(rest.slice(i + 1)));
    })([], arr);
    return out;
  };
  // マスをつなげた形(回したり裏返したりして同じになる形を見分ける)
  PZ.poly = (function () {
    function norm(cells) {
      var mx = Infinity, my = Infinity;
      cells.forEach(function (c) { mx = Math.min(mx, c[0]); my = Math.min(my, c[1]); });
      return cells.map(function (c) { return [c[0] - mx, c[1] - my]; }).sort(function (a, b) { return a[1] - b[1] || a[0] - b[0]; });
    }
    function key(cells) { return norm(cells).map(function (c) { return c.join(","); }).join(";"); }
    function parse(k) { return k.split(";").map(function (s) { return s.split(",").map(Number); }); }
    // 向きを変えた形の一覧(同じものは1つにまとめる)。noFlip なら裏返しは入れない
    function orients(cells, noFlip) {
      var out = [], seen = {}, cur = cells;
      for (var f = 0; f < (noFlip ? 1 : 2); f++) {
        for (var r = 0; r < 4; r++) {
          cur = cur.map(function (c) { return [-c[1], c[0]]; });
          var k = key(cur); if (!seen[k]) { seen[k] = true; out.push(norm(cur)); }
        }
        cur = cur.map(function (c) { return [-c[0], c[1]]; });
      }
      return out;
    }
    function canon(cells) { return orients(cells).map(key).sort()[0]; }
    var cache = { 1: ["0,0"] };
    function all(n) { // n マスの形を全部(回す・裏返すで同じものは1つ)
      if (cache[n]) return cache[n];
      var seen = {}, out = [];
      all(n - 1).forEach(function (k) {
        var cells = parse(k), has = {}; cells.forEach(function (c) { has[c.join(",")] = true; });
        cells.forEach(function (c) {
          [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
            var q = [c[0] + d[0], c[1] + d[1]]; if (has[q.join(",")]) return;
            var cn = canon(cells.concat([q])); if (!seen[cn]) { seen[cn] = true; out.push(cn); }
          });
        });
      });
      return (cache[n] = out.sort());
    }
    return { norm: norm, key: key, parse: parse, orients: orients, canon: canon, all: all };
  })();
  PZ.KANA = ["ア", "イ", "ウ", "エ", "オ", "カ", "キ", "ク"];
  PZ.sum = function (a) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return s; };
  PZ.join = function (a) { return a.join("、"); };
})(typeof window !== "undefined" ? window : globalThis);
