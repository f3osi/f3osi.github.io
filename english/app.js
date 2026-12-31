(function () {
  var STORE = "mamdouh-english-app-v1";
  var view = document.getElementById("view");
  var data = window.ENG;
  var questions = data.questions;
    var state = load();
  if (state.autoAdvance == null) state.autoAdvance = true;
  var simTick = 0;
  var advanceTimer = 0;
  var advanceTick = 0;
  var pendingCommit = 0;
  var pendingAnswer = null;
  var advancePaused = false;
  var PAIR_COLORS = ["#e8894a", "#5ec8c0", "#f0d56a", "#8ea0ff", "#ff8fab", "#7dcea0", "#c9a0ff"];

  function load() {
    try {
      var raw = localStorage.getItem(STORE);
      if (raw) return JSON.parse(raw);
    } catch (err) {}
    return { session: null, pageBest: {}, unitBest: {}, lastSim: null, autoAdvance: true };
  }
  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (err) {}
  }
  function esc(text) {
    return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function ltr(text) {
    return '<bdi dir="ltr">' + esc(text) + "</bdi>";
  }
  function norm(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[\u2018\u2019\u201B\u2032`´]/g, "'")
      .replace(/[^a-z0-9' ]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }
  function canon(text) {
    var value = norm(text);
    var swaps = [
      ["didn't", "did not"], ["don't", "do not"], ["doesn't", "does not"],
      ["isn't", "is not"], ["aren't", "are not"], ["wasn't", "was not"], ["weren't", "were not"],
      ["haven't", "have not"], ["hasn't", "has not"], ["hadn't", "had not"],
      ["won't", "will not"], ["can't", "can not"], ["cannot", "can not"],
      ["couldn't", "could not"], ["shouldn't", "should not"], ["wouldn't", "would not"],
      ["i'm", "i am"], ["it's", "it is"], ["he's", "he is"], ["she's", "she is"],
      ["they're", "they are"], ["we're", "we are"], ["you're", "you are"],
      ["i've", "i have"], ["they've", "they have"], ["we've", "we have"], ["you've", "you have"],
      ["i'll", "i will"], ["they'll", "they will"], ["we'll", "we will"], ["you'll", "you will"],
      ["that's", "that is"], ["there's", "there is"], ["what's", "what is"]
    ];
    swaps.forEach(function (pair) {
      value = value.replace(new RegExp("\\b" + pair[0] + "\\b", "g"), pair[1]);
    });
    return value.replace(/\s+/g, " ").trim();
  }
  function autoOn() {
    return state.autoAdvance !== false;
  }
  function matchesQuery(hay, needle) {
    var raw = String(needle || "").trim().toLowerCase();
    if (!raw) return true;
    if (String(hay || "").toLowerCase().indexOf(raw) !== -1) return true;
    var latin = norm(raw);
    return latin.length > 0 && norm(hay).indexOf(latin) !== -1;
  }
  function byId(id) {
    return questions.find(function (q) { return q.id === id; });
  }
  function unitName(id) {
    var unit = data.units.find(function (item) { return item.id === id; });
    return unit ? unit.name : id;
  }
  function speak(text) {
    if (!text || !window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
      var utter = new SpeechSynthesisUtterance(text);
      utter.lang = "en-US";
      window.speechSynthesis.speak(utter);
    } catch (err) {}
  }
  function haptic(ok) {
    if (!navigator.vibrate) return;
    try { navigator.vibrate(ok ? 12 : [18, 30, 18]); } catch (err) {}
  }
  function shuffle(list) {
    var copy = list.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = copy[i]; copy[i] = copy[j]; copy[j] = tmp;
    }
    return copy;
  }
  function reduceMotion() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  function scrollTop() {
    window.scrollTo(0, 0);
  }
  function snapPassageMark() {
    var mark = document.querySelector(".passage mark");
    var passage = document.getElementById("passage");
    if (!mark || !passage || passage.hidden) return;
    var line = parseFloat(window.getComputedStyle(passage).lineHeight) || 25;
    var markTop = mark.getBoundingClientRect().top - passage.getBoundingClientRect().top + passage.scrollTop;
    passage.scrollTop = Math.max(0, Math.floor(markTop / line) * line);
    if (mark.getBoundingClientRect().top < passage.getBoundingClientRect().top + 1) {
      passage.scrollTop = Math.max(0, passage.scrollTop - line);
    }
  }
  function fitFeedback() {
    var box = document.querySelector(".feedback");
    var scroller = box && box.querySelector(".feedback-scroll");
    if (!box || !scroller) return;
    scroller.style.maxHeight = "";
    box.classList.remove("is-scroll");
    if (window.innerWidth >= 800) return;
    var nav = document.querySelector(".navrow");
    var head = document.querySelector(".qhead") || document.querySelector(".sim-top");
    var navTop = nav ? nav.getBoundingClientRect().top : window.innerHeight;
    var headBottom = head ? head.getBoundingClientRect().bottom : 0;
    var limit = navTop - 14;
    var top = box.getBoundingClientRect().top;
    if (top < headBottom + 8) {
      window.scrollTo(0, Math.max(0, window.scrollY + top - (headBottom + 8)));
      top = box.getBoundingClientRect().top;
    }
    if (box.getBoundingClientRect().bottom <= limit) {
      var settled = box.querySelector(".more-explain");
      if (settled) settled.hidden = true;
      return;
    }
    var room = limit - top;
    if (room < 120) {
      var shift = Math.min(Math.max(0, top - (headBottom + 8)), 120 - room);
      if (shift > 1) window.scrollTo(0, window.scrollY + shift);
      top = box.getBoundingClientRect().top;
      room = limit - top;
    }
    var chrome = box.getBoundingClientRect().height - scroller.getBoundingClientRect().height;
    var innerRoom = room - chrome;
    var scrollTop = scroller.getBoundingClientRect().top;
    var blocks = scroller.querySelectorAll(".status, .ex-card");
    var fitBottom = scrollTop + Math.min(innerRoom, 64);
    for (var i = 0; i < blocks.length; i++) {
      var bottom = blocks[i].getBoundingClientRect().bottom;
      if (bottom <= scrollTop + innerRoom - 2) fitBottom = bottom;
    }
    var maxH = Math.max(64, Math.ceil(fitBottom - scrollTop + 4));
    var more = box.querySelector(".more-explain");
    if (!more) {
      more = document.createElement("p");
      more.className = "more-explain";
      more.textContent = "مرّر لباقي الشرح";
      box.appendChild(more);
    }
    if (maxH < scroller.scrollHeight - 4) {
      scroller.style.maxHeight = maxH + "px";
      box.classList.add("is-scroll");
      more.hidden = false;
    } else {
      more.hidden = true;
    }
  }
  function revealFeedback() {
    var box = document.querySelector(".feedback");
    if (!box) return;
    window.requestAnimationFrame(function () {
      snapPassageMark();
      window.scrollTo(0, 0);
      window.requestAnimationFrame(function () {
        snapPassageMark();
        fitFeedback();
        window.setTimeout(fitFeedback, 280);
      });
    });
  }

  function expectedList(q) {
    if (q.kind === "forms") return [q.answer.past, q.answer.pp];
    if (Array.isArray(q.answer)) return q.answer;
    return [q.answer];
  }
  function fillOk(q, values) {
    var expected = expectedList(q);
    return expected.every(function (want, i) {
      var got = norm(values[i]);
      if (!got) return false;
      if (q.kind === "forms" && i === 1 && q.acceptPp) {
        return q.acceptPp.some(function (item) { return canon(item) === canon(got); });
      }
      var accepts = q.accept && !Array.isArray(q.answer) ? q.accept : [want];
      return accepts.some(function (item) { return canon(item) === canon(got); });
    });
  }
  function choiceIndex(q, value) {
    if (value == null || value === "") return -1;
    var raw = String(value).trim();
    if (/^\d+$/.test(raw) && q.options[Number(raw)] != null) return Number(raw);
    var want = canon(raw);
    for (var i = 0; i < q.options.length; i++) if (canon(q.options[i]) === want) return i;
    return -1;
  }
  function grade(q, response) {
    if (!response) return false;
    if (q.kind === "mcq" || q.kind === "odd") return choiceIndex(q, response.value) === q.answer;
    if (q.kind === "pa" || q.kind === "cs") return String(response.value || "").toUpperCase() === q.answer;
    if (q.kind === "order") return canon(response.value || (response.parts || []).join(" ")) === canon(q.answer);
    if (q.kind === "match") {
      return q.pairs.every(function (pair) { return response.map && canon(response.map[pair[0]]) === canon(pair[1]); });
    }
    if (q.kind === "fill" || q.kind === "forms") return fillOk(q, response.values || []);
    return false;
  }
  function pickedText(q, ans) {
    if (!ans) return "بدون إجابة";
    if (q.kind === "mcq" || q.kind === "odd") {
      var idx = choiceIndex(q, ans.value);
      return idx >= 0 ? q.options[idx] : String(ans.value || "");
    }
    if (q.kind === "pa" || q.kind === "cs") return String(ans.value || "");
    if (q.kind === "order") return ans.value || (ans.parts || []).join(" ");
    if (q.kind === "match") {
      if (!ans.map) return "بدون إجابة";
      return q.pairs.map(function (pair) { return pair[0] + " = " + (ans.map[pair[0]] || "—"); }).join(" · ");
    }
    if (q.kind === "forms") return (ans.values || []).join(" → ");
    return (ans.values || []).join(" / ");
  }
  function correctText(q) {
    if (q.kind === "mcq" || q.kind === "odd") return q.options[q.answer];
    if (q.kind === "forms") return q.answer.past + " → " + q.answer.pp;
    if (q.kind === "match") return q.pairs.map(function (pair) { return pair[0] + " = " + pair[1]; }).join(" · ");
    if (Array.isArray(q.answer)) return q.answer.join(" / ");
    return String(q.answer);
  }

  var UNIT_LOOK = {
    u1: { ar: "التقنية والتواصل", color: "#8ea0ff", icon: "01" },
    u2: { ar: "الجريمة والمبني للمجهول", color: "#ef6b78", icon: "02" },
    u3: { ar: "السفر ودرجة الصفة", color: "#5ec8c0", icon: "03" },
    u4: { ar: "الإعلام والضمائر", color: "#f0d56a", icon: "04" },
    u5: { ar: "الذيول والإلزام", color: "#3dbe8c", icon: "05" },
    read: { ar: "القراءة والفهم", color: "#e8894a", icon: "Aa" }
  };

  function ring(pct, color) {
    var offset = 100 - Math.max(0, Math.min(100, pct));
    return '<svg class="ring" viewBox="0 0 36 36" aria-hidden="true"><circle class="track" cx="18" cy="18" r="15.5" pathLength="100"></circle><circle class="value" cx="18" cy="18" r="15.5" pathLength="100" stroke="' + color + '" stroke-dasharray="100" stroke-dashoffset="' + offset + '"></circle></svg>';
  }

  function speakerIcon() {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 10v4h3.2L12 17.2V6.8L8.2 10H5z" fill="currentColor" stroke="none"></path><path d="M15.2 9.2a3.6 3.6 0 0 1 0 5.6"></path><path d="M17.4 7a6.4 6.4 0 0 1 0 10"></path></svg>';
  }
  function backIcon() {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"></path></svg>';
  }

  function home() {
    stopSim();
    document.body.classList.remove("in-quiz");
    document.body.classList.remove("in-sim");
    document.body.classList.remove("reading-locked");
    document.body.classList.remove("answered");
    scrollTop();
    var counts = {};
    questions.forEach(function (q) { counts[q.unit] = (counts[q.unit] || 0) + 1; });
    view.innerHTML =
      '<section class="home">' +
        '<div class="hero-block">' +
          '<div class="hero-rail" dir="ltr" aria-hidden="true"><span>Does</span><span>passive</span><span>which</span><span>enough</span><span>gotten</span></div>' +
          '<p class="kicker">MEGA GOAL 2</p>' +
          "<h1>مراجعة الإنجليزي</h1>" +
          "<p>ورقة المعلم، بتصحيح فوري وشرح قصير. المحاكاة بدون تصحيح حتى التسليم.</p>" +
          '<div class="hero-meta"><span>' + ltr(questions.length) + " سؤال</span><span>" + ltr(8) + " صفحات</span><span>تصحيح فوري</span></div>" +
        "</div>" +
        '<button class="sim-cta" id="open-sim" type="button"><strong>محاكاة الاختبار</strong><span>أسئلة عشوائية من كل الوحدات، مؤقت، وشبكة أسئلة.</span></button>' +
        '<div class="home-links"><button id="jump-pages" type="button"><strong>اختبر الصفحات</strong><span>اختبار لكل صفحة من الورقة</span></button><button id="open-rules" type="button"><strong>القواعد</strong><span>قواعد ومفردات مع بحث</span></button></div>' +
        '<button class="advance-toggle" id="advance-toggle" type="button" aria-pressed="' + (autoOn() ? "true" : "false") + '"><strong>الانتقال التلقائي</strong><span>' + (autoOn() ? "يعمل" : "متوقف") + "</span></button>" +
        '<div id="continue-row"></div>' +
        '<p class="section-label">الوحدات</p>' +
        '<div class="unit-grid" id="units"></div>' +
        '<p class="section-label" id="pages-label">صفحات الورقة</p>' +
        '<div class="page-grid" id="pages"></div>' +
        '<p class="hint">على الآيفون: Safari، ثم مشاركة، ثم إضافة إلى الشاشة الرئيسية. بعد أول زيارة تعمل المراجعة بدون إنترنت.</p>' +
      "</section>";
    var box = document.getElementById("units");
    data.units.forEach(function (unit, index) {
      var look = UNIT_LOOK[unit.id];
      var best = state.unitBest && state.unitBest[unit.id];
      var pct = best ? Math.round(best.score / best.total * 100) : 0;
      var btn = document.createElement("button");
      btn.className = "unit-card";
      btn.type = "button";
      btn.style.setProperty("--unit", look.color);
      btn.style.setProperty("--i", String(index));
      btn.innerHTML =
        '<span class="row"><span class="ico">' + look.icon + "</span>" +
        (best ? ring(pct, look.color) : '<span class="status-chip">لم تبدأ</span>') +
        "</span><strong>" + esc(unit.name) + "</strong>" +
        '<span class="topic">' + esc(look.ar) + "</span>" +
        '<span class="sub" dir="ltr">' + esc(unit.sub) + "</span>" +
        "<small>" + ltr(counts[unit.id] || 0) + " سؤال" + (best ? " · أفضل " + ltr(pct) + "%" : "") + "</small>";
      btn.addEventListener("click", function () {
        begin("practice", questions.filter(function (q) { return q.unit === unit.id; }).map(function (q) { return q.id; }), null, unit.id);
      });
      box.appendChild(btn);
    });
    data.pages.forEach(function (page) {
      var ids = questions.filter(function (q) { return q.page === page.n; });
      var best = state.pageBest[page.n];
      var btn = document.createElement("button");
      btn.className = "page-chip";
      btn.type = "button";
      btn.innerHTML = "<strong>" + esc(page.title) + "</strong><span>" + esc(page.sub) + "</span><small>" + (best ? "أفضل " + ltr(best.score) + "/" + ltr(best.total) : ltr(ids.length) + " سؤال") + "</small>";
      btn.addEventListener("click", function () { begin("page", ids.map(function (q) { return q.id; }), page.n); });
      document.getElementById("pages").appendChild(btn);
    });
    if (state.session && !state.session.finished) {
      var cont = document.createElement("button");
      cont.className = "primary";
      cont.type = "button";
      cont.textContent = state.session.mode === "sim" ? "متابعة المحاكاة" : "متابعة التدريب";
      cont.addEventListener("click", render);
      document.getElementById("continue-row").appendChild(cont);
    }
    document.getElementById("advance-toggle").addEventListener("click", function () {
      state.autoAdvance = !autoOn();
      save();
      home();
    });
    document.getElementById("open-sim").addEventListener("click", simSetup);
    document.getElementById("open-rules").addEventListener("click", rulesScreen);
    document.getElementById("jump-pages").addEventListener("click", function () {
      document.getElementById("pages-label").scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth", block: "start" });
    });
    clearHomeFold();
  }

  function clearHomeFold() {
    var label = document.querySelector(".home .section-label");
    var card = document.querySelector(".unit-card");
    if (!label || !card) return;
    label.style.marginTop = "";
    var limit = window.innerHeight;
    var rect = card.getBoundingClientRect();
    var labelRect = label.getBoundingClientRect();
    if ((rect.top < limit && rect.bottom > limit) || (labelRect.top < limit && labelRect.bottom > limit)) {
      label.style.marginTop = Math.ceil(limit - labelRect.top + 18) + "px";
    }
  }

  function pagesScreen() {
    document.body.classList.remove("in-quiz");
    document.body.classList.remove("in-sim");
    document.body.classList.remove("reading-locked");
    document.body.classList.remove("answered");
    scrollTop();
    view.innerHTML = '<section class="hero"><button class="ghost back-home" id="back" type="button">الرئيسية</button><h1>اختبر الصفحات</h1><div class="page-list" id="pages"></div></section>';
    document.getElementById("back").addEventListener("click", home);
    data.pages.forEach(function (page) {
      var ids = questions.filter(function (q) { return q.page === page.n; }).map(function (q) { return q.id; });
      var best = state.pageBest[page.n];
      var btn = document.createElement("button");
      btn.className = "page-card";
      btn.type = "button";
      btn.innerHTML = "<strong>" + esc(page.title) + "</strong><span>" + esc(page.sub) + "</span><small>" + (best ? "أفضل نتيجة: " + ltr(best.score) + " من " + ltr(best.total) : ltr(ids.length) + " سؤال") + "</small>";
      btn.addEventListener("click", function () { begin("page", ids, page.n); });
      document.getElementById("pages").appendChild(btn);
    });
  }

  function rulesScreen() {
    document.body.classList.remove("in-quiz");
    document.body.classList.remove("in-sim");
    document.body.classList.remove("reading-locked");
    document.body.classList.remove("answered");
    scrollTop();
    view.innerHTML =
      '<section class="hero rules">' +
        '<button class="ghost back-home" id="back" type="button">الرئيسية</button>' +
        "<h1>القواعد</h1>" +
        '<input id="rule-search" type="search" dir="auto" placeholder="ابحث في القواعد والمفردات" />' +
        '<div id="rule-list"></div>' +
      "</section>";
    document.getElementById("back").addEventListener("click", home);
    var input = document.getElementById("rule-search");
    function paint() {
      var q = input.value;
      var html = "";
      var shown = 0;
      var ruleHtml = "";
      data.rules.forEach(function (rule) {
        if (!matchesQuery(rule[0] + " " + rule[1], q)) return;
        shown += 1;
        ruleHtml += '<article class="rule-card"><h3 dir="ltr">' + esc(rule[0]) + '</h3><p dir="ltr">' + esc(rule[1]) + "</p></article>";
      });
      if (ruleHtml) html += "<h2>" + (q ? "نتائج القواعد" : "القواعد") + "</h2>" + ruleHtml;
      var vocabHtml = "";
      data.vocab.forEach(function (row) {
        if (!matchesQuery(row[0] + " " + row[1], q)) return;
        shown += 1;
        vocabHtml += '<article class="vocab-row"><bdi dir="ltr">' + esc(row[0]) + "</bdi><span>" + esc(row[1]) + "</span></article>";
      });
      if (vocabHtml) html += "<h2>المفردات</h2>" + vocabHtml;
      if (!shown) html += '<p class="hint">ما لقينا نتيجة. جرّب كلمة ثانية.</p>';
      document.getElementById("rule-list").innerHTML = html;
      liftFoldSliver();
    }
    input.addEventListener("input", paint);
    paint();
  }

  function begin(mode, ids, page, unit) {
    state.session = { mode: mode, ids: ids, index: 0, answers: {}, flags: {}, page: page || null, unit: unit || null, finished: false, started: Date.now() };
    save();
    render();
  }

  function current() {
    var session = state.session;
    return byId(session.ids[session.index]);
  }

  function cancelAdvance() {
    advancePaused = false;
    if (advanceTimer) clearTimeout(advanceTimer);
    if (advanceTick) clearInterval(advanceTick);
    if (pendingCommit) clearTimeout(pendingCommit);
    advanceTimer = 0;
    advanceTick = 0;
    pendingCommit = 0;
    pendingAnswer = null;
    var bar = document.getElementById("advance-bar");
    if (bar) bar.remove();
  }

  function flushPending() {
    if (!pendingAnswer || !state.session) return;
    var item = pendingAnswer;
    pendingAnswer = null;
    if (pendingCommit) clearTimeout(pendingCommit);
    pendingCommit = 0;
    var q = byId(item.id);
    if (!q) return;
    var existing = state.session.answers[q.id];
    if (existing && existing.checked) return;
    var ok = grade(q, item.response);
    item.response.checked = true;
    item.response.correct = ok;
    state.session.answers[q.id] = item.response;
    save();
  }

  function goNext() {
    var session = state.session;
    if (!session || session.finished) return;
    flushPending();
    cancelAdvance();
    if (session.mode === "sim") {
      saveDraft();
      if (session.index < session.ids.length - 1) { session.index += 1; save(); renderSim(); }
      else confirmSubmit();
      return;
    }
    settleCurrent();
    if (session.index < session.ids.length - 1) { session.index += 1; save(); render(); }
    else finishPractice();
  }

  function scheduleAdvance(ms) {
    cancelAdvance();
    if (!autoOn() || !state.session || state.session.finished) return;
    var bar = document.createElement("div");
    bar.id = "advance-bar";
    bar.className = "advance-bar";
    bar.innerHTML = "<i></i>";
    document.body.appendChild(bar);
    var started = Date.now();
    advanceTick = setInterval(function () {
      var left = Math.max(0, 1 - (Date.now() - started) / ms);
      var fill = bar.querySelector("i");
      if (fill) fill.style.transform = "scaleX(" + left + ")";
    }, 40);
    advanceTimer = setTimeout(function () {
      advanceTimer = 0;
      if (advancePaused) return;
      goNext();
    }, ms);
  }

  function pauseAdvance() {
    if (!advanceTimer && !advancePaused) return;
    advancePaused = true;
    if (advanceTimer) clearTimeout(advanceTimer);
    if (advanceTick) clearInterval(advanceTick);
    advanceTimer = 0;
    advanceTick = 0;
    var bar = document.getElementById("advance-bar");
    if (bar) bar.remove();
    var pin = document.getElementById("pin-explain");
    if (pin) pin.textContent = "مثبّت";
  }

  function settleCurrent() {
    var session = state.session;
    if (!session || session.mode === "sim") return;
    var q = current();
    if (!q) return;
    var existing = session.answers[q.id];
    if (existing && existing.checked) return;
    if (q.kind !== "fill" && q.kind !== "forms") return;
    var count = q.kind === "forms" ? 2 : (q.blanks || 1);
    var vals = [];
    var any = false;
    for (var i = 0; i < count; i++) {
      var input = document.getElementById("blank" + i);
      var value = input ? input.value : ((existing && existing.values && existing.values[i]) || "");
      vals.push(value);
      if (String(value || "").trim()) any = true;
    }
    if (!any) return;
    var response = { values: vals, checked: true, correct: grade(q, { values: vals }) };
    session.answers[q.id] = response;
    save();
  }

  function render() {
    cancelAdvance();
    var session = state.session;
    if (!session) return home();
    if (session.mode === "sim") return renderSim();
    if (session.finished) return showPracticeResults();
    paintQuestion(false);
  }

  function paintQuestion(sim) {
    document.body.classList.add("in-quiz");
    document.body.classList.remove("in-sim");
    var session = state.session;
    var q = current();
    var answered = session.answers[q.id];
    var locked = !sim && answered && answered.checked;
    document.body.classList.toggle("reading-locked", !!(q.passage && locked));
    document.body.classList.toggle("answered", !!locked);
    var look = UNIT_LOOK[q.unit] || UNIT_LOOK.u1;
    var pct = Math.round(((session.index + 1) / session.ids.length) * 100);
    view.innerHTML =
      '<div class="qhead" style="--unit:' + look.color + '">' +
        '<button class="back" id="back" type="button" aria-label="الرئيسية">' + backIcon() + "</button>" +
        '<div class="progress"><i style="transform:scaleX(' + (pct / 100) + ')"></i></div>' +
        '<span class="count">' + ltr(session.index + 1) + " من " + ltr(session.ids.length) + "</span>" +
        '<button class="speak" id="speak" type="button" aria-label="استمع">' + speakerIcon() + "</button>" +
      "</div>" +
      (q.passage ? passageHtml(q, locked) : "") +
      '<article class="qcard enter" id="qcard" style="--unit:' + look.color + '"></article>' +
      '<div class="quiz-end-space" aria-hidden="true"></div>' +
      '<div class="navrow">' +
        '<button class="ghost" id="prev" type="button">السابق</button>' +
        '<button class="primary" id="next" type="button">' + (session.index === session.ids.length - 1 ? "النتيجة" : "التالي") + "</button>" +
      "</div>";
    fillCard(q, answered, locked, sim);
    document.getElementById("back").addEventListener("click", function () {
      if (session.mode === "page") pagesScreen();
      else home();
    });
    document.getElementById("prev").addEventListener("click", function () {
      flushPending();
      cancelAdvance();
      settleCurrent();
      if (session.index > 0) { session.index -= 1; save(); render(); }
    });
    document.getElementById("next").addEventListener("click", function () {
      goNext();
    });
    var speakBtn = document.getElementById("speak");
    if (speakBtn) speakBtn.addEventListener("click", function () { speak(q.speak || q.prompt); });
    bindPassage();
    if (!locked) scrollTop();
    else revealFeedback();
    snapPassageMark();
  }

  function passageHtml(q, locked) {
    var text = data.passages[q.passage];
    var html = esc(text);
    if (locked && q.highlight) {
      html = html.replace(esc(q.highlight), "<mark>" + esc(q.highlight) + "</mark>");
    }
    var open = !(state.session && state.session.passageClosed);
    return '<section class="passage-wrap"><button class="ghost passage-toggle" id="passage-toggle" type="button"><span>نص القراءة</span><span>' + (open ? "إخفاء" : "إظهار") + '</span></button><div class="passage"' + (open ? "" : " hidden") + '><div class="passage-scroll" id="passage" dir="ltr">' + html + "</div></div></section>";
  }

  function bindPassage() {
    var toggle = document.getElementById("passage-toggle");
    if (!toggle) return;
    toggle.addEventListener("click", function () {
      var panel = document.getElementById("passage");
      panel.hidden = !panel.hidden;
      panel.parentElement.hidden = panel.hidden;
      state.session.passageClosed = panel.hidden;
      save();
      toggle.innerHTML = "<span>نص القراءة</span><span>" + (panel.hidden ? "إظهار" : "إخفاء") + "</span>";
      if (!panel.hidden) snapPassageMark();
      if (document.querySelector(".feedback")) revealFeedback();
    });
  }

  function promptHtml(q, answered, locked) {
    var raw = String(q.prompt || "");
    if (raw.indexOf("______") === -1) return esc(raw);
    var values = answered && answered.values ? answered.values : [];
    var index = 0;
    return esc(raw).replace(/______/g, function () {
      var value = values[index] || "";
      index += 1;
      if (value) {
      var tone = "";
      if (locked) tone = answered && grade(q, answered) ? " is-locked" : " is-miss";
      return '<span class="filled' + tone + '">' + esc(value) + "</span>";
    }
      return '<span class="gap">______</span>';
    });
  }

  function syncPrompt(q) {
    var prompt = document.getElementById("prompt");
    if (!prompt || String(q.prompt || "").indexOf("______") === -1) return;
    var count = q.blanks || 1;
    var values = [];
    for (var i = 0; i < count; i++) {
      var input = document.getElementById("blank" + i);
      values.push(input ? input.value : "");
    }
    prompt.innerHTML = promptHtml(q, { values: values }, false);
  }

  function fillCard(q, answered, locked, sim) {
    var card = document.getElementById("qcard");
    var extra = q.extra ? '<p class="extra-label">أسئلة تدريبية إضافية</p>' : "";
    card.innerHTML =
      extra +
      '<div class="meta"><span>' + esc(unitName(q.unit)) + " · " + esc((UNIT_LOOK[q.unit] || {}).ar || "") + "</span></div>" +
      '<p class="prompt" id="prompt" dir="ltr">' + promptHtml(q, answered, locked) + "</p>" +
      '<div id="body"></div>' +
      '<div id="feedback"></div>';
    var body = document.getElementById("body");
    if (q.kind === "mcq" || q.kind === "odd") paintChoices(q, answered, locked, sim, body);
    else if (q.kind === "pa" || q.kind === "cs") paintTwo(q, answered, locked, sim, body);
    else if (q.kind === "order") paintOrder(q, answered, locked, sim, body);
    else if (q.kind === "match") paintMatch(q, answered, locked, sim, body);
    else paintFill(q, answered, locked, sim, body);
    if (locked && answered) showFeedback(q, answered.correct);
    if (q.bank && !locked) {
      var prompt = document.getElementById("prompt");
      prompt.addEventListener("click", function (event) {
        if (!event.target.classList.contains("filled")) return;
        for (var i = 0; i < (q.blanks || 1); i++) {
          var input = document.getElementById("blank" + i);
          if (input) input.value = "";
        }
        Array.prototype.forEach.call(document.querySelectorAll(".chips .chip"), function (chip) {
          chip.classList.remove("is-picked");
        });
        syncPrompt(q);
      });
    }
  }

  function paintChoices(q, answered, locked, sim, body) {
    var order = (state.session.orders && state.session.orders[q.id]) || q.options.map(function (_, i) { return i; });
    order.forEach(function (original) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice";
      btn.innerHTML = '<span dir="ltr">' + esc(q.options[original]) + "</span>";
      if (locked) {
        if (original === q.answer) {
          btn.classList.add("is-right");
          btn.insertAdjacentHTML("beforeend", '<span class="mark-result">✓</span>');
        } else if (answered && choiceIndex(q, answered.value) === original) {
          btn.classList.add("is-wrong");
          btn.insertAdjacentHTML("beforeend", '<span class="mark-result">✕</span>');
        }
      } else if (answered && choiceIndex(q, answered.value) === original) btn.classList.add("is-picked");
      btn.addEventListener("click", function (event) {
        if (locked) return;
        ripple(btn, event);
        if (sim) {
          state.session.answers[q.id] = { value: String(original), checked: false };
          save();
          renderSim();
          scheduleAdvance(350);
          return;
        }
        var qid = q.id;
        pendingAnswer = { id: qid, response: { value: String(original) } };
        pendingCommit = window.setTimeout(function () {
          pendingCommit = 0;
          pendingAnswer = null;
          if (!state.session || !current() || current().id !== qid) return;
          commit(q, { value: String(original) });
        }, 140);
      });
      body.appendChild(btn);
    });
  }

  function paintTwo(q, answered, locked, sim, body) {
    var labels = q.kind === "pa" ? [["A", "Active"], ["P", "Passive"]] : [["C", "Compound"], ["S", "Simple"]];
    var row = document.createElement("div");
    row.className = "two";
    labels.forEach(function (pair) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "big";
      btn.innerHTML = "<strong>" + pair[0] + "</strong><span>" + pair[1] + "</span>";
      if (locked) {
        if (pair[0] === q.answer) {
          btn.classList.add("is-right");
          btn.insertAdjacentHTML("beforeend", '<span class="mark-result">✓</span>');
        } else if (answered && answered.value === pair[0]) {
          btn.classList.add("is-wrong");
          btn.insertAdjacentHTML("beforeend", '<span class="mark-result">✕</span>');
        }
      } else if (answered && answered.value === pair[0]) btn.classList.add("is-picked");
      btn.addEventListener("click", function () {
        if (locked) return;
        if (sim) {
          state.session.answers[q.id] = { value: pair[0], checked: false };
          save();
          renderSim();
          scheduleAdvance(350);
          return;
        }
        commit(q, { value: pair[0] });
      });
      row.appendChild(btn);
    });
    body.appendChild(row);
  }

  function paintOrder(q, answered, locked, sim, body) {
    var chosen = answered && answered.parts ? answered.parts.slice() : [];
    var used = answered && answered.used ? answered.used.slice() : [];
    var slots = document.createElement("div");
    slots.className = "slots";
    slots.dir = "ltr";
    if (!chosen.length) {
      var hint = document.createElement("span");
      hint.className = "slot-hint";
      hint.textContent = "اضغط الكلمات بالترتيب";
      slots.appendChild(hint);
    }
    chosen.forEach(function (word, idx) {
      var chip = document.createElement("button");
      chip.type = "button";
      chip.className = "chip" + (state.session.justPlaced === word && idx === chosen.length - 1 ? " just-in" : "");
      chip.dir = "ltr";
      chip.textContent = word;
      chip.disabled = locked;
      chip.addEventListener("click", function () {
        if (locked) return;
        chosen.splice(idx, 1);
        used.splice(idx, 1);
        state.session.justPlaced = "";
        state.session.answers[q.id] = { parts: chosen, used: used, value: chosen.join(" "), checked: false };
        save();
        sim ? renderSim() : render();
      });
      slots.appendChild(chip);
    });
    body.appendChild(slots);
    var pool = document.createElement("div");
    pool.className = "chips";
    q.words.forEach(function (word, i) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip" + (used.indexOf(i) !== -1 ? " is-ghost" : "");
      btn.dir = "ltr";
      btn.textContent = word;
      btn.disabled = locked || used.indexOf(i) !== -1;
      btn.addEventListener("click", function () {
        chosen.push(word);
        used.push(i);
        state.session.justPlaced = word;
        state.session.answers[q.id] = { parts: chosen, used: used, value: chosen.join(" "), checked: false };
        save();
        if (!sim && chosen.length === q.words.length) commit(q, { parts: chosen, used: used, value: chosen.join(" ") });
        else if (sim) {
          renderSim();
          if (chosen.length === q.words.length) scheduleAdvance(350);
        }
        else render();
      });
      pool.appendChild(btn);
    });
    body.appendChild(pool);
    state.session.justPlaced = "";
  }

  function pairIndex(q, phrase) {
    for (var i = 0; i < q.pairs.length; i++) if (q.pairs[i][0] === phrase) return i;
    return -1;
  }
  function meaningOwner(map, meaning) {
    var found = "";
    Object.keys(map).forEach(function (key) { if (map[key] === meaning) found = key; });
    return found;
  }

  function paintMatch(q, answered, locked, sim, body) {
    var map = answered && answered.map ? Object.assign({}, answered.map) : {};
    var pick = answered && answered.pick ? answered.pick : "";
    var hint = document.createElement("p");
    hint.className = "match-hint";
    hint.textContent = locked ? "كل رقم يربط العبارة بمعناها." : "اختر عبارة، ثم اختر معناها. الرقم نفسه يعني أنهما مرتبطان.";
    body.appendChild(hint);
    var labels = document.createElement("div");
    labels.className = "match-labels";
    labels.innerHTML = "<span>العبارات</span><span>المعاني</span>";
    body.appendChild(labels);
    var grid = document.createElement("div");
    grid.className = "match";
    var left = document.createElement("div");
    var right = document.createElement("div");
    q.pairs.forEach(function (pair) {
      var idx = pairIndex(q, pair[0]);
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip" + (pick === pair[0] ? " is-picked" : "");
      btn.dir = "ltr";
      if (map[pair[0]]) {
        var okPair = !locked || canon(map[pair[0]]) === canon(pair[1]);
        btn.classList.add(okPair ? "is-paired" : "is-miss");
        btn.style.setProperty("--pair", PAIR_COLORS[idx % PAIR_COLORS.length]);
        btn.innerHTML = '<span class="pair-no">' + (idx + 1) + "</span>" + esc(pair[0]);
      } else btn.textContent = pair[0];
      btn.disabled = locked;
      btn.addEventListener("click", function () {
        if (map[pair[0]] && pick !== pair[0]) {
          delete map[pair[0]];
          state.session.answers[q.id] = { map: map, pick: pair[0], checked: false };
        } else {
          state.session.answers[q.id] = { map: map, pick: pair[0], checked: false };
        }
        save();
        sim ? renderSim() : render();
      });
      left.appendChild(btn);
    });
    if (!state.session.matchMeanings) state.session.matchMeanings = {};
    if (!state.session.matchMeanings[q.id]) state.session.matchMeanings[q.id] = shuffle(q.pairs.map(function (pair) { return pair[1]; }));
    var meanings = state.session.matchMeanings[q.id];
    meanings.forEach(function (meaning) {
      var owner = meaningOwner(map, meaning);
      var idx = owner ? pairIndex(q, owner) : -1;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip";
      btn.dir = "ltr";
      if (owner) {
        var correct = q.pairs[idx] && canon(q.pairs[idx][1]) === canon(meaning);
        var okPair = !locked || correct;
        btn.classList.add(okPair ? "is-paired" : "is-miss");
        btn.style.setProperty("--pair", PAIR_COLORS[Math.max(idx, 0) % PAIR_COLORS.length]);
        btn.innerHTML = '<span class="pair-no">' + (idx + 1) + "</span>" + esc(meaning);
      } else btn.textContent = meaning;
      btn.disabled = locked;
      btn.addEventListener("click", function () {
        if (!pick) {
          hint.textContent = "اختر العبارة أولاً، ثم المعنى.";
          return;
        }
        var previous = meaningOwner(map, meaning);
        if (previous) delete map[previous];
        map[pick] = meaning;
        var done = q.pairs.every(function (pair) { return map[pair[0]]; });
        state.session.answers[q.id] = { map: map, pick: "", checked: false };
        save();
        if (!sim && done) commit(q, { map: map });
        else if (sim) {
          renderSim();
          if (done) scheduleAdvance(350);
        } else render();
      });
      right.appendChild(btn);
    });
    grid.appendChild(left);
    grid.appendChild(right);
    body.appendChild(grid);
  }

  function paintFill(q, answered, locked, sim, body) {
    var count = q.kind === "forms" ? 2 : (q.blanks || 1);
    var values = answered && answered.values ? answered.values.slice() : [];
    if (q.bank) {
      var chips = document.createElement("div");
      chips.className = "chips";
      q.bank.forEach(function (word) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "chip" + (values.indexOf(word) !== -1 ? " is-picked" : "");
        if (locked && values.indexOf(word) !== -1) btn.classList.add(answered && grade(q, answered) ? "is-hit" : "is-miss");
        btn.dir = "ltr";
        btn.textContent = word;
        btn.disabled = locked;
        btn.addEventListener("click", function () {
          var target = document.getElementById("blank0");
          for (var i = 0; i < count; i++) {
            var input = document.getElementById("blank" + i);
            if (input && !input.value) { target = input; break; }
          }
          if (target) target.value = word;
          Array.prototype.forEach.call(chips.querySelectorAll(".chip"), function (chip) {
            chip.classList.toggle("is-picked", chip.textContent === word);
          });
          syncPrompt(q);
        });
        chips.appendChild(btn);
      });
      body.appendChild(chips);
    }
    for (var i = 0; i < count; i++) {
      if (q.kind === "forms") {
        var label = document.createElement("label");
        label.className = "field-label";
        label.setAttribute("for", "blank" + i);
        label.textContent = i === 0 ? "past" : "past participle";
        body.appendChild(label);
      }
      var input = document.createElement("input");
      input.id = "blank" + i;
      input.className = q.bank ? "blank is-sr" : "blank";
      input.dir = "ltr";
      input.autocomplete = "off";
      input.placeholder = q.kind === "forms" ? "" : "اكتب الإجابة";
      input.value = values[i] || "";
      input.disabled = locked;
      input.addEventListener("input", function () { syncPrompt(q); });
      body.appendChild(input);
    }
    if (!locked) {
      var check = document.createElement("button");
      check.className = "primary check-btn";
      check.type = "button";
      check.textContent = sim ? "حفظ الإجابة" : "تحقق";
      check.addEventListener("click", function () {
        var vals = [];
        for (var n = 0; n < count; n++) vals.push(document.getElementById("blank" + n).value);
        if (sim) {
          state.session.answers[q.id] = { values: vals, checked: false };
          save();
          renderSim();
          if (vals.some(function (value) { return String(value || "").trim(); })) scheduleAdvance(350);
        } else commit(q, { values: vals });
      });
      body.appendChild(check);
    }
  }

  function commit(q, response) {
    var ok = grade(q, response);
    response.checked = true;
    response.correct = ok;
    state.session.answers[q.id] = response;
    save();
    haptic(ok);
    render();
    if (ok) burst(document.querySelector(".choice.is-right, .big.is-right, .filled.is-locked, .qcard"));
    scheduleAdvance(ok ? 700 : 2000);
  }

  function rich(text) {
    var raw = String(text || "");
    if (!/[A-Za-z]/.test(raw)) return esc(raw);
    if (!/[\u0600-\u06FF]/.test(raw)) return '<bdi dir="ltr">' + esc(raw) + "</bdi>";
    var out = "";
    var i = 0;
    function latin(ch) { return /[A-Za-z]/.test(ch); }
    function arabic(ch) { return /[\u0600-\u06FF]/.test(ch); }
    function runChar(ch) { return /[A-Za-z0-9'’+\-\/]/.test(ch); }
    function joiner(ch) { return ch === " " || ch === "=" || ch === "→" || ch === ":" || ch === "," || ch === "." || ch === "?" || ch === "!" || ch === ";" || ch === "'" || ch === "’"; }
    while (i < raw.length) {
      if (!latin(raw[i])) {
        var plain = i;
        i += 1;
        while (i < raw.length && !latin(raw[i])) i += 1;
        out += esc(raw.slice(plain, i));
        continue;
      }
      var start = i;
      i += 1;
      while (i < raw.length) {
        if (runChar(raw[i])) { i += 1; continue; }
        if (!joiner(raw[i])) break;
        var j = i;
        while (j < raw.length && (joiner(raw[j]) || raw[j] === " ")) j += 1;
        if (j < raw.length && /[A-Za-z0-9]/.test(raw[j]) && !arabic(raw[j])) { i = j; continue; }
        while (i < raw.length && /[.?!,;:]/.test(raw[i])) i += 1;
        break;
      }
      var chunk = raw.slice(start, i).replace(/\s+$/, "");
      var trail = raw.slice(start + chunk.length, i);
      out += '<bdi class="en-chip" dir="ltr">' + esc(chunk) + "</bdi>" + esc(trail);
    }
    return out;
  }

  function showFeedback(q, ok) {
    var box = document.getElementById("feedback");
    var pack = q.explain;
    var html = '<div class="feedback ' + (ok ? "ok" : "bad") + '">';
    if (ok) html += '<p class="status">إجابة صحيحة</p>';
    else if (q.kind === "match") html += '<p class="status">راجع الأزواج</p>';
    else html += '<p class="status bad-line">إجابة غير صحيحة</p><p class="status key-line">الإجابة الصحيحة: <bdi class="en-chip" dir="ltr">' + esc(correctText(q)) + "</bdi></p>";
    html += '<p class="rule-line" dir="rtl">' + rich(pack.rule) + "</p>";
    html += '<button class="ghost pin-explain" id="pin-explain" type="button">ثبّت</button>';
    html += '<article class="ex-card"><h3>القاعدة</h3><p dir="rtl">' + rich(pack.rule) + "</p></article>";
    if (q.kind === "match") {
      html += '<article class="ex-card"><h3>الأزواج</h3><ul class="pair-list">';
      q.pairs.forEach(function (pair, idx) {
        html += '<li><span class="pair-no" style="--pair:' + PAIR_COLORS[idx % PAIR_COLORS.length] + '">' + (idx + 1) + '</span><bdi dir="ltr">' + esc(pair[0] + " = " + pair[1]) + "</bdi></li>";
      });
      html += "</ul></article>";
    } else {
      html += '<article class="ex-card"><h3>ليش صحيحة</h3><p dir="rtl">' + rich(pack.why) + "</p></article>";
    }
    if (pack.wrong && pack.wrong.length) {
      html += '<article class="ex-card"><h3>ليش الباقي غلط</h3>';
      pack.wrong.forEach(function (line) { html += '<p dir="rtl">' + rich(line) + "</p>"; });
      html += "</article>";
    }
    if (pack.ar) html += '<article class="ex-card"><h3>المعنى</h3><p>' + esc(pack.ar) + "</p></article>";
    html += '<article class="ex-card tip"><h3>انتبه</h3><p dir="rtl">' + rich(pack.tip) + "</p></article></div>";
    box.innerHTML = html;
    var shell = box.firstElementChild;
    var scroll = document.createElement("div");
    scroll.className = "feedback-scroll";
    while (shell.firstChild) scroll.appendChild(shell.firstChild);
    shell.appendChild(scroll);
    box.addEventListener("click", function () { pauseAdvance(); });
    var pin = document.getElementById("pin-explain");
    if (pin) pin.addEventListener("click", function (event) {
      event.stopPropagation();
      pauseAdvance();
    });
  }

  function ripple(btn, event) {
    if (reduceMotion()) return;
    var dot = document.createElement("span");
    dot.className = "ripple";
    var rect = btn.getBoundingClientRect();
    dot.style.left = (event.clientX - rect.left) + "px";
    dot.style.top = (event.clientY - rect.top) + "px";
    btn.appendChild(dot);
  }

  function burst(origin) {
    if (reduceMotion()) return;
    var existing = document.querySelector(".confetti");
    if (existing) existing.remove();
    var rect = origin ? origin.getBoundingClientRect() : { left: window.innerWidth / 2, top: window.innerHeight / 2, width: 0, height: 0 };
    var layer = document.createElement("div");
    layer.className = "confetti";
    for (var i = 0; i < 16; i++) {
      var bit = document.createElement("i");
      var angle = (Math.PI * 2 * i) / 16 + (i % 3) * 0.35;
      var dist = 28 + ((i * 17) % 46);
      bit.style.left = (rect.left + rect.width / 2) + "px";
      bit.style.top = (rect.top + Math.min(rect.height / 2, 72)) + "px";
      bit.style.background = i % 3 === 0 ? "#e8894a" : i % 3 === 1 ? "#f0d56a" : "#5ec8c0";
      bit.style.setProperty("--dx", Math.round(Math.cos(angle) * dist) + "px");
      bit.style.setProperty("--dy", Math.round(Math.sin(angle) * dist - 28) + "px");
      layer.appendChild(bit);
    }
    document.body.appendChild(layer);
    window.setTimeout(function () { if (layer.parentNode) layer.remove(); }, 640);
  }

  function finishPractice() {
    var session = state.session;
    var rows = session.ids.map(function (id) {
      var q = byId(id);
      var ans = session.answers[id];
      return { id: id, correct: !!(ans && grade(q, ans)), picked: pickedText(q, ans) };
    });
    var score = rows.filter(function (row) { return row.correct; }).length;
    session.finished = true;
    session.result = { score: score, total: rows.length, mistakes: rows.filter(function (row) { return !row.correct; }).map(function (row) { return row.id; }) };
    if (session.mode === "page" && session.page) {
      var prev = state.pageBest[session.page];
      if (!prev || score > prev.score) state.pageBest[session.page] = { score: score, total: rows.length };
    }
    if (session.mode === "practice" && session.unit) {
      if (!state.unitBest) state.unitBest = {};
      var prevUnit = state.unitBest[session.unit];
      if (!prevUnit || score > prevUnit.score) state.unitBest[session.unit] = { score: score, total: rows.length };
    }
    save();
    showPracticeResults();
  }

  function showPracticeResults() {
    document.body.classList.remove("in-quiz");
    document.body.classList.remove("in-sim");
    document.body.classList.remove("reading-locked");
    document.body.classList.remove("answered");
    scrollTop();
    var result = state.session.result;
    var pct = Math.round(result.score / result.total * 100);
    var unitLabel = state.session.unit ? unitName(state.session.unit) : (state.session.page ? "الصفحة " + state.session.page : "تدريب");
    view.innerHTML =
      '<section class="hero results">' +
        '<p class="kicker">' + esc(unitLabel) + "</p>" +
        "<h1>النتيجة</h1>" +
        '<div class="score-orb" style="--pct:' + pct + '"><p class="percent"><bdi dir="ltr">' + pct + '%</bdi></p></div>' +
        '<p class="score">' + ltr(result.score) + " من " + ltr(result.total) + "</p>" +
        '<p class="pill">' + (pct >= 90 ? "ممتاز" : pct >= 80 ? "جيد جداً" : pct >= 70 ? "جيد" : pct >= 60 ? "مقبول" : "يحتاج مراجعة") + "</p>" +
        (result.mistakes.length ? '<p class="result-note">أخطاء تحتاج إعادة: ' + ltr(result.mistakes.length) + "</p>" : '<p class="result-note">ممتاز، ولا غلطة.</p>') +
        '<div class="miss-list" id="miss-list"></div>' +
        '<div class="result-actions">' +
          (result.mistakes.length ? '<button class="primary" id="retry" type="button">أعد أخطائي</button>' : "") +
          '<button class="ghost" id="home" type="button">الرئيسية</button>' +
        "</div>" +
      "</section>";
    result.mistakes.slice(0, 4).forEach(function (id) {
      var q = byId(id);
      var row = document.createElement("article");
      row.className = "miss-row";
      var picked = (state.session.answers[id] && pickedText(q, state.session.answers[id])) || "بدون إجابة";
      row.innerHTML = '<p dir="ltr">' + esc(q.prompt) + '</p><small>إجابتك: <bdi dir="ltr">' + esc(picked) + '</bdi></small><small>الصحيح: <bdi dir="ltr">' + esc(correctText(q)) + "</bdi></small>";
      document.getElementById("miss-list").appendChild(row);
    });
    var retry = document.getElementById("retry");
    if (retry) retry.addEventListener("click", function () { begin("practice", result.mistakes); });
    document.getElementById("home").addEventListener("click", home);
    liftFoldSliver();
  }

  function liftFoldSliver() {
    var limit = window.innerHeight;
    var nodes = document.querySelectorAll(".miss-row, .rule-card, .review");
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].style.marginTop = "";
      var rect = nodes[i].getBoundingClientRect();
      var visible = limit - rect.top;
      if (rect.top < limit && rect.bottom > limit && visible > 0 && visible < 52) {
        nodes[i].style.marginTop = Math.ceil(limit - rect.top + 14) + "px";
      }
    }
  }

  function simSetup() {
    stopSim();
    document.body.classList.remove("in-quiz");
    document.body.classList.remove("in-sim");
    document.body.classList.remove("reading-locked");
    document.body.classList.remove("answered");
    scrollTop();
    view.innerHTML =
      '<section class="hero">' +
        '<button class="ghost back-home" id="back" type="button">الرئيسية</button>' +
        "<h1>محاكاة الاختبار</h1>" +
        "<p>أسئلة عشوائية متوازنة من الوحدات، وترتيب الاختيارات يتغير. لا يظهر التصحيح إلا بعد التسليم.</p>" +
        '<button class="sim-card is-short" id="short" type="button"><strong>قصير</strong><span>' + ltr(15) + " سؤال · " + ltr(20) + " دقيقة</span></button>" +
        '<button class="sim-card" id="full" type="button"><strong>كامل</strong><span>' + ltr(30) + " سؤال · " + ltr(45) + " دقيقة</span></button>" +
        '<div class="sim-units" aria-hidden="true">' + data.units.map(function (unit) {
          var look = UNIT_LOOK[unit.id];
          return '<span style="--unit:' + look.color + '">' + look.icon + "</span>";
        }).join("") + "</div>" +
        (state.lastSim ? '<p class="sim-last">آخر محاكاة: <bdi dir="ltr">' + state.lastSim.percent + "%</bdi></p>" : '<p class="sim-last">كل وحدة تدخل في السحب، والقراءة معها.</p>') +
      "</section>";
    document.getElementById("back").addEventListener("click", home);
    document.getElementById("short").addEventListener("click", function () { beginSim(15, 20); });
    document.getElementById("full").addEventListener("click", function () { beginSim(30, 45); });
  }

  function beginSim(count, minutes) {
    var picked = [];
    var units = data.units.map(function (unit) { return unit.id; });
    var pools = {};
    units.forEach(function (id) { pools[id] = shuffle(questions.filter(function (q) { return q.unit === id && !q.extra; })); });
    while (picked.length < count) {
      var added = false;
      units.forEach(function (id) {
        if (picked.length < count && pools[id].length) {
          picked.push(pools[id].pop());
          added = true;
        }
      });
      if (!added) break;
    }
    picked = shuffle(picked);
    var orders = {};
    picked.forEach(function (q) {
      if (q.kind === "mcq" || q.kind === "odd") orders[q.id] = shuffle(q.options.map(function (_, i) { return i; }));
    });
    state.session = {
      mode: "sim",
      ids: picked.map(function (q) { return q.id; }),
      index: 0,
      answers: {},
      flags: {},
      orders: orders,
      matchMeanings: {},
      started: Date.now(),
      endsAt: Date.now() + minutes * 60 * 1000,
      duration: minutes * 60,
      finished: false
    };
    save();
    renderSim();
  }

  function remain() {
    return Math.max(0, Math.ceil((state.session.endsAt - Date.now()) / 1000));
  }
  function formatTime(sec) {
    return String(Math.floor(sec / 60)).padStart(2, "0") + ":" + String(sec % 60).padStart(2, "0");
  }
  function stopSim() {
    if (simTick) clearInterval(simTick);
    simTick = 0;
  }
  function paintTimer() {
    var el = document.getElementById("sim-timer");
    if (!el || !state.session || state.session.mode !== "sim" || state.session.finished) return;
    var left = remain();
    el.innerHTML = ltr(formatTime(left));
    el.classList.toggle("is-warn", left <= 300 && left > 60);
    el.classList.toggle("is-late", left <= 60);
    if (left <= 0) finishSim(true);
  }

  function renderSim() {
    cancelAdvance();
    var session = state.session;
    if (session.finished) return showSimResults();
    if (remain() <= 0) return finishSim(true);
    document.body.classList.add("in-quiz");
    document.body.classList.add("in-sim");
    document.body.classList.remove("reading-locked");
    document.body.classList.remove("answered");
    var q = current();
    var answered = session.answers[q.id];
    var look = UNIT_LOOK[q.unit] || UNIT_LOOK.u1;
    view.innerHTML =
      '<div class="sim-top">' +
        '<div class="sim-top-row">' +
          '<button class="ghost flag" id="exit" type="button">خروج</button>' +
          '<div class="timer" id="sim-timer"></div>' +
          '<span class="count">' + ltr(session.index + 1) + " من " + ltr(session.ids.length) + "</span>" +
        "</div>" +
        '<div class="sim-tools">' +
          '<button class="speak" id="speak" type="button" aria-label="استمع">' + speakerIcon() + "</button>" +
          '<button class="ghost flag' + (session.flags[q.id] ? " is-on" : "") + '" id="flag" type="button">' + (session.flags[q.id] ? "إلغاء التعليم" : "علّم للمراجعة") + "</button>" +
          '<button class="ghost flag" id="submit" type="button">تسليم</button>' +
        "</div>" +
      "</div>" +
      (q.passage ? passageHtml(q, false) : "") +
      '<article class="qcard" id="qcard" style="--unit:' + look.color + '"></article>' +
      '<div class="grid" id="grid"></div>' +
      '<div class="quiz-end-space" aria-hidden="true"></div>' +
      '<div class="navrow">' +
        '<button class="ghost" id="prev" type="button">السابق</button>' +
        '<button class="primary" id="next" type="button">التالي</button>' +
      "</div>";
    fillCard(q, answered, false, true);
    var grid = document.getElementById("grid");
    session.ids.forEach(function (id, i) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = String(i + 1);
      if (i === session.index) btn.classList.add("is-now");
      if (session.answers[id]) btn.classList.add("is-done");
      if (session.flags[id]) btn.classList.add("is-flag");
      btn.addEventListener("click", function () { saveDraft(); session.index = i; save(); renderSim(); });
      grid.appendChild(btn);
    });
    var nowBtn = grid.querySelector(".is-now");
    if (nowBtn && nowBtn.scrollIntoView) nowBtn.scrollIntoView({ inline: "center", block: "nearest" });
    paintTimer();
    stopSim();
    simTick = setInterval(paintTimer, 1000);
    document.getElementById("exit").addEventListener("click", confirmExit);
    document.getElementById("flag").addEventListener("click", function () {
      saveDraft();
      session.flags[q.id] = !session.flags[q.id];
      save();
      renderSim();
    });
    document.getElementById("submit").addEventListener("click", confirmSubmit);
    document.getElementById("prev").addEventListener("click", function () {
      saveDraft();
      if (session.index > 0) { session.index -= 1; save(); renderSim(); }
    });
    document.getElementById("next").addEventListener("click", function () {
      saveDraft();
      if (session.index < session.ids.length - 1) { session.index += 1; save(); renderSim(); }
      else confirmSubmit();
    });
    var speakBtn = document.getElementById("speak");
    if (speakBtn) speakBtn.addEventListener("click", function () { speak(q.speak || q.prompt); });
    bindPassage();
    scrollTop();
    window.requestAnimationFrame(fitSimCard);
  }

  function saveDraft() {
    var q = current();
    if (!q || (q.kind !== "fill" && q.kind !== "forms")) return;
    var count = q.kind === "forms" ? 2 : (q.blanks || 1);
    var vals = [];
    for (var i = 0; i < count; i++) {
      var input = document.getElementById("blank" + i);
      if (!input) return;
      vals.push(input.value);
    }
    var filled = vals.some(function (value) { return String(value || "").trim(); });
    if (filled) state.session.answers[q.id] = { values: vals, checked: false };
    else delete state.session.answers[q.id];
    save();
  }

  function confirmExit() {
    saveDraft();
    var box = document.createElement("div");
    box.className = "modal";
    box.innerHTML = '<div class="modal-card"><h2>تخرج من المحاكاة؟</h2><p>الوقت يستمر، وتقدر ترجع من الرئيسية.</p><button class="primary" id="stay" type="button">كمّل الاختبار</button><button class="ghost" id="leave" type="button">خروج</button></div>';
    document.body.appendChild(box);
    document.getElementById("stay").addEventListener("click", function () { box.remove(); });
    document.getElementById("leave").addEventListener("click", function () { box.remove(); stopSim(); home(); });
  }

  function fitSimCard() {
    if (!document.body.classList.contains("in-sim") || window.innerWidth >= 800) return;
    var grid = document.querySelector(".grid");
    var card = document.querySelector(".qcard");
    if (!grid || !card) return;
    var gridTop = grid.getBoundingClientRect().top;
    var cardBot = card.getBoundingClientRect().bottom;
    if (cardBot <= gridTop - 8) return;
    var topBar = document.querySelector(".sim-top");
    var anchor = document.querySelector(".passage-toggle") || card;
    var minTop = (topBar ? topBar.getBoundingClientRect().bottom : 0) + 8;
    var room = anchor.getBoundingClientRect().top - minTop;
    var delta = cardBot - (gridTop - 8);
    if (room <= 0) return;
    window.scrollTo(0, window.scrollY + Math.min(delta, room));
  }

  function confirmSubmit() {
    saveDraft();
    var session = state.session;
    var unanswered = session.ids.filter(function (id) { return !session.answers[id]; }).length;
    var flagged = session.ids.filter(function (id) { return session.flags[id]; }).length;
    var box = document.createElement("div");
    box.className = "modal";
    box.innerHTML = '<div class="modal-card"><h2>تسليم الاختبار؟</h2><p>غير مجاب: ' + ltr(unanswered) + "</p><p>معلّم: " + ltr(flagged) + '</p><button class="primary" id="yes" type="button">تسليم</button><button class="ghost" id="no" type="button">رجوع</button></div>';
    document.body.appendChild(box);
    document.getElementById("no").addEventListener("click", function () { box.remove(); });
    document.getElementById("yes").addEventListener("click", function () { box.remove(); finishSim(false); });
  }

  function finishSim(timedOut) {
    var session = state.session;
    if (!session || session.finished) return;
    saveDraft();
    stopSim();
    var rows = session.ids.map(function (id) {
      var q = byId(id);
      var ans = session.answers[id];
      var response = ans || {};
      if (ans && ans.parts) response = { value: ans.parts.join(" ") };
      return { id: id, unit: q.unit, correct: grade(q, response), answer: ans || null, picked: pickedText(q, ans) };
    });
    var score = rows.filter(function (row) { return row.correct; }).length;
    var byUnit = {};
    rows.forEach(function (row) {
      if (!byUnit[row.unit]) byUnit[row.unit] = { ok: 0, total: 0 };
      byUnit[row.unit].total += 1;
      if (row.correct) byUnit[row.unit].ok += 1;
    });
    state.lastSim = {
      score: score,
      total: rows.length,
      percent: Math.round(score / rows.length * 100),
      used: Math.min(session.duration, Math.round((Date.now() - session.started) / 1000)),
      timedOut: !!timedOut,
      rows: rows,
      byUnit: byUnit,
      mistakes: rows.filter(function (row) { return !row.correct; }).map(function (row) { return row.id; })
    };
    session.finished = true;
    save();
    showSimResults();
  }

  function showSimResults() {
    stopSim();
    document.body.classList.remove("in-quiz");
    document.body.classList.remove("in-sim");
    document.body.classList.remove("reading-locked");
    document.body.classList.remove("answered");
    scrollTop();
    var result = state.lastSim;
    if (!result) return home();
    var gradeLabel = result.percent >= 90 ? "ممتاز" : result.percent >= 80 ? "جيد جداً" : result.percent >= 70 ? "جيد" : result.percent >= 60 ? "مقبول" : "يحتاج مراجعة";
    view.innerHTML =
      '<section class="hero results">' +
        "<h1>نتيجة المحاكاة</h1>" +
        '<div class="score-orb" style="--pct:' + result.percent + '"><p class="percent"><bdi dir="ltr">' + result.percent + "%</bdi></p></div>" +
        '<p class="score">' + ltr(result.score) + " من " + ltr(result.total) + "</p>" +
        '<p class="pill">' + gradeLabel + "</p>" +
        "<p>الوقت: " + ltr(formatTime(result.used)) + (result.timedOut ? " · انتهى الوقت" : "") + "</p>" +
        '<div id="bars"></div>' +
        '<div id="review"></div>' +
        '<div class="result-actions">' +
          (result.mistakes.length ? '<button class="primary" id="retry" type="button">أعد أخطائي</button>' : "") +
          '<button class="ghost" id="again" type="button">محاكاة جديدة</button>' +
          '<button class="ghost" id="home" type="button">الرئيسية</button>' +
        "</div>" +
      "</section>";
    Object.keys(result.byUnit).forEach(function (id) {
      var item = result.byUnit[id];
      var row = document.createElement("div");
      row.className = "bar";
      row.innerHTML = "<span>" + esc(unitName(id)) + "</span> · <b>" + ltr(item.ok) + " من " + ltr(item.total) + '</b><i style="width:' + Math.round(item.ok / item.total * 100) + '%"></i>';
      document.getElementById("bars").appendChild(row);
    });
    result.rows.forEach(function (row, i) {
      var q = byId(row.id);
      var card = document.createElement("article");
      card.className = "review " + (row.correct ? "ok" : "bad");
      card.innerHTML = "<h2>سؤال " + ltr(i + 1) + '</h2><p dir="ltr">' + esc(q.prompt) + '</p><p>إجابتك: <bdi dir="ltr">' + esc(row.picked || pickedText(q, row.answer)) + '</bdi></p><p>الصحيح: <bdi dir="ltr">' + esc(correctText(q)) + '</bdi></p><p dir="rtl">' + rich(q.explain.why) + "</p>";
      document.getElementById("review").appendChild(card);
    });
    var retry = document.getElementById("retry");
    if (retry) retry.addEventListener("click", function () { begin("practice", result.mistakes); });
    document.getElementById("again").addEventListener("click", simSetup);
    document.getElementById("home").addEventListener("click", home);
    liftFoldSliver();
  }

  window.addEventListener("pagehide", function () {
    if (state.session && state.session.mode === "sim" && !state.session.finished) saveDraft();
  });

  if (state.session && state.session.mode === "sim" && !state.session.finished) renderSim();
  else home();

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js", { scope: "./" }).then(function () { return navigator.serviceWorker.ready; }).then(function () {
      var badge = document.getElementById("offline-badge");
      function paintBadge() { if (badge) badge.hidden = navigator.onLine; }
      paintBadge();
      window.addEventListener("online", paintBadge);
      window.addEventListener("offline", paintBadge);
    }).catch(function () {});
  }

  window.EnglishApp = {
    grade: grade,
    questions: questions,
    norm: norm
  };
})();
