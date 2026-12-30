import { webkit, devices } from "playwright";
import fs from "fs";
import vm from "vm";

const base = process.env.EN_BASE || "http://127.0.0.1:4173/english/";
const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL("./questions.js", import.meta.url), "utf8"), ctx);
const questions = ctx.window.ENG.questions;
const byId = Object.fromEntries(questions.map((q) => [q.id, q]));

const browser = await webkit.launch();
const context = await browser.newContext({ ...devices["iPhone 13"], locale: "ar" });
const page = await context.newPage();
page.setDefaultTimeout(6000);

const failures = [];
const summary = { checked: 0, modes: {} };

function note(mode, id, detail) {
  failures.push({ mode, id, detail });
}

async function reset(autoAdvance) {
  await page.goto(base, { waitUntil: "networkidle" });
  await page.evaluate((on) => {
    localStorage.clear();
    localStorage.setItem("mamdouh-english-app-v1", JSON.stringify({
      session: null, pageBest: {}, unitBest: {}, lastSim: null, autoAdvance: on
    }));
  }, autoAdvance);
  await page.reload({ waitUntil: "networkidle" });
}

async function session() {
  return page.evaluate(() => JSON.parse(localStorage.getItem("mamdouh-english-app-v1") || "{}").session);
}

async function answer(q, wrong) {
  if (q.kind === "mcq" || q.kind === "odd") {
    const want = wrong ? q.options[(q.answer + 1) % q.options.length] : q.options[q.answer];
    const buttons = page.locator(".choice");
    const count = await buttons.count();
    for (let i = 0; i < count; i++) {
      const text = (await buttons.nth(i).innerText()).replace(/[✓✕]/g, "").trim();
      if (text === want) { await buttons.nth(i).click(); return; }
    }
    throw new Error("option not shown: " + want);
  }
  if (q.kind === "pa" || q.kind === "cs") {
    const want = wrong ? (q.answer === "A" || q.answer === "C" ? (q.kind === "pa" ? "P" : "S") : (q.kind === "pa" ? "A" : "C")) : q.answer;
    await page.locator(".big strong", { hasText: new RegExp("^" + want + "$") }).click();
    return;
  }
  if (q.kind === "order") {
    const words = wrong ? q.words.slice().reverse() : null;
    if (wrong) {
      for (let i = 0; i < q.words.length; i++) await page.locator(".chips .chip").nth(i).click();
      return;
    }
    let rest = q.answer;
    const used = new Set();
    while (rest.trim()) {
      rest = rest.trim();
      let hit = -1;
      for (let i = 0; i < q.words.length; i++) {
        if (!used.has(i) && (rest === q.words[i] || rest.startsWith(q.words[i] + " "))) { hit = i; break; }
      }
      if (hit < 0) throw new Error("order chip missing: " + rest);
      used.add(hit);
      await page.locator(".chips .chip").nth(hit).click();
      rest = rest.slice(q.words[hit].length);
    }
    return;
  }
  if (q.kind === "match") {
    const pairs = wrong ? q.pairs.map((pair, i) => [pair[0], q.pairs[(i + 1) % q.pairs.length][1]]) : q.pairs;
    for (const pair of pairs) {
      await clickChip(".match > div:nth-child(1) button.chip", pair[0]);
      await clickChip(".match > div:nth-child(2) button.chip", pair[1]);
    }
    return;
  }
  const values = q.kind === "forms"
    ? (wrong ? ["zzz", "zzz"] : [q.answer.past, q.answer.pp])
    : (wrong ? (Array.isArray(q.answer) ? q.answer.map(() => "zzz") : ["zzz"]) : (Array.isArray(q.answer) ? q.answer : [q.answer]));
  if (q.bank && !wrong) {
    for (const value of values) await clickChip(".chips .chip", value);
  } else {
    for (let i = 0; i < values.length; i++) await page.locator("#blank" + i).fill(values[i], { force: true });
  }
  await page.locator(".check-btn").click();
}

async function clickChip(selector, label) {
  const chips = page.locator(selector);
  const count = await chips.count();
  for (let i = 0; i < count; i++) {
    const text = (await chips.nth(i).innerText()).replace(/^\d+/, "").trim();
    if (text === label) { await chips.nth(i).click(); return; }
  }
  throw new Error("chip not shown: " + label);
}

