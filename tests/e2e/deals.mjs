// End-to-end checks for Personal Brand > Clients & collabs (client deals).
// Needs the app on :3000, the local Supabase stack and the owner@mystudio.local user.
// Run: npx -y -p puppeteer-core node tests/e2e/deals.mjs /tmp/shots
import { execFileSync } from "node:child_process";
import puppeteer from "puppeteer-core";

const BASE = "http://localhost:3000";
const DB = "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
const out = process.argv[2] || "/tmp/shots";
const results = [];
const ok = (name, cond, extra = "") => {
  results.push(cond);
  console.log(`${cond ? "PASS" : "FAIL"} ${name}${extra ? " — " + extra : ""}`);
};
const sql = (q) => execFileSync("psql", [DB, "-Atc", q], { encoding: "utf8" }).trim();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const addDays = (iso, n) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);

const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox", "--disable-gpu"], headless: true });
const page = await browser.newPage();
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(String(e)));
await page.setViewport({ width: 1440, height: 900 });
const go = (path) => page.goto(`${BASE}${path}`, { waitUntil: "networkidle0" });
async function toast(re, timeout = 12000) {
  const h = await page.waitForFunction(
    (src) => [...document.querySelectorAll("[role=status],[role=alert]")].map((e) => e.textContent).find((t) => new RegExp(src).test(t)),
    { timeout },
    re.source,
  );
  return h.jsonValue();
}
async function fill(name, value) {
  const sel = `[role=dialog] #f-${name}`;
  await page.waitForSelector(sel, { timeout: 10000 });
  const tag = await page.$eval(sel, (e) => e.tagName);
  if (tag === "SELECT") await page.select(sel, value);
  else {
    await page.$eval(sel, (e) => (e.value = ""));
    await page.type(sel, value);
  }
}
async function setDate(name, value) {
  await page.$eval(`[role=dialog] #f-${name}`, (e, v) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(e, v);
    e.dispatchEvent(new Event("input", { bubbles: true }));
  }, value);
}
const settle = async () => {
  await page.waitForFunction(() => !document.querySelector("[role=dialog]"), { timeout: 10000 }).catch(() => {});
  await sleep(600);
};

const today = sql("select to_char(now() at time zone 'Africa/Cairo', 'YYYY-MM-DD')");
sql("delete from client_deals");

await go("/login");
await page.type("#email", "owner@mystudio.local");
await page.type("#password", "Studio-Test-2026");
await Promise.all([page.waitForNavigation({ waitUntil: "networkidle0" }), page.click("button[type=submit]")]);

// Sidebar link
await go("/personal-brand");
ok("sidebar has Clients & collabs", await page.$('a[href="/personal-brand/clients"]') !== null);

// Empty state, then create
await go("/personal-brand/clients");
ok("empty state shown", (await page.content()).includes("No client deals yet"));
await page.click("button:has(svg.lucide-plus)");
await fill("name", "@perfume.cairo");
await fill("title", "Winter perfume reel");
await fill("deal_type", "paid_and_gift");
await fill("amount", "5000");
await fill("amount_paid", "2000.50");
await fill("gift_details", "2 perfumes");
await fill("videos_count", "2");
await fill("photos_count", "10");
await fill("stories_count", "3");
await setDate("shoot_date", addDays(today, 1));
await setDate("deadline", addDays(today, 5));
await page.click("[role=dialog] button[type=submit]");
await toast(/created/i);
await settle();
const row = sql("select name, deal_type, amount, amount_paid, videos_count, photos_count, stories_count, shoot_date, deadline, status from client_deals");
ok("deal saved with every field", row === `@perfume.cairo|paid_and_gift|5000.00|2000.50|2|10|3|${addDays(today, 1)}|${addDays(today, 5)}|new`, row);
const body = await page.evaluate(() => document.body.innerText);
ok("card shows balance owed", body.includes("2,999.50") && /still owed/.test(body));
ok("card shows deliverables", body.includes("2 videos") && body.includes("10 photos") && body.includes("3 stories"));
ok("totals tile shows received 2,000.50", body.includes("2,000.50"));

// Dates in the wrong order are refused
await page.click("button:has(svg.lucide-plus)");
await fill("name", "Bad dates");
await setDate("shoot_date", addDays(today, 5));
await setDate("deadline", addDays(today, 1));
await page.click("[role=dialog] button[type=submit]");
const err = await toast(/date/i).catch(() => "");
ok("deadline before shoot date refused", sql("select count(*) from client_deals where name = 'Bad dates'") === "0", err);
await page.keyboard.press("Escape");
await settle();

