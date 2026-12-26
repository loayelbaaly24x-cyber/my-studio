// Browser checks for Phase 1. Needs a running app (npm run build && npm start), the local
// Supabase stack with a user owner@mystudio.local / Studio-Test-2026, and Chrome.
// Run: npx -y -p puppeteer-core node tests/e2e/phase1.mjs /tmp/shots empty
import puppeteer from "puppeteer-core";
const BASE = "http://localhost:3000";
const out = process.argv[2] || "/tmp/shots";
const phase = process.argv[3] || "empty";
const results = [];
const ok = (name, cond, extra = "") => { results.push(`${cond ? "PASS" : "FAIL"} ${name}${extra ? " — " + extra : ""}`); };
const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox", "--disable-gpu"], headless: true });
const page = await browser.newPage();
const consoleErrors = [];
page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });
page.on("pageerror", (e) => consoleErrors.push(String(e)));
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
const shot = (n) => page.screenshot({ path: `${out}/${n}.png`, fullPage: true });

if (phase === "empty") {
  await page.goto(`${BASE}/dashboard`, { waitUntil: "networkidle0" });
  ok("signed-out visit redirects to login", page.url().includes("/login?next=%2Fdashboard"), page.url());
  await shot("01-login");
  await page.type("#email", "owner@mystudio.local");
  await page.type("#password", "wrong-password");
  await page.click("button[type=submit]");
  await page.waitForFunction(() => document.querySelector("[aria-live]")?.textContent?.length > 0, { timeout: 10000 });
  const err = await page.$eval("[aria-live]", (e) => e.textContent);
  ok("wrong password shows error", /don't match/.test(err), err);
  await shot("02-login-error");
}

// sign in
if (!page.url().includes("/login")) await page.goto(`${BASE}/login`, { waitUntil: "networkidle0" });
await page.$eval("#password", (e) => (e.value = ""));
await page.$eval("#email", (e) => (e.value = ""));
await page.type("#email", "owner@mystudio.local");
await page.type("#password", "Studio-Test-2026");
await Promise.all([page.waitForNavigation({ waitUntil: "networkidle0" }), page.click("button[type=submit]")]);
ok("correct password signs in and returns to dashboard", page.url().endsWith("/dashboard"), page.url());
await page.waitForFunction(() => /Active projects/.test(document.body.innerText), { timeout: 15000 });
await shot(`03-dashboard-${phase}`);

if (phase === "empty") {
  const routes = ["/personal-brand","/personal-brand/content","/personal-brand/scripts","/personal-brand/production","/personal-brand/portfolio","/personal-brand/analytics","/qatfa","/qatfa/brand","/qatfa/products","/qatfa/production","/qatfa/marketing","/qatfa/content","/qatfa/finance","/calendar","/tasks","/assets","/settings"];
  for (const r of routes) {
    const res = await page.goto(`${BASE}${r}`, { waitUntil: "networkidle0" });
    const h1 = await page.$eval("h1", (e) => e.textContent).catch(() => "");
    ok(`route ${r}`, res.status() === 200 && h1 && !/Something went wrong/.test(h1), `${res.status()} "${h1}"`);
  }
  await page.goto(`${BASE}/qatfa/products`, { waitUntil: "networkidle0" });
  await shot("04-qatfa-planned");
  // workspace switcher
  await page.click('button[aria-haspopup="listbox"]');
  await shot("05-switcher-open");
  await Promise.all([page.waitForNavigation({ waitUntil: "networkidle0" }), page.click('[role=option]:not([aria-selected=true])')]);
  ok("workspace switcher navigates", page.url().endsWith("/personal-brand"), page.url());
  // collapse
  await page.goto(`${BASE}/dashboard`, { waitUntil: "networkidle0" });
  await page.click('button[aria-label="Collapse sidebar"]');
  await new Promise((r) => setTimeout(r, 400));
  await shot("06-dashboard-collapsed");
  await page.reload({ waitUntil: "networkidle0" });
  const collapsed = await page.evaluate(() => document.documentElement.dataset.sidebar);
  ok("collapsed sidebar persists after reload", collapsed === "collapsed");
  await page.click('button[aria-label="Expand sidebar"]');
  // settings save
  await page.goto(`${BASE}/settings`, { waitUntil: "networkidle0" });
  await page.$eval("#display_title", (e) => (e.value = ""));
  await page.type("#display_title", "Videographer · Editor · Model");
  await page.click("form button[type=submit]");
  await page.waitForFunction(() => /Profile saved/.test(document.body.innerText), { timeout: 10000 }).catch(() => {});
  ok("profile saves through server action", await page.evaluate(() => /Profile saved/.test(document.body.innerText)));
  await shot("07-settings");
  // mobile
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  await page.goto(`${BASE}/dashboard`, { waitUntil: "networkidle0" });
  await shot("08-mobile-dashboard");
  await page.click('button[aria-label="Open navigation"]');
  await new Promise((r) => setTimeout(r, 300));
  await page.screenshot({ path: `${out}/09-mobile-drawer.png` });
  await page.setViewport({ width: 834, height: 1112, deviceScaleFactor: 1 });
  await page.goto(`${BASE}/dashboard`, { waitUntil: "networkidle0" });
  await shot("10-tablet-dashboard");
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  // sign out
  await page.goto(`${BASE}/settings`, { waitUntil: "networkidle0" });
  await Promise.all([page.waitForNavigation({ waitUntil: "networkidle0" }), page.click('form[action="/auth/signout"] button')]);
  ok("sign out returns to login", page.url().includes("/login"), page.url());
  await page.goto(`${BASE}/settings`, { waitUntil: "networkidle0" });
  ok("after sign out, protected pages redirect", page.url().includes("/login"), page.url());
}
ok("no browser console errors", consoleErrors.length === 0, consoleErrors.slice(0, 3).join(" | "));
console.log(results.join("\n"));
await browser.close();