async function gradeCurrent(mode, expectCorrect, wrong) {
  const snap = await session();
  const id = snap.ids[snap.index];
  const q = byId[id];
  await answer(q, wrong);
  if (snap.mode === "sim") {
    await page.waitForTimeout(40);
    const after = await session();
    const stored = after.answers[id];
    const ok = await page.evaluate(({ id, stored }) => {
      const q = window.ENG.questions.find((item) => item.id === id);
      return window.EnglishApp.grade(q, stored && stored.parts ? { value: stored.parts.join(" "), parts: stored.parts, map: stored.map, values: stored.values } : stored);
    }, { id, stored });
    summary.checked += 1;
    if (Boolean(ok) !== expectCorrect) note(mode, id, "sim grade " + ok + " stored " + JSON.stringify(stored));
    return;
  }
  await page.waitForTimeout(180);
  const status = await page.locator(".feedback .status").first().innerText().catch(() => "");
  const stored = (await session()).answers[id];
  const graded = stored && stored.checked && stored.correct === true;
  summary.checked += 1;
  if (expectCorrect && (!status.includes("إجابة صحيحة") || !graded)) {
    note(mode, id, "expected correct, status=" + status + " stored=" + JSON.stringify(stored));
  }
  if (!expectCorrect && (status.includes("إجابة صحيحة") || (stored && stored.correct))) {
    note(mode, id, "expected wrong, status=" + status);
  }
}

async function walk(mode, expectCorrect, wrong) {
  for (let guard = 0; guard < 120; guard++) {
    const snap = await session();
    if (!snap || snap.finished) break;
    if (!(await page.locator("#prompt").count())) break;
    await gradeCurrent(mode, expectCorrect, wrong);
    const next = page.locator("#next");
    if (!(await next.count())) break;
    const label = await next.innerText();
    const snapAfter = await session();
    if (snapAfter && snapAfter.mode === "sim" && snapAfter.index === snapAfter.ids.length - 1) break;
    await next.click();
    await page.waitForTimeout(60);
    if (label.includes("النتيجة") || label.includes("تسليم")) break;
  }
}

async function runMode(name, start) {
  const before = failures.length;
  await start();
  await walk(name, true, false);
  summary.modes[name] = failures.length === before ? "pass" : "fail";
  console.error(name + " " + summary.modes[name] + " checked=" + summary.checked);
}

await reset(false);

const units = await page.locator(".unit-card").count();
for (let i = 0; i < units; i++) {
  await runMode("unit-" + (i + 1), async () => {
    await reset(false);
    await page.locator(".unit-card").nth(i).click();
    await page.waitForTimeout(120);
  });
}

await reset(false);
await page.locator("#jump-pages").click();
await page.waitForTimeout(200);
const pageCount = await page.locator(".page-chip").count();
for (let i = 0; i < pageCount; i++) {
  await runMode("page-" + (i + 1), async () => {
    await reset(false);
    await page.locator(".page-chip").nth(i).click();
    await page.waitForTimeout(120);
  });
}

await runMode("simulation-all-110", async () => {
  await reset(false);
  await page.evaluate((ids) => {
    const questions = window.ENG.questions;
    const orders = {};
    ids.forEach((id) => {
      const q = questions.find((item) => item.id === id);
      if (q.kind === "mcq" || q.kind === "odd") orders[id] = q.options.map((_, i) => i).reverse();
    });
    const state = JSON.parse(localStorage.getItem("mamdouh-english-app-v1"));
    state.autoAdvance = false;
    state.session = {
      mode: "sim", ids, index: 0, answers: {}, flags: {}, orders, matchMeanings: {},
      started: Date.now(), endsAt: Date.now() + 45 * 60 * 1000, duration: 45 * 60, finished: false
    };
    localStorage.setItem("mamdouh-english-app-v1", JSON.stringify(state));
  }, questions.map((q) => q.id));
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForTimeout(150);
});

await runMode("retry-mistakes", async () => {
  await reset(false);
  await page.locator(".unit-card").first().click();
  await page.waitForTimeout(100);
  await gradeCurrent("retry-setup", false, true);
  await page.locator("#next").click();
  const ids = (await session()).ids.slice();
  for (let i = 1; i < ids.length; i++) {
    await gradeCurrent("retry-setup", true, false);
    const label = await page.locator("#next").innerText();
    await page.locator("#next").click();
    await page.waitForTimeout(50);
    if (label.includes("النتيجة")) break;
  }
  await page.locator("#retry").click();
  await page.waitForTimeout(120);
});

await runMode("resumed-session", async () => {
  await reset(false);
  await page.locator(".unit-card").first().click();
  await page.waitForTimeout(100);
  await gradeCurrent("resume-setup", true, false);
  await page.reload({ waitUntil: "networkidle" });
  await page.locator("#continue-row button").click();
  await page.waitForTimeout(120);
  const status = await page.locator(".feedback .status").innerText();
  if (!status.includes("إجابة صحيحة")) note("resumed-session", "u1g1", "resume lost the correct grade: " + status);
  await page.locator("#next").click();
  await page.waitForTimeout(80);
});

