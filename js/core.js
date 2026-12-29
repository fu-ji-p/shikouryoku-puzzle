// 共通部分: 型の登録、乱数、問題の作成。ブラウザでも検査用の Node でも動く。
(function (g) {
  "use strict";
  var PZ = g.PZ = { types: [], byId: {} };

  // 型を足すときは、js/types/ にファイルを足して PZ.register を呼ぶ。出題画面は変えなくてよい。
  PZ.register = function (t) { PZ.types.push(t); PZ.byId[t.id] = t; };

  PZ.LEVELS = [["basic", "基礎"], ["standard", "標準"], ["challenge", "挑戦"]];
  PZ.levelName = function (lv) { for (var i = 0; i < 3; i++) if (PZ.LEVELS[i][0] === lv) return PZ.LEVELS[i][1]; return lv; };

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
  PZ.KANA = ["ア", "イ", "ウ", "エ", "オ", "カ", "キ", "ク"];
  PZ.sum = function (a) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return s; };
  PZ.join = function (a) { return a.join("、"); };
})(typeof window !== "undefined" ? window : globalThis);
