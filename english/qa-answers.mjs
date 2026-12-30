import fs from "fs";
import vm from "vm";

const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL("./questions.js", import.meta.url), "utf8"), ctx);
const questions = ctx.window.ENG.questions;

const key = {
  u1g1: "Does", u1g2: "didn't", u1g3: "cleaned", u1g4: "studying", u1g5: "stronger", u1g6: "fixed", u1g7: "the tallest", u1g8: "more expensive",
  u1v1: "broke|broken", u1v2: "cracked|cracked", u1v3: "got|gotten",
  u1r1: "I will have my car repaired",
  u1f1: "adventure", u1f2: "loner", u1f3: "obsessed", u1f4: "asthma", u1f5: "posted", u1f6: "unique",
  u1m1: "hold on=wait a moment|hang out=spend time together|get it=understand",
  u2g1: "was arrested", u2g2: "will be brought", u2g3: "was", u2g4: "has been", u2g5: "arrived", u2g6: "used to watch", u2g7: "were playing", u2g8: "was eating",
  u2p1: "A", u2p2: "P", u2p3: "P", u2p4: "A",
  u2v1: "had bought|bought", u2v2: "was driving|called",
  u2f1: "misdemeanor", u2f2: "burglar", u2f3: "valuables", u2f4: "hijacked", u2f5: "suspect", u2f6: "arrested", u2f7: "charged", u2f8: "sentenced", u2f9: "prison",
  u2m1: "decline=refuse|unauthorised=without permission|inmate=a prisoner|He's positive=He's certain|He's kidding=He's joking.|He's a likely victim=He's an easy mark.",
  u3g1: "is hot enough", u3g2: "was too tasty", u3g3: "is", u3g4: "are going to take", u3g5: "What", u3g6: "What", u3g7: "is a peaceful country", u3g8: "is arriving",
  u3e1: "will travel", u3e2: "are visiting", u3e3: "will have",
  u3c1: "C", u3c2: "C", u3c3: "S", u3c4: "S", u3c5: "C", u3c6: "S",
  u3f1: "cozy", u3f2: "widespread", u3f3: "dive", u3f4: "Ecotourism",
  u3o1: "destination", u3o2: "deforestation",
  u3m1: "preserve=to keep safe|reduction=lessening, diminishing|capsule=a small container|a drag=a disappointment|red-eye=overnight|awesome=terrific",
  u4g1: "a joke to us", u4g2: "the door for me", u4g3: "it to me", u4g4: "a|The", u4g5: "the", u4g6: "who", u4g7: "which", u4g8: "who",
  u4f1: "contestants", u4f2: "award", u4f3: "version", u4f4: "prosperous",
  u4o1: "affluence", u4o2: "invention",
  u4m1: "prototype=a first model of something|plot=a plan made in secret|air=broadcast|couch potato=one who watches TV too much|get a kick out of=enjoy|bugs=annoys|Nah=No",
  u5g1: "work", u5g2: "is necessary that", u5g3: "to go", u5g4: "isn't he?", u5g5: "didn't get", u5g6: "Would you mind",
  u5c1: "had to", u5c2: "didn't they?", u5c3: "have to", u5c4: "need to",
  u5f1: "infection", u5f2: "cooperate", u5f3: "identifying", u5f4: "allergens", u5f5: "survey",
  u5m1: "income=money received or earned|determine=to decide|identical=exactly the same|take off=leave|in a bind=in a difficult situation|jump ship=leave a job for a new one",
  rd1: "He ran out of dishes.", rd2: "happy", rd3: "The waffle man", rd4: "clown", rd5: "True", rd6: "Finding a new way to sell ice cream.",
  sp1: "People of all ages.", sp2: "The strength of our muscles and bones.", sp3: "Diabetes and heart disease.", sp4: "Stress.", sp5: "To work together, respect others and follow the rules.", sp6: "Thirty minutes a day."
};

function actual(q) {
  if (q.kind === "mcq" || q.kind === "odd") return q.options[q.answer];
  if (q.kind === "forms") return q.answer.past + "|" + q.answer.pp;
  if (q.kind === "match") return q.pairs.map((pair) => pair[0] + "=" + pair[1]).join("|");
  if (Array.isArray(q.answer)) return q.answer.join("|");
  return String(q.answer);
}

let failed = 0;
for (const q of questions) {
  if (!key[q.id]) {
    console.log("MISSING KEY", q.id);
    failed++;
    continue;
  }
  if (actual(q) !== key[q.id]) {
    console.log("MISMATCH", q.id, actual(q), "!=", key[q.id]);
    failed++;
  }
  if (!q.explain || !q.explain.rule || !q.explain.why || !q.explain.tip) {
    console.log("NO EXPLAIN", q.id);
    failed++;
  }
}
for (const id of Object.keys(key)) {
  if (!questions.find((q) => q.id === id)) {
    console.log("EXTRA KEY", id);
    failed++;
  }
}
const by = {};
questions.forEach((q) => { by[q.unit] = (by[q.unit] || 0) + 1; });
console.log(JSON.stringify({ failed, questions: questions.length, by }, null, 2));
if (failed) process.exit(1);
