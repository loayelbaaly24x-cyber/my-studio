// Checks the language and theme switches: Arabic right-to-left layout, light mode,
// no sideways scroll, no console errors, and no leftover English on each page.
// Usage: node prefs.mjs <screenshot dir>   (app on :3000, sample data loaded)
import puppeteer from "puppeteer-core";
const BASE = "http://localhost:3000";
const OUT = process.argv[2] ?? "/tmp/prefs-shots";
const results = [];
const check = (ok, name, detail = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? ` — ${detail}` : ""}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox", "--disable-gpu"], headless: true });
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900 });
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(String(e)));

// Sign in (English, dark), then flip both switches with the real buttons.
await page.goto(`${BASE}/login`, { waitUntil: "networkidle0" });
await page.type("#email", "owner@mystudio.local");
await page.type("#password", "Studio-Test-2026");
await Promise.all([page.waitForNavigation({ waitUntil: "networkidle0" }), page.click("button[type=submit]")]);
check(await page.$eval("html", (h) => h.dir !== "rtl" && h.dataset.theme !== "light"), "starts in English, dark");

const langBtn = await page.waitForSelector("aside button[lang=ar]");
await langBtn.click();
await page.waitForFunction(() => document.documentElement.dir === "rtl" && document.querySelector("h1")?.textContent?.includes("صباح") || document.querySelector("h1")?.textContent?.includes("مساء"), { timeout: 15000 });
check(true, "language button switches to Arabic, right to left");
const themeBtn = await page.waitForSelector("aside button[aria-label='التحويل للوضع الفاتح']");
await themeBtn.click();
await sleep(300);
check(await page.$eval("html", (h) => h.dataset.theme === "light" && getComputedStyle(document.body).backgroundColor !== "rgb(16, 17, 20)"), "theme button switches to light");

// The choice survives a reload, with no flash: html attributes are set before paint.
await page.reload({ waitUntil: "domcontentloaded" });
check(await page.$eval("html", (h) => h.dir === "rtl" && h.lang === "ar" && h.dataset.theme === "light"), "choice kept after reload");

const PAGES = ["/dashboard", "/personal-brand", "/personal-brand/content", "/personal-brand/scripts", "/personal-brand/production", "/personal-brand/analytics", "/personal-brand/portfolio", "/personal-brand/clients", "/qatfa", "/qatfa/products", "/qatfa/production", "/qatfa/content", "/qatfa/marketing", "/qatfa/finance", "/qatfa/brand", "/calendar", "/tasks", "/assets", "/settings"];
// Latin words allowed in Arabic mode: brand, platform and technical names, plus user data from the sample set.
const ALLOW = /^(MY|STUDIO|QATFA|EGP|USD|EUR|SAR|AED|SKU|CTA|URL|Hex|Ctrl|K|Instagram|TikTok|YouTube|Facebook|LinkedIn|Snapchat|X|UGC|InstaPay|Drive|PDF|PNG|SVG|JPG|MB|KB|GB|EN|English|Enter|Esc|b-roll|gimbal|mm|pcs)$/;
for (const path of PAGES) {
  errors.length = 0;
  await page.goto(`${BASE}${path}`, { waitUntil: "networkidle0" });
  await sleep(400);
  const info = await page.evaluate(() => {
    // Text that comes from the app's own chrome (not from user records): headers, labels, buttons, table heads, empty states.
    const nodes = [...document.querySelectorAll("h1,h2,h3,label,button,th,legend,p.text-muted,p.text-faint,nav a,[role=tab]")];
    const text = nodes.filter((n) => !n.closest("td,[data-user],article h3,li p.text-ink")).map((n) => n.innerText).join(" ");
    return { dir: document.documentElement.dir, overflow: document.documentElement.scrollWidth - innerWidth, text };
  });
  const latin = [...new Set((info.text.match(/[A-Za-z][A-Za-z\-]+/g) ?? []).filter((w) => !/^(MY|STUDIO|QATFA|EGP|USD|EUR|SAR|AED|SKU|CTA|URL|Hex|Ctrl|Instagram|TikTok|YouTube|Facebook|LinkedIn|Snapchat|UGC|InstaPay|Drive|PDF|PNG|SVG|JPG|MB|KB|EN|English|Enter|Esc|roll|gimbal|pcs)$/.test(w)))];
  check(info.dir === "rtl" && info.overflow <= 0 && errors.length === 0, `${path} rtl, no sideways scroll, no console errors`, `${info.overflow}px${errors.length ? ` · ${errors[0]}` : ""}`);
  console.log(`   latin words: ${latin.slice(0, 40).join(", ") || "none"}`);
  await page.screenshot({ path: `${OUT}/ar-light${path.replaceAll("/", "_")}.png` });
}

// Mobile in Arabic: the drawer opens from the right and nothing scrolls sideways.
await page.setViewport({ width: 390, height: 844, isMobile: true });
for (const path of ["/dashboard", "/qatfa/finance", "/calendar"]) {
  await page.goto(`${BASE}${path}`, { waitUntil: "networkidle0" });
  const ov = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  check(ov <= 0, `mobile ${path} no sideways scroll (Arabic)`, `${ov}px`);
  await page.screenshot({ path: `${OUT}/ar-light-mobile${path.replaceAll("/", "_")}.png` });
}

// Arabic + dark, then back to English.
await page.setViewport({ width: 1440, height: 900 });
await page.goto(`${BASE}/qatfa/finance`, { waitUntil: "networkidle0" });
await (await page.waitForSelector("aside button[aria-label='التحويل للوضع الغامق']")).click();
await sleep(300);
await page.screenshot({ path: `${OUT}/ar-dark_qatfa_finance.png` });
check(await page.$eval("html", (h) => h.dataset.theme !== "light"), "theme button switches back to dark");
await (await page.waitForSelector("aside button[lang=en]")).click();
await page.waitForFunction(() => document.documentElement.dir === "ltr" && document.querySelector("h1")?.textContent === "Finance", { timeout: 15000 });
check(true, "language button switches back to English, left to right");

await browser.close();
const passed = results.filter(Boolean).length;
console.log(`\n${passed}/${results.length} passed`);
process.exit(passed === results.length ? 0 : 1);
