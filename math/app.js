(function () {
  var STORE = "mamdouh-math-app-v1";
  var LETTERS = ["أ", "ب", "ج", "د"];
  var view = document.getElementById("view");
  var topics = window.MATH_TOPICS;
  var questions = window.MATH_QS;
  var state = load();
  var advanceTimer = 0;
  var quiet = false;
  var audioCtx = null;

  function load() {
    try {
      var raw = localStorage.getItem(STORE);
      if (raw) return JSON.parse(raw);
    } catch (err) {}
    return { theme: "dark", session: null, last: null, sound: false };
  }
  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (err) {}
  }

  function applyTheme() {
    document.documentElement.dataset.theme = state.theme;
    var themeBtn = document.getElementById("theme-toggle");
    themeBtn.setAttribute("aria-label", state.theme === "dark" ? "الوضع الفاتح" : "الوضع الداكن");
    themeBtn.innerHTML = state.theme === "dark"
      ? '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/></svg>'
      : '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 14.5A8 8 0 1 1 9.5 4 6.5 6.5 0 0 0 20 14.5z"/></svg>';
    document.querySelector('meta[name="theme-color"]').setAttribute("content", state.theme === "dark" ? "#070614" : "#f6f4ff");
  }

  function mathLong(tex) {
    var plain = tex.replace(/\\[a-zA-Z]+/g, "").replace(/[{}\\]/g, "");
    return tex.indexOf("=") !== -1 || tex.indexOf("bmatrix") !== -1 || plain.length > 14;
  }

  function escapeHtml(text) {
    return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function wrapPlainMath(text) {
    return escapeHtml(text).replace(/(-?\d+(?:\.\d+)?(?:\s*[,\/+\-×x=]\s*-?\d+(?:\.\d+)?)*|\{[^{}]+\}|\([^()]+\))/g, function (chunk) {
      return '<bdi class="math" dir="ltr">' + chunk + "</bdi>";
    });
  }

  function renderTex(tex, display) {
    var html = katex.renderToString(tex, { throwOnError: false, displayMode: display });
    return '<bdi class="math' + (display ? " is-display" : "") + '" dir="ltr">' + html + "</bdi>";
  }

  function math(src) {
    if (!src) return "";
    var text = String(src);
    var parts = [];
    var re = /\$([^$]+)\$/g;
    var last = 0;
    var match;
    while ((match = re.exec(text))) {
      if (match.index > last) parts.push({ math: false, value: text.slice(last, match.index) });
      parts.push({ math: true, value: match[1] });
      last = match.index + match[0].length;
    }
    if (last < text.length) parts.push({ math: false, value: text.slice(last) });
    if (!parts.some(function (part) { return part.math; })) return wrapPlainMath(text);
    var first = -1;
    var lastMath = -1;
    parts.forEach(function (part, index) {
      if (!part.math) return;
      if (first === -1) first = index;
      lastMath = index;
    });
    var html = "";
    parts.forEach(function (part, index) {
      if (index === first) html += '<bdi class="math-run" dir="ltr">';
      if (part.math) {
        try {
          html += renderTex(part.value, mathLong(part.value));
        } catch (err) {
          html += escapeHtml(part.value);
        }
      } else if (index > first && index < lastMath) {
        html += '<bdi dir="rtl">' + wrapPlainMath(part.value) + "</bdi>";
      } else {
        html += wrapPlainMath(part.value);
      }
      if (index === lastMath) html += "</bdi>";
    });
    return html;
  }

  function topicName(id) {
    var topic = topics.find(function (t) { return t.id === id; });
    return topic ? topic.name : id;
  }

  function norm(value) {
    var text = String(value || "").trim().toLowerCase();
    var digits = "٠١٢٣٤٥٦٧٨٩";
    text = text.replace(/[٠-٩]/g, function (d) { return String(digits.indexOf(d)); });
    text = text.replace(/[−–—]/g, "-").replace(/[×·]/g, "").replace(/√/g, "sqrt").replace(/،/g, ",");
    text = text.replace(/\s+/g, "");
    text = text.replace(/sqrt(\d)/g, "sqrt($1)");
    return text;
  }

  function fillCorrect(q, value) {
    if (q.kind === "self") return graphCorrect(value);
    var v = norm(value);
    if (!v) return false;
    var accepted = (q.accept || []).map(norm);
    if (accepted.indexOf(v) !== -1) return true;
    if (v.indexOf(",") !== -1) {
      var parts = v.split(",").filter(Boolean).sort().join(",");
      return accepted.some(function (item) {
        return item.indexOf(",") !== -1 && item.split(",").sort().join(",") === parts;
      });
    }
    return false;
  }

  function graphCorrect(value) {
    var v = norm(value);
    var domain = /r|ℝ|حقيق/.test(value) || v.indexOf("r") !== -1 || String(value).indexOf("حقيق") !== -1;
    var range = /y>=0|y≥0|y=>0/.test(v) || v.indexOf("y>=0") !== -1;
    return domain && range;
  }

  function hintFor(q) {
    if (q.hint) return q.hint;
    var topic = topics.find(function (t) { return t.id === q.topic; });
    return topic ? topic.rules[0] : "ارجع لتعريف الفكرة قبل الحساب.";
  }

  var TOPIC_COLOR = {
    sets: "#7c5cff", props: "#12b5d0", rel: "#f59e0b", fn: "#ef5da8",
    mat: "#3b82f6", cpx: "#14b8a6", poly: "#f97316", rad: "#84cc16"
  };

  function icon(name) {
    var paths = {
      practice: '<path d="M5 19V5h9l5 5v9H5z"/><path d="M14 5v5h5"/>',
      exam: '<circle cx="12" cy="13" r="7"/><path d="M12 13V9M9 3h6"/>',
      sim: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
      check: '<path d="M5 12l4 4 10-10"/>'
    };
    return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + paths[name] + "</svg>";
  }

  function topicCount(id) {
    return questions.filter(function (q) { return id === "all" || q.topic === id; }).length;
  }

  function startScreen() {
    document.body.classList.remove("sim-on");
    var selected = state.filter || "all";
    view.innerHTML =
      '<section class="hero">' +
        '<p class="kicker">ورقة المراجعة</p>' +
        "<h1>جاهز للمراجعة</h1>" +
        "<p>٥٦ سؤالًا من ورقة ممدوح، مرتبة حسب الموضوع. التدريب يصحح فورًا، والاختبار يعطيك النتيجة في النهاية.</p>" +
        '<button class="sim-entry" id="open-sim" type="button"><span class="ico">' + icon("sim") + '</span><strong>محاكاة الاختبار</strong><span>اختيار من متعدد وصح أو خطأ فقط، بوقت محدد، والتصحيح بعد التسليم.</span></button>' +
        '<div class="topics" id="topics"></div>' +
        '<div class="modes">' +
          '<button class="mode practice" id="start-practice" type="button"><span class="ico">' + icon("practice") + '</span><strong>تدريب</strong><span>تصحيح فوري، تلميح، وحل خطوة بخطوة.</span></button>' +
          '<button class="mode exam" id="start-exam" type="button"><span class="ico">' + icon("exam") + '</span><strong>اختبار</strong><span>مؤقت، شبكة أسئلة، ثم تقرير النتيجة.</span></button>' +
        "</div>" +
        '<button class="pages-entry" id="open-pages" type="button"><strong>اختبر الصفحات</strong><span>اختبر نفسك بصفحة واحدة من ورقة المراجعة.</span></button>' +
        '<form class="jump" id="home-jump"><label for="home-jump-num">روح لسؤال برقمه</label><input id="home-jump-num" inputmode="numeric" placeholder="من 1 إلى 56" /><button class="ghost" type="submit">افتح السؤال</button></form>' +
        '<div class="continue-row" id="continue-row"></div>' +
        '<p class="hint-install">على الآيفون: افتح الصفحة في Safari، اضغط مشاركة، ثم «إضافة إلى الشاشة الرئيسية». بعد أول زيارة تعمل المراجعة بدون إنترنت.</p>' +
        '<div class="reset-row"><button class="ghost" id="reset" type="button">مسح التقدم المحفوظ</button></div>' +
      "</section>";

    var box = document.getElementById("topics");
    var all = document.createElement("button");
    all.className = "chip" + (selected === "all" ? " is-on" : "");
    all.type = "button";
    all.innerHTML = '<span class="dot" style="background:#7c5cff">∞</span><b>الكل</b><small>' + topicCount("all") + "</small>";
    all.addEventListener("click", function () { state.filter = "all"; save(); startScreen(); });
    box.appendChild(all);
    topics.forEach(function (topic) {
      var chip = document.createElement("button");
      chip.className = "chip" + (selected === topic.id ? " is-on" : "");
      chip.type = "button";
      chip.innerHTML = '<span class="dot" style="background:' + (TOPIC_COLOR[topic.id] || "#7c5cff") + '">' + topic.icon + '</span><b>' + topic.name + "</b><small>" + topicCount(topic.id) + "</small>";
      chip.addEventListener("click", function () { state.filter = topic.id; save(); startScreen(); });
      box.appendChild(chip);
    });

    if (state.session && !state.session.finished) {
      var cont = document.createElement("button");
      cont.className = "primary";
      cont.type = "button";
      cont.textContent = state.session.mode === "sim" ? "متابعة المحاكاة" : "متابعة آخر جلسة";
      cont.addEventListener("click", function () { renderSession(); });
      document.getElementById("continue-row").appendChild(cont);
    }
    if (state.last) {
      var again = document.createElement("button");
      again.className = "ghost";
      again.type = "button";
      again.innerHTML = "آخر نتيجة: " + state.last.score + " من " + state.last.total;
      again.addEventListener("click", function () { showResults(state.last); });
      document.getElementById("continue-row").appendChild(again);
    }

    document.getElementById("home-jump").addEventListener("submit", function (event) {
      event.preventDefault();
      jumpTo(document.getElementById("home-jump-num").value);
    });
    document.getElementById("open-sim").addEventListener("click", simSetup);
    document.getElementById("open-pages").addEventListener("click", pagesScreen);
    document.getElementById("start-practice").addEventListener("click", function () { begin("practice"); });
    document.getElementById("start-exam").addEventListener("click", function () { begin("exam"); });
    document.getElementById("reset").addEventListener("click", function () {
      state.session = null;
      state.last = null;
      state.simLast = null;
      state.pageBest = {};
      save();
      startScreen();
    });
  }

  function pool() {
    var filter = state.filter || "all";
    return questions.filter(function (q) { return filter === "all" || q.topic === filter; });
  }

  var PAGES = [
    { n: 1, from: 1, to: 12 },
    { n: 2, from: 13, to: 22 },
    { n: 3, from: 23, to: 31 },
    { n: 4, from: 32, to: 42 },
    { n: 5, from: 43, to: 49 },
    { n: 6, from: 50, to: 56 }
  ];

  function pageByNumber(n) {
    return PAGES.filter(function (page) { return page.n === n; })[0];
  }

  function pageIds(page) {
    return questions.filter(function (q) { return q.id >= page.from && q.id <= page.to; }).map(function (q) { return q.id; });
  }

  function pagesScreen() {
    var best = state.pageBest || {};
    view.innerHTML =
      '<section class="hero pages-hero">' +
        '<button class="ghost" id="pages-home" type="button">الرئيسية</button>' +
        "<h1>اختبر الصفحات</h1>" +
        "<p>اختر صفحة من ورقة المراجعة. الأسئلة تظهر بنفس ترتيب الورقة.</p>" +
        '<div class="page-list" id="page-list"></div>' +
      "</section>";
    var list = document.getElementById("page-list");
    PAGES.forEach(function (page) {
      var count = page.to - page.from + 1;
      var saved = best[page.n];
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "page-card";
      btn.innerHTML = '<span class="page-index">' + page.n + "</span>" +
        "<strong>اختبر نفسي بالصفحة " + page.n + "</strong>" +
        "<span>الأسئلة من " + page.from + " إلى " + page.to + " · " + count + " أسئلة</span>" +
        (saved ? "<small>أفضل نتيجة: " + saved.score + " من " + saved.total + "</small>" : "<small>لم تُختبر بعد</small>");
      btn.addEventListener("click", function () { beginPage(page.n); });
      list.appendChild(btn);
    });
    document.getElementById("pages-home").addEventListener("click", startScreen);
  }

  function beginPage(n, ids) {
    var page = pageByNumber(n);
    begin("page", ids || pageIds(page));
    state.session.page = n;
    state.session.pageFull = !ids;
    save();
  }

  function begin(mode, ids) {
    var list = ids ? questions.filter(function (q) { return ids.indexOf(q.id) !== -1; }) : pool();
    state.session = {
      mode: mode,
      ids: list.map(function (q) { return q.id; }),
      index: 0,
      answers: {},
      flags: {},
      started: Date.now(),
      finished: false,
      hint: false,
      steps: 0
    };
    save();
    renderSession();
  }

  function current() {
    var session = state.session;
    return questions.find(function (q) { return q.id === session.ids[session.index]; });
  }

  function renderSession() {
    var session = state.session;
    if (!session) return startScreen();
    if (session.mode === "sim") return renderSim();
    if (session.finished) return showResults(state.last);
    var q = current();
    var total = session.ids.length;
    var answered = session.answers[q.id];
    var exam = session.mode === "exam";
    var elapsed = Math.floor((Date.now() - session.started) / 1000);
    var remain = Math.max(0, 40 * 60 - elapsed);

    view.innerHTML =
      '<div class="quiz-head">' +
        '<button class="ghost" id="back-home" type="button">الرئيسية</button>' +
        '<div class="progress"><i style="width:' + (((session.index) / total) * 100) + '%"></i></div>' +
        '<span class="count">' + (session.index + 1) + " من " + total + "</span>" +
        '<form class="jump jump-head" id="jump-form"><input id="jump-num" inputmode="numeric" aria-label="رقم السؤال" placeholder="رقم" /><button class="ghost" type="submit">اذهب</button></form>' +
      "</div>" +
      '<div class="dots" id="dots"></div>' +
      (exam ? '<div class="exam-bar"><span>الوقت المتبقي <bdi dir="ltr">' + formatTime(remain) + '</bdi></span><button class="ghost" id="flag" type="button">' + (session.flags[q.id] ? "إلغاء التعليم" : "علّم للمراجعة") + "</button></div>" : "") +
      '<article class="qcard" id="qcard"></article>' +
      (exam ? '<div class="navgrid" id="navgrid"></div>' : "") +
      '<div class="navrow">' +
        '<button class="ghost" id="prev" type="button">السابق</button>' +
        '<button class="primary" id="next" type="button">' + (session.index === total - 1 ? (exam ? "إنهاء الاختبار" : "النتيجة") : "التالي") + "</button>" +
      "</div>";

    paintQuestion(q, answered, exam);
    paintDots();
    if (exam) paintNav();
    bindSwipe();

    document.getElementById("back-home").addEventListener("click", function () {
      if (session.mode === "page") pagesScreen();
      else startScreen();
    });
    document.getElementById("jump-form").addEventListener("submit", function (event) {
      event.preventDefault();
      jumpTo(document.getElementById("jump-num").value);
    });
    document.getElementById("prev").addEventListener("click", function () {
      cancelAdvance();
      if (session.index > 0) { session.index -= 1; resetHelp(session); save(); renderSession(); }
    });
    document.getElementById("next").addEventListener("click", function () {
      cancelAdvance();
      goNext();
    });
    if (exam) {
      document.getElementById("flag").addEventListener("click", function () {
        session.flags[q.id] = !session.flags[q.id];
        save();
        renderSession();
      });
    }
  }

  function formatTime(sec) {
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return m + ":" + String(s).padStart(2, "0");
  }

  function paintNav() {
    var session = state.session;
    var grid = document.getElementById("navgrid");
    session.ids.forEach(function (id, i) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = String(i + 1);
      if (i === session.index) btn.classList.add("is-now");
      if (session.answers[id] && session.answers[id].checked) btn.classList.add(session.answers[id].correct ? "is-right" : "is-miss");
      if (session.flags[id]) btn.classList.add("is-flag");
      btn.addEventListener("click", function () {
        session.index = i;
        resetHelp(session);
        save();
        renderSession();
      });
      grid.appendChild(btn);
    });
  }

  function paintQuestion(q, answered, exam) {
    var card = document.getElementById("qcard");
    var locked = Boolean(answered && answered.checked);
    card.innerHTML =
      '<div class="meta"><span class="pill" style="background:' + (TOPIC_COLOR[q.topic] || "#7c5cff") + '">' + topicName(q.topic) + '</span><span class="kind">' + kindLabel(q.kind) + "</span></div>" +
      '<p class="prompt">' + math(q.prompt) + "</p>" +
      '<div id="body"></div>' +
      '<div class="tools">' +
        '<button class="ghost" id="hint-btn" type="button">تلميح</button>' +
        '<button class="ghost" id="solve-btn" type="button">الحل خطوة بخطوة</button>' +
        '<button class="ghost" id="show-all" type="button">عرض الحل كاملاً</button>' +
      "</div>" +
      '<div id="help"></div>';

    var body = document.getElementById("body");
    if (q.kind === "mcq" || q.kind === "tf") {
      var choices = document.createElement("div");
      choices.className = "choices";
      var options = q.kind === "tf" ? ["صح", "خطأ"] : q.options;
      var correctIndex = q.kind === "tf" ? (q.answer === 1 ? 0 : 1) : q.answer;
      options.forEach(function (opt, i) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice";
        btn.innerHTML = '<span class="mark">' + (q.kind === "tf" ? (i === 0 ? "✓" : "×") : LETTERS[i]) + "</span><span>" + math(opt) + "</span>";
        if (locked) {
          if (i === correctIndex) {
            btn.classList.add("is-correct");
            btn.insertAdjacentHTML("beforeend", '<span class="pop">' + icon("check") + "</span>");
            btn.classList.add("is-pulse");
          } else if (answered && answered.value === String(i)) {
            btn.classList.add("is-wrong");
            btn.insertAdjacentHTML("beforeend", '<span class="pop bad">×</span>');
          }
        }
        btn.addEventListener("click", function () { choose(q, i, exam); });
        choices.appendChild(btn);
      });
      body.appendChild(choices);
      if (locked && answered && !answered.correct) q._showWhy = true;
      else q._showWhy = false;
    } else {
      body.innerHTML = writtenMarkup(q);
      var input = document.getElementById("written");
      if (q.id === 50) {
        if (answered && answered.value) {
          answered.value.split(",").forEach(function (part, i) {
            var cell = document.getElementById("m" + i);
            if (cell) cell.value = part;
          });
        }
        if (locked) body.querySelectorAll(".matrix-grid input").forEach(function (cell) {
          cell.disabled = true;
          cell.classList.add(answered.correct ? "is-correct" : "is-wrong");
        });
      } else {
        if (answered) input.value = answered.value || "";
        if (locked) {
          input.disabled = true;
          input.classList.add(answered.correct ? "is-correct" : "is-wrong");
        }
        input.addEventListener("keydown", function (event) {
          if (event.key === "Enter") {
            event.preventDefault();
            submitWritten(q, input.value, exam);
          }
        });
        bindKeypad(input);
      }
      if (q.kind === "self") body.insertAdjacentHTML("afterbegin", graphSvg() + valueTable());
      document.getElementById("check-written").addEventListener("click", function () {
        submitWritten(q, readWritten(q), exam);
      });
      if (locked && answered) {
        var note = document.createElement("p");
        note.className = answered.correct ? "why" : "why";
        note.innerHTML = answered.correct ? "إجابة صحيحة." : "الإجابة الصحيحة: " + math(q.display || "");
        body.appendChild(note);
      }
    }

    document.getElementById("hint-btn").addEventListener("click", function () {
      state.session.hint = true;
      save();
      paintHelp(q, answered, exam);
    });
    document.getElementById("solve-btn").addEventListener("click", function () {
      var pack = explainOf(q);
      state.session.open = true;
      state.session.steps = Math.min(pack.steps.length, (state.session.steps || 0) + 1);
      save();
      paintHelp(q, answered, exam);
    });
    document.getElementById("show-all").addEventListener("click", function () {
      state.session.open = true;
      state.session.showAll = true;
      state.session.steps = explainOf(q).steps.length;
      save();
      paintHelp(q, answered, exam);
    });
    if (answered && answered.checked && !answered.correct && !state.session.open) {
      state.session.open = true;
      state.session.showAll = true;
      state.session.steps = explainOf(q).steps.length;
    }
    paintHelp(q, answered, exam);
  }

  function kindLabel(kind) {
    if (kind === "mcq") return "اختيار من متعدد";
    if (kind === "tf") return "صح أو خطأ";
    if (kind === "self") return "رسم وتمثيل";
    return "سؤال مقالي";
  }

  function writtenMarkup(q) {
    if (q.id === 50) {
      return '<div class="answer-box">' +
        '<p class="matrix-label">اكتب عناصر الناتج</p>' +
        '<div class="matrix-grid" dir="ltr">' +
          '<input id="m0" inputmode="numeric" aria-label="الصف الأول العمود الأول" />' +
          '<input id="m1" inputmode="numeric" aria-label="الصف الأول العمود الثاني" />' +
          '<input id="m2" inputmode="numeric" aria-label="الصف الثاني العمود الأول" />' +
          '<input id="m3" inputmode="numeric" aria-label="الصف الثاني العمود الثاني" />' +
        "</div>" +
        '<button class="primary" id="check-written" type="button">تحقق</button>' +
        "</div>";
    }
    var label = q.kind === "self" ? "اكتب المجال والمدى، مثل: المجال جميع الأعداد الحقيقية، المدى y>=0" : (q.hint || "اكتب الإجابة");
    return '<div class="answer-box">' +
      '<input id="written" dir="' + (q.kind === "self" ? "auto" : "ltr") + '" autocomplete="off" placeholder="' + label.replace(/"/g, "") + '" />' +
      '<div class="keypad" id="keypad"></div>' +
      '<button class="primary" id="check-written" type="button">تحقق</button>' +
      "</div>";
  }

  function readWritten(q) {
    if (q.id !== 50) return document.getElementById("written").value;
    return [0, 1, 2, 3].map(function (i) { return document.getElementById("m" + i).value.trim(); }).join(",");
  }

  function valueTable() {
    return '<table class="vtable"><caption>جدول القيم</caption><thead><tr><th>x</th><th>0</th><th>1</th><th>2</th><th>3</th><th>4</th></tr></thead>' +
      "<tbody><tr><th>f(x)</th><td>2</td><td>1</td><td>0</td><td>1</td><td>2</td></tr></tbody></table>";
  }

  function bindKeypad(input) {
    var keys = ["7", "8", "9", "√", "^", "i", "4", "5", "6", "/", "(", ")", "1", "2", "3", "-", ",", ".", "0", "x", "y", "±", "مسح"];
    var pad = document.getElementById("keypad");
    keys.forEach(function (key) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "key";
      btn.textContent = key;
      btn.addEventListener("click", function () {
        if (key === "مسح") input.value = input.value.slice(0, -1);
        else if (key === "√") input.value += "sqrt(";
        else input.value += key;
        input.focus();
      });
      pad.appendChild(btn);
    });
  }

  function graphSvg() {
    return '<svg class="graph" viewBox="0 0 320 230" role="img" aria-label="رسم الدالة f(x)=|x-2| ورأسها عند (2,0)">' +
      '<line x1="24" y1="170" x2="300" y2="170" stroke="currentColor" stroke-opacity="0.35"/>' +
      '<line x1="86" y1="18" x2="86" y2="210" stroke="currentColor" stroke-opacity="0.35"/>' +
      '<path class="graph-line" d="M46 70 L166 170 L286 70" fill="none" stroke="currentColor" stroke-width="3"/>' +
      '<circle class="graph-vertex" cx="166" cy="170" r="5" fill="currentColor"/>' +
      '<text x="176" y="192" font-size="14" fill="currentColor">(2,0)</text>' +
      '<text x="286" y="164" font-size="12">x</text>' +
      '<text x="94" y="28" font-size="12">y</text>' +
      "</svg>";
  }

  function choose(q, index, exam) {
    var session = state.session;
    if (session.answers[q.id] && session.answers[q.id].checked) return;
    var correctIndex = q.kind === "tf" ? (q.answer === 1 ? 0 : 1) : q.answer;
    var correct = index === correctIndex;
    session.answers[q.id] = { value: String(index), correct: correct, checked: true, at: Date.now() };
    if (!correct) {
      session.open = true;
      session.showAll = true;
      session.steps = explainOf(q).steps.length;
    }
    save();
    haptic(correct);
    playTone(correct);
    renderSession();
    burst(correct);
    if (correct) scheduleAdvance();
  }

  function submitWritten(q, value, exam) {
    var session = state.session;
    if (session.answers[q.id] && session.answers[q.id].checked) return;
    var ok = fillCorrect(q, value);
    session.answers[q.id] = { value: value, correct: ok, checked: true, at: Date.now() };
    if (!ok) {
      session.open = true;
      session.showAll = true;
      session.steps = explainOf(q).steps.length;
    }
    save();
    haptic(ok);
    playTone(ok);
    renderSession();
    if (ok) scheduleAdvance();
  }

  function goNext() {
    var session = state.session;
    if (!session) return;
    if (session.index < session.ids.length - 1) {
      session.index += 1;
      resetHelp(session);
      save();
      renderSession();
    } else finish();
  }

  function cancelAdvance() {
    if (advanceTimer) window.clearTimeout(advanceTimer);
    advanceTimer = 0;
  }

  function scheduleAdvance() {
    if (quiet) return;
    cancelAdvance();
    advanceTimer = window.setTimeout(function () {
      advanceTimer = 0;
      goNext();
    }, 1100);
  }

  function paintDots() {
    var box = document.getElementById("dots");
    if (!box) return;
    var session = state.session;
    session.ids.forEach(function (id, i) {
      var dot = document.createElement("i");
      var ans = session.answers[id];
      if (ans && ans.checked) dot.className = ans.correct ? "is-right" : "is-miss";
      if (i === session.index) dot.classList.add("is-now");
      box.appendChild(dot);
    });
  }

  function burst(correct) {
    if (quiet) return;
    var card = document.querySelector(correct ? ".choice.is-correct" : ".choice.is-wrong");
    if (!card) return;
    var ring = document.createElement("span");
    ring.className = correct ? "ripple" : "ripple bad";
    card.appendChild(ring);
    if (!correct) return;
    for (var i = 0; i < 8; i++) {
      var bit = document.createElement("span");
      bit.className = "spark";
      bit.style.setProperty("--dx", (Math.cos(i / 8 * Math.PI * 2) * 46).toFixed(1) + "px");
      bit.style.setProperty("--dy", (Math.sin(i / 8 * Math.PI * 2) * 46).toFixed(1) + "px");
      card.appendChild(bit);
    }
  }

  function haptic(correct) {
    if (!navigator.vibrate) return;
    try { navigator.vibrate(correct ? 16 : [24, 36, 24]); } catch (err) {}
  }

  function playTone(correct) {
    if (!state.sound) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.value = correct ? 660 : 180;
      gain.gain.value = 0.04;
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.12);
    } catch (err) {}
  }

  function confetti() {
    var layer = document.createElement("div");
    layer.className = "confetti";
    for (var i = 0; i < 28; i++) {
      var bit = document.createElement("i");
      bit.style.left = (8 + Math.random() * 84) + "%";
      bit.style.animationDelay = (Math.random() * 0.4) + "s";
      bit.style.background = i % 2 ? "#3ee0f0" : "#8b74ff";
      layer.appendChild(bit);
    }
    document.body.appendChild(layer);
    window.setTimeout(function () { layer.remove(); }, 1800);
  }

  function bindSwipe() {
    var card = document.getElementById("qcard");
    if (!card) return;
    var startX = 0;
    var startY = 0;
    card.addEventListener("touchstart", function (event) {
      var touch = event.changedTouches[0];
      startX = touch.clientX;
      startY = touch.clientY;
    }, { passive: true });
    card.addEventListener("touchend", function (event) {
      var touch = event.changedTouches[0];
      var dx = touch.clientX - startX;
      var dy = touch.clientY - startY;
      if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy)) return;
      cancelAdvance();
      var session = state.session;
      if (dx < 0) goNext();
      else if (session.index > 0) {
        session.index -= 1;
        resetHelp(session);
        save();
        renderSession();
      }
    }, { passive: true });
  }

  function jumpTo(raw) {
    var digits = "٠١٢٣٤٥٦٧٨٩";
    var id = Number(String(raw || "").replace(/[٠-٩]/g, function (d) { return String(digits.indexOf(d)); }));
    if (!id || id < 1 || id > 56) return;
    cancelAdvance();
    if (!state.session || state.session.finished || state.session.ids.indexOf(id) === -1) begin("practice");
    state.session.index = state.session.ids.indexOf(id);
    resetHelp(state.session);
    save();
    renderSession();
  }

  function resetHelp(session) {
    session.hint = false;
    session.steps = 0;
    session.open = false;
    session.showAll = false;
  }

  function inlineMath(src) {
    return math(src);
  }

  function stepCard(step, i) {
    var card = typeof step === "string" ? { title: "خطوة " + (i + 1), math: [], reason: step } : step;
    var lines = (card.math || []).map(function (tex) {
      try {
        return '<div class="step-math" dir="ltr">' + katex.renderToString(tex, { throwOnError: false, displayMode: true }) + "</div>";
      } catch (err) {
        return "";
      }
    }).join("");
    return '<article class="step-card"><header><span class="n">' + (i + 1) + '</span><strong>' + math(card.title) + "</strong></header>" +
      lines + (card.reason ? '<p class="reason">' + inlineMath(card.reason) + "</p>" : "") + "</article>";
  }

  function explainOf(q) {
    return (window.MATH_EXPLAIN && window.MATH_EXPLAIN[q.id]) || { idea: "", rule: "", steps: q.steps || [], why: q.why || [], trap: "" };
  }

  function paintHelp(q, answered, exam) {
    var help = document.getElementById("help");
    var session = state.session;
    var pack = explainOf(q);
    var html = "";
    if (session.hint) html += '<div class="reveal"><h3>تلميح</h3><p>' + math(hintFor(q)) + "</p></div>";
    if (session.open || session.steps || session.showAll) {
      var shown = session.showAll ? pack.steps.length : (session.steps || 0);
      html += '<div class="reveal explain">';
      html += '<section class="ex-block"><h3><span>1</span> الفكرة</h3><p>' + math(pack.idea) + "</p></section>";
      html += '<section class="ex-block rule"><h3><span>2</span> القانون</h3><div class="rule-box">' + math(pack.rule) + "</div></section>";
      if (q.id === 51 && (session.showAll || shown)) html += '<section class="ex-block"><h3><span>3</span> الجدول والرسم</h3>' + valueTable() + graphSvg() + '<p class="domain-range">المجال: جميع الأعداد الحقيقية<br>المدى: ' + math("$y\\ge 0$") + "</p></section>";
      if (shown) {
        html += '<section class="ex-block"><h3><span>' + (q.id === 51 ? "4" : "3") + '</span> الحل خطوة بخطوة</h3>' + pack.steps.slice(0, shown).map(function (step, i) {
          return stepCard(step, i);
        }).join("") + "</section>";
      }
      if (session.showAll || shown >= pack.steps.length) {
        if (q.kind !== "mcq" && q.kind !== "tf") {
          html += '<section class="ex-block final"><h3><span>✓</span> الإجابة النهائية</h3><div class="final-box">' + math(q.display || "") + "</div></section>";
        }
        if (pack.why && pack.why.length) {
          html += '<section class="ex-block"><h3><span>4</span> ' + (q.kind === "tf" ? "ليش صح أو خطأ" : "ليش باقي الخيارات غلط") + "</h3>" + pack.why.map(function (line) {
            return '<p class="why">' + math(line) + "</p>";
          }).join("") + "</section>";
        }
        if (pack.trap) html += '<section class="ex-block trap"><h3><span>5</span> انتبه</h3><p>' + math(pack.trap) + "</p></section>";
      }
      html += "</div>";
    }
    help.innerHTML = html;
  }

  function finish() {
    var session = state.session;
    var rows = session.ids.map(function (id) {
      var q = questions.find(function (item) { return item.id === id; });
      var ans = session.answers[id];
      var correct = false;
      if (ans) {
        if (q.kind === "mcq" || q.kind === "tf") correct = !!ans.correct;
        else correct = fillCorrect(q, ans.value);
      }
      return { id: id, topic: q.topic, correct: correct, value: ans ? ans.value : "" };
    });
    var score = rows.filter(function (r) { return r.correct; }).length;
    var byTopic = {};
    rows.forEach(function (row) {
      if (!byTopic[row.topic]) byTopic[row.topic] = { ok: 0, total: 0 };
      byTopic[row.topic].total += 1;
      if (row.correct) byTopic[row.topic].ok += 1;
    });
    state.last = {
      score: score,
      total: rows.length,
      rows: rows,
      byTopic: byTopic,
      mistakes: rows.filter(function (r) { return !r.correct; }).map(function (r) { return r.id; }),
      mode: session.mode,
      page: session.page || null
    };
    if (session.mode === "page" && session.pageFull) {
      state.pageBest = state.pageBest || {};
      var prev = state.pageBest[session.page];
      if (!prev || score > prev.score) state.pageBest[session.page] = { score: score, total: rows.length };
    }
    session.finished = true;
    save();
    showResults(state.last);
  }

  function showResults(result) {
    var weak = Object.keys(result.byTopic).sort(function (a, b) {
      return (result.byTopic[a].ok / result.byTopic[a].total) - (result.byTopic[b].ok / result.byTopic[b].total);
    })[0];
    var pct = result.total ? result.score / result.total : 0;
    var offset = (440 * (1 - pct)).toFixed(1);
    var perfect = result.mistakes.length === 0;
    var nextPage = result.mode === "page" && result.page && result.page < 6 ? result.page + 1 : 0;
    var actions = "";
    if (!perfect) actions += '<button class="primary" id="retry" type="button">أعد أخطائي</button>';
    else if (nextPage) actions += '<button class="primary" id="next-page" type="button">الصفحة التالية</button>';
    actions += '<button class="' + (perfect && !nextPage ? "primary" : "ghost") + '" id="home" type="button">' + (result.mode === "page" ? "الصفحات" : "الرئيسية") + "</button>";
    view.innerHTML =
      '<section class="results' + (pct >= 0.8 ? " is-high" : "") + '">' +
        '<div class="ring-wrap"><svg class="ring" viewBox="0 0 160 160" style="--offset:' + offset + '"><defs><linearGradient id="scoreGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8b74ff"/><stop offset="1" stop-color="#3ee0f0"/></linearGradient></defs><circle class="track" cx="80" cy="80" r="70"/><circle class="value" cx="80" cy="80" r="70"/></svg></div>' +
        '<p class="score" id="score-num">0 من ' + result.total + "</p>" +
        "<p>الدقة حسب الموضوع</p>" +
        '<div class="bars" id="bars"></div>' +
        "<p>" + (perfect ? "ممتاز، ولا غلطة." : "أضعف موضوع الآن: <strong>" + topicName(weak) + "</strong>. أعد أسئلته الغلط قبل ما تنتقل.") + "</p>" +
        '<div class="navrow">' + actions + "</div>" +
      "</section>";
    var bars = document.getElementById("bars");
    Object.keys(result.byTopic).forEach(function (id) {
      var item = result.byTopic[id];
      var pct = Math.round((item.ok / item.total) * 100);
      var row = document.createElement("div");
      row.className = "bar";
      row.innerHTML = "<span><b>" + topicName(id) + "</b><b>" + item.ok + " من " + item.total + "</b></span><i style='width:" + pct + "%'></i>";
      bars.appendChild(row);
    });
    var shown = 0;
    var scoreEl = document.getElementById("score-num");
    var tick = window.setInterval(function () {
      shown += 1;
      scoreEl.textContent = shown + " من " + result.total;
      if (shown >= result.score) window.clearInterval(tick);
    }, 28);
    if (pct >= 0.9) confetti();
    document.getElementById("home").addEventListener("click", function () {
      if (result.mode === "page") pagesScreen();
      else startScreen();
    });
    var retry = document.getElementById("retry");
    if (retry) retry.addEventListener("click", function () {
      if (result.mode === "page") beginPage(result.page, result.mistakes);
      else begin("practice", result.mistakes);
    });
    var nextBtn = document.getElementById("next-page");
    if (nextBtn) nextBtn.addEventListener("click", function () { beginPage(nextPage); });
  }

  function paintSound() {
    var btn = document.getElementById("sound-toggle");
    btn.setAttribute("aria-label", state.sound ? "إيقاف الصوت" : "تشغيل الصوت");
    btn.setAttribute("aria-pressed", state.sound ? "true" : "false");
    btn.innerHTML = state.sound
      ? '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 10v4h3l4 3V7L7 10H4z"/><path d="M16 9a4 4 0 0 1 0 6"/></svg>'
      : '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 10v4h3l4 3V7L7 10H4z"/><path d="M16 9l5 6M21 9l-5 6"/></svg>';
  }

  document.getElementById("sound-toggle").addEventListener("click", function () {
    state.sound = !state.sound;
    save();
    paintSound();
  });
  paintSound();

  document.getElementById("theme-toggle").addEventListener("click", function () {
    state.theme = state.theme === "dark" ? "light" : "dark";
    save();
    applyTheme();
  });

  var simTick = 0;

  function pageOf(id) {
    if (id <= 12) return 1;
    if (id <= 22) return 2;
    if (id <= 31) return 3;
    if (id <= 42) return 4;
    if (id <= 49) return 5;
    return 6;
  }

  function formatSimTime(sec) {
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  }

  function num(value) {
    return '<bdi dir="ltr">' + value + "</bdi>";
  }

  function shuffle(list) {
    var copy = list.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function pickByTopic(list, count) {
    var groups = {};
    shuffle(list).forEach(function (q) {
      if (!groups[q.topic]) groups[q.topic] = [];
      groups[q.topic].push(q);
    });
    var topicIds = shuffle(Object.keys(groups));
    var picked = [];
    while (picked.length < count) {
      var added = false;
      topicIds.forEach(function (topic) {
        if (picked.length < count && groups[topic].length) {
          picked.push(groups[topic].pop());
          added = true;
        }
      });
      if (!added) break;
    }
    return picked;
  }

  function objectivePool() {
    return questions.filter(function (q) { return q.kind === "mcq" || q.kind === "tf"; });
  }

  function simLength(requested) {
    return Math.min(requested, objectivePool().length);
  }

  function buildSim(requested) {
    var pool = objectivePool();
    var count = Math.min(requested, pool.length);
    var used = [];
    var picked = [];
    function take(list, n) {
      var room = Math.min(n, count - picked.length);
      if (room <= 0) return;
      pickByTopic(list.filter(function (q) { return used.indexOf(q.id) === -1; }), room).forEach(function (q) {
        used.push(q.id);
        picked.push(q);
      });
    }
    var pages = [];
    pool.forEach(function (q) {
      var page = pageOf(q.id);
      if (pages.indexOf(page) === -1) pages.push(page);
    });
    shuffle(pages).forEach(function (page) {
      take(pool.filter(function (q) { return pageOf(q.id) === page; }), 1);
    });
    shuffle(topics.slice()).forEach(function (topic) {
      if (picked.some(function (q) { return q.topic === topic.id; })) return;
      take(pool.filter(function (q) { return q.topic === topic.id; }), 1);
    });
    var tfTarget = Math.min(
      pool.filter(function (q) { return q.kind === "tf"; }).length,
      count <= 15 ? Math.min(5, count) : Math.round(count / 3)
    );
    var haveTf = picked.filter(function (q) { return q.kind === "tf"; }).length;
    var haveMcq = picked.filter(function (q) { return q.kind === "mcq"; }).length;
    if (haveTf < tfTarget) take(pool.filter(function (q) { return q.kind === "tf"; }), tfTarget - haveTf);
    if (haveMcq < count - tfTarget) take(pool.filter(function (q) { return q.kind === "mcq"; }), count - tfTarget - haveMcq);
    take(pool, count - picked.length);
    return shuffle(picked);
  }

  function simSetup() {
    document.body.classList.remove("sim-on");
    stopSimTick();
    var resume = state.session && state.session.mode === "sim" && !state.session.finished;
    view.innerHTML =
      '<section class="hero sim-setup">' +
        '<button class="ghost" id="sim-home" type="button">الرئيسية</button>' +
        '<p class="kicker">وضع الاختبار</p>' +
        "<h1>محاكاة الاختبار</h1>" +
        "<p>اختر مدة الاختبار. الأسئلة اختيار من متعدد وصح أو خطأ فقط، وتتوزع على الموضوعات، وترتيب الاختيارات يتغير في كل محاولة.</p>" +
        (resume ? '<button class="primary sim-resume" id="sim-resume" type="button">متابعة المحاكاة الجارية</button>' : "") +
        '<div class="sim-lengths">' +
          '<button class="sim-length" id="sim-short" type="button"><strong>قصير</strong><span>' + num(simLength(15)) + " سؤال · " + num(20) + " دقيقة</span></button>" +
          '<button class="sim-length" id="sim-full" type="button"><strong>كامل</strong><span>' + num(simLength(30)) + " سؤال · " + num(45) + " دقيقة</span></button>" +
        "</div>" +
        '<ul class="sim-rules">' +
          "<li>الأسئلة اختيار من متعدد وصح أو خطأ فقط.</li>" +
          "<li>لا يظهر التصحيح أثناء الاختبار.</li>" +
          "<li>يمكنك التعليم للمراجعة والتنقل بين الأسئلة بحرية.</li>" +
          "<li>يُسلَّم الاختبار تلقائيًا عند انتهاء الوقت.</li>" +
        "</ul>" +
      "</section>";
    document.getElementById("sim-home").addEventListener("click", startScreen);
    if (resume) document.getElementById("sim-resume").addEventListener("click", renderSim);
    document.getElementById("sim-short").addEventListener("click", function () { beginSim(simLength(15), 20); });
    document.getElementById("sim-full").addEventListener("click", function () { beginSim(simLength(30), 45); });
  }

  function beginSim(count, minutes) {
    var picked = buildSim(count);
    var orders = {};
    picked.forEach(function (q) {
      if (q.kind === "mcq") orders[q.id] = shuffle([0, 1, 2, 3]);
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

  function simRemain() {
    if (!state.session || !state.session.endsAt) return 0;
    return Math.max(0, Math.ceil((state.session.endsAt - Date.now()) / 1000));
  }

  function stopSimTick() {
    if (simTick) window.clearInterval(simTick);
    simTick = 0;
  }

  function paintSimTimer() {
    var el = document.getElementById("sim-timer");
    if (!state.session || state.session.mode !== "sim" || state.session.finished) return;
    var remain = simRemain();
    if (el) {
      el.innerHTML = num(formatSimTime(remain));
      el.classList.toggle("is-warn", remain <= 300 && remain > 60);
      el.classList.toggle("is-late", remain <= 60);
    }
    if (remain <= 0) finishSim(true);
  }

  function renderSim() {
    var session = state.session;
    if (!session || session.mode !== "sim") return startScreen();
    if (session.finished) return showSimResults(state.simLast);
    if (simRemain() <= 0) return finishSim(true);
    document.body.classList.add("sim-on");
    var q = current();
    var answered = session.answers[q.id];
    view.innerHTML =
      '<div class="sim-top">' +
        '<div class="sim-top-row">' +
          '<button class="ghost" id="sim-exit" type="button">خروج</button>' +
          '<div class="sim-timer" id="sim-timer" aria-live="polite"></div>' +
          '<span class="count">' + num(session.index + 1) + " من " + num(session.ids.length) + "</span>" +
        "</div>" +
        '<button class="ghost sim-flag' + (session.flags[q.id] ? " is-on" : "") + '" id="sim-flag" type="button">' + (session.flags[q.id] ? "إلغاء التعليم" : "علّم للمراجعة") + "</button>" +
      "</div>" +
      '<article class="qcard" id="qcard"></article>' +
      '<p class="sim-legend">الشبكة: المجاب بلون، والمعلّم بإطار وردي.</p>' +
      '<div class="navgrid" id="sim-grid"></div>' +
      '<div class="sim-actions">' +
        '<button class="primary" id="sim-submit" type="button">تسليم الاختبار</button>' +
      "</div>" +
      '<div class="sim-session-pad" aria-hidden="true"></div>' +
      '<div class="navrow">' +
        '<button class="ghost" id="prev" type="button">السابق</button>' +
        '<button class="primary" id="next" type="button">' + (session.index === session.ids.length - 1 ? "مراجعة التسليم" : "التالي") + "</button>" +
      "</div>";
    paintSimQuestion(q, answered);
    paintSimGrid();
    paintSimTimer();
    stopSimTick();
    simTick = window.setInterval(paintSimTimer, 1000);
    document.getElementById("sim-exit").addEventListener("click", function () {
      saveSimDraft();
      stopSimTick();
      startScreen();
    });
    document.getElementById("sim-flag").addEventListener("click", function () {
      saveSimDraft();
      session.flags[q.id] = !session.flags[q.id];
      save();
      renderSim();
    });
    document.getElementById("sim-submit").addEventListener("click", confirmSimSubmit);
    document.getElementById("prev").addEventListener("click", function () {
      saveSimDraft();
      if (session.index > 0) { session.index -= 1; save(); renderSim(); }
    });
    document.getElementById("next").addEventListener("click", function () {
      saveSimDraft();
      if (session.index < session.ids.length - 1) { session.index += 1; save(); renderSim(); }
      else confirmSimSubmit();
    });
  }

  function paintSimGrid() {
    var session = state.session;
    var grid = document.getElementById("sim-grid");
    session.ids.forEach(function (id, i) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.innerHTML = num(i + 1);
      btn.setAttribute("aria-label", "سؤال " + (i + 1));
      if (i === session.index) btn.classList.add("is-now");
      if (simAnswered(id)) btn.classList.add("is-done");
      if (session.flags[id]) btn.classList.add("is-flag");
      btn.addEventListener("click", function () {
        saveSimDraft();
        session.index = i;
        save();
        renderSim();
      });
      grid.appendChild(btn);
    });
  }

  function simAnswered(id) {
    var ans = state.session.answers[id];
    if (!ans) return false;
    var value = String(ans.value || "").trim();
    if (!value) return false;
    if (id === 50) {
      var parts = value.split(",");
      return parts.length === 4 && parts.every(function (part) { return part.trim(); });
    }
    return true;
  }

  function paintSimQuestion(q, answered) {
    var card = document.getElementById("qcard");
    card.innerHTML =
      '<div class="meta"><span class="pill" style="background:' + (TOPIC_COLOR[q.topic] || "#7c5cff") + '">' + topicName(q.topic) + '</span><span class="kind">' + kindLabel(q.kind) + "</span></div>" +
      '<p class="prompt">' + math(q.prompt) + "</p>" +
      '<div id="body"></div>';
    var body = document.getElementById("body");
    if (q.kind === "mcq" || q.kind === "tf") {
      var choices = document.createElement("div");
      choices.className = "choices";
      var order = q.kind === "mcq" ? state.session.orders[q.id] : [0, 1];
      var options = q.kind === "tf" ? ["صح", "خطأ"] : q.options;
      order.forEach(function (original, shown) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice" + (answered && answered.value === String(original) ? " is-picked" : "");
        btn.innerHTML = '<span class="mark">' + (q.kind === "tf" ? (original === 0 ? "✓" : "×") : LETTERS[shown]) + "</span><span>" + math(options[original]) + "</span>";
        btn.addEventListener("click", function () {
          state.session.answers[q.id] = { value: String(original), checked: false };
          save();
          renderSim();
        });
        choices.appendChild(btn);
      });
      body.appendChild(choices);
    } else {
      body.innerHTML = writtenMarkup(q);
      var saveBtn = document.getElementById("check-written");
      saveBtn.textContent = "حفظ الإجابة";
      if (q.id === 50 && answered && answered.value) {
        answered.value.split(",").forEach(function (part, i) {
          var cell = document.getElementById("m" + i);
          if (cell) cell.value = part;
        });
      } else if (answered && document.getElementById("written")) {
        document.getElementById("written").value = answered.value || "";
      }
      if (q.kind === "self") body.insertAdjacentHTML("afterbegin", graphSvg() + valueTable());
      var written = document.getElementById("written");
      if (written) {
        bindKeypad(written);
        written.addEventListener("input", saveSimDraft);
        var pad = document.getElementById("keypad");
        if (pad) pad.addEventListener("click", function () { window.setTimeout(saveSimDraft, 0); });
      }
      if (q.id === 50) {
        body.querySelectorAll(".matrix-grid input").forEach(function (cell) {
          cell.addEventListener("input", saveSimDraft);
        });
      }
      saveBtn.addEventListener("click", function () {
        saveSimDraft();
        renderSim();
      });
    }
  }

  function saveSimDraft() {
    var session = state.session;
    if (!session || session.mode !== "sim" || session.finished) return;
    var q = current();
    if (!q || q.kind === "mcq" || q.kind === "tf") return;
    if (q.id === 50 && document.getElementById("m0")) {
      session.answers[q.id] = { value: readWritten(q), checked: false };
    } else if (document.getElementById("written")) {
      session.answers[q.id] = { value: document.getElementById("written").value, checked: false };
    }
    save();
  }

  function confirmSimSubmit() {
    saveSimDraft();
    var session = state.session;
    var unanswered = session.ids.filter(function (id) { return !simAnswered(id); }).length;
    var flagged = session.ids.filter(function (id) { return session.flags[id]; }).length;
    var existing = document.querySelector(".sim-confirm");
    if (existing) existing.remove();
    var box = document.createElement("div");
    box.className = "sim-confirm";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    var warn = "";
    if (unanswered) warn += "<p>تنبيه: ما زال هناك أسئلة غير مجابة.</p>";
    if (flagged) warn += "<p>تنبيه: هناك أسئلة معلّمة للمراجعة.</p>";
    box.innerHTML =
      '<div class="sim-confirm-card">' +
        "<h2>تسليم الاختبار؟</h2>" +
        warn +
        "<p>الأسئلة غير المجابة: " + num(unanswered) + "</p>" +
        "<p>الأسئلة المعلّمة للمراجعة: " + num(flagged) + "</p>" +
        '<div class="navrow sim-confirm-actions"><button class="primary" id="sim-confirm-yes" type="button">تسليم</button><button class="ghost" id="sim-confirm-no" type="button">رجوع للمراجعة</button></div>' +
      "</div>";
    document.body.appendChild(box);
    document.getElementById("sim-confirm-no").addEventListener("click", function () { box.remove(); });
    document.getElementById("sim-confirm-yes").addEventListener("click", function () {
      box.remove();
      finishSim(false);
    });
  }

  function gradeSimAnswer(q, ans) {
    if (!ans || !String(ans.value || "").trim()) return false;
    if (q.id === 50 && !simAnswered(q.id)) return false;
    if (q.kind === "mcq") return Number(ans.value) === q.answer;
    if (q.kind === "tf") return Number(ans.value) === (q.answer === 1 ? 0 : 1);
    return fillCorrect(q, ans.value);
  }

  function finishSim(timedOut) {
    var session = state.session;
    if (!session || session.mode !== "sim" || session.finished) return;
    var modal = document.querySelector(".sim-confirm");
    if (modal) modal.remove();
    saveSimDraft();
    stopSimTick();
    var rows = session.ids.map(function (id) {
      var q = questions.find(function (item) { return item.id === id; });
      var ans = session.answers[id];
      return {
        id: id,
        topic: q.topic,
        correct: gradeSimAnswer(q, ans),
        value: ans ? ans.value : "",
        order: session.orders[id] || null
      };
    });
    var score = rows.filter(function (row) { return row.correct; }).length;
    var byTopic = {};
    rows.forEach(function (row) {
      if (!byTopic[row.topic]) byTopic[row.topic] = { ok: 0, total: 0 };
      byTopic[row.topic].total += 1;
      if (row.correct) byTopic[row.topic].ok += 1;
    });
    var used = Math.min(session.duration, Math.max(0, Math.round((Date.now() - session.started) / 1000)));
    state.simLast = {
      score: score,
      total: rows.length,
      percent: Math.round((score / rows.length) * 100),
      grade: gradeLabel(score / rows.length),
      used: used,
      timedOut: Boolean(timedOut),
      rows: rows,
      byTopic: byTopic,
      mistakes: rows.filter(function (row) { return !row.correct; }).map(function (row) { return row.id; })
    };
    session.finished = true;
    save();
    showSimResults(state.simLast);
  }

  function gradeLabel(ratio) {
    if (ratio >= 0.9) return "ممتاز";
    if (ratio >= 0.8) return "جيد جداً";
    if (ratio >= 0.7) return "جيد";
    if (ratio >= 0.6) return "مقبول";
    return "يحتاج مراجعة";
  }

  function answerLabel(q, value, order) {
    if (value === "" || value == null) return "بدون إجابة";
    if (q.kind === "tf") return Number(value) === 0 ? "صح" : "خطأ";
    if (q.kind === "mcq") {
      var shown = order ? order.indexOf(Number(value)) : Number(value);
      if (shown < 0) shown = Number(value);
      return LETTERS[shown] + " · " + q.options[Number(value)];
    }
    return value;
  }

  function showSimResults(result) {
    stopSimTick();
    document.body.classList.remove("sim-on");
    if (!result) return startScreen();
    view.innerHTML =
      '<section class="results sim-results">' +
        "<h1>نتيجة المحاكاة</h1>" +
        '<p class="score">' + num(result.score) + " من " + num(result.total) + "</p>" +
        '<div class="sim-scoreline"><bdi class="sim-percent" dir="ltr">' + result.percent + '%</bdi><span class="sim-grade-pill">' + result.grade + "</span></div>" +
        '<p class="sim-used">الوقت المستخدم: ' + num(formatSimTime(result.used)) + (result.timedOut ? " · انتهى الوقت" : "") + "</p>" +
        '<div class="bars" id="bars"></div>' +
        '<h2 class="sim-review-title">مراجعة الأسئلة</h2>' +
        '<div class="sim-review" id="sim-review"></div>' +
        '<div class="sim-results-actions">' +
          (result.mistakes.length ? '<button class="primary" id="sim-retry" type="button">أعد أخطائي</button>' : "") +
          '<button class="' + (result.mistakes.length ? "ghost" : "primary") + '" id="sim-again" type="button">محاكاة جديدة</button>' +
          '<button class="ghost" id="sim-results-home" type="button">الرئيسية</button>' +
        "</div>" +
      "</section>";
    var bars = document.getElementById("bars");
    Object.keys(result.byTopic).forEach(function (id) {
      var item = result.byTopic[id];
      var row = document.createElement("div");
      row.className = "bar";
      row.innerHTML = "<span><b>" + topicName(id) + "</b><b>" + num(item.ok) + " من " + num(item.total) + "</b></span><i style='width:" + Math.round(item.ok / item.total * 100) + "%'></i>";
      bars.appendChild(row);
    });
    var review = document.getElementById("sim-review");
    result.rows.forEach(function (row, i) {
      var q = questions.find(function (item) { return item.id === row.id; });
      var card = document.createElement("article");
      card.className = "review-card " + (row.correct ? "is-right" : "is-miss");
      var correctValue = q.kind === "tf" ? String(q.answer === 1 ? 0 : 1) : (q.kind === "mcq" ? String(q.answer) : "");
      var yours = q.kind === "mcq" || q.kind === "tf" ? math(answerLabel(q, row.value, row.order)) : math(row.value || "بدون إجابة");
      var correctText = q.kind === "mcq" || q.kind === "tf" ? math(answerLabel(q, correctValue, row.order)) : math(q.display || "");
      card.innerHTML =
        "<h2>سؤال " + num(i + 1) + "</h2>" +
        '<p class="prompt">' + math(q.prompt) + "</p>" +
        '<p class="your-answer">إجابتك: ' + yours + "</p>" +
        '<p class="right-answer">الصحيح: ' + correctText + "</p>" +
        '<button class="ghost" type="button">عرض الحل</button>' +
        '<div class="review-help" hidden></div>';
      card.querySelector("button").addEventListener("click", function () {
        var help = card.querySelector(".review-help");
        var open = help.hidden;
        help.hidden = !open;
        this.textContent = open ? "إخفاء الحل" : "عرض الحل";
        if (open) help.innerHTML = simSolutionHtml(q);
      });
      review.appendChild(card);
    });
    var retry = document.getElementById("sim-retry");
    if (retry) retry.addEventListener("click", function () { begin("practice", result.mistakes); });
    document.getElementById("sim-again").addEventListener("click", simSetup);
    document.getElementById("sim-results-home").addEventListener("click", startScreen);
  }

  function simSolutionHtml(q) {
    var pack = explainOf(q);
    var html = '<div class="reveal explain">';
    html += '<section class="ex-block"><h3><span>1</span> الفكرة</h3><p>' + math(pack.idea) + "</p></section>";
    html += '<section class="ex-block rule"><h3><span>2</span> القانون</h3><div class="rule-box">' + math(pack.rule) + "</div></section>";
    if (q.id === 51) html += '<section class="ex-block"><h3><span>3</span> الجدول والرسم</h3>' + valueTable() + graphSvg() + '<p class="domain-range">المجال: جميع الأعداد الحقيقية<br>المدى: ' + math("$y\\ge 0$") + "</p></section>";
    html += '<section class="ex-block"><h3><span>' + (q.id === 51 ? "4" : "3") + '</span> الحل خطوة بخطوة</h3>' + pack.steps.map(function (step, i) {
      return stepCard(step, i);
    }).join("") + "</section>";
    if (q.kind !== "mcq" && q.kind !== "tf") {
      html += '<section class="ex-block final"><h3><span>✓</span> الإجابة النهائية</h3><div class="final-box">' + math(q.display || "") + "</div></section>";
    }
    if (pack.why && pack.why.length) {
      html += '<section class="ex-block"><h3><span>4</span> ' + (q.kind === "tf" ? "ليش صح أو خطأ" : "ليش باقي الخيارات غلط") + "</h3>" + pack.why.map(function (line) {
        return '<p class="why">' + math(line) + "</p>";
      }).join("") + "</section>";
    }
    if (pack.trap) html += '<section class="ex-block trap"><h3><span>5</span> انتبه</h3><p>' + math(pack.trap) + "</p></section>";
    html += "</div>";
    return html;
  }

  applyTheme();
  window.addEventListener("pagehide", function () {
    if (state.session && state.session.mode === "sim" && !state.session.finished) saveSimDraft();
  });
  if (state.session && state.session.mode === "sim" && !state.session.finished) renderSim();
  else startScreen();

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js", { scope: "./" }).then(function () {
      return navigator.serviceWorker.ready;
    }).then(function () {
      document.getElementById("offline-badge").hidden = false;
    }).catch(function () {});
  }

  window.MathApp = {
    answerAll: function () {
      quiet = true;
      begin("practice");
      questions.forEach(function (q) {
        var session = state.session;
        session.index = session.ids.indexOf(q.id);
        if (q.kind === "mcq") choose(q, q.answer, false);
        else if (q.kind === "tf") choose(q, q.answer === 1 ? 0 : 1, false);
        else if (q.kind === "self") submitWritten(q, "المجال جميع الأعداد الحقيقية، المدى y>=0", false);
        else submitWritten(q, (q.accept && q.accept[0]) || "", false);
      });
      finish();
      quiet = false;
      return state.last;
    }
  };
})();
