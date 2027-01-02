(function () {
  var Q = window.PHYS || [];
  var SECTIONS = [
    { id: "g", name: "الجاذبية والحركة الكوكبية" },
    { id: "r", name: "الحركة الدورانية والعزم والاتزان" },
    { id: "m", name: "الاتزان والدفع والزخم" },
    { id: "w", name: "الشغل والطاقة" },
    { id: "p", name: "القدرة والآلات" },
    { id: "h", name: "الحرارة والديناميكا الحرارية" }
  ];
  var LETTERS = ["أ", "ب", "ج", "د"];
  var view = document.getElementById("view");
  var timer = null;
  var advance = null;

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fmt(s) {
    return esc(s).replace(/\[\[(.+?)\]\]/g, '<span class="ltr" dir="ltr">$1</span>');
  }
  function bySection(id) {
    return Q.filter(function (q) { return q.s === id; });
  }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function clearTimers() {
    if (timer) { clearInterval(timer); timer = null; }
    if (advance) { clearTimeout(advance); advance = null; }
  }
  function sectionName(id) {
    for (var i = 0; i < SECTIONS.length; i++) if (SECTIONS[i].id === id) return SECTIONS[i].name;
    return id;
  }

  function home() {
    clearTimers();
    var cards = SECTIONS.map(function (s) {
      var n = bySection(s.id).length;
      return '<button class="sec" data-sec="' + s.id + '"><strong>' + s.name + '</strong><span class="count">' + n + ' سؤال</span></button>';
    }).join("");
    view.innerHTML =
      '<h1>راجع واختبر قبل الاختبار</h1>' +
      '<p class="lead">ملخص القوانين، ثم أسئلة التجميعات والمراجعة النهائية حسب الدرس.</p>' +
      '<div class="grid">' +
        '<button class="card" id="go-review"><strong>ملخص القوانين</strong><span>القوانين والعلاقات وحيل التناسب</span></button>' +
        '<button class="card" id="go-exam"><strong>محاكاة الاختبار</strong><span>أسئلة عشوائية من كل الدروس، مع وقت ونتيجة ومراجعة الأخطاء</span></button>' +
      '</div>' +
      '<h2>اختبر الأقسام</h2>' +
      '<div class="grid">' + cards + '</div>';
    document.getElementById("go-review").onclick = review;
    document.getElementById("go-exam").onclick = examSetup;
    Array.prototype.forEach.call(view.querySelectorAll("[data-sec]"), function (b) {
      b.onclick = function () { startQuiz(bySection(b.getAttribute("data-sec")), sectionName(b.getAttribute("data-sec")), false); };
    });
  }

  function law(title, body) {
    return '<article class="law"><h3>' + title + '</h3>' + body + '</article>';
  }
  function f(text) {
    return '<span class="formula ltr" dir="ltr">' + esc(text) + '</span>';
  }

  function review() {
    clearTimers();
    view.innerHTML =
      '<div class="bar"><button class="back" id="back">رجوع</button><span class="meta">ملخص القوانين</span></div>' +
      '<h1>ملخص القوانين</h1>' +
      law("قانون كبلر الأول", "<p>مدار الكوكب قطع ناقص إهليلجي، والشمس في إحدى البؤرتين.</p>") +
      law("قانون كبلر الثاني", "<p>الخط الوهمي من الشمس إلى الكوكب يمسح مساحات متساوية في أزمنة متساوية. الكوكب أسرع عند أقرب نقطة من الشمس، وأبطأ عند أبعد نقطة.</p>") +
      law("قانون كبلر الثالث", "<p>مربع الزمن الدوري يتناسب مع مكعب متوسط البعد عن الشمس.</p>" + f("(T_A / T_B)² = (r_A / r_B)³") + "<p>الزمن الدوري الأكبر يعني مدارًا أبعد.</p>") +
      law("قانون الجذب الكوني", "<p>كل كتلتين تتجاذبان بقوة تتناسب طرديًا مع حاصل ضرب الكتلتين وعكسيًا مع مربع المسافة بين مركزيهما.</p>" + f("F = G m₁ m₂ / r²") + f("G = 6.67 × 10⁻¹¹ N·m²/kg²") + "<p>كافنديش قاس ثابت الجذب الكوني، ومنه عُرفت كتلة الأرض.</p>") +
      law("حيل التناسب", "<p>إذا تضاعفت إحدى الكتلتين تضاعفت القوة.</p><p>إذا تضاعفت المسافة صارت القوة ربع ما كانت.</p><p>إذا صارت المسافة نصف ما كانت صارت القوة أربعة أضعاف.</p><p>إذا تضاعفت السرعة صارت الطاقة الحركية أربعة أضعاف.</p>") +
      law("تسارع الجاذبية", f("g = G m_E / r_E²") + "<p>الكتلة ثابتة، والوزن يقل كلما ابتعدنا عن سطح الأرض. إذا نقص نصف قطر الأرض للنصف مع ثبات الكتلة، زادت g أربعة أضعاف.</p>") +
      law("الأقمار الصناعية", f("v = √(GM / r)") + f("T = 2π √(r³ / GM)") + "<p>سرعة القمر الصناعي وزمنه يعتمدان على كتلة الأرض ونصف قطر المدار، ولا يعتمدان على كتلة القمر نفسه.</p>") +
      law("أينشتاين", "<p>الضوء ينحني عند مروره بجانب كتل كبيرة جدًا. الجاذبية عند أينشتاين انحناء في نسيج الزمكان حول الكتل.</p>") +
      law("الحركة الدورانية", f("360° = 2π rad") + f("v = r ω") + "<p>السرعة الزاوية وحدتها rad/s، والتسارع الزاوي وحدته rad/s². عكس عقارب الساعة هو الاتجاه الموجب.</p>") +
      law("العزم والاتزان", f("τ = F r sinθ") + "<p>العزم أكبر عندما تكون القوة عمودية على ذراعها، أي عند 90°. الاتزان التام: محصلة القوى صفر ومحصلة العزوم صفر.</p>") +
      law("مركز الكتلة والزخم", f("p = m v") + f("F Δt = Δp") + "<p>الدفع يساوي التغير في الزخم، ووحدته N·s. الزخم محفوظ في النظام المغلق المعزول. الوسادة الهوائية تزيد زمن التصادم فتقل القوة.</p>") +
      law("الشغل والطاقة", f("W = F d cosθ") + f("KE = ½ m v²") + f("PE = m g h") + "<p>إذا كانت القوة عمودية على الإزاحة فالشغل صفر. نظرية الشغل-الطاقة: الشغل يساوي التغير في الطاقة الحركية. الطاقة الميكانيكية = الحركية + الوضع.</p>") +
      law("القدرة والآلات", f("P = W / t") + f("MA = F_r / F_e") + f("IMA = d_e / d_r") + "<p>الكفاءة = الفائدة الميكانيكية ÷ الفائدة المثالية، وهي أقل من 100% بسبب الاحتكاك.</p>") +
      law("الحرارة", f("T_K = T_C + 273") + f("Q = m c ΔT") + f("Q = m L") + f("ΔU = Q − W") + "<p>درجة الحرارة تعتمد على متوسط الطاقة الحركية للجزيئات. أثناء الانصهار تبقى درجة الحرارة ثابتة. الإنتروبي مقياس الفوضى.</p>");
    document.getElementById("back").onclick = home;
    window.scrollTo(0, 0);
  }

  function examSetup() {
    clearTimers();
    view.innerHTML =
      '<div class="bar"><button class="back" id="back">رجوع</button><span class="meta">محاكاة الاختبار</span></div>' +
      '<h1>محاكاة الاختبار</h1>' +
      '<p class="lead">أسئلة عشوائية مخلوطة من كل الأقسام. الوقت دقيقة لكل سؤال.</p>' +
      '<div class="grid">' +
        '<button class="sec" data-n="20"><strong>20 سؤال</strong><span>20 دقيقة</span></button>' +
        '<button class="sec" data-n="30"><strong>30 سؤال</strong><span>30 دقيقة</span></button>' +
        '<button class="sec" data-n="40"><strong>40 سؤال</strong><span>40 دقيقة</span></button>' +
      '</div>';
    document.getElementById("back").onclick = home;
    Array.prototype.forEach.call(view.querySelectorAll("[data-n]"), function (b) {
      b.onclick = function () {
        var n = Number(b.getAttribute("data-n"));
        startQuiz(shuffle(Q).slice(0, n), "محاكاة الاختبار", true, n * 60);
      };
    });
  }

  function startQuiz(list, title, exam, seconds) {
    clearTimers();
    var state = {
      list: list.slice(),
      i: 0,
      title: title,
      exam: !!exam,
      answers: [],
      left: seconds || 0,
      locked: false
    };
    if (exam) {
      timer = setInterval(function () {
        state.left -= 1;
        var el = document.getElementById("timer");
        if (el) el.textContent = clock(state.left);
        if (state.left <= 0) finish(state);
      }, 1000);
    }
    showQuestion(state);
  }

  function clock(s) {
    s = Math.max(0, s);
    var m = Math.floor(s / 60);
    var r = s % 60;
    return (m < 10 ? "0" : "") + m + ":" + (r < 10 ? "0" : "") + r;
  }

  function showQuestion(state) {
    state.locked = false;
    var q = state.list[state.i];
    var img = q.img ? '<img class="qimg" src="img/' + q.img + '.png" alt="" />' : "";
    var choices = q.c.map(function (c, idx) {
      return '<button class="choice" data-i="' + idx + '"><b>' + LETTERS[idx] + '</b><span>' + fmt(c) + '</span></button>';
    }).join("");
    view.innerHTML =
      '<div class="bar"><button class="back" id="back">خروج</button><span class="meta">' + esc(state.title) + '</span>' +
      (state.exam ? '<span class="timer" id="timer">' + clock(state.left) + '</span>' : '') +
      '</div>' +
      '<div class="progress"><i style="width:' + ((state.i) / state.list.length * 100) + '%"></i></div>' +
      '<p class="meta">سؤال ' + (state.i + 1) + ' من ' + state.list.length + '</p>' +
      '<div class="qbox"><p class="qtext">' + fmt(q.q) + '</p>' + img + '<div class="choices">' + choices + '</div><div id="why"></div></div>';
    document.getElementById("back").onclick = function () { clearTimers(); home(); };
    Array.prototype.forEach.call(view.querySelectorAll(".choice"), function (b) {
      b.onclick = function () { grade(state, Number(b.getAttribute("data-i"))); };
    });
    window.scrollTo(0, 0);
  }

  function grade(state, picked) {
    if (state.locked) return;
    state.locked = true;
    var q = state.list[state.i];
    var ok = picked === q.a;
    state.answers.push({ q: q, picked: picked, ok: ok });
    var buttons = view.querySelectorAll(".choice");
    Array.prototype.forEach.call(buttons, function (b, idx) {
      b.disabled = true;
      if (idx === q.a) b.classList.add("ok");
      if (idx === picked && !ok) b.classList.add("bad");
    });
    var why = document.getElementById("why");
    why.className = "why " + (ok ? "ok" : "bad");
    why.innerHTML = (ok ? "صح. " : "غلط. الإجابة: " + LETTERS[q.a] + ". ") + fmt(q.e);
    var wait = ok ? 1200 : 2800;
    advance = setTimeout(function () {
      state.i += 1;
      if (state.i >= state.list.length) finish(state);
      else showQuestion(state);
    }, wait);
  }

  function finish(state) {
    clearTimers();
    var answered = state.answers.length;
    var correct = state.answers.filter(function (a) { return a.ok; }).length;
    var misses = state.answers.filter(function (a) { return !a.ok; });
    var missHtml = misses.map(function (a) {
      return '<article class="miss"><p>' + fmt(a.q.q) + '</p>' +
        '<p class="badline">إجابتك: ' + LETTERS[a.picked] + ' — ' + fmt(a.q.c[a.picked]) + '</p>' +
        '<p class="okline">الصحيح: ' + LETTERS[a.q.a] + ' — ' + fmt(a.q.c[a.q.a]) + '</p>' +
        '<p>' + fmt(a.q.e) + '</p></article>';
    }).join("");
    if (state.exam && answered < state.list.length) {
      state.list.slice(answered).forEach(function (q) {
        missHtml += '<article class="miss"><p>' + fmt(q.q) + '</p><p class="badline">ما انحل</p><p class="okline">الصحيح: ' + LETTERS[q.a] + ' — ' + fmt(q.c[q.a]) + '</p><p>' + fmt(q.e) + '</p></article>';
      });
    }
    view.innerHTML =
      '<div class="bar"><button class="back" id="back">الرئيسية</button><span class="meta">' + esc(state.title) + '</span></div>' +
      '<h1>النتيجة</h1>' +
      '<p class="score ltr" dir="ltr">' + correct + ' / ' + state.list.length + '</p>' +
      '<p class="lead">' + (misses.length || (state.exam && answered < state.list.length) ? "راجع الأخطاء تحت." : "كل الإجابات صحيحة.") + '</p>' +
      missHtml +
      '<div class="row"><button class="primary" id="again">مرة ثانية</button></div>';
    document.getElementById("back").onclick = home;
    document.getElementById("again").onclick = function () {
      if (state.exam) examSetup();
      else startQuiz(state.list, state.title, false);
    };
    window.scrollTo(0, 0);
  }

  home();

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("./sw.js").catch(function () {});
    });
  }
  window.addEventListener("online", function () {
    var b = document.getElementById("offline-badge");
    if (b) b.hidden = true;
  });
  window.addEventListener("offline", function () {
    var b = document.getElementById("offline-badge");
    if (b) b.hidden = false;
  });
  if (!navigator.onLine) {
    var b = document.getElementById("offline-badge");
    if (b) b.hidden = false;
  }
})();
