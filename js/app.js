// 画面と記録。問題の中身は js/types/ の各ファイルが作る。
(function () {
  "use strict";
  var PZ = window.PZ, KEY = "puzzle.v1", APP = "shikouryoku-puzzle";
  var REVIEW_DAYS = [1, 3, 7], PRACTICE_COUNT = 3, REVIEW_MAX = 5;
  var $ = function (id) { return document.getElementById(id); };

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function btn(text, cls, fn) { var b = el("button", cls, text); b.type = "button"; if (fn) b.addEventListener("click", fn); return b; }
  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); return node; }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  function ymd(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  // 動作確認用: アドレスの最後に ?now=2027-01-05 と付けると、その日として動く
  function today() { var m = /[?&]now=(\d{4}-\d{2}-\d{2})/.exec(location.search); return m ? m[1] : ymd(new Date()); }
  function addDays(s, n) { var p = s.split("-").map(Number); return ymd(new Date(p[0], p[1] - 1, p[2] + n)); }
  function jpDate(s) { var p = s.split("-").map(Number); return p[1] + "月" + p[2] + "日"; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }

  // ---------- 記録の保存 ----------
  var saveOk = true;
  // 2026-12-29 14:30 より前は、答えの欄が複数ある問題に2けたまでしか入らず、3けたの答えは必ず不正解になった。
  // その記録は成績に入れず、removed に取っておく。
  function byDigitBug(r) {
    var p = r.problem;
    return !r.correct && r.at < "2026-12-29T05:30:00.000Z" && p.type === "numlogic" && p.sub === "diff" && p.answer.correct.some(function (v) { return String(v).length > 2; });
  }
  function dropBugRecords(s) {
    var out = s.records.filter(byDigitBug);
    if (out.length) { s.records = s.records.filter(function (r) { return !byDigitBug(r); }); s.removed = (s.removed || []).concat(out); }
  }
  function freshState() { return { v: 1, deviceId: Math.random().toString(36).slice(2, 10), seq: 0, records: [], reviews: [], levels: {}, session: null, todayDone: "", course: "high", stash: {}, done: {}, todayLevel: {} }; }
  function load() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { saveOk = false; }
    if (!s || s.v !== 1) return freshState();
    // コースができる前の記録は、全部「高学年用」のもの
    if (!s.course) { s.course = "high"; s.stash = {}; s.done = { high: s.todayDone }; }
    if (!s.todayLevel) s.todayLevel = {};
    dropBugRecords(s);
    return s;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); saveOk = true; } catch (e) { saveOk = false; } }
  var S = load(); save();

  // ---------- 学年のコース ----------
  function isKids() { return S.course === "kinder" || S.course === "low"; }
  function T() { return !isKids() ? PZ.TEXT.high : PZ.TEXT.kids; }
  // 低学年用・幼稚園児用の画面では、漢字に振り仮名を付ける(保護者画面には付けない)
  function ruby(node) { if (isKids()) PZ.addRuby(node); }
  function courseTypes() { return PZ.typesOf(S.course); }
  function inCourse(p) { var t = PZ.byId[p.type]; return (t ? t.course : "high") === S.course; }
  // コースをかえる。とちゅうの問題は、コースごとに取っておく
  function setCourse(c) {
    if (c === S.course) return;
    S.stash[S.course] = S.session; S.session = S.stash[c] || null; S.stash[c] = null;
    S.course = c; pick = { type: null, level: null }; save();
  }
  function applyTexts() {
    var x = T(); document.body.classList.toggle("kids", isKids());
    $("appTitle").textContent = x.title; $("quit").textContent = x.quit; $("penUndo").textContent = x.undo; $("penClear").textContent = x.clear;
    $("ansLabel").textContent = x.ansLabel; $("submit").textContent = x.submit; $("toHome").textContent = x.toHome; $("work").setAttribute("data-memo", x.memo);
  }

  function levelOf(typeId) { return S.levels[typeId] || "standard"; }
  // 「今日の5問」の難しさ。auto(おまかせ)は、保護者画面の型ごとの設定を使う
  function todayLevel() { return S.todayLevel[S.course] || "auto"; }
  function solo(r) { return r.firstTry && r.hints === 0; }
  function statsOf(typeId) {
    var rs = S.records.filter(function (r) { return r.problem.type === typeId; });
    var n = rs.length, sum = function (f) { return rs.reduce(function (a, r) { return a + f(r); }, 0); };
    return {
      n: n, correct: sum(function (r) { return r.correct ? 1 : 0; }), solo: sum(function (r) { return solo(r) ? 1 : 0; }),
      seconds: n ? sum(function (r) { return r.seconds; }) / n : 0, hints: n ? sum(function (r) { return r.hints; }) / n : 0,
      recent: rs.slice(-10)
    };
  }
  function soloRate(rs) { return rs.length ? rs.filter(solo).length / rs.length : null; }
  function dueReviews() { var t = today(); return S.reviews.filter(function (r) { return !r.done && r.due <= t && inCourse(r.problem); }); }

  // ---------- 問題を選ぶ ----------
  function newProblem(typeId, level, avoidSubs) {
    var t = PZ.byId[typeId], subs = t.subs.filter(function (s) { return avoidSubs.indexOf(typeId + "/" + s) < 0; });
    if (!subs.length) subs = t.subs;
    var sub = subs[Math.floor(Math.random() * subs.length)];
    avoidSubs.push(typeId + "/" + sub);
    var p = PZ.make(typeId, level, Math.floor(Math.random() * 2000000000) + 1, sub);
    delete p.check; // 検査用のデータは記録に残さない
    return p;
  }
  function buildToday() {
    var ids = courseTypes().filter(function (t) { return !t.trial; }).map(function (t) { return t.id; }); // お試し中の型は入れない
    // 苦手な型(ひとりで正解した割合が低い型)ほど、出やすくする
    var weight = {};
    ids.forEach(function (id) { var r = soloRate(statsOf(id).recent); weight[id] = r === null ? 1.5 : 1 + 2 * (1 - r); });
    var picks = [], pool = ids.slice();
    while (picks.length < 5) {
      if (!pool.length) pool = ids.slice(); // 型が5つより少ないときは、2回目を出す
      var total = pool.reduce(function (a, id) { return a + weight[id]; }, 0), x = Math.random() * total, at = pool.length - 1;
      for (var i = 0; i < pool.length; i++) { x -= weight[pool[i]]; if (x <= 0) { at = i; break; } }
      picks.push(pool.splice(at, 1)[0]);
    }
    var used = [];
    return shuffle(picks).map(function (id) { return newProblem(id, todayLevel() === "auto" ? levelOf(id) : todayLevel(), used); });
  }
  function startSession(mode, queue, label) {
    S.session = { mode: mode, label: label, queue: queue, idx: 0, results: [], cur: freshCur() };
    save(); showPlay();
  }
  function freshCur() { return { attempts: 0, hints: 0, elapsed: 0, strokes: [], input: null, phase: "play", outcome: null }; }

  // ---------- 画面の切りかえ ----------
  var SCREENS = ["home", "play", "explain", "result", "parent"];
  function show(id) {
    flushTime(); timing = false; stopSpeak(); applyTexts();
    SCREENS.forEach(function (s) { $(s).hidden = s !== id; });
    window.scrollTo(0, 0);
  }

  // ---------- ホーム ----------
  var pick = { type: null, level: null };
  function showHome() {
    show("home");
    $("todayLabel").textContent = jpDate(today()) + (S.done[S.course] === today() ? T().doneToday : "");
    var body = clear($("homeBody")), menu = el("div", "menu"), x = T();
    var cs = el("div", "courses");
    PZ.COURSES.forEach(function (c) {
      var b = btn(c[1], null, function () { setCourse(c[0]); showHome(); });
      b.appendChild(el("small", null, c[2])); b.setAttribute("aria-pressed", String(S.course === c[0])); cs.appendChild(b);
    });
    body.appendChild(cs);
    if (!saveOk) body.appendChild(el("p", "card", "このブラウザでは記録を保存できません。プライベートブラウズを切るか、別のブラウザで開いてください。"));
    if (S.session) {
      var ses = S.session, c = el("div", "card");
      c.appendChild(el("p", null, x.resume(ses.label, ses.idx + 1)));
      var go = btn(x.goOn, "primary", function () { if (S.session.cur.phase === "explain") showExplain(); else showPlay(); });
      c.appendChild(go);
      c.appendChild(btn(x.discard, "ghost", function () { S.session = null; save(); showHome(); }));
      body.appendChild(c);
    }
    var b1 = btn("", "primary big", function () { startSession("today", buildToday(), x.today); });
    b1.appendChild(document.createTextNode(x.today));
    b1.appendChild(el("small", null, x.todayNote));
    var tl = el("div", "todaylevel"), bar = el("div", "levelbar four"), now = todayLevel();
    bar.setAttribute("role", "group"); bar.setAttribute("aria-label", x.todayPick);
    [["auto", x.auto]].concat(PZ.LEVELS.map(function (L) { return [L[0], PZ.levelName(L[0], S.course)]; })).forEach(function (L) {
      var b = btn(L[1], null, function () { S.todayLevel[S.course] = L[0]; save(); var y = window.scrollY; showHome(); window.scrollTo(0, y); });
      b.setAttribute("aria-pressed", String(now === L[0])); bar.appendChild(b);
    });
    tl.appendChild(el("p", "tlabel", x.todayPick)); tl.appendChild(bar);
    tl.appendChild(el("p", "note", now === "auto" ? x.autoNote : x.fixedNote(PZ.levelName(now, S.course))));
    var tb = el("div", "todaybox"); tb.appendChild(b1); tb.appendChild(tl); menu.appendChild(tb);
    var due = dueReviews();
    var b2 = btn("", "primary big blue", function () {
      startSession("review", shuffle(dueReviews()).slice(0, REVIEW_MAX).map(function (r) { return r.problem; }), x.review);
    });
    b2.appendChild(document.createTextNode(x.review));
    b2.appendChild(el("small", null, x.reviewNote(due.length)));
    b2.disabled = !due.length;
    menu.appendChild(b2);
    body.appendChild(menu);

    var c2 = el("div", "card"); c2.style.marginTop = "14px";
    c2.appendChild(el("h2", null, x.practice));
    var chipsT = el("div", "typegrid"), chipsL = el("div", "levelbar");
    if (!pick.type) pick.type = courseTypes()[0].id;
    courseTypes().forEach(function (t) {
      var b = btn(t.name + (t.trial ? "(お試し)" : ""), null, function () { pick.type = t.id; pick.level = null; showHome(); });
      b.setAttribute("aria-pressed", String(pick.type === t.id)); chipsT.appendChild(b);
    });
    var lv = pick.level || levelOf(pick.type);
    PZ.LEVELS.forEach(function (L) {
      var b = btn(PZ.levelName(L[0], S.course), null, function () { pick.level = L[0]; showHome(); });
      b.setAttribute("aria-pressed", String(lv === L[0])); chipsL.appendChild(b);
    });
    // 型と難しさは、見出しとボタンの形を変えて、別のものだと分かるようにする
    [[x.pickType, chipsT], [x.pickLevel, chipsL]].forEach(function (g, i) {
      var h = el("h3", "step"); h.appendChild(el("i", null, String(i + 1))); h.appendChild(document.createTextNode(g[0])); c2.appendChild(h);
      g[1].setAttribute("role", "group"); g[1].setAttribute("aria-label", g[0]); c2.appendChild(g[1]);
    });
    c2.appendChild(el("p", "picked", PZ.byId[pick.type].name + " ・ " + PZ.levelName(lv, S.course)));
    c2.appendChild(btn(x.practiceGo(PRACTICE_COUNT), "primary blue", function () {
      var used = [], q = [];
      for (var i = 0; i < PRACTICE_COUNT; i++) q.push(newProblem(pick.type, lv, used));
      startSession("practice", q, x.practiceLabel(PZ.byId[pick.type].name));
    }));
    body.appendChild(c2);
    var lr = el("p", "linkrow"); lr.appendChild(btn("おうちの方へ", "ghost", showParent)); body.appendChild(lr);
    PZ.addRuby(cs); ruby($("home"));
  }

  // ---------- 出題 ----------
  function curProblem() { return S.session.queue[S.session.idx]; }
  function drawDots(node) {
    var ses = S.session; clear(node);
    ses.queue.forEach(function (_, i) {
      var d = el("i", ses.results[i] || (i === ses.idx ? "now" : ""));
      node.appendChild(d);
    });
  }
  function problemView(p, withNo) {
    var f = document.createDocumentFragment(), ses = S.session;
    if (withNo) f.appendChild(el("p", "qno", T().qno(ses.idx + 1, ses.queue.length)));
    if (withNo) { var sp = speakButton(p); if (sp) f.appendChild(sp); }
    f.appendChild(el("p", "q", p.question));
    if (p.conditions && p.conditions.length) {
      var ol = el("ol", "cond" + (p.plainConditions ? " plain" : ""));
      p.conditions.forEach(function (c) { ol.appendChild(el("li", null, c)); });
      f.appendChild(ol);
    }
    var fig = PZ.drawFigure(p.figure);
    if (fig) { var w = el("div", "fig"); w.appendChild(fig); f.appendChild(w); }
    if (!withNo && p.answer.choiceFigs) { // 見直しのときは、えらぶ絵もならべる
      var ps = el("div", "picshow");
      p.answer.choiceFigs.forEach(function (cf, i) { var sn = el("span"); sn.appendChild(PZ.drawFigure(cf)); sn.appendChild(document.createTextNode(p.answer.choices[i])); ps.appendChild(sn); });
      f.appendChild(ps);
    }
    return f;
  }
  function showPlay() {
    var ses = S.session, p = curProblem(), cur = ses.cur;
    show("play");
    drawDots($("dots"));
    $("playTag").textContent = p.typeName + "・" + PZ.levelName(p.level, S.course);
    clear($("workBody")).appendChild(problemView(p, true));
    if (cur.input === null) cur.input = emptyInput(p);
    activeField = 0;
    renderAnswer(); renderHints(); setMsg(""); resetGive();
    ruby($("play")); setPen(false); inkResize();
    timing = true; tStart = Date.now();
  }
  var giveArmed = false;
  function resetGive() { giveArmed = false; $("giveUp").textContent = T().giveUp; }
  function setMsg(t, ng) { var m = $("msg"); m.textContent = t; m.className = "msg" + (ng ? " ng" : ""); ruby(m); }
  function renderHints() {
    var p = curProblem(), cur = S.session.cur, box = clear($("hints"));
    for (var i = 0; i < cur.hints; i++) {
      var h = el("p", "hint"); h.appendChild(el("b", null, T().hint + (i + 1) + " ")); h.appendChild(document.createTextNode(p.hints[i])); box.appendChild(h);
    }
    var left = p.hints.length - cur.hints;
    $("hintBtn").textContent = T().hintBtn(left);
    $("hintBtn").disabled = !left; ruby(box);
  }

  // ---------- 答えの入れ方 ----------
  var activeField = 0;
  function emptyInput(p) {
    var a = p.answer;
    if (a.format === "number") return "";
    if (a.format === "choice") return null;
    if (a.format === "pick") return [];
    if (a.format === "order") return a.labels.map(function () { return null; });
    if (a.format === "multi") return a.fields.map(function () { return ""; });
    var g = []; for (var r = 0; r < a.size; r++) { g.push([]); for (var c = 0; c < a.size; c++) g[r].push(null); }
    a.given.forEach(function (v) { g[v[0]][v[1]] = v[2]; });
    return g;
  }
  function keypad(onKey) {
    var k = el("div", "keypad");
    ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"].forEach(function (d) { k.appendChild(btn(d, null, function () { onKey(d); })); });
    var del = btn(T().del, null, function () { onKey("del"); }); del.style.gridColumn = "span 5"; del.style.fontSize = "16px"; k.appendChild(del);
    return k;
  }
  function typeDigit(s, d) { if (d === "del") return s.slice(0, -1); return s.length >= PZ.MAX_DIGITS ? s : s + d; }
  // 数字を1つ入れる。いっぱいで入らないときは、だまって捨てずに知らせる
  function enterDigit(s, d, put) { var v = typeDigit(s, d), full = d !== "del" && v === s; put(v); changed(); if (full) setMsg(T().full(PZ.MAX_DIGITS)); }
  function changed() { save(); renderAnswer(); ruby($("answerUI")); setMsg(""); resetGive(); }
  function renderAnswer() {
    var p = curProblem(), a = p.answer, cur = S.session.cur, box = clear($("answerUI"));
    if (a.format === "number") {
      var nb = el("div", "numbox"); nb.appendChild(el("span", "val", cur.input || "\u00a0")); nb.appendChild(el("span", "unit", a.unit || "")); box.appendChild(nb);
      box.appendChild(keypad(function (d) { enterDigit(cur.input, d, function (v) { cur.input = v; }); }));
    } else if (a.format === "choice") {
      var o = el("div", a.choiceFigs ? "picopts" : a.big ? "opts bigopts" : "opts");
      a.choices.forEach(function (c, i) { var b = btn(a.choiceFigs ? "" : c, null, function () { cur.input = c; changed(); }); b.setAttribute("aria-pressed", String(cur.input === c)); if (a.choiceFigs) { b.appendChild(PZ.drawFigure(a.choiceFigs[i])); b.appendChild(el("b", null, c)); } o.appendChild(b); });
      box.appendChild(o);
    } else if (a.format === "pick") {
      var op = el("div", "opts");
      a.choices.forEach(function (c) {
        var b = btn(c, null, function () { var i = cur.input.indexOf(c); if (i >= 0) cur.input.splice(i, 1); else cur.input.push(c); changed(); });
        b.setAttribute("aria-pressed", String(cur.input.indexOf(c) >= 0)); op.appendChild(b);
      });
      box.appendChild(op);
      box.appendChild(el("p", "note", "おすものを全部選びます。もう一度おすと、取り消せます。今 " + cur.input.length + "こ 選んでいます。"));
    } else if (a.format === "order") {
      var sl = el("div", "slots");
      a.labels.forEach(function (lab, i) {
        var b = btn("", cur.input[i] ? "filled" : "", function () { if (cur.input[i]) { cur.input[i] = null; changed(); } });
        b.appendChild(el("small", null, lab)); b.appendChild(document.createTextNode(cur.input[i] || "\u00a0")); sl.appendChild(b);
      });
      box.appendChild(sl);
      var pool = el("div", "opts");
      a.items.forEach(function (it) {
        var b = btn(it, null, function () { var i = cur.input.indexOf(null); if (i >= 0) { cur.input[i] = it; changed(); } });
        b.disabled = cur.input.indexOf(it) >= 0; pool.appendChild(b);
      });
      box.appendChild(pool);
      box.appendChild(el("p", "note", T().orderNote));
    } else if (a.format === "multi") {
      var hasNum = false;
      a.fields.forEach(function (f, i) {
        var w = el("div", "field"); w.appendChild(el("span", null, f.label));
        if (f.options) {
          var o2 = el("div", "opts");
          f.options.forEach(function (c) { var b = btn(c, null, function () { cur.input[i] = cur.input[i] === c ? "" : c; changed(); }); b.setAttribute("aria-pressed", String(cur.input[i] === c)); o2.appendChild(b); });
          w.appendChild(o2);
        } else {
          hasNum = true;
          var b3 = btn((cur.input[i] || "\u00a0\u00a0") + " " + (f.unit || ""), null, function () { activeField = i; renderAnswer(); ruby($("answerUI")); });
          b3.setAttribute("aria-pressed", String(activeField === i)); b3.style.minWidth = "110px";
          var o3 = el("div", "opts"); o3.appendChild(b3); w.appendChild(o3);
        }
        box.appendChild(w);
      });
      if (hasNum) {
        box.appendChild(el("p", "note", "入れたい所をおしてから、数字をおします。"));
        box.appendChild(keypad(function (d) { enterDigit(cur.input[activeField], d, function (v) { cur.input[activeField] = v; }); }));
      }
    } else if (a.format === "grid") {
      var n = a.size, g = el("div", "agrid"); g.style.gridTemplateColumns = "repeat(" + (n + 1) + ", auto)";
      var isGiven = function (r, c) { return a.given.some(function (v) { return v[0] === r && v[1] === c; }); };
      for (var r = 0; r < n; r++) {
        for (var c = 0; c < n; c++) (function (r, c) {
          var v = cur.input[r][c], b = btn(v === null ? "" : String(v), isGiven(r, c) ? "given" : "", function () {
            var i = a.values.indexOf(cur.input[r][c]); cur.input[r][c] = i + 1 < a.values.length ? a.values[i + 1] : null; changed();
          });
          b.disabled = isGiven(r, c); b.setAttribute("aria-label", (r + 1) + "段目の左から" + (c + 1) + "番目"); g.appendChild(b);
        })(r, c);
        g.appendChild(el("span", null, String(a.rowSums[r])));
      }
      a.colSums.forEach(function (s) { g.appendChild(el("span", null, String(s))); });
      g.appendChild(el("span", null, "合計")).style.background = "none";
      box.appendChild(g);
      box.appendChild(el("p", "note", "マスをおすたびに、" + a.values.join("→") + "→空 と変わります。"));
    }
  }
  // 入力を答えの形にそろえる。まだ入っていない所があれば null
  function readAnswer(p, input) {
    var a = p.answer, num = function (s) { return s === "" ? null : String(parseInt(s, 10)); };
    if (a.format === "number") { var v = num(input); return v === null ? null : [v]; }
    if (a.format === "choice") return input === null ? null : [input];
    if (a.format === "pick") return input.length ? a.choices.filter(function (c) { return input.indexOf(c) >= 0; }) : null;
    if (a.format === "order") return input.indexOf(null) >= 0 ? null : input.slice();
    if (a.format === "multi") {
      var out = a.fields.map(function (f, i) { return f.options ? (input[i] || null) : num(input[i]); });
      return out.indexOf(null) >= 0 ? null : out;
    }
    return input.some(function (row) { return row.indexOf(null) >= 0; }) ? null : input;
  }
  function answerText(p, v) {
    var a = p.answer;
    if (a.format === "number") return v[0] + (a.unit || "");
    if (a.format === "choice") return v[0];
    if (a.format === "pick") return v.map(function (c) { return c + (a.unit || ""); }).join("、");
    if (a.format === "order") return v.join(" → ");
    if (a.format === "multi") return a.fields.map(function (f, i) { return f.label + "=" + v[i] + (f.unit || ""); }).join("、");
    return v.map(function (row) { return row.join("・"); }).join(" / ");
  }

  // ---------- 問題文の読み上げ(低学年用・幼稚園児用) ----------
  // 端末の中にある日本語の声だけを使う(問題文を外に送る声は使わない)。声がなければボタンを出さない
  function voice() {
    if (!window.speechSynthesis) return null;
    return speechSynthesis.getVoices().filter(function (v) { return v.localService && /^ja/i.test(v.lang); })[0] || null;
  }
  function stopSpeak() { if (window.speechSynthesis) speechSynthesis.cancel(); }
  function speakButton(p) {
    if (!isKids() || !voice()) return null;
    return btn(T().speak, "speak", function () {
      stopSpeak();
      var u = new SpeechSynthesisUtterance([p.question].concat(p.conditions).join(" ")); u.voice = voice(); u.lang = "ja-JP"; u.rate = 0.9; speechSynthesis.speak(u);
    });
  }
  // 声の一覧はあとから届くことがあるので、届いたらボタンを足す
  if (window.speechSynthesis && speechSynthesis.addEventListener) speechSynthesis.addEventListener("voiceschanged", function () {
    if ($("play").hidden || !S.session || document.querySelector("#workBody .speak")) return;
    var b = speakButton(curProblem()), q = document.querySelector("#workBody .q"); if (b && q) q.parentNode.insertBefore(b, q);
  });

  // ---------- 時間(画面には出さない) ----------
  var timing = false, tStart = 0;
  function flushTime() {
    if (!timing || !S.session) return;
    var now = Date.now(); S.session.cur.elapsed += Math.min(600, (now - tStart) / 1000); tStart = now;
  }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) { flushTime(); save(); var was = timing; timing = false; resumeTiming = was; }
    else if (resumeTiming) { timing = true; tStart = Date.now(); }
  });
  var resumeTiming = false;
  window.addEventListener("pagehide", function () { flushTime(); save(); });

  // ---------- 答え合わせと記録 ----------
  function submit() {
    var p = curProblem(), cur = S.session.cur, v = readAnswer(p, cur.input);
    if (v === null) { setMsg(T().missing, true); return; }
    flushTime(); cur.attempts++;
    if (same(v, p.answer.correct)) finish(true, false, v);
    else if (cur.attempts >= 2) finish(false, false, v);
    else { setMsg(T().wrong, true); save(); }
  }
  function finish(correct, gaveUp, given) {
    var ses = S.session, p = curProblem(), cur = ses.cur, t = today(), now = Date.now();
    var rec = {
      rid: S.deviceId + "-" + now.toString(36) + "-" + (S.seq++), problem: p, at: new Date().toISOString(), day: t,
      correct: correct, firstTry: correct && cur.attempts === 1, attempts: cur.attempts, hints: cur.hints,
      seconds: Math.round(cur.elapsed), gaveUp: gaveUp, mode: ses.mode, nextReview: null
    };
    var rv = null; S.reviews.forEach(function (r) { if (r.pid === p.id && !r.done) rv = r; });
    if (!correct) {
      // まちがえた問題・分からなかった問題は、次の日から復習に出す
      if (rv) { rv.stage = 0; rv.base = t; rv.due = addDays(t, 1); rv.updated = now; }
      else S.reviews.push({ pid: p.id, problem: p, stage: 0, base: t, due: addDays(t, 1), updated: now, done: false });
      rec.nextReview = addDays(t, 1);
    } else if (rv && ses.mode === "review") {
      rv.stage++; rv.updated = now;
      if (rv.stage >= REVIEW_DAYS.length) rv.done = true;
      else { var d = addDays(rv.base, REVIEW_DAYS[rv.stage]); rv.due = d > t ? d : addDays(t, 1); rec.nextReview = rv.due; }
    }
    S.records.push(rec);
    ses.results[ses.idx] = correct ? (rec.firstTry ? "o" : "t") : "x";
    cur.phase = "explain"; cur.outcome = { correct: correct, gaveUp: gaveUp, firstTry: rec.firstTry, given: given ? answerText(p, given) : "", nextReview: rec.nextReview };
    save(); showExplain();
  }
  function showExplain() {
    var x = T(), ses = S.session, p = curProblem(), o = ses.cur.outcome, body = clear($("explainBody"));
    show("explain"); drawDots($("dots2"));
    body.appendChild(el("p", "verdict " + (o.correct ? "ok" : "ng"), x.verdict(o)));
    if (!o.correct && o.given) body.appendChild(el("p", "note", x.yours + o.given));
    body.appendChild(el("p", "ansline", x.ans + answerText(p, p.answer.correct)));
    if (p.answer.choiceFigs) { var cw = el("div", "fig"); cw.appendChild(PZ.drawFigure(p.answer.choiceFigs[p.answer.choices.indexOf(p.answer.correct[0])])); body.appendChild(cw); }
    body.appendChild(el("h2", null, x.how));
    var ol = el("ol", "exp"); p.explanation.forEach(function (s) { ol.appendChild(el("li", null, s)); }); body.appendChild(ol);
    if (p.explainFigure) { var ef = PZ.drawFigure(p.explainFigure); if (ef) { var fw = el("div", "fig"); fw.appendChild(ef); body.appendChild(fw); } }
    if (o.nextReview) body.appendChild(el("p", "note", x.nextReview(o.correct, jpDate(o.nextReview))));
    var det = el("details"); det.appendChild(el("summary", null, x.again)); det.appendChild(problemView(p, false)); body.appendChild(det);
    $("next").textContent = ses.idx + 1 < ses.queue.length ? x.next : x.toResult;
    ruby($("explain"));
  }
  function next() {
    var ses = S.session;
    if (ses.idx + 1 < ses.queue.length) { ses.idx++; ses.cur = freshCur(); save(); showPlay(); return; }
    if (ses.mode === "today") S.done[S.course] = today();
    S.session = null; save(); showResult(ses);
  }
  function showResult(ses) {
    show("result");
    var body = clear($("resultBody")), ok = ses.results.filter(function (r) { return r !== "x"; }).length, miss = ses.queue.length - ok;
    $("resultTitle").textContent = miss === 0 ? T().perfect : T().finished;
    body.appendChild(el("p", "verdict", T().score(ses.label, ses.queue.length, ok)));
    var ul = el("ul", "reslist");
    ses.queue.forEach(function (p, i) {
      var li = el("li"); li.appendChild(el("span", "m", { o: "○", t: "△", x: "×" }[ses.results[i]])); li.appendChild(el("span", null, p.typeName + "(" + PZ.byId[p.type].subNames[p.sub] + ")")); ul.appendChild(li);
    });
    body.appendChild(ul);
    body.appendChild(el("p", "note", T().legend));
    if (miss) body.appendChild(el("p", null, T().missNote));
    ruby($("result"));
  }

  // ---------- 書き込み(メモ) ----------
  var work = $("work"), canvas = $("ink"), ctx = canvas.getContext("2d"), stroke = null;
  function setPen(on) { work.classList.toggle("pen", on); $("penToggle").setAttribute("aria-pressed", String(on)); $("penToggle").textContent = on ? T().penOff : T().penOn; }
  function inkResize() {
    var w = work.clientWidth, h = work.clientHeight, dpr = window.devicePixelRatio || 1;
    if (!w || !h) return;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); redraw();
  }
  function drawStroke(s, w) {
    var k = w / s.w, p = s.pts;
    ctx.beginPath(); ctx.moveTo(p[0] * k, p[1] * k);
    if (p.length === 2) ctx.lineTo(p[0] * k + 0.1, p[1] * k + 0.1);
    for (var i = 2; i < p.length; i += 2) ctx.lineTo(p[i] * k, p[i + 1] * k);
    ctx.stroke();
  }
  function redraw() {
    var w = work.clientWidth;
    ctx.clearRect(0, 0, w, work.clientHeight);
    ctx.lineWidth = 2.6; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#1c5fb8";
    if (!S.session) return;
    S.session.cur.strokes.forEach(function (s) { drawStroke(s, w); });
    if (stroke) drawStroke(stroke, w);
  }
  function pos(e) { var r = canvas.getBoundingClientRect(); return [Math.round(e.clientX - r.left), Math.round(e.clientY - r.top)]; }
  canvas.addEventListener("pointerdown", function (e) {
    if (!work.classList.contains("pen")) return;
    e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* 古いブラウザ */ }
    stroke = { w: work.clientWidth, pts: pos(e) }; redraw();
  });
  canvas.addEventListener("pointermove", function (e) {
    if (!stroke) return;
    var q = pos(e), n = stroke.pts.length;
    if (Math.abs(q[0] - stroke.pts[n - 2]) + Math.abs(q[1] - stroke.pts[n - 1]) < 2) return;
    stroke.pts.push(q[0], q[1]); redraw();
  });
  function endStroke() { if (!stroke) return; S.session.cur.strokes.push(stroke); stroke = null; save(); redraw(); }
  canvas.addEventListener("pointerup", endStroke);
  canvas.addEventListener("pointercancel", endStroke);
  if (window.ResizeObserver) new ResizeObserver(function () { if (!$("play").hidden) inkResize(); }).observe(work);
  else window.addEventListener("resize", inkResize);

  // ---------- 保護者画面 ----------
  var importMsg = "";
  function fmtTime(s) { s = Math.round(s); return s < 60 ? s + "秒" : Math.floor(s / 60) + "分" + ("0" + (s % 60)).slice(-2) + "秒"; }
  function pct(a, b) { return b ? Math.round(a / b * 100) + "%" : "―"; }
  function showParent() {
    show("parent");
    var body = clear($("parentBody")), c, t = today();
    // 型ごとの成績
    c = el("div", "card"); c.appendChild(el("h2", null, "型ごとの成績(" + PZ.courseName(S.course) + ")"));
    var recs = S.records.filter(function (r) { return inCourse(r.problem); });
    var st = courseTypes().map(function (ty) { return { ty: ty, s: statsOf(ty.id) }; });
    var rates = st.filter(function (x) { return x.s.n >= 5; }).map(function (x) { return x.s.solo / x.s.n; });
    var avg = rates.length ? rates.reduce(function (a, b) { return a + b; }, 0) / rates.length : 0;
    var wrap = el("div", "scroll"), tb = el("table", "stats"), hd = el("tr");
    ["型", "問題数", "正解", "ひとりで正解", "平均時間", "ヒント"].forEach(function (h) { hd.appendChild(el("th", null, h)); });
    var th = el("thead"); th.appendChild(hd); tb.appendChild(th);
    var bd = el("tbody"), weakNames = [];
    st.forEach(function (x) {
      var s = x.s, tr = el("tr"), weak = s.n >= 5 && (s.solo / s.n < 0.5 || s.solo / s.n < avg - 0.15);
      if (weak) weakNames.push(x.ty.name);
      tr.appendChild(el("td", weak ? "weak" : "", x.ty.name + (weak ? "(苦手)" : "")));
      tr.appendChild(el("td", null, String(s.n))); tr.appendChild(el("td", null, pct(s.correct, s.n))); tr.appendChild(el("td", null, pct(s.solo, s.n)));
      tr.appendChild(el("td", null, s.n ? fmtTime(s.seconds) : "―")); tr.appendChild(el("td", null, s.n ? s.hints.toFixed(1) + "回" : "―"));
      bd.appendChild(tr);
    });
    tb.appendChild(bd); wrap.appendChild(tb); c.appendChild(wrap);
    c.appendChild(el("p", "note", "「ひとりで正解」は、ヒントを使わず1回目で正解した割合です。「正解」には2回目の正解もふくみます。「苦手」は、5問以上解いた型のうち、ひとりで正解が半分より少ないか、ほかの型よりはっきり低い型です。"));
    c.appendChild(el("p", null, weakNames.length ? "苦手な型:" + weakNames.join("、") + "。「今日の5問」で多めに出ます。" : recs.length ? "今のところ、目立って苦手な型はありません。" : "まだ記録がありません。"));
    var nr = (S.removed || []).filter(function (r) { return inCourse(r.problem); }).length;
    if (nr) c.appendChild(el("p", "note", "3けたの答えが入力できない不具合で不正解になった「数の推理」の記録 " + nr + "問は、成績から外しました。"));
    c.appendChild(el("p", "note", "ほかの学年用の成績は、ホームで学年を切りかえてから開くと見られます。"));
    body.appendChild(c);

    // 難しさ
    c = el("div", "card"); c.appendChild(el("h2", null, "難しさの設定"));
    c.appendChild(el("p", "note", "ホームの「今日の5問」の難しさが「おまかせ」のときに使う設定です。ホームで「おまかせ」以外を選ぶと、そちらが優先されます。自動では変わりません。提案を見て、ここで変えてください。"));
    courseTypes().forEach(function (ty) {
      var row = el("div", "lvrow"); row.appendChild(el("b", null, ty.name));
      var sel = el("select"); sel.setAttribute("aria-label", ty.name + "の難しさ");
      PZ.LEVELS.forEach(function (L) { var o = el("option", null, PZ.levelName(L[0], S.course)); o.value = L[0]; sel.appendChild(o); });
      sel.value = levelOf(ty.id);
      sel.addEventListener("change", function () { S.levels[ty.id] = sel.value; save(); showParent(); });
      row.appendChild(sel);
      var lv = levelOf(ty.id), rs = S.records.filter(function (r) { return r.problem.type === ty.id && r.problem.level === lv && r.mode !== "review"; }).slice(-10);
      var r = soloRate(rs), idx = ["basic", "standard", "challenge"].indexOf(lv), tip;
      if (rs.length < 10) tip = "この難しさの記録は " + rs.length + "問(10問たまると提案が出ます)";
      else if (r >= 0.8 && idx < 2) tip = "最近10問は " + Math.round(r * 100) + "% ひとりで正解。1段上げてもよさそうです。";
      else if (r <= 0.4 && idx > 0) tip = "最近10問は " + Math.round(r * 100) + "% ひとりで正解。1段下げてもよさそうです。";
      else tip = "最近10問は " + Math.round(r * 100) + "% ひとりで正解。今のままでよさそうです。";
      row.appendChild(el("span", "note", tip)); c.appendChild(row);
    });
    body.appendChild(c);

    // 復習
    c = el("div", "card"); c.appendChild(el("h2", null, "復習の予定"));
    var mine = S.reviews.filter(function (r) { return inCourse(r.problem); }), open = mine.filter(function (r) { return !r.done; });
    c.appendChild(el("p", null, "今日出る問題:" + open.filter(function (r) { return r.due <= t; }).length + "問 / このあと出る問題:" + open.filter(function (r) { return r.due > t; }).length + "問 / 3回の復習が終わった問題:" + mine.filter(function (r) { return r.done; }).length + "問"));
    c.appendChild(el("p", "note", "まちがえた問題と「分からない」を選んだ問題は、1日後、3日後、7日後に同じ問題が出ます。復習でまたまちがえると、1日後からやり直します。"));
    body.appendChild(c);

    // 最近の記録
    c = el("div", "card"); c.appendChild(el("h2", null, "最近の記録"));
    if (!recs.length) c.appendChild(el("p", "note", "まだありません。"));
    var ul = el("ul", "reslist");
    recs.slice(-10).reverse().forEach(function (r) {
      var li = el("li"); li.appendChild(el("span", "m", r.correct ? (r.firstTry ? "○" : "△") : "×"));
      li.appendChild(el("span", null, jpDate(r.day) + " " + r.problem.typeName + "(" + PZ.levelName(r.problem.level, S.course) + ") " + fmtTime(r.seconds) + "・ヒント" + r.hints + "回" + (r.gaveUp ? "・分からない" : "")));
      ul.appendChild(li);
    });
    c.appendChild(ul); body.appendChild(c);

    // 書き出し・読み込み
    c = el("div", "card"); c.appendChild(el("h2", null, "記録の書き出し・読み込み"));
    c.appendChild(el("p", "note", "記録はこの端末のブラウザの中だけにあります。別の端末に移すときは、ここでファイルに書き出し、相手の端末で読み込みます。読み込んでも今の記録は消えず、同じ記録が二重になることもありません。"));
    var row2 = el("div", "row");
    row2.appendChild(btn("ファイルに書き出す", null, exportFile));
    var fi = el("input"); fi.type = "file"; fi.accept = ".json,application/json"; fi.hidden = true;
    fi.addEventListener("change", function () { if (fi.files[0]) importFile(fi.files[0]); });
    row2.appendChild(btn("ファイルから読み込む", null, function () { fi.click(); })); row2.appendChild(fi);
    c.appendChild(row2);
    var m = el("p", "msg", importMsg); m.id = "ioMsg"; c.appendChild(m);
    // ファイルが使えない端末のための方法: 文字としてコピーして、相手の端末ではり付ける
    var det = el("details"); det.appendChild(el("summary", null, "ファイルが使えないとき(コピーとはり付け)"));
    det.appendChild(el("p", "note", "「記録をコピーする」をおし、メモやメールなどで相手の端末に送ります。相手の端末では、下のらんにはり付けて「はり付けた記録を読み込む」をおします。"));
    var ta = el("textarea", "pastebox"); ta.id = "pasteBox"; ta.rows = 4; ta.setAttribute("aria-label", "記録をはり付けるらん"); ta.placeholder = "ここに記録をはり付ける";
    var row3 = el("div", "row");
    row3.appendChild(btn("記録をコピーする", null, function () {
      var text = JSON.stringify(exportData()), shown = function () { ta.value = text; ta.focus(); ta.select(); m.textContent = "コピーできなかったので、下のらんに出しました。全部選んでコピーしてください。"; };
      try { navigator.clipboard.writeText(text).then(function () { m.textContent = "コピーしました(" + S.records.length + "問)。"; }, shown); } catch (e) { shown(); }
    }));
    row3.appendChild(btn("はり付けた記録を読み込む", null, function () { if (ta.value.trim()) importText(ta.value); else m.textContent = "先に、下のらんに記録をはり付けてください。"; }));
    det.appendChild(row3); det.appendChild(ta); c.appendChild(det);
    c.appendChild(el("p", "note", "記録の数(全部の学年用を合わせて):" + S.records.length + "問"));
    body.appendChild(c);
    importMsg = "";
  }
  function exportData() { return { app: APP, v: 1, exportedAt: new Date().toISOString(), deviceId: S.deviceId, records: S.records, reviews: S.reviews }; }
  // claude.ai に置いたページでは、ふつうの方法ではファイルを保存できないので、専用の保存機能を使う
  var hosted = !!(window.claude && window.claude.use), saver = null;
  if (hosted) window.claude.use("downloads").then(function (d) { saver = d; }, function () { saver = null; });
  function exportFile() {
    var name = "puzzle-kiroku-" + today().replace(/-/g, "") + ".json";
    if (hosted) {
      var fail = "ファイルに保存できませんでした。下の「記録をコピーする」を使ってください。";
      if (!saver) { importMsg = fail; showParent(); return; }
      saver.save({ filename: name, data: JSON.stringify(exportData()) }).then(
        function () { importMsg = "書き出しました(" + S.records.length + "問)。"; showParent(); },
        function (e) { importMsg = e && e.code === "declined" ? "書き出しをやめました。" : fail; showParent(); });
      return;
    }
    var blob = new Blob([JSON.stringify(exportData())], { type: "application/json" }), a = el("a");
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    importMsg = "書き出しました(" + S.records.length + "問)。"; showParent();
  }
  // 読み込みは「足すだけ」。同じ記録(rid が同じ)は足さない。復習は新しいほうの進み具合を残す。
  function mergeData(d) {
    if (!d || d.app !== APP || !Array.isArray(d.records) || !Array.isArray(d.reviews)) throw new Error("このアプリの記録ファイルではありません。");
    var have = {}, added = 0, dup = 0;
    S.records.concat(S.removed || []).forEach(function (r) { have[r.rid] = true; });
    d.records.forEach(function (r) {
      if (!r || !r.rid || !r.problem || !r.problem.type) return;
      if (have[r.rid]) { dup++; return; }
      if (byDigitBug(r)) return;
      have[r.rid] = true; S.records.push(r); added++;
    });
    S.records.sort(function (a, b) { return a.at < b.at ? -1 : a.at > b.at ? 1 : 0; });
    d.reviews.forEach(function (v) {
      if (!v || !v.pid || !v.problem) return;
      var mine = null; S.reviews.forEach(function (r) { if (r.pid === v.pid) mine = r; });
      if (!mine) S.reviews.push(v);
      else if ((v.updated || 0) > (mine.updated || 0)) S.reviews[S.reviews.indexOf(mine)] = v;
    });
    save();
    return { added: added, dup: dup };
  }
  function importFile(file) {
    var fr = new FileReader();
    fr.onload = function () {
      try { var r = mergeData(JSON.parse(fr.result)); importMsg = r.added + "問の記録を足しました。" + (r.dup ? "(" + r.dup + "問は、もうある記録なので足していません。)" : ""); }
      catch (e) { importMsg = "読み込めませんでした。" + (e.message || ""); }
      showParent();
    };
    fr.readAsText(file);
  }
  function importText(text) {
    try { var r = mergeData(JSON.parse(text)); importMsg = r.added + "問の記録を足しました。" + (r.dup ? "(" + r.dup + "問は、もうある記録なので足していません。)" : ""); }
    catch (e) { importMsg = "読み込めませんでした。" + (e instanceof SyntaxError ? "記録の文字が全部そろっていないようです。" : (e.message || "")); }
    showParent();
  }

  // ---------- ボタン ----------
  $("submit").addEventListener("click", submit);
  $("hintBtn").addEventListener("click", function () { var cur = S.session.cur; if (cur.hints < curProblem().hints.length) { cur.hints++; save(); renderHints(); } });
  $("giveUp").addEventListener("click", function () {
    if (!giveArmed) { giveArmed = true; $("giveUp").textContent = T().seeAnswer; setMsg(T().giveMsg); return; }
    flushTime(); finish(false, true, null);
  });
  $("quit").addEventListener("click", function () { flushTime(); save(); showHome(); });
  $("next").addEventListener("click", next);
  $("toHome").addEventListener("click", showHome);
  $("parentBack").addEventListener("click", showHome);
  $("penToggle").addEventListener("click", function () { setPen(!work.classList.contains("pen")); });
  $("penUndo").addEventListener("click", function () { S.session.cur.strokes.pop(); save(); redraw(); });
  $("penClear").addEventListener("click", function () { S.session.cur.strokes = []; save(); redraw(); });
  document.addEventListener("keydown", function (e) {
    if ($("play").hidden || !S.session || curProblem().answer.format !== "number") return;
    if (/^[0-9]$/.test(e.key)) enterDigit(S.session.cur.input, e.key, function (v) { S.session.cur.input = v; });
    else if (e.key === "Backspace") { S.session.cur.input = typeDigit(S.session.cur.input, "del"); changed(); }
    else if (e.key === "Enter") submit();
  });

  // 動作確認用の入口(画面からは使わない)
  window.PZ_APP = {
    state: function () { return S; }, exportData: exportData, mergeData: mergeData, key: KEY,
    open: function (queue) { queue.forEach(function (p) { delete p.check; }); setCourse(PZ.byId[queue[0].type].course); startSession("practice", queue, "確認"); }
  };

  // 開いたとき: とちゅうの問題があれば、同じ問題から始める
  if (S.session && S.session.cur.phase === "play") showPlay();
  else if (S.session) showExplain();
  else showHome();
})();
