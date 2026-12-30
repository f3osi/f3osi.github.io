(function () {
  var STORE = "mamdouh-english-app-v1";
  var view = document.getElementById("view");
  var data = window.ENG;
  var questions = data.questions;
  var state = load();
  var simTick = 0;

  function load() {
    try {
      var raw = localStorage.getItem(STORE);
      if (raw) return JSON.parse(raw);
    } catch (err) {}
    return { session: null, pageBest: {}, unitBest: {}, lastSim: null };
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
      .replace(/[’‘`]/g, "'")
      .replace(/[^a-z0-9' ]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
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
        return q.acceptPp.some(function (item) { return norm(item) === got; });
      }
      var accepts = q.accept && !Array.isArray(q.answer) ? q.accept : [want];
      return accepts.some(function (item) { return norm(item) === got; });
    });
  }
  function grade(q, response) {
    if (!response) return false;
    if (q.kind === "mcq" || q.kind === "odd") return Number(response.value) === q.answer;
    if (q.kind === "pa" || q.kind === "cs") return response.value === q.answer;
    if (q.kind === "order") return norm(response.value) === norm(q.answer);
    if (q.kind === "match") {
      return q.pairs.every(function (pair) { return response.map && response.map[pair[0]] === pair[1]; });
    }
    if (q.kind === "fill" || q.kind === "forms") return fillOk(q, response.values || []);
    return false;
  }
  function correctText(q) {
    if (q.kind === "mcq" || q.kind === "odd") return q.options[q.answer];
    if (q.kind === "forms") return q.answer.past + " → " + q.answer.pp;
    if (q.kind === "match") return q.pairs.map(function (pair) { return pair[0] + " = " + pair[1]; }).join(" · ");
    if (Array.isArray(q.answer)) return q.answer.join(" / ");
    return String(q.answer);
  }

  var UNIT_LOOK = {
    u1: { ar: "التقنية والتواصل", color: "#7c5cff", icon: "01" },
    u2: { ar: "الجريمة والمبني للمجهول", color: "#ff6b81", icon: "02" },
    u3: { ar: "السفر ودرجة الصفة", color: "#3ee0f0", icon: "03" },
    u4: { ar: "الإعلام والضمائر", color: "#ffc45c", icon: "04" },
    u5: { ar: "الذيول والإلزام", color: "#3ee0a0", icon: "05" },
    read: { ar: "القراءة والفهم", color: "#ff9f6b", icon: "Aa" }
  };

  function ring(pct, color) {
    var offset = 100 - Math.max(0, Math.min(100, pct));
    return '<svg class="ring" viewBox="0 0 36 36" aria-hidden="true"><circle class="track" cx="18" cy="18" r="15.5" pathLength="100"></circle><circle class="value" cx="18" cy="18" r="15.5" pathLength="100" stroke="' + color + '" stroke-dasharray="100" stroke-dashoffset="' + offset + '"></circle></svg>';
  }

  function home() {
    stopSim();
    document.body.classList.remove("in-quiz");
    var counts = {};
    questions.forEach(function (q) { counts[q.unit] = (counts[q.unit] || 0) + 1; });
    view.innerHTML =
      '<section class="home">' +
        '<div class="hero-block"><i class="glow"></i><div class="hero-words" aria-hidden="true"><span>Does</span><span>passive</span><span>which</span><span>enough</span></div><p class="kicker">MEGA GOAL 2</p><h1>مراجعة الإنجليزي</h1><p>ورقة المعلم، بتصحيح فوري وشرح قصير. المحاكاة بدون تصحيح حتى التسليم.</p></div>' +
        '<button class="sim-cta" id="open-sim" type="button"><strong>محاكاة الاختبار</strong><span>أسئلة عشوائية من كل الوحدات، مؤقت، وشبكة أسئلة.</span></button>' +
        '<div class="home-links"><button class="ghost" id="jump-pages" type="button"><strong>اختبر الصفحات</strong><span>اختبار لكل صفحة من الورقة</span></button><button class="ghost" id="open-rules" type="button"><strong>القواعد</strong><span>قواعد ومفردات مع بحث</span></button></div>' +
        '<p class="section-label">الوحدات</p>' +
        '<div class="unit-grid" id="units"></div>' +
        '<p class="section-label" id="pages-label">صفحات الورقة</p>' +
        '<div class="page-strip" id="pages"></div>' +
        '<div id="continue-row"></div>' +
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
      btn.innerHTML = '<span class="ico">' + look.icon + "</span><strong>" + esc(unit.name) + "</strong><span>" + esc(look.ar) + "</span><small>" + ltr(counts[unit.id] || 0) + " سؤال</small>" + (best ? ring(pct, look.color) : '<small class="not-started">لم تبدأ</small>');
      btn.addEventListener("click", function () { begin("practice", questions.filter(function (q) { return q.unit === unit.id; }).map(function (q) { return q.id; }), null, unit.id); });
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
    document.getElementById("open-sim").addEventListener("click", simSetup);
    document.getElementById("open-rules").addEventListener("click", rulesScreen);
    document.getElementById("jump-pages").addEventListener("click", function () {
      document.getElementById("pages-label").scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  function pagesScreen() {
    document.body.classList.remove("in-quiz");
    view.innerHTML = '<section class="hero"><button class="ghost" id="back" type="button">الرئيسية</button><h1>اختبر الصفحات</h1><div class="page-list" id="pages"></div></section>';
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
    view.innerHTML =
      '<section class="hero rules">' +
        '<button class="ghost" id="back" type="button">الرئيسية</button>' +
        "<h1>القواعد</h1>" +
        '<input id="rule-search" type="search" placeholder="ابحث في القواعد والمفردات" />' +
        '<div id="rule-list"></div>' +
      "</section>";
    document.getElementById("back").addEventListener("click", home);
    var input = document.getElementById("rule-search");
    function paint() {
      var q = norm(input.value);
      var html = "<h2>Grammar</h2>";
      data.rules.forEach(function (rule) {
        var blob = norm(rule[0] + " " + rule[1]);
        if (q && blob.indexOf(q) === -1) return;
        html += '<article class="rule-card"><h3 dir="ltr">' + esc(rule[0]) + "</h3><p dir=\"ltr\">" + esc(rule[1]) + "</p></article>";
      });
      html += "<h2>Vocabulary</h2>";
      data.vocab.forEach(function (row) {
        var blob = norm(row[0] + " " + row[1]);
        if (q && blob.indexOf(q) === -1 && String(row[1]).indexOf(input.value.trim()) === -1) return;
        html += '<article class="vocab-row"><bdi dir="ltr">' + esc(row[0]) + "</bdi><span>" + esc(row[1]) + "</span></article>";
      });
      document.getElementById("rule-list").innerHTML = html;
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

  function render() {
    var session = state.session;
    if (!session) return home();
    if (session.mode === "sim") return renderSim();
    if (session.finished) return showPracticeResults();
    paintQuestion(false);
  }

  function paintQuestion(sim) {
    document.body.classList.add("in-quiz");
    var session = state.session;
    var q = current();
    var answered = session.answers[q.id];
    var locked = !sim && answered && answered.checked;
    var look = UNIT_LOOK[q.unit] || UNIT_LOOK.u1;
    var pct = Math.round(((session.index + 1) / session.ids.length) * 100);
    view.innerHTML =
      '<div class="qhead" style="--unit:' + look.color + '">' +
        '<button class="back" id="back" type="button" aria-label="الرئيسية">→</button>' +
        '<div class="progress"><i style="transform:scaleX(' + (pct / 100) + ')"></i></div>' +
        '<span class="count">' + ltr(session.index + 1) + " من " + ltr(session.ids.length) + "</span>" +
        '<button class="speak" id="speak" type="button" aria-label="استمع">▶</button>' +
      "</div>" +
      (q.passage ? passageHtml(q, locked) : "") +
      '<article class="qcard enter" id="qcard"></article>' +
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
      if (session.index > 0) { session.index -= 1; save(); render(); }
    });
    document.getElementById("next").addEventListener("click", function () {
      if (session.index < session.ids.length - 1) { session.index += 1; save(); render(); }
      else finishPractice();
    });
    var speakBtn = document.getElementById("speak");
    if (speakBtn) speakBtn.addEventListener("click", function () { speak(q.speak || q.prompt); });
    var toggle = document.getElementById("passage-toggle");
    if (toggle) toggle.addEventListener("click", function () {
      var panel = document.getElementById("passage");
      panel.hidden = !panel.hidden;
      toggle.textContent = panel.hidden ? "إظهار النص" : "إخفاء النص";
    });
  }

  function passageHtml(q, locked) {
    var text = data.passages[q.passage];
    var html = esc(text);
    if (locked && q.highlight) {
      html = html.replace(esc(q.highlight), '<mark>' + esc(q.highlight) + "</mark>");
    }
    return '<section class="passage-wrap"><button class="ghost passage-toggle" id="passage-toggle" type="button">إخفاء النص</button><div class="passage" id="passage" dir="ltr">' + html + "</div></section>";
  }

  function fillCard(q, answered, locked, sim) {
    var card = document.getElementById("qcard");
    var extra = q.extra ? '<p class="extra-label">أسئلة تدريبية إضافية</p>' : "";
    card.innerHTML =
      extra +
      '<div class="meta"><span>' + esc(unitName(q.unit)) + " · " + esc((UNIT_LOOK[q.unit] || {}).ar || "") + "</span></div>" +
      '<p class="prompt" dir="ltr">' + esc(q.prompt) + "</p>" +
      '<div id="body"></div>' +
      '<div id="feedback"></div>';
    var body = document.getElementById("body");
    if (q.kind === "mcq" || q.kind === "odd") paintChoices(q, answered, locked, sim, body);
    else if (q.kind === "pa" || q.kind === "cs") paintTwo(q, answered, locked, sim, body);
    else if (q.kind === "order") paintOrder(q, answered, locked, sim, body);
    else if (q.kind === "match") paintMatch(q, answered, locked, sim, body);
    else paintFill(q, answered, locked, sim, body);
    if (locked && answered) showFeedback(q, answered.correct);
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
        } else if (answered && Number(answered.value) === original) {
          btn.classList.add("is-wrong");
          btn.insertAdjacentHTML("beforeend", '<span class="mark-result">✕</span>');
        }
      } else if (answered && Number(answered.value) === original) btn.classList.add("is-picked");
      btn.addEventListener("click", function (event) {
        if (locked) return;
        ripple(btn, event);
        if (sim) {
          state.session.answers[q.id] = { value: String(original), checked: false };
          save();
          renderSim();
          return;
        }
        window.setTimeout(function () { commit(q, { value: String(original) }); }, 160);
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
        if (pair[0] === q.answer) btn.classList.add("is-right");
        else if (answered && answered.value === pair[0]) btn.classList.add("is-wrong");
      } else if (answered && answered.value === pair[0]) btn.classList.add("is-picked");
      btn.addEventListener("click", function () {
        if (locked) return;
        if (sim) {
          state.session.answers[q.id] = { value: pair[0], checked: false };
          save();
          renderSim();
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
    if (!chosen.length) slots.textContent = "";
    chosen.forEach(function (word, idx) {
      var chip = document.createElement("button");
      chip.type = "button";
      chip.className = "chip";
      chip.dir = "ltr";
      chip.textContent = word;
      chip.disabled = locked;
      chip.addEventListener("click", function () {
        if (locked) return;
        chosen.splice(idx, 1);
        used.splice(idx, 1);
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
        state.session.answers[q.id] = { parts: chosen, used: used, value: chosen.join(" "), checked: false };
        save();
        if (!sim && chosen.length === q.words.length) commit(q, { parts: chosen, used: used, value: chosen.join(" ") });
        else if (sim) renderSim();
        else render();
      });
      pool.appendChild(btn);
    });
    body.appendChild(pool);
  }

  function paintMatch(q, answered, locked, sim, body) {
    var map = answered && answered.map ? answered.map : {};
    var pick = answered && answered.pick ? answered.pick : "";
    var grid = document.createElement("div");
    grid.className = "match";
    var left = document.createElement("div");
    var right = document.createElement("div");
    q.pairs.forEach(function (pair) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip" + (pick === pair[0] ? " is-picked" : "") + (map[pair[0]] ? " is-paired" : "");
      btn.dir = "ltr";
      btn.textContent = pair[0];
      btn.disabled = locked;
      btn.addEventListener("click", function () {
        state.session.answers[q.id] = { map: map, pick: pair[0], checked: false };
        save();
        sim ? renderSim() : render();
      });
      left.appendChild(btn);
    });
    if (!state.session.matchMeanings) state.session.matchMeanings = {};
    if (!state.session.matchMeanings[q.id]) state.session.matchMeanings[q.id] = shuffle(q.pairs.map(function (pair) { return pair[1]; }));
    var meanings = state.session.matchMeanings[q.id];
    meanings.forEach(function (meaning) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip";
      btn.dir = "ltr";
      btn.textContent = meaning;
      btn.disabled = locked;
      if (Object.keys(map).some(function (key) { return map[key] === meaning; })) btn.classList.add("is-paired");
      btn.addEventListener("click", function () {
        if (!pick) return;
        map[pick] = meaning;
        var done = q.pairs.every(function (pair) { return map[pair[0]]; });
        state.session.answers[q.id] = { map: map, pick: "", checked: false };
        save();
        if (!sim && done) commit(q, { map: map });
        else sim ? renderSim() : render();
      });
      right.appendChild(btn);
    });
    grid.appendChild(left);
    grid.appendChild(right);
    body.appendChild(grid);
  }

  function paintFill(q, answered, locked, sim, body) {
    if (q.bank) {
      var chips = document.createElement("div");
      chips.className = "chips";
      q.bank.forEach(function (word) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "chip";
        btn.dir = "ltr";
        btn.textContent = word;
        btn.disabled = locked;
        btn.addEventListener("click", function () {
          var input = document.getElementById("blank0");
          if (input) input.value = word;
        });
        chips.appendChild(btn);
      });
      body.appendChild(chips);
    }
    var count = q.kind === "forms" ? 2 : (q.blanks || 1);
    var values = answered && answered.values ? answered.values : [];
    for (var i = 0; i < count; i++) {
      var input = document.createElement("input");
      input.id = "blank" + i;
      input.className = "blank";
      input.dir = "ltr";
      input.autocomplete = "off";
      input.placeholder = q.kind === "forms" ? (i === 0 ? "past" : "past participle") : "اكتب الإجابة";
      input.value = values[i] || "";
      input.disabled = locked;
      body.appendChild(input);
    }
    if (!locked) {
      var check = document.createElement("button");
      check.className = "primary";
      check.type = "button";
      check.textContent = sim ? "حفظ الإجابة" : "تحقق";
      check.addEventListener("click", function () {
        var vals = [];
        for (var i = 0; i < count; i++) vals.push(document.getElementById("blank" + i).value);
        if (sim) {
          state.session.answers[q.id] = { values: vals, checked: false };
          save();
          renderSim();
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
    if (ok) burst(document.querySelector(".choice.is-right, .big.is-right, .qcard"));
  }

  function rich(text) {
    return esc(text).replace(/[A-Za-z][A-Za-z0-9'’+\-]*(?:\s+[A-Za-z][A-Za-z0-9'’+\-]*)*/g, function (chunk) {
      return '<bdi class="en-chip" dir="ltr">' + chunk + "</bdi>";
    });
  }

  function showFeedback(q, ok) {
    var box = document.getElementById("feedback");
    var pack = q.explain;
    var html = '<div class="feedback ' + (ok ? "ok" : "bad") + '">';
    html += '<p class="status">' + (ok ? "إجابة صحيحة" : "الإجابة الصحيحة: ") + (ok ? "" : '<bdi class="en-chip" dir="ltr">' + esc(correctText(q)) + "</bdi>") + "</p>";
    html += '<article class="ex-card"><h3>القاعدة</h3><p>' + rich(pack.rule) + "</p></article>";
    html += '<article class="ex-card"><h3>ليش صحيحة</h3><p>' + rich(pack.why) + "</p></article>";
    if (pack.wrong && pack.wrong.length) {
      html += '<article class="ex-card"><h3>ليش الباقي غلط</h3>';
      pack.wrong.forEach(function (line) { html += "<p>" + rich(line) + "</p>"; });
      html += "</article>";
    }
    if (pack.ar) html += '<article class="ex-card"><h3>المعنى</h3><p>' + esc(pack.ar) + "</p></article>";
    html += '<article class="ex-card tip"><h3>انتبه</h3><p>' + rich(pack.tip) + "</p></article></div>";
    box.innerHTML = html;
  }

  function ripple(btn, event) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var dot = document.createElement("span");
    dot.className = "ripple";
    var rect = btn.getBoundingClientRect();
    dot.style.left = (event.clientX - rect.left) + "px";
    dot.style.top = (event.clientY - rect.top) + "px";
    btn.appendChild(dot);
  }

  function burst(origin) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var rect = origin ? origin.getBoundingClientRect() : { left: window.innerWidth / 2, top: window.innerHeight / 2, width: 0, height: 0 };
    var layer = document.createElement("div");
    layer.className = "confetti";
    for (var i = 0; i < 12; i++) {
      var bit = document.createElement("i");
      var angle = (Math.PI * 2 * i) / 12 + 0.3;
      var dist = 36 + (i % 4) * 16;
      bit.style.left = (rect.left + rect.width / 2) + "px";
      bit.style.top = (rect.top + rect.height / 2) + "px";
      bit.style.background = i % 3 === 0 ? "#3ee0f0" : i % 3 === 1 ? "#7c5cff" : "#ffc45c";
      bit.style.setProperty("--dx", Math.round(Math.cos(angle) * dist) + "px");
      bit.style.setProperty("--dy", Math.round(Math.sin(angle) * dist - 18) + "px");
      layer.appendChild(bit);
    }
    document.body.appendChild(layer);
    window.setTimeout(function () { layer.remove(); }, 640);
  }

  function finishPractice() {
    var session = state.session;
    var rows = session.ids.map(function (id) {
      var q = byId(id);
      var ans = session.answers[id];
      return { id: id, correct: !!(ans && ans.correct) };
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
    var result = state.session.result;
    view.innerHTML =
      '<section class="hero results">' +
        "<h1>النتيجة</h1>" +
        '<p class="score">' + ltr(result.score) + " من " + ltr(result.total) + "</p>" +
        (result.mistakes.length ? '<button class="primary" id="retry" type="button">أعد أخطائي</button>' : "<p>ممتاز، ولا غلطة.</p>") +
        '<button class="ghost" id="home" type="button">الرئيسية</button>' +
      "</section>";
    var retry = document.getElementById("retry");
    if (retry) retry.addEventListener("click", function () { begin("practice", result.mistakes); });
    document.getElementById("home").addEventListener("click", home);
  }

  function simSetup() {
    stopSim();
    document.body.classList.remove("in-quiz");
    view.innerHTML =
      '<section class="hero">' +
        '<button class="ghost" id="back" type="button">الرئيسية</button>' +
        "<h1>محاكاة الاختبار</h1>" +
        "<p>أسئلة عشوائية متوازنة من الوحدات، وترتيب الاختيارات يتغير. لا يظهر التصحيح إلا بعد التسليم.</p>" +
        '<button class="sim-card" id="short" type="button"><strong>قصير</strong><span>' + ltr(15) + " سؤال · " + ltr(20) + " دقيقة</span></button>" +
        '<button class="sim-card" id="full" type="button"><strong>كامل</strong><span>' + ltr(30) + " سؤال · " + ltr(45) + " دقيقة</span></button>" +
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
    var session = state.session;
    if (session.finished) return showSimResults();
    if (remain() <= 0) return finishSim(true);
    document.body.classList.add("in-quiz");
    var q = current();
    var answered = session.answers[q.id];
    view.innerHTML =
      '<div class="sim-top">' +
        '<div class="sim-top-row">' +
          '<button class="ghost" id="exit" type="button">خروج</button>' +
          '<div class="timer" id="sim-timer"></div>' +
          '<span class="count">' + ltr(session.index + 1) + " من " + ltr(session.ids.length) + "</span>" +
        "</div>" +
        '<button class="ghost flag' + (session.flags[q.id] ? " is-on" : "") + '" id="flag" type="button">' + (session.flags[q.id] ? "إلغاء التعليم" : "علّم للمراجعة") + "</button>" +
      "</div>" +
      (q.passage ? passageHtml(q, false) : "") +
      '<article class="qcard" id="qcard"></article>' +
      '<div class="grid" id="grid"></div>' +
      '<button class="primary submit" id="submit" type="button">تسليم الاختبار</button>' +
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
    paintTimer();
    stopSim();
    simTick = setInterval(paintTimer, 1000);
    document.getElementById("exit").addEventListener("click", function () { saveDraft(); stopSim(); home(); });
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
    var toggle = document.getElementById("passage-toggle");
    if (toggle) toggle.addEventListener("click", function () {
      var panel = document.getElementById("passage");
      panel.hidden = !panel.hidden;
    });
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
    state.session.answers[q.id] = { values: vals, checked: false };
    save();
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
      return { id: id, unit: q.unit, correct: grade(q, response), answer: ans || null };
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
    var result = state.lastSim;
    if (!result) return home();
    var gradeLabel = result.percent >= 90 ? "ممتاز" : result.percent >= 80 ? "جيد جداً" : result.percent >= 70 ? "جيد" : result.percent >= 60 ? "مقبول" : "يحتاج مراجعة";
    view.innerHTML =
      '<section class="hero results">' +
        "<h1>نتيجة المحاكاة</h1>" +
        '<p class="score">' + ltr(result.score) + " من " + ltr(result.total) + "</p>" +
        '<p class="percent"><bdi dir="ltr">' + result.percent + "%</bdi></p>" +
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
      row.innerHTML = "<span>" + esc(unitName(id)) + "</span><b>" + ltr(item.ok) + " من " + ltr(item.total) + "</b><i style=\"width:" + Math.round(item.ok / item.total * 100) + "%\"></i>";
      document.getElementById("bars").appendChild(row);
    });
    result.rows.forEach(function (row, i) {
      var q = byId(row.id);
      var card = document.createElement("article");
      card.className = "review " + (row.correct ? "ok" : "bad");
      card.innerHTML = "<h2>سؤال " + ltr(i + 1) + '</h2><p dir="ltr">' + esc(q.prompt) + '</p><p>الصحيح: <bdi dir="ltr">' + esc(correctText(q)) + "</bdi></p><p>" + esc(q.explain.why) + "</p>";
      document.getElementById("review").appendChild(card);
    });
    var retry = document.getElementById("retry");
    if (retry) retry.addEventListener("click", function () { begin("practice", result.mistakes); });
    document.getElementById("again").addEventListener("click", simSetup);
    document.getElementById("home").addEventListener("click", home);
  }

  window.addEventListener("pagehide", function () {
    if (state.session && state.session.mode === "sim" && !state.session.finished) saveDraft();
  });

  if (state.session && state.session.mode === "sim" && !state.session.finished) renderSim();
  else home();

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").then(function () { return navigator.serviceWorker.ready; }).then(function () {
      document.getElementById("offline-badge").hidden = false;
    }).catch(function () {});
  }

  window.EnglishApp = {
    grade: grade,
    questions: questions,
    norm: norm
  };
})();
