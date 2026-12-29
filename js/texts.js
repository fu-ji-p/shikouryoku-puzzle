// 画面の言葉。高学年用と、低学年用・幼稚園児用(ひらがな)の2組。
(function (g) {
  "use strict";
  g.PZ.TEXT = {
    high: {
      title: "思考力パズル", today: "今日の5問", todayNote: "いろいろな型をまぜて出します", full: function (n) { return "数字は" + n + "けたまで入ります。直すときは、先に消してください。"; }, todayPick: "今日の5問の難しさ", auto: "おまかせ", autoNote: "型ごとに決めた難しさで出します。", fixedNote: function (s) { return "5問とも「" + s + "」で出します。"; }, doneToday: " ・ 今日の5問は終わっています",
      review: "復習", reviewNote: function (n) { return n ? "今日の復習は " + n + "問" : "今日の復習はありません"; },
      practice: "型を選んで練習", pickType: "型を選ぶ", pickLevel: "難しさを選ぶ", practiceGo: function (n) { return n + "問 練習する"; }, practiceLabel: function (s) { return s + "の練習"; },
      resume: function (l, i) { return "とちゅうの問題があります(" + l + "・" + i + "問目)。"; }, goOn: "つづきから", discard: "やめて、新しく始める",
      qno: function (i, n) { return i + "問目(全" + n + "問)"; }, quit: "やめる", penOn: "ペンで書く", penOff: "ペンをやめる", undo: "1つもどす", clear: "全部消す", memo: "メモ",
      ansLabel: "答え", submit: "答える", del: "1字消す", speak: "",
      hint: "ヒント", hintBtn: function (n) { return n ? "ヒントを見る(あと" + n + "つ)" : "ヒントは全部見ました"; },
      giveUp: "分からない", seeAnswer: "答えを見る", giveMsg: "もう一度おすと、答えと考え方を見ます(この問題は復習に出ます)。",
      missing: "まだ入っていない所があります。", wrong: "ざんねん、ちがいます。もう一度考えてみよう。ヒントも使えます。",
      orderNote: "下の名前をおすと、左から順に入ります。入れた所をおすと、取り消せます。",
      verdict: function (o) { return o.correct ? (o.firstTry ? "正解!" : "2回目で正解!") : o.gaveUp ? "考え方を見てみよう" : "ざんねん"; },
      yours: "あなたの答え:", ans: "答え:", how: "考え方", again: "問題をもう一度見る", next: "次の問題へ", toResult: "結果を見る", toHome: "ホームへ",
      nextReview: function (ok, d) { return ok ? "次の復習は " + d + " です。" : "この問題は、" + d + " からの復習にもう一度出ます。"; },
      perfect: "全問正解!", finished: "おつかれさま", score: function (l, n, ok) { return l + ":" + n + "問中 " + ok + "問 正解"; },
      legend: "○は1回目で正解、△は2回目で正解、×は復習に出る問題です。", missNote: "×の問題は、あした「復習」に出ます。"
    },
    kids: {
      title: "かんがえる ぱずる", today: "きょうの 5もん", todayNote: "いろいろな もんだいが でるよ", full: function () { return "すうじは もう はいらないよ。けしてから いれてね。"; }, todayPick: "きょうの 5もんの むずかしさ", auto: "おまかせ", autoNote: "おうちの ひとが きめた むずかしさで でるよ。", fixedNote: function (s) { return "5もんとも「" + s + "」で でるよ。"; }, doneToday: " ・ きょうの 5もんは おわったよ",
      review: "もういちど", reviewNote: function (n) { return n ? "まえに まちがえた もんだいが " + n + "もん あるよ" : "きょうは ないよ"; },
      practice: "えらんで あそぶ", pickType: "もんだいを えらぶ", pickLevel: "むずかしさを えらぶ", practiceGo: function (n) { return n + "もん やってみる"; }, practiceLabel: function (s) { return s; },
      resume: function (l, i) { return "とちゅうの もんだいが あるよ(" + l + "・" + i + "もんめ)。"; }, goOn: "つづきから", discard: "やめて、あたらしく はじめる",
      qno: function (i, n) { return i + "もんめ(ぜんぶで " + n + "もん)"; }, quit: "やめる", penOn: "かきこむ", penOff: "かくのを やめる", undo: "もどす", clear: "けす", memo: "",
      ansLabel: "こたえ", submit: "こたえる", del: "1つ けす", speak: "🔊 よんでもらう",
      hint: "ひんと", hintBtn: function (n) { return n ? "ひんとを みる(あと " + n + "つ)" : "ひんとは ぜんぶ みたよ"; },
      giveUp: "わからない", seeAnswer: "こたえを みる", giveMsg: "もういちど おすと、こたえを みるよ。",
      missing: "まだ こたえが はいって いないよ。", wrong: "おしい! もういちど かんがえてみよう。",
      orderNote: "したの なまえを おすと、ひだりから じゅんに はいるよ。いれた ところを おすと、とりけせるよ。",
      verdict: function (o) { return o.correct ? (o.firstTry ? "せいかい!" : "2かいめで せいかい!") : o.gaveUp ? "かんがえかたを みてみよう" : "ざんねん"; },
      yours: "えらんだ こたえ:", ans: "こたえ:", how: "かんがえかた", again: "もんだいを もういちど みる", next: "つぎの もんだいへ", toResult: "おわり", toHome: "さいしょの がめんへ",
      nextReview: function (ok, d) { return ok ? "この もんだいは、また あとで でるよ。" : "この もんだいは、あした「もういちど」に でるよ。"; },
      perfect: "ぜんぶ せいかい!", finished: "よく がんばったね", score: function (l, n, ok) { return n + "もんの うち " + ok + "もん せいかい"; },
      legend: "○は 1かいめで せいかい、△は 2かいめで せいかい、×は また でる もんだいだよ。", missNote: ""
    }
  };
})(typeof window !== "undefined" ? window : globalThis);