// Gift-only deal: no amount
await go("/personal-brand/clients");
await page.click("button:has(svg.lucide-plus)");
await fill("name", "Sneaker shop");
await fill("deal_type", "gift");
await fill("gift_details", "Sneakers size 43");
await fill("videos_count", "1");
await page.click("[role=dialog] button[type=submit]");
await toast(/created/i);
await settle();
ok("gift-only deal saved with no amount", sql("select coalesce(amount::text,'null') || '|' || amount_paid from client_deals where name = 'Sneaker shop'") === "null|0.00");

// Unpaid view and mark as paid
await page.evaluate(() => [...document.querySelectorAll("button")].find((b) => b.textContent.trim().startsWith("Unpaid"))?.click());
await sleep(300);
const unpaidText = await page.evaluate(() => document.querySelector("main")?.innerText ?? document.body.innerText);
ok("Unpaid view lists only the deal with money owed", unpaidText.includes("@perfume.cairo") && !unpaidText.includes("Sneaker shop"));
await page.evaluate(() => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === "Mark as paid")?.click());
await toast(/fully paid/i);
await sleep(800);
ok("mark as paid sets paid = agreed", sql("select amount_paid from client_deals where name = '@perfume.cairo'") === "5000.00");

// Inline status change
await page.evaluate(() => [...document.querySelectorAll("button")].find((b) => b.textContent.trim().startsWith("All"))?.click());
await sleep(300);
const id = sql("select id from client_deals where name = '@perfume.cairo'");
await page.select(`article select[aria-label="Status"]`, "confirmed");
await sleep(1500);
ok("status changes from the card", sql(`select status from client_deals where id = '${id}'`) === "confirmed");

// Shows up elsewhere
await go(`/calendar?view=week&date=${addDays(today, 1)}`);
let text = await page.evaluate(() => document.body.innerText);
ok("calendar shows the client shoot", text.includes("Client shoot: @perfume.cairo"));
await go("/personal-brand");
text = await page.evaluate(() => document.body.innerText);
ok("Personal Brand overview lists client work", text.includes("Client work") && text.includes("@perfume.cairo"));
await go("/dashboard");
ok("activity log records the deal", sql("select count(*) from activity_log where entity_type = 'client_deals'") >= "2");

// Open from search link
await go(`/personal-brand/clients?open=${id}`);
ok("?open= opens the edit drawer", (await page.$("[role=dialog] #f-name")) !== null);
await page.keyboard.press("Escape");
await settle();

// Edit, then delete
await go(`/personal-brand/clients?open=${id}`);
await fill("photos_count", "12");
await page.click("[role=dialog] button[type=submit]");
await toast(/saved/i);
await settle();
ok("edit saved", sql(`select photos_count from client_deals where id = '${id}'`) === "12");
await page.screenshot({ path: `${out}/clients-en.png`, fullPage: true });

// Arabic
await page.setCookie({ name: "studio-lang", value: "ar", url: BASE });
await go("/personal-brand/clients");
const ar = await page.evaluate(() => ({ dir: document.documentElement.dir, ov: document.documentElement.scrollWidth - innerWidth, h1: document.querySelector("h1")?.textContent }));
ok("Arabic page is right to left with no sideways scroll", ar.dir === "rtl" && ar.ov <= 0 && ar.h1 === "العملاء والتعاونات", JSON.stringify(ar));
await page.screenshot({ path: `${out}/clients-ar.png`, fullPage: true });
await page.setViewport({ width: 390, height: 844, isMobile: true });
await go("/personal-brand/clients");
const mob = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
ok("phone screen has no sideways scroll", mob <= 0, `${mob}px`);
await page.screenshot({ path: `${out}/clients-ar-mobile.png`, fullPage: true });
await page.setViewport({ width: 1440, height: 900 });
await page.setCookie({ name: "studio-lang", value: "en", url: BASE });

await go(`/personal-brand/clients?open=${id}`);
await page.evaluate(() => [...document.querySelectorAll("[role=dialog] button")].find((b) => b.textContent.trim() === "Delete")?.click());
await sleep(300);
await page.evaluate(() => [...document.querySelectorAll("[role=alertdialog] button, [role=dialog] button")].reverse().find((b) => b.textContent.trim() === "Delete")?.click());
await toast(/deleted/i);
ok("delete removes the deal", sql(`select count(*) from client_deals where id = '${id}'`) === "0");

ok("no browser console errors", errors.length === 0, errors.slice(0, 3).join(" | "));
await browser.close();
const passed = results.filter(Boolean).length;
console.log(`\n${passed}/${results.length} passed`);
process.exit(passed === results.length ? 0 : 1);
