import { webkit, devices } from "/tmp/pw/node_modules/playwright/index.mjs";

const base = process.env.TIMELINE_URL || "http://127.0.0.1:8765/2026/?v=qa";

function collectScript() {
  const nodes = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const text = walker.currentNode.textContent.replace(/\s+/g, " ").trim();
    if (!text) continue;
    const el = walker.currentNode.parentElement;
    if (!el || el.closest("[hidden], script, style, noscript")) continue;
    const style = getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) < 0.05) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) continue;
    if (rect.bottom < 0 || rect.top > window.innerHeight || rect.right < 0 || rect.left > window.innerWidth) continue;
    nodes.push({
      text: text.slice(0, 48),
      font: parseFloat(style.fontSize),
      left: rect.left,
      top: rect.top,
      right: rect.right,
      bottom: rect.bottom,
      path: el.className || el.tagName,
    });
  }
  return nodes;
}

function overlaps(a, b) {
  const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return x > 1 && y > 1;
}

async function scan(page, label, failures) {
  const nodes = await page.evaluate(collectScript);
  for (const node of nodes) {
    if (node.font < 13) failures.push(`${label}: font ${node.font}px "${node.text}" (${node.path})`);
  }
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      if (overlaps(nodes[i], nodes[j])) {
        failures.push(`${label}: overlap "${nodes[i].text}" <> "${nodes[j].text}"`);
      }
    }
  }
}

async function runViewport(name, contextOpts) {
  const browser = await webkit.launch();
  const context = await browser.newContext(contextOpts);
  const page = await context.newPage();
  const failures = [];
  await page.addInitScript(() => localStorage.setItem("f3osi-theme", "dark"));
  await page.goto(base, { waitUntil: "networkidle" });
  await page.waitForSelector(".chapter");
  await page.waitForTimeout(1200);
  await scan(page, `${name} hero`, failures);

  const stops = await page.evaluate(() => {
    const items = [];
    document.querySelectorAll(".month, .chapter, .ending").forEach((node, index) => {
      const top = node.getBoundingClientRect().top + window.scrollY;
      const pin = node.classList.contains("chapter") ? window.innerHeight * 1.15 : 0;
      items.push({ index, top: top + pin, kind: node.className });
    });
    return items;
  });

  for (const stop of stops) {
    await page.evaluate((top) => window.scrollTo(0, top), stop.top);
    await page.waitForTimeout(450);
    await scan(page, `${name} ${stop.kind} ${stop.index}`, failures);
  }

  await browser.close();
  return failures;
}

const phone = await runViewport("390", {
  ...devices["iPhone 13"],
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});
const desk = await runViewport("1440", {
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
});
const failures = phone.concat(desk);
if (failures.length) {
  console.log(failures.join("\n"));
  console.log(`FAIL ${failures.length}`);
  process.exit(1);
}
console.log("PASS overlap and font-size checks at 390x844 and 1440x900");
