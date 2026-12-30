window.ENG = (function () {
  function ex(rule, why, wrong, tip, ar) {
    return { rule: rule, why: why, wrong: wrong || [], tip: tip, ar: ar || "" };
  }
  var Q = [];
  function add(item) { Q.push(item); }

  var ice = "Once, many years ago, there was a fair. There were games, rides, and clowns at the fair. Of course, there was ice cream too. What's a fair without ice cream? It was sold in small dishes. Everyone ate ice cream with a spoon. One man who sold ice cream ran out of dishes. \"I can't sell my ice cream.\" The ice-cream man looked sad. \"I have no more dishes.\" The man next to him sold waffles. He was the ice-cream man's friend. The waffle man was sad because his friend was sad. So he thought and thought. Then he picked up a waffle. He rolled it in his hand. He made it into a cone shape. The waffle stayed in that shape. \"Here, put the ice cream in this.\" He gave the waffle to his friend. The ice-cream man put ice cream in it. And he sold it. \"Um, it's good.\" A little girl tasted the ice-cream cone. Then a man and his wife tasted one. Soon everyone wanted ice cream in a rolled-up waffle. That's how ice-cream cones were invented.";
  var sport = "Sport is very important in our lives. It is an activity that people of all ages can do. It helps us stay fit, healthy and active. Some people like football, while others prefer swimming, running or cycling. Sport is not only fun, but it also has a significant effect on our bodies and minds. First, sport improves our physical health. It builds the strength of our muscles and bones. It also makes our hearts stronger and helps the blood move well around the body. Regular exercise can reduce the risk of many diseases, such as diabetes and heart disease. It helps us keep a healthy weight and sleep better at night. Second, sport is good for our mental health. It helps us manage stress and feel happier. When we play in our free time, we forget our worries and feel relaxed. It can also help us focus better on our studies and work. Third, sport brings people together. When we join a team, we meet new people and make friends. We learn how to work together, respect others and follow the rules. We also learn to be patient and to accept winning and losing. In conclusion, sport leads to a better and healthier life. We should all practise it and keep enjoying it, even for thirty minutes a day. A small step today can make a big difference in the future.";

  // Unit 1 grammar
  add({ id: "u1g1", unit: "u1", page: 1, kind: "mcq", prompt: "(Is – Does – Have – Has) he turn off his cellphone?", options: ["Is", "Does", "Have", "Has"], answer: 1, speak: "Does he turn off his cellphone?",
    explain: ex("سؤال المضارع البسيط مع he/she/it يبدأ بـ Does، والفعل يرجع لأصله.", "Does he turn off his cellphone? صحيحة لأن turn فعل مضارع والفاعل he.", ["Is تحتاج فعل ing أو صفة، وما عندنا.", "Have و Has للسؤال عن المضارع التام، والجملة ما فيها تصريف ثالث."], "بعد Does الفعل يكون مجرد: turn وليس turns.") });
  add({ id: "u1g2", unit: "u1", page: 1, kind: "mcq", prompt: "We (don't – doesn't – didn't – haven't) play football yesterday.", options: ["don't", "doesn't", "didn't", "haven't"], answer: 2, speak: "We didn't play football yesterday.",
    explain: ex("yesterday تدل على الماضي، والنفي في الماضي يكون didn't + الفعل المجرد.", "didn't play صحيحة لأن yesterday ماضٍ.", ["don't و doesn't للمضارع.", "haven't للمضارع التام، وما يناسب yesterday."], "بعد didn't الفعل يرجع لأصله: play وليس played.") });
  add({ id: "u1g3", unit: "u1", page: 1, kind: "mcq", prompt: "She hasn't (clean – cleans – cleaned – cleaning) her room yet.", options: ["clean", "cleans", "cleaned", "cleaning"], answer: 2, speak: "She hasn't cleaned her room yet.",
    explain: ex("المضارع التام: has/have + التصريف الثالث.", "hasn't cleaned صحيحة، و yet علامة المضارع التام.", ["clean و cleans و cleaning ليست التصريف الثالث."], "بعد has/have نستخدم V3: cleaned.") });
  add({ id: "u1g4", unit: "u1", page: 1, kind: "mcq", prompt: "He was (study – studies – studied – studying) his lessons.", options: ["study", "studies", "studied", "studying"], answer: 3, speak: "He was studying his lessons.",
    explain: ex("الماضي المستمر: was/were + verb-ing.", "was studying صحيحة لأن He was موجودة.", ["study و studies و studied ما تجي بعد was في هالتركيب."], "was/were بعدها الفعل مع ing.") });
  add({ id: "u1g5", unit: "u1", page: 1, kind: "mcq", prompt: "Ali is (strong – stronger – strongest – the strong) than Jamal.", options: ["strong", "stronger", "strongest", "the strong"], answer: 1, speak: "Ali is stronger than Jamal.",
    explain: ex("المقارنة بين اثنين: adjective + er + than.", "stronger than صحيحة.", ["strong ما فيها مقارنة.", "strongest للتفضيل بين أكثر من اثنين.", "the strong مو صيغة مقارنة."], "وجود than يعني مقارنة: stronger.") });
  add({ id: "u1g6", unit: "u1", page: 1, kind: "mcq", prompt: "The TV needs to be (fix – fixes – fixed – fixing).", options: ["fix", "fixes", "fixed", "fixing"], answer: 2, speak: "The TV needs to be fixed.",
    explain: ex("المبني للمجهول بعد to be يكون التصريف الثالث.", "needs to be fixed صحيحة لأن التلفزيون يستقبل الفعل.", ["fix و fixes و fixing ما تجي بعد to be في المجهول."], "be + V3: fixed.") });
  add({ id: "u1g7", unit: "u1", page: 1, kind: "mcq", prompt: "Abdullah is ______ (tall) student in his class.", options: ["taller", "the tallest", "tallest", "more tall"], answer: 1, speak: "Abdullah is the tallest student in his class.",
    explain: ex("التفضيل: the + adjective + est.", "the tallest صحيحة لأن in his class تعني الأعلى بين الكل.", ["taller مقارنة بين اثنين.", "tallest بدون the ناقصة.", "more tall مو الصيغة المعتادة لـ tall."], "in his class علامة تفضيل: the tallest.") });
  add({ id: "u1g8", unit: "u1", page: 1, kind: "mcq", prompt: "Gold is ______ (expensive) than silver.", options: ["expensive", "more expensive", "most expensive", "the expensive"], answer: 1, speak: "Gold is more expensive than silver.",
    explain: ex("الصفات الطويلة تقارن بـ more + adjective + than.", "more expensive than صحيحة.", ["expensive وحدها ما تكفي مع than.", "most expensive للتفضيل.", "the expensive مو مقارنة."], "expensive طويلة، فالمقارنة more expensive.") });

  add({ id: "u1v1", unit: "u1", page: 1, kind: "forms", prompt: "break", answer: { past: "broke", pp: "broken" }, speak: "break, broke, broken",
    explain: ex("الأفعال الشاذة نحفظ تصريفاتها.", "break → broke → broken.", [], "التصريف الثالث broken مو breaked.", "يكسر") });
  add({ id: "u1v2", unit: "u1", page: 1, kind: "forms", prompt: "crack", answer: { past: "cracked", pp: "cracked" }, speak: "crack, cracked, cracked",
    explain: ex("الفعل المنتظم يضيف ed للماضي والتصريف الثالث.", "crack → cracked → cracked.", [], "cracked تنتهي بـ ed.", "يتشقق") });
  add({ id: "u1v3", unit: "u1", page: 1, kind: "forms", prompt: "get", answer: { past: "got", pp: "gotten" }, acceptPp: ["gotten", "got"], speak: "get, got, gotten",
    explain: ex("get شاذ: الماضي got، والتصريف الثالث في الورقة gotten.", "الورقة تظلل gotten، ونقبل got بعد كتصريف ثالث.", [], "الماضي لازم يكون got.", "يحصل على / يصبح") });

  add({ id: "u1r1", unit: "u1", page: 1, kind: "order", prompt: "I / repaired / my car / have / will", words: ["I", "repaired", "my car", "have", "will"], answer: "I will have my car repaired", speak: "I will have my car repaired",
    explain: ex("have something done تعني أن شخصاً آخر يقوم بالفعل.", "I will have my car repaired تعني أن غيرك سيصلح السيارة.", [], "الترتيب: فاعل + will have + الشيء + V3.") });

  var bank1 = ["unique", "asthma", "adventure", "posted", "obsessed", "loner"];
  add({ id: "u1f1", unit: "u1", page: 1, kind: "fill", prompt: "I love to do new things. My friends call me \"______ boy.\"", bank: bank1, answer: "adventure", speak: "My friends call me adventure boy.",
    explain: ex("نختار من البنك الكلمة التي تناسب المعنى.", "adventure boy لأن يحب الأشياء الجديدة.", ["loner عكس المعنى.", "unique و obsessed و posted و asthma ما تناسب الجملة."], "adventure معناها مغامرة.", "مغامرة") });
  add({ id: "u1f2", unit: "u1", page: 1, kind: "fill", prompt: "Ali likes to spend time by himself. He is a ______.", bank: bank1, answer: "loner", speak: "He is a loner.",
    explain: ex("by himself تعني وحده.", "loner هو الشخص الذي يحب البقاء وحده.", ["adventure عكس قضاء الوقت وحده."], "loner = شخص يحب الوحدة.", "شخص يحب الوحدة") });
  add({ id: "u1f3", unit: "u1", page: 1, kind: "fill", prompt: "Jamal is ______ with technology. He keeps thinking about it.", bank: bank1, answer: "obsessed", speak: "Jamal is obsessed with technology.",
    explain: ex("obsessed with تعني مشغول بالشيء لدرجة كبيرة.", "obsessed تناسب keeps thinking about it.", ["unique و posted ما يعطيان هذا المعنى."], "obsessed with = مهووس بـ.", "مهووس") });
  add({ id: "u1f4", unit: "u1", page: 1, kind: "fill", prompt: "Turki suffers from ______ attacks.", bank: bank1, answer: "asthma", speak: "Turki suffers from asthma attacks.",
    explain: ex("asthma attacks مصطلح ثابت.", "asthma هي الكلمة الطبية المناسبة.", ["باقي كلمات البنك ليست مرضاً."], "asthma = ربو.", "ربو") });
  add({ id: "u1f5", unit: "u1", page: 1, kind: "fill", prompt: "You ______ your photo on Instagram yesterday.", bank: bank1, answer: "posted", speak: "You posted your photo on Instagram yesterday.",
    explain: ex("yesterday تحتاج فعلاً ماضياً.", "posted ماضي post.", ["باقي الكلمات ليست أفعالاً ماضية مناسبة."], "posted = نشر.", "نشر") });
  add({ id: "u1f6", unit: "u1", page: 1, kind: "fill", prompt: "To be special, you have to be ______ and different.", bank: bank1, answer: "unique", speak: "You have to be unique and different.",
    explain: ex("unique قريبة من different.", "unique and different متناسقتان.", ["loner و adventure ما تكملان المعنى."], "unique = فريد.", "فريد") });

  add({ id: "u1m1", unit: "u1", page: 1, kind: "match", prompt: "Match the phrases with the meanings", pairs: [["hold on", "wait a moment"], ["hang out", "spend time together"], ["get it", "understand"]], speak: "hold on, hang out, get it",
    explain: ex("نربط العبارة بمعناها.", "hold on = wait a moment، hang out = spend time together، get it = understand.", [], "احفظ العبارات الثلاث كما في الورقة.", "انتظر / يقضي وقتاً معاً / يفهم") });

  // Unit 2
  add({ id: "u2g1", unit: "u2", page: 2, kind: "mcq", prompt: "The robber (arrest – arrested – was arrested – is arrested) by the police last night.", options: ["arrest", "arrested", "was arrested", "is arrested"], answer: 2, speak: "The robber was arrested by the police last night.",
    explain: ex("المبني للمجهول في الماضي: was/were + V3.", "was arrested صحيحة لأن last night ماضٍ واللص استقبل الفعل.", ["arrest و arrested معلوم.", "is arrested مضارع، و last night ماضٍ."], "by the police علامة مجهول.") });
  add({ id: "u2g2", unit: "u2", page: 2, kind: "mcq", prompt: "The criminal (will be brought – will brought – will be bring – will bring) to justice soon.", options: ["will be brought", "will brought", "will be bring", "will bring"], answer: 0, speak: "The criminal will be brought to justice soon.",
    explain: ex("المجهول في المستقبل: will be + V3.", "will be brought صحيحة، و brought تصريف ثالث.", ["will brought ناقصة be.", "will be bring الفعل مو V3.", "will bring معلوم."], "bring → brought → brought.") });
  add({ id: "u2g3", unit: "u2", page: 2, kind: "mcq", prompt: "The suspect (have – were – was – will) pursued by a helicopter.", options: ["have", "were", "was", "will"], answer: 2, speak: "The suspect was pursued by a helicopter.",
    explain: ex("مفرد ماضٍ مجهول: was + V3.", "was pursued صحيحة لأن The suspect مفرد.", ["were للجمع.", "have و will ما تكملان pursued وحدهما."], "مفرد ماضٍ: was.") });
  add({ id: "u2g4", unit: "u2", page: 2, kind: "mcq", prompt: "The child (has be – has being – have been – has been) kidnapped.", options: ["has be", "has being", "have been", "has been"], answer: 3, speak: "The child has been kidnapped.",
    explain: ex("المضارع التام المجهول: has/have been + V3.", "has been kidnapped صحيحة لأن child مفرد.", ["have been للجمع.", "has be و has being خطأ في been."], "مفرد: has been.") });
  add({ id: "u2g5", unit: "u2", page: 2, kind: "mcq", prompt: "The thief had escaped before the police (had arrived – has arrived – arrived – arrive).", options: ["had arrived", "has arrived", "arrived", "arrive"], answer: 2, speak: "The thief had escaped before the police arrived.",
    explain: ex("الماضي التام للحدث الأسبق، والماضي البسيط للحدث التالي.", "had escaped أولاً، ثم arrived.", ["had arrived تجعل الوصول أسبق، وهذا عكس المعنى.", "has arrived و arrive مو ماضي مناسب."], "before بعدها غالباً ماضٍ بسيط إذا الجملة الأولى ماضٍ تام.") });
  add({ id: "u2g6", unit: "u2", page: 2, kind: "mcq", prompt: "Adnan (use to watch – used to watch – used to watched – use watched) TV every night.", options: ["use to watch", "used to watch", "used to watched", "use watched"], answer: 1, speak: "Adnan used to watch TV every night.",
    explain: ex("used to + الفعل المجرد للعادة في الماضي.", "used to watch صحيحة.", ["use to بدون d.", "used to watched الفعل بعد to يكون مجرد.", "use watched تركيب خاطئ."], "used to + مصدر مجرد.") });
  add({ id: "u2g7", unit: "u2", page: 2, kind: "mcq", prompt: "We (were play – were playing – was playing – are playing) when the robbery took place.", options: ["were play", "were playing", "was playing", "are playing"], answer: 1, speak: "We were playing when the robbery took place.",
    explain: ex("الماضي المستمر: were + ing، والماضي البسيط يقطعه.", "were playing صحيحة لأن We جمع.", ["was playing للمفرد.", "were play ناقصة ing.", "are playing مضارع."], "when + ماضٍ بسيط يقطع حدثاً مستمراً.") });
  add({ id: "u2g8", unit: "u2", page: 2, kind: "mcq", prompt: "He was watching the football match while I (eat – were eating – ate – was eating).", options: ["eat", "were eating", "ate", "was eating"], answer: 3, speak: "He was watching the football match while I was eating.",
    explain: ex("while تربط حدثين مستمرين في الماضي.", "I was eating صحيحة.", ["were eating لا تناسب I.", "ate و eat ما يوافقان was watching."], "I/he/she/it: was + ing.") });

  add({ id: "u2p1", unit: "u2", page: 2, kind: "pa", prompt: "Ali broke the window.", answer: "A", speak: "Ali broke the window.",
    explain: ex("المعلوم: الفاعل قام بالفعل.", "Ali broke: علي هو الذي كسر.", ["لو كانت النافذة هي الفاعل لصارت مجهول."], "ابحث عن الفاعل الذي نفّذ الفعل.") });
  add({ id: "u2p2", unit: "u2", page: 2, kind: "pa", prompt: "The driver has been murdered.", answer: "P", speak: "The driver has been murdered.",
    explain: ex("المجهول: has/have been + V3.", "has been murdered مجهول.", ["ما فيه فاعل نفّذ القتل في الجملة."], "been + V3 علامة مجهول تام.") });
  add({ id: "u2p3", unit: "u2", page: 2, kind: "pa", prompt: "The suspect was found guilty.", answer: "P", speak: "The suspect was found guilty.",
    explain: ex("was + V3 مجهول ماضٍ.", "was found مجهول.", ["المشتبه به لم يجد نفسه."], "was/were + V3 = مجهول.") });
  add({ id: "u2p4", unit: "u2", page: 2, kind: "pa", prompt: "They stole the car.", answer: "A", speak: "They stole the car.",
    explain: ex("المعلوم: الفاعل + فعل ماضٍ.", "They stole معلوم.", ["السيارة مفعول به وليست فاعل."], "إذا الفاعل واضح ونفّذ الفعل فالجملة معلوم.") });

  add({ id: "u2v1", unit: "u2", page: 2, kind: "fill", blanks: 2, prompt: "I ______ (buy) a new phone before my brother ______ (buy) one.", answer: ["had bought", "bought"], speak: "I had bought a new phone before my brother bought one.",
    explain: ex("الحدث الأسبق ماضٍ تام، والثاني ماضٍ بسيط.", "had bought قبل bought.", ["العكس يقلب الترتيب الزمني."], "before: الماضي التام أولاً في المعنى.") });
  add({ id: "u2v2", unit: "u2", page: 2, kind: "fill", blanks: 2, prompt: "While I ______ (drive) my brother ______ (call) his friend.", answer: ["was driving", "called"], speak: "While I was driving my brother called his friend.",
    explain: ex("while + ماضٍ مستمر، والحدث القاطع ماضٍ بسيط.", "was driving مستمرة، و called قاطعت.", ["العكس لا يوافق while هنا."], "القيادة مستمرة والاتصال حدث قصير.") });

  var bank2 = ["misdemeanor", "burglar", "valuables", "hijacked", "suspect", "arrested", "charged", "sentenced", "prison"];
  var u2fills = [
    ["It was not a (1) ______. A burglar broke into a store and stole valuables.", "misdemeanor", "جنحة"],
    ["It was not a misdemeanor. A (2) ______ broke into a store and stole valuables.", "burglar", "لص"],
    ["A burglar broke into a store and stole (3) ______.", "valuables", "مقتنيات ثمينة"],
    ["Then the (4) ______ a car.", "hijacked", "استولى على / اختطف"],
    ["After the owner had called the police, the (5) ______ was arrested and charged with 5 counts of theft.", "suspect", "مشتبه به"],
    ["After the owner had called the police, the suspect was (6) ______ and charged with 5 counts of theft.", "arrested", "أُلقي القبض عليه"],
    ["After the owner had called the police, the suspect was arrested and (7) ______ with 5 counts of theft.", "charged", "اتُّهم"],
    ["He was (8) ______ to 10 years in prison.", "sentenced", "حُكم عليه"],
    ["He was sentenced to 10 years in (9) ______.", "prison", "سجن"]
  ];
  u2fills.forEach(function (row, i) {
    add({ id: "u2f" + (i + 1), unit: "u2", page: 2, kind: "fill", prompt: row[0], bank: bank2, answer: row[1], speak: row[1],
      explain: ex("املأ الفراغ من بنك الكلمات حسب سياق القصة.", "الإجابة المظللة في الورقة: " + row[1] + ".", ["باقي كلمات البنك لا تناسب هذا الفراغ."], "اقرأ الجملة كاملة قبل الاختيار.", row[2]) });
  });

  add({ id: "u2m1", unit: "u2", page: 2, kind: "match", prompt: "Match", pairs: [["decline", "refuse"], ["unauthorised", "without permission"], ["inmate", "a prisoner"], ["He's positive", "He's certain"], ["He's kidding", "He's joking."], ["He's a likely victim", "He's an easy mark."]], speak: "decline, unauthorised, inmate",
    explain: ex("طابق الكلمة بمعناها.", "decline=refuse، unauthorised=without permission، inmate=a prisoner، positive=certain، kidding=joking، likely victim=easy mark.", [], "easy mark تعني شخص يسهل خداعه.", "يرفض / بدون إذن / سجين") });

  // Unit 3
  add({ id: "u3g1", unit: "u3", page: 3, kind: "mcq", prompt: "My coffee (is hot enough – is enough hot – hot is enough – enough is hot).", options: ["is hot enough", "is enough hot", "hot is enough", "enough is hot"], answer: 0, speak: "My coffee is hot enough.",
    explain: ex("enough تأتي بعد الصفة: adjective + enough.", "is hot enough صحيحة.", ["enough hot ترتيب خاطئ.", "hot is enough و enough is hot لا تحافظان على معنى الجملة."], "الصفة قبل enough.") });
  add({ id: "u3g2", unit: "u3", page: 3, kind: "mcq", prompt: "The pizza (was tasty too – was too tasty – too was tasty – too tasty was) for me.", options: ["was tasty too", "was too tasty", "too was tasty", "too tasty was"], answer: 1, speak: "The pizza was too tasty for me.",
    explain: ex("too + adjective تعني أكثر من اللازم.", "was too tasty صحيحة.", ["tasty too معناها أيضاً، وترتيبها مختلف.", "too was tasty و too tasty was ترتيب مكسور."], "too قبل الصفة.") });
  add({ id: "u3g3", unit: "u3", page: 3, kind: "mcq", prompt: "She (has – am – is – are) going to stay at the hotel for 3 days.", options: ["has", "am", "is", "are"], answer: 2, speak: "She is going to stay at the hotel for 3 days.",
    explain: ex("be going to: am/is/are + going to.", "She تأخذ is.", ["am مع I.", "are مع you/we/they.", "has ليست من تركيب be going to."], "She is going to.") });
  add({ id: "u3g4", unit: "u3", page: 3, kind: "mcq", prompt: "We (going to take – are going to take – are going taking – is going to take) a bus.", options: ["going to take", "are going to take", "are going taking", "is going to take"], answer: 1, speak: "We are going to take a bus.",
    explain: ex("We are going to + الفعل المجرد.", "are going to take صحيحة.", ["going to take ناقصة are.", "taking بعد to خطأ.", "is لا تناسب We."], "بعد to فعل مجرد.") });
  add({ id: "u3g5", unit: "u3", page: 3, kind: "mcq", prompt: "______ are you doing tonight?", options: ["What", "Where", "Who", "Why"], answer: 0, speak: "What are you doing tonight?",
    explain: ex("What تسأل عن الشيء أو الفعل.", "What are you doing سؤال عن النشاط.", ["Where للمكان.", "Who للشخص.", "Why للسبب."], "doing تحتاج What.") });
  add({ id: "u3g6", unit: "u3", page: 3, kind: "mcq", prompt: "______ are you teaching tonight? I'm teaching English.", options: ["What", "Where", "Who", "Why"], answer: 0, speak: "What are you teaching tonight?",
    explain: ex("الجواب English مادة، فالسؤال What.", "What are you teaching صحيحة.", ["Where و Who و Why لا يطابقها الجواب English."], "انظر إلى الجواب قبل اختيار أداة السؤال.") });
  add({ id: "u3g7", unit: "u3", page: 3, kind: "mcq", prompt: "Saudi Arabia (is a country peaceful – is a peaceful country – a peaceful is country – a country is peaceful).", options: ["is a country peaceful", "is a peaceful country", "a peaceful is country", "a country is peaceful"], answer: 1, speak: "Saudi Arabia is a peaceful country.",
    explain: ex("الصفة قبل الاسم: a + adjective + noun.", "is a peaceful country صحيحة.", ["country peaceful ترتيب عربي وليس إنجليزي.", "الخياران الآخران ناقصان أو مقلوبان."], "الصفة قبل الاسم.") });
  add({ id: "u3g8", unit: "u3", page: 3, kind: "mcq", prompt: "Ali (will arriving – is arriving – is going arrive – is go to arrive) tomorrow.", options: ["will arriving", "is arriving", "is going arrive", "is go to arrive"], answer: 1, speak: "Ali is arriving tomorrow.",
    explain: ex("المضارع المستمر يستخدم لترتيب مستقبلي محدد.", "is arriving tomorrow صحيحة.", ["will arriving خطأ بعد will.", "is going arrive ناقصة to.", "is go to arrive تركيب خاطئ."], "tomorrow مع ترتيب: is arriving.") });

  add({ id: "u3e1", unit: "u3", page: 3, kind: "fill", prompt: "Saad and Mohammed ______ (travel) to Jeddah at 9:30. (use future tense)", answer: "will travel", speak: "Saad and Mohammed will travel to Jeddah at 9:30.",
    explain: ex("المستقبل البسيط: will + الفعل المجرد.", "will travel هي إجابة ممدوح لهذا التمرين.", ["travelling و traveled لا تطابق المطلوب."], "بعد will فعل مجرد.") });
  add({ id: "u3e2", unit: "u3", page: 3, kind: "fill", prompt: "We ______ (visit) my grandparents tomorrow. (use present continuous)", answer: "are visiting", speak: "We are visiting my grandparents tomorrow.",
    explain: ex("المضارع المستمر للترتيب: am/is/are + ing.", "are visiting لأن We.", ["is visiting لا تناسب We."], "tomorrow هنا ترتيب مؤكد.") });
  add({ id: "u3e3", unit: "u3", page: 3, kind: "fill", prompt: "Maybe they ______ (have) lunch with them. (use simple future)", answer: "will have", speak: "Maybe they will have lunch with them.",
    explain: ex("Maybe تناسب will.", "will have هي الإجابة المعطاة.", ["are having ترتيب، والمطلوب simple future."], "simple future = will + verb.") });

  [["backpack", "C"], ["cell phone", "C"], ["toiletries", "S"], ["jacket", "S"], ["guide book", "C"], ["bottle", "S"]].forEach(function (row, i) {
    add({ id: "u3c" + (i + 1), unit: "u3", page: 4, kind: "cs", prompt: row[0], answer: row[1], speak: row[0],
      explain: ex("C للاسم المركب و S للاسم البسيط حسب تظليل الورقة.", row[0] + " مظللة " + row[1] + " في الورقة.", ["الخيار الآخر يخالف تظليل الورقة."], "التزم بتظليل الورقة حتى لو بدا التصنيف قابلاً للنقاش.", row[0]) });
  });

  var bank3 = ["cozy", "widespread", "dive", "Ecotourism"];
  [["Luckily, the hotel provides ______ sleeping bags for guests.", "cozy", "مريح"], ["Capsule hotels have gained ______ popularity in Japan.", "widespread", "واسع الانتشار"], ["We need to ______ to get to that undersea house.", "dive", "يغوص"], ["______ involves travel to a nature destination.", "Ecotourism", "سياحة بيئية"]].forEach(function (row, i) {
    add({ id: "u3f" + (i + 1), unit: "u3", page: 4, kind: "fill", prompt: row[0], bank: bank3, answer: row[1], speak: row[1],
      explain: ex("اختر من البنك حسب المعنى.", "الإجابة المظللة: " + row[1] + ".", ["الكلمات الأخرى لا تكمل الجملة."], "اربط الكلمة بمعنى الجملة.", row[2]) });
  });
  add({ id: "u3o1", unit: "u3", page: 4, kind: "odd", prompt: "Underline the odd word", options: ["remote", "lush", "pristine", "destination"], answer: 3, speak: "remote, lush, pristine, destination",
    explain: ex("الكلمة الشاذة لا تنتمي لنفس المجموعة.", "destination اسم مكان، والثلاث الأخرى صفات.", ["remote و lush و pristine تصف المكان."], "ابحث عن الكلمة التي نوعها مختلف.", "وجهة") });
  add({ id: "u3o2", unit: "u3", page: 4, kind: "odd", prompt: "Underline the odd word", options: ["preservation", "protection", "conservation", "deforestation"], answer: 3, speak: "preservation, protection, conservation, deforestation",
    explain: ex("ثلاث كلمات تعني الحماية، وواحدة تعني القطع.", "deforestation إزالة الغابات، فهي الشاذة.", ["preservation و protection و conservation كلها حماية."], "deforestation عكس الحماية.", "إزالة الغابات") });
  add({ id: "u3m1", unit: "u3", page: 4, kind: "match", prompt: "Words and phrases", pairs: [["preserve", "to keep safe"], ["reduction", "lessening, diminishing"], ["capsule", "a small container"], ["a drag", "a disappointment"], ["red-eye", "overnight"], ["awesome", "terrific"]], speak: "preserve, reduction, capsule, red-eye, awesome",
    explain: ex("احفظ معاني الورقة.", "preserve=to keep safe، reduction=lessening، capsule=a small container، a drag=a disappointment، red-eye=overnight، awesome=terrific.", [], "red-eye هنا رحلة ليلية.", "يحفظ / تقليل / كبسولة / مخيب / ليلي / رائع") });

  // Unit 4
  add({ id: "u4g1", unit: "u4", page: 5, kind: "mcq", prompt: "Ali told (a joke to us – a joke for us – to us a joke – for us a joke).", options: ["a joke to us", "a joke for us", "to us a joke", "for us a joke"], answer: 0, speak: "Ali told a joke to us.",
    explain: ex("tell + المفعول المباشر + to + الشخص.", "a joke to us صحيحة.", ["for لا تستخدم مع tell هنا.", "to us a joke ترتيب غير مطلوب في الورقة."], "tell something to someone.") });
  add({ id: "u4g2", unit: "u4", page: 5, kind: "mcq", prompt: "Saad opened (the door to me – the door for me – me the door – to me the door).", options: ["the door to me", "the door for me", "me the door", "to me the door"], answer: 1, speak: "Saad opened the door for me.",
    explain: ex("for تعني لصالح شخص.", "the door for me مظللة في الورقة.", ["to me و me the door و to me the door ليست التظليل."], "for me = من أجلي.") });
  add({ id: "u4g3", unit: "u4", page: 5, kind: "mcq", prompt: "He gave (it to me – me it – it for me – me to it).", options: ["it to me", "me it", "it for me", "me to it"], answer: 0, speak: "He gave it to me.",
    explain: ex("مع الضمير it نستخدم gave it to me.", "it to me صحيحة.", ["me it ترتيب غير مقبول عادة.", "for me و me to it خطأ."], "الضمير it يأتي قبل to.") });
  add({ id: "u4g4", unit: "u4", page: 5, kind: "fill", blanks: 2, prompt: "I have got (______ – an – the) cat. (A – An – ______) cat is grey.", answer: ["a", "The"], speak: "I have got a cat. The cat is grey.",
    explain: ex("a للنكرة أول مرة، و The عندما يصبح الاسم معروفاً.", "a cat ثم The cat.", ["an قبل صوت متحرك، و cat تبدأ بصامت.", "the في الجملة الأولى مبكرة."], "أول ذكر a، والذكر الثاني The.") });
  add({ id: "u4g5", unit: "u4", page: 5, kind: "mcq", prompt: "Ahmed has seen (a – an – the) lions.", options: ["a", "an", "the"], answer: 2, speak: "Ahmed has seen the lions.",
    explain: ex("the للاسم المعروف أو المحدد.", "the lions مظللة.", ["a و an للمفرد النكرة، و lions جمع."], "الجمع المحدد يأخذ the.") });
  add({ id: "u4g6", unit: "u4", page: 5, kind: "mcq", prompt: "The teacher (which – whom – who – where) taught me English is sitting there.", options: ["which", "whom", "who", "where"], answer: 2, speak: "The teacher who taught me English is sitting there.",
    explain: ex("who للفاعل العاقل.", "who taught: المعلم هو الفاعل.", ["which لغير العاقل.", "whom مفعول.", "where للمكان."], "الفاعل العاقل: who.") });
  add({ id: "u4g7", unit: "u4", page: 5, kind: "mcq", prompt: "I like Khawater TV show (which – who – whom – where) is aired on MBC channel.", options: ["which", "who", "whom", "where"], answer: 0, speak: "I like Khawater TV show which is aired on MBC channel.",
    explain: ex("which لغير العاقل.", "which is aired صحيحة لأن البرنامج غير عاقل.", ["who و whom للعاقل.", "where للمكان."], "البرنامج: which.") });
  add({ id: "u4g8", unit: "u4", page: 5, kind: "mcq", prompt: "I know a Saudi chef (which – what – whom – who) makes delicious Mandi.", options: ["which", "what", "whom", "who"], answer: 3, speak: "I know a Saudi chef who makes delicious Mandi.",
    explain: ex("who للفاعل العاقل.", "who makes صحيحة.", ["which و what لا تناسب chef.", "whom مفعول وليست فاعل."], "chef شخص فاعل: who.") });

  var bank4 = ["award", "prosperous", "contestants", "version"];
  [["Only two ______ are left in the competition.", "contestants", "متسابقون"], ["The winner gets a cash ______.", "award", "جائزة"], ["I like the software ______ of my cell phone.", "version", "نسخة"], ["Many ______ people are working in the TV industry.", "prosperous", "مزدهرون"]].forEach(function (row, i) {
    add({ id: "u4f" + (i + 1), unit: "u4", page: 5, kind: "fill", prompt: row[0], bank: bank4, answer: row[1], speak: row[1],
      explain: ex("املأ من بنك الوحدة الرابعة.", "المظلل: " + row[1] + ".", ["الكلمات الثلاث الأخرى لا تناسب."], "انظر للكلمة قبل الفراغ وبعده.", row[2]) });
  });
  add({ id: "u4o1", unit: "u4", page: 5, kind: "odd", prompt: "Underline the odd word", options: ["transmit", "air", "affluence", "broadcast"], answer: 2, speak: "transmit, air, affluence, broadcast",
    explain: ex("ثلاث كلمات عن البث، وواحدة عن الثراء.", "affluence تعني الثراء.", ["transmit و air و broadcast بمعنى البث."], "affluence = ثراء.", "ثراء") });
  add({ id: "u4o2", unit: "u4", page: 5, kind: "odd", prompt: "Underline the odd word", options: ["series", "episode", "show", "invention"], answer: 3, speak: "series, episode, show, invention",
    explain: ex("series و episode و show من عالم البرامج.", "invention اختراع، فهي الشاذة.", ["الثلاث الأولى مترابطة."], "invention = اختراع.", "اختراع") });
  add({ id: "u4m1", unit: "u4", page: 5, kind: "match", prompt: "Words and meanings — memorize", pairs: [["prototype", "a first model of something"], ["plot", "a plan made in secret"], ["air", "broadcast"], ["couch potato", "one who watches TV too much"], ["get a kick out of", "enjoy"], ["bugs", "annoys"], ["Nah", "No"]], speak: "prototype, plot, couch potato, get a kick out of",
    explain: ex("هذه قائمة الحفظ في الورقة.", "prototype نموذج أول، plot خطة سرية، air بث، couch potato مدمن مشاهدة، get a kick out of يستمتع، bugs يزعج، Nah لا.", [], "احفظ المعنى الإنجليزي كما في الجدول.", "نموذج أولي / خطة سرية / بث") });

  // Unit 5
  add({ id: "u5g1", unit: "u5", page: 6, kind: "mcq", prompt: "Lamia insisted that she (work – works – worked – working) late.", options: ["work", "works", "worked", "working"], answer: 0, speak: "Lamia insisted that she work late.",
    explain: ex("بعد insisted that نستخدم صيغة المصدر المجرد: subjunctive.", "she work مظللة، بدون s.", ["works و worked و working لا توافق قاعدة الورقة."], "insist that + فاعل + فعل مجرد.") });
  add({ id: "u5g2", unit: "u5", page: 6, kind: "mcq", prompt: "It (is that necessary – necessary that is – is necessary that – necessary) you sleep early.", options: ["is that necessary", "necessary that is", "is necessary that", "necessary"], answer: 2, speak: "It is necessary that you sleep early.",
    explain: ex("It is necessary that + جملة.", "is necessary that مظللة.", ["باقي الترتيبات مكسورة."], "It is necessary that...") });
  add({ id: "u5g3", unit: "u5", page: 6, kind: "mcq", prompt: "I'd like you (go to – to go – to going – going to) shopping.", options: ["go to", "to go", "to going", "going to"], answer: 1, speak: "I'd like you to go shopping.",
    explain: ex("would like + مفعول + to + فعل.", "to go صحيحة.", ["go to ترتيب معكوس.", "to going و going to خطأ بعد you."], "like/want + to + verb.") });
  add({ id: "u5g4", unit: "u5", page: 6, kind: "mcq", prompt: "He is our English teacher, (he isn't? – he is? – is he? – isn't he?)", options: ["he isn't?", "he is?", "is he?", "isn't he?"], answer: 3, speak: "He is our English teacher, isn't he?",
    explain: ex("الذيل يعكس الجملة: مثبتة فتأخذ نفي، والعكس.", "isn't he? لأن الجملة مثبتة بـ is.", ["is he? لا تعكس الإثبات.", "he isn't? و he is? ترتيب السؤال ناقص."], "مثبت → ذيل منفي.") });
  add({ id: "u5g5", unit: "u5", page: 6, kind: "mcq", prompt: "Ali (didn't get – don't get – get didn't – won't get) that job, did he?", options: ["didn't get", "don't get", "get didn't", "won't get"], answer: 0, speak: "Ali didn't get that job, did he?",
    explain: ex("الذيل did he يعني الجملة الماضية المنفية didn't.", "didn't get تطابق did he.", ["don't مضارع.", "won't مستقبل.", "get didn't ترتيب خاطئ."], "did في الذيل → didn't في الجملة.") });
  add({ id: "u5g6", unit: "u5", page: 6, kind: "mcq", prompt: "(Would you mind – Could – Would me – Can) telling me where City Café is?", options: ["Would you mind", "Could", "Would me", "Can"], answer: 0, speak: "Would you mind telling me where City Cafe is?",
    explain: ex("Would you mind + verb-ing.", "Would you mind telling صحيحة.", ["Could و Can تحتاج فعل مجرد وليس telling.", "Would me ناقصة."], "mind بعدها ing.") });

  add({ id: "u5c1", unit: "u5", page: 6, kind: "fill", prompt: "You ______ stop since you saw a 'STOP' sign. (Change into past)", answer: "had to", speak: "You had to stop since you saw a STOP sign.",
    explain: ex("ماضي must/have to هو had to.", "had to stop مظللة.", ["must ليس لها ماضٍ مباشر هنا.", "have to مضارع."], "الماضي: had to.") });
  add({ id: "u5c2", unit: "u5", page: 6, kind: "fill", prompt: "They worked at a video game company, ______. (Write the question tag)", answer: "didn't they?", accept: ["didn't they?", "didn't they"], speak: "They worked at a video game company, didn't they?",
    explain: ex("ماضٍ مثبت → didn't + الفاعل.", "didn't they? مظللة.", ["did they? لا تعكس الإثبات.", "don't they? ليست ماضياً."], "worked ماضٍ، فالذيل didn't they.") });
  add({ id: "u5c3", unit: "u5", page: 6, kind: "fill", prompt: "You ______ be in class at 7:15 every day. (Express obligation)", answer: "have to", speak: "You have to be in class at 7:15 every day.",
    explain: ex("have to للالتزام.", "have to مظللة.", ["need to للضرورة في السؤال التالي.", "must ممكنة معنى، لكن الورقة تظلل have to."], "every day التزام: have to.") });
  add({ id: "u5c4", unit: "u5", page: 6, kind: "fill", prompt: "I ______ finish my homework this evening. (Express necessity)", answer: "need to", speak: "I need to finish my homework this evening.",
    explain: ex("need to للضرورة.", "need to مظللة.", ["have to أقرب للالتزام، والورقة فرّقت بينهما."], "necessity: need to.") });

  var bank5 = ["infection", "cooperate", "identifying", "allergens", "survey"];
  [["Elephant pedicurists scrape the dirt that can cause ______.", "infection", "عدوى"], ["Students in my class ______ well with each other.", "cooperate", "يتعاونون"], ["My work entails ______ the individual chemicals found in nature.", "identifying", "تحديد"], ["The flavorists avoid using ______ that cause reactions in some people.", "allergens", "مسببات الحساسية"], ["The ______ reveals some information about people's job satisfaction.", "survey", "استبيان"]].forEach(function (row, i) {
    add({ id: "u5f" + (i + 1), unit: "u5", page: 6, kind: "fill", prompt: row[0], bank: bank5, answer: row[1], speak: row[1],
      explain: ex("املأ من بنك الوحدة الخامسة.", "المظلل: " + row[1] + ".", ["الكلمات الأخرى لا تناسب الفراغ."], "اقرأ الجملة كاملة.", row[2]) });
  });
  add({ id: "u5m1", unit: "u5", page: 6, kind: "match", prompt: "Match", pairs: [["income", "money received or earned"], ["determine", "to decide"], ["identical", "exactly the same"], ["take off", "leave"], ["in a bind", "in a difficult situation"], ["jump ship", "leave a job for a new one"]], speak: "income, determine, identical, take off, in a bind, jump ship",
    explain: ex("طابق كلمات الوحدة الخامسة.", "income دخل، determine يقرر، identical مطابق، take off يغادر، in a bind في ورطة، jump ship يترك عملاً لآخر.", [], "jump ship ليست عن السفينة هنا.", "دخل / يقرر / مطابق") });

  // Reading page 7
  var iceQ = [
    ["Why was the ice cream man sad?", ["He had a headache.", "He ran out of dishes.", "He didn't sell any ice cream that day."], 1, "ran out of dishes", "نفدت الأطباق فقال لا أستطيع البيع."],
    ["The opposite of sad × ........", ["angry", "busy", "happy"], 2, "happy", "عكس sad هو happy."],
    ["The word \"He\" in \"He was the ice-cream man's friend\" refers to ........", ["The ice cream man", "The waffle man", "The little girl"], 1, "The man next to him sold waffles. He was the ice-cream man's friend.", "He هنا بائع الوافل."],
    ["A person who wears funny clothes and makes people laugh = ........", ["cone", "fair", "clown"], 2, "clowns", "المهرج يلبس ملابس مضحكة ويضحك الناس."],
    ["Ice cream was sold in dishes.", ["True", "False"], 0, "It was sold in small dishes.", "النص يقول sold in small dishes."],
    ["The story is mostly about ........", ["A fair that was held many years ago.", "Finding a new way to sell ice cream."], 1, "That's how ice-cream cones were invented.", "القصة عن اختراع مخروط الآيس كريم."]
  ];
  iceQ.forEach(function (row, i) {
    add({ id: "rd" + (i + 1), unit: "read", page: 7, kind: "mcq", prompt: row[0], options: row[1], answer: row[2], passage: "ice", highlight: row[3], speak: row[0],
      explain: ex("أجب من النص فقط.", row[4], ["الخيارات الأخرى لا يوافقها النص."], "ارجع للجملة المظللة بعد الإجابة.") });
  });

  var sportQ = [
    ["Who can do sport?", ["Only young people.", "People of all ages.", "Only football players."], 1, "people of all ages can do", "النص يقول people of all ages."],
    ["What does sport build?", ["Only stronger hearts.", "The strength of our muscles and bones.", "More free time."], 1, "It builds the strength of our muscles and bones.", "الجملة تذكر muscles and bones."],
    ["Which diseases does regular exercise reduce the risk of?", ["Diabetes and heart disease.", "Only headaches.", "Broken bones."], 0, "such as diabetes and heart disease", "النص يذكر diabetes and heart disease."],
    ["What does sport help us manage?", ["Stress.", "Traffic.", "Homework only."], 0, "It helps us manage stress and feel happier.", "manage stress مذكورة صراحة."],
    ["What do we learn when we join a team?", ["To work together, respect others and follow the rules.", "To avoid other people.", "To stop studying."], 0, "We learn how to work together, respect others and follow the rules.", "هذه الجملة في فقرة الفريق."],
    ["How long does the passage say we should practise sport?", ["Five minutes a day.", "Thirty minutes a day.", "Three hours a day."], 1, "even for thirty minutes a day", "النص يقول thirty minutes a day."]
  ];
  sportQ.forEach(function (row, i) {
    add({ id: "sp" + (i + 1), unit: "read", page: 8, kind: "mcq", extra: true, prompt: row[0], options: row[1], answer: row[2], passage: "sport", highlight: row[3], speak: row[0],
      explain: ex("سؤال تدريبي إضافي، وإجابته من نص The Importance of Sport فقط.", row[4], ["الخياران الآخران غير موجودين في النص."], "هذا السؤال ليس من ورقة المعلم.") });
  });

  var rules = [
    ["Adverbs of degree", "Adverbs of degree modify a verb, adjective, or other adverb. They usually go before the main verb: I've almost finished packing."],
    ["enough / too", "adjective + enough: hot enough. too + adjective: too tasty."],
    ["be going to", "am/is/are + going to + base verb for plans: I'm going to travel to Jordan. Negative: I'm not going to..."],
    ["Passive", "Passive = be + V3. Past: was arrested. Future: will be brought. Present perfect: has been kidnapped."],
    ["Past perfect", "had + V3 for the earlier past action: I had bought a phone before my brother bought one."],
    ["used to", "used to + base verb for a past habit: used to watch."],
    ["Past continuous + past simple", "was/were + ing for the longer action, past simple for the interrupting action."],
    ["Relative pronouns", "who for a person as subject, whom as object, which for things, where for places."],
    ["Articles", "a/an for a non-specific singular noun; the when the noun is known. a cat, then The cat."],
    ["Direct and indirect objects", "tell a joke to us; give it to me; open the door for me."],
    ["Question tags", "Positive sentence takes a negative tag: isn't he? Past negative takes did: didn't get..., did he?"],
    ["must / have to / need to", "have to for obligation, need to for necessity, had to for the past."],
    ["Subjunctive", "insist that / It is necessary that + subject + base verb: she work late."]
  ];
  var vocab = [
    ["adventure", "مغامرة"], ["loner", "شخص يحب الوحدة"], ["obsessed", "مهووس"], ["asthma", "ربو"], ["unique", "فريد"],
    ["misdemeanor", "جنحة"], ["burglar", "لص"], ["suspect", "مشتبه به"], ["inmate", "سجين"],
    ["cozy", "مريح"], ["widespread", "واسع الانتشار"], ["deforestation", "إزالة الغابات"], ["red-eye", "رحلة ليلية"],
    ["contestants", "متسابقون"], ["award", "جائزة"], ["prosperous", "مزدهر"], ["prototype", "نموذج أولي"], ["couch potato", "مدمن مشاهدة"],
    ["infection", "عدوى"], ["allergens", "مسببات الحساسية"], ["survey", "استبيان"], ["in a bind", "في ورطة"], ["jump ship", "يترك عملاً لعمل جديد"]
  ];

  return {
    questions: Q,
    passages: { ice: ice, sport: sport },
    rules: rules,
    vocab: vocab,
    units: [
      { id: "u1", name: "Unit 1", sub: "Connected by technology" },
      { id: "u2", name: "Unit 2", sub: "Crime and passive" },
      { id: "u3", name: "Unit 3", sub: "Travel and degree" },
      { id: "u4", name: "Unit 4", sub: "Media and relatives" },
      { id: "u5", name: "Unit 5", sub: "Tags and obligation" },
      { id: "read", name: "Reading", sub: "Ice cream and sport" }
    ],
    pages: [
      { n: 1, title: "الصفحة 1", sub: "Unit 1" },
      { n: 2, title: "الصفحة 2", sub: "Unit 2" },
      { n: 3, title: "الصفحة 3", sub: "Unit 3 grammar" },
      { n: 4, title: "الصفحة 4", sub: "Unit 3 vocabulary" },
      { n: 5, title: "الصفحة 5", sub: "Unit 4" },
      { n: 6, title: "الصفحة 6", sub: "Unit 5" },
      { n: 7, title: "الصفحة 7", sub: "Ice-cream reading" },
      { n: 8, title: "الصفحة 8", sub: "Sport reading" }
    ]
  };
})();
