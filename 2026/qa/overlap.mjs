import { webkit } from "/tmp/pw/node_modules/playwright/index.mjs";

const base = process.env.TIMELINE_URL || "http://127.0.0.1:8765/2026/?v=qa";
const IPHONE_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";

function collectScript() {
  const nodes = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const text = walker.currentNode.textContent.replace(/\s+/g, " ").trim();
    if (!text) continue;
    const el = walker.currentNode.parentElement;
    if (!el || el.closest("[hidden], script, style, noscript, .skip")) continue;
    if (el.closest("svg")) continue;
    const style = getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) < 0.2) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) continue;
    if (rect.bottom < 74 || rect.top > window.innerHeight - 4) continue;
    if (rect.right < 0 || rect.left > window.innerWidth) continue;
    const samples = [0.25, 0.5, 0.75].map((part) => {
      const x = Math.min(window.innerWidth - 2, Math.max(2, rect.left + rect.width * part));
      const y = Math.min(window.innerHeight - 2, Math.max(2, rect.top + rect.height / 2));
      const hit = document.elementFromPoint(x, y);
      const coveredByMast = hit && hit.closest && hit.closest(".mast");
      const covered = !coveredByMast && (!hit || !(hit === el || el.contains(hit) || hit.contains(el)));
      return { covered, hit: hit ? hit.className || hit.tagName : "none" };
    });
    const coveredSample = samples.find((sample) => {
      if (!sample.covered) return false;
      const hit = String(sample.hit || "");
      if (el.closest(".hero-title") && hit.includes("glyph")) return false;
      return true;
    });
    nodes.push({
      text: text.slice(0, 56),
      font: parseFloat(style.fontSize),
      covered: Boolean(coveredSample),
      hit: coveredSample ? coveredSample.hit : "",
    });
  }
  const photos = [];
  document.querySelectorAll(".shot").forEach((node) => {
    const rect = node.getBoundingClientRect();
    if (rect.bottom < 90 || rect.top > window.innerHeight - 24) return;
    photos.push({ left: rect.left, right: rect.right });
  });
  return { nodes, photos, width: window.innerWidth };
}

async function scan(page, label, failures) {
  const data = await page.evaluate(collectScript);
  for (const node of data.nodes) {
    if (node.font < 16) failures.push(`${label}: font ${node.font}px "${node.text}"`);
    if (node.covered) failures.push(`${label}: covered "${node.text}" by ${node.hit}`);
  }
  for (const photo of data.photos) {
    if (photo.left < -0.5 || photo.right > data.width + 0.5) {
      failures.push(`${label}: photo cut off ${photo.left.toFixed(1)}..${photo.right.toFixed(1)}`);
    }
  }
}

async function runViewport(name, contextOpts, theme) {
  const browser = await webkit.launch();
  const context = await browser.newContext(contextOpts);
  const page = await context.newPage();
  const failures = [];
  await page.addInitScript((value) => localStorage.setItem("f3osi-theme", value), theme);
  await page.goto(base, { waitUntil: "networkidle" });
  await page.waitForSelector(".moment");
  await page.waitForTimeout(1400);
  await scan(page, `${name} ${theme} hero`, failures);

  const stops = await page.evaluate(() => {
    const items = [];
    document.querySelectorAll(".month, .ending").forEach((node) => {
      const top = node.getBoundingClientRect().top + window.scrollY;
      items.push(Math.max(0, top - 8));
      node.querySelectorAll(".moment").forEach((moment, index) => {
        if (index % 2 !== 0) return;
        const photoTop = moment.getBoundingClientRect().top + window.scrollY;
        items.push(Math.max(0, photoTop - 80));
      });
    });
    return items;
  });

  for (const top of stops) {
    await page.evaluate((value) => window.scrollTo(0, value), top);
    await page.waitForTimeout(500);
    for (let n = 0; n < 24; n++) {
      const y = await page.evaluate(() => window.scrollY);
      if (Math.abs(y - top) < 48) break;
      await page.mouse.wheel(0, y < top ? 420 : -420);
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(700);
    await scan(page, `${name} ${theme} y${Math.round(top)}`, failures);
  }

  const names = await page.evaluate(() => document.body.innerText);
  if (/boogie/i.test(names)) failures.push(`${name} ${theme}: Boogie appeared in page text`);
  if (!names.includes("see u in 2027")) failures.push(`${name} ${theme}: missing ending`);

  await browser.close();
  return failures;
}

const phone = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  hasTouch: true,
  userAgent: IPHONE_UA,
};
const desk = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 };

const failures = []
  .concat(await runViewport("390", phone, "dark"))
  .concat(await runViewport("390", phone, "light"))
  .concat(await runViewport("1440", desk, "dark"))
  .concat(await runViewport("1440", desk, "light"));

if (failures.length) {
  console.log(failures.slice(0, 80).join("\n"));
  console.log(`FAIL ${failures.length}`);
  process.exit(1);
}
console.log("PASS text coverage, cutoff, and font-size checks");