// Typed variants and a clearly wrong answer, through the real inputs.
await reset(false);
await page.locator(".unit-card").nth(4).click();
await page.waitForTimeout(100);
for (let i = 0; i < 12; i++) {
  const snap = await session();
  if (snap.ids[snap.index] === "u5c2") break;
  await page.locator("#next").click();
  await page.waitForTimeout(40);
}
const variants = [
  ["Didn’t they?", true],
  ["  didn't   they. ", true],
  ["did not they", true],
  ["DIDN'T THEY", true],
  ["did they", false]
];
for (const [value, expect] of variants) {
  await page.locator("#blank0").fill(value, { force: true });
  await page.locator(".check-btn").click();
  await page.waitForTimeout(160);
  const status = await page.locator(".feedback .status").first().innerText();
  const ok = status.includes("إجابة صحيحة");
  summary.checked += 1;
  if (ok !== expect) note("typed-variant", "u5c2", value + " => " + status);
  if (expect) {
    // stay on the same item for the next variant
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("mamdouh-english-app-v1"));
      delete state.session.answers.u5c2;
      localStorage.setItem("mamdouh-english-app-v1", JSON.stringify(state));
    });
    await page.reload({ waitUntil: "networkidle" });
    await page.locator("#continue-row button").click();
    await page.waitForTimeout(80);
    for (let i = 0; i < 12; i++) {
      const snap = await session();
      if (snap.ids[snap.index] === "u5c2") break;
      await page.locator("#next").click();
    }
  }
}

await reset(false);
await page.locator(".unit-card").first().click();
await page.waitForTimeout(80);
for (let i = 0; i < 10; i++) {
  if ((await session()).ids[(await session()).index] === "u1v3") break;
  await page.locator("#next").click();
}
await page.locator("#blank0").fill("Got", { force: true });
await page.locator("#blank1").fill("got", { force: true });
await page.locator(".check-btn").click();
await page.waitForTimeout(160);
summary.checked += 1;
if (!(await page.locator(".feedback .status").innerText()).includes("إجابة صحيحة")) note("typed-variant", "u1v3", "got/got rejected");

// Wrong answer must stay wrong.
await reset(false);
await page.locator(".unit-card").first().click();
await page.waitForTimeout(80);
await gradeCurrent("wrong-control", false, true);

// Auto-advance: correct answer moves on, pause keeps the explanation.
await reset(true);
await page.locator(".unit-card").first().click();
await page.waitForTimeout(80);
await page.locator(".choice", { hasText: "Does" }).click();
await page.waitForTimeout(1100);
const advanced = (await session()).index === 1;
summary.checked += 1;
if (!advanced) note("auto-advance", "u1g1", "correct answer did not advance");

await reset(true);
await page.locator(".unit-card").first().click();
await page.waitForTimeout(80);
await page.locator(".choice", { hasText: "Is" }).click();
await page.waitForTimeout(220);
await page.locator("#pin-explain").click();
await page.waitForTimeout(2200);
const stayed = (await session()).index === 0 && (await page.locator(".feedback").count()) === 1;
summary.checked += 1;
if (!stayed) note("auto-advance", "u1g1", "pause did not keep the explanation");

// Offline: WebKit confirms the service worker cached every asset. Playwright WebKit
// drops offline reloads in this environment, so the offline reload itself runs in Chromium.
await reset(false);
await page.evaluate(() => navigator.serviceWorker.ready);
await page.waitForTimeout(400);
const cached = await page.evaluate(async () => {
  const keys = await caches.keys();
  const cache = await caches.open(keys.find((key) => key.includes("mamdouh-english")) || keys[0]);
  const urls = (await cache.keys()).map((req) => new URL(req.url).pathname);
  return { keys, urls };
});
const needed = ["styles.css", "app.js", "questions.js", "plex-ar-600.woff2", "plex-sans-400.woff2", "syne-800.woff2"];
const missing = needed.filter((name) => !cached.urls.some((url) => url.endsWith(name)));
if (missing.length) note("offline", "cache", "missing " + missing.join(", "));

const { chromium } = await import("playwright");
const chrome = await chromium.launch();
const chromeContext = await chrome.newContext({ ...devices["iPhone 13"], locale: "ar" });
const chromePage = await chromeContext.newPage();
await chromePage.goto(base, { waitUntil: "networkidle" });
await chromePage.evaluate(() => navigator.serviceWorker.ready);
await chromeContext.setOffline(true);
await chromePage.reload({ waitUntil: "domcontentloaded" });
const offlineTitle = await chromePage.locator(".hero-block h1").innerText().catch(() => "");
summary.offline = offlineTitle.includes("مراجعة") && !missing.length ? "pass" : "fail";
summary.cache = cached.keys;
if (summary.offline !== "pass") note("offline", "home", "offline reload failed: " + offlineTitle);
await chrome.close();

const report = {
  failed: failures.length,
  checked: summary.checked,
  questions: questions.length,
  modes: summary.modes,
  offline: summary.offline,
  failures
};
console.log(JSON.stringify(report, null, 2));
await browser.close();
if (failures.length) process.exit(1);
