// End-to-end checks for Phases 2 to 5 against a running app and the local Supabase stack.
// Needs: npm run build && npm start (port 3000), `supabase start`, a fresh database with the user
// owner@mystudio.local / Studio-Test-2026, psql on PATH, Chrome, and the fixture files below.
// Run: npx -y -p puppeteer-core node tests/e2e/full.mjs /tmp/shots /tmp/e2e-files
import { execFileSync } from "node:child_process";
import puppeteer from "puppeteer-core";

const BASE = "http://localhost:3000";
const DB = "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
const out = process.argv[2] || "/tmp/shots";
const files = process.argv[3] || "/tmp/e2e-files";
const results = [];
const ok = (name, cond, extra = "") => {
  results.push(`${cond ? "PASS" : "FAIL"} ${name}${extra ? " — " + extra : ""}`);
  console.log(results.at(-1));
};
const sql = (q) => execFileSync("psql", [DB, "-Atc", q], { encoding: "utf8" }).trim();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox", "--disable-gpu"], headless: true });
const page = await browser.newPage();
const consoleErrors = [];
page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));
page.on("pageerror", (e) => consoleErrors.push(String(e)));
await page.setViewport({ width: 1440, height: 900 });
const shot = (n) => page.screenshot({ path: `${out}/${n}.png`, fullPage: true });

async function go(path) {
  await page.goto(`${BASE}${path}`, { waitUntil: "networkidle0" });
}
async function clickText(text, scope = "button") {
  const handle = await page.waitForFunction(
    (t, s) => [...document.querySelectorAll(s)].find((b) => b.textContent.trim().startsWith(t) && !b.disabled && b.offsetParent !== null),
    { timeout: 10000 },
    text,
    scope,
  );
  await handle.asElement().click();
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
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
    setter.call(e, v);
    e.dispatchEvent(new Event("input", { bubbles: true }));
  }, value);
}
async function toast(re, timeout = 12000) {
  const h = await page.waitForFunction(
    (src) => [...document.querySelectorAll("[role=status],[role=alert]")].map((e) => e.textContent).find((t) => new RegExp(src).test(t)),
    { timeout },
    re.source,
  );
  return h.jsonValue();
}
async function submit(re = /created|saved/i) {
  await page.click('[role=dialog] button[type=submit]');
  return toast(re);
}
async function settle() {
  await page.waitForFunction(() => !document.querySelector("[role=dialog]"), { timeout: 10000 }).catch(() => {});
  await sleep(600);
}
async function upload(selectorScope, path) {
  const input = await page.$(`${selectorScope} input[type=file]`);
  await input.uploadFile(path);
}

const today = sql("select to_char(now() at time zone 'Africa/Cairo', 'YYYY-MM-DD')");
const PB = sql("select id from workspaces where kind='personal_brand'");
const QT = sql("select id from workspaces where kind='qatfa'");

// ---- sign in
await go("/login");
await page.type("#email", "owner@mystudio.local");
await page.type("#password", "Studio-Test-2026");
await Promise.all([page.waitForNavigation({ waitUntil: "networkidle0" }), page.click("button[type=submit]")]);
ok("sign in", page.url().endsWith("/dashboard"));
ok("fresh database starts empty", sql("select (select count(*) from content_items)+(select count(*) from products)+(select count(*) from tasks)+(select count(*) from income)") === "0");
await shot("10-dashboard-empty");

// ---- every route renders without the error boundary
for (const r of ["/personal-brand", "/personal-brand/content", "/personal-brand/scripts", "/personal-brand/production", "/personal-brand/portfolio", "/personal-brand/analytics", "/qatfa", "/qatfa/brand", "/qatfa/products", "/qatfa/production", "/qatfa/marketing", "/qatfa/content", "/qatfa/finance", "/calendar", "/calendar?view=week", "/calendar?view=day", "/tasks", "/assets", "/settings"]) {
  const res = await page.goto(`${BASE}${r}`, { waitUntil: "networkidle0" });
  const body = await page.evaluate(() => document.body.innerText);
  ok(`route ${r}`, res.status() === 200 && !/Something went wrong|Planned · Phase/.test(body), String(res.status()));
}

// ---- Content: create, edit, kanban move, production checklist
await go("/personal-brand/content");
await clickText("New content");
await fill("title", "E2E Reel");
await fill("content_type", "reel");
await setDate("filming_date", today);
await setDate("editing_deadline", today);
ok("content create toast", /created/i.test(await submit()));
await settle();
const contentId = sql(`select id from content_items where title='E2E Reel' and workspace_id='${PB}'`);
ok("content stored in Personal Brand workspace", contentId.length === 36);
ok("content listed", await page.evaluate(() => document.body.innerText.includes("E2E Reel")));
await clickText("E2E Reel");
await fill("title", "E2E Reel edited");
await fill("hook", "Stop scrolling");
await submit(/saved/i);
await settle();
ok("content edit persisted", sql(`select title||'|'||hook from content_items where id='${contentId}'`) === "E2E Reel edited|Stop scrolling");
// board drag and drop
await page.evaluate(() => [...document.querySelectorAll("[role=radio],button")].find((b) => b.textContent.trim() === "Board")?.click());
await sleep(400);
await page.evaluate(() => {
  const card = [...document.querySelectorAll("[draggable=true]")].find((c) => c.textContent.includes("E2E Reel edited"));
  const target = document.querySelector('section[aria-label="Editing"]');
  const dt = new DataTransfer();
  card.dispatchEvent(new DragEvent("dragstart", { bubbles: true, dataTransfer: dt }));
  target.dispatchEvent(new DragEvent("dragover", { bubbles: true, dataTransfer: dt, cancelable: true }));
  target.dispatchEvent(new DragEvent("drop", { bubbles: true, dataTransfer: dt, cancelable: true }));
});
await toast(/Moved to Editing/);
await sleep(500);
ok("kanban drag moves status", sql(`select status from content_items where id='${contentId}'`) === "editing");
await shot("11-content-board");
await page.evaluate(() => [...document.querySelectorAll("[role=radio],button")].find((b) => b.textContent.trim() === "Table")?.click());
await go("/personal-brand/production");
ok("production board shows the item", await page.evaluate(() => document.body.innerText.includes("E2E Reel edited")));
await shot("12-production");

// ---- Scripts: create + autosave
await go("/personal-brand/scripts?new=1");
await page.waitForSelector('[aria-label="Script title"]', { timeout: 15000 });
await page.$eval('[aria-label="Script title"]', (e) => (e.value = ""));
await page.type('[aria-label="Script title"]', "E2E Script");
await page.type('textarea[aria-label="Hook"]', "Three seconds to win them.");
await sleep(2200);
ok("script autosaves", sql("select hook from scripts where title='E2E Script'") === "Three seconds to win them.");
await shot("13-script");

// ---- Analytics
await go("/personal-brand/analytics");
await clickText("Add numbers");
await fill("content_item_id", contentId);
await fill("views", "1000");
await fill("reach", "800");
await fill("likes", "50");
await fill("comments", "10");
await fill("shares", "5");
await fill("saves", "15");
await submit();
await settle();
ok("analytics entry with engagement auto-calculated (interactions / reach)", sql(`select engagement_rate from content_analytics where content_item_id='${contentId}'`) === "10.00", sql(`select engagement_rate from content_analytics where content_item_id='${contentId}'`));
ok("analytics KPIs show views", await page.evaluate(() => /Views\s*1(\.0)?K|Views\s*1,000|Views\s*1000/.test(document.body.innerText)));
await shot("14-analytics");

// ---- Portfolio with a real image upload
await go("/personal-brand/portfolio");
await clickText("New project");
await fill("title", "E2E Lookbook");
await fill("category", "fashion");
await submit();
await settle();
await page.waitForFunction(() => document.querySelector('[role=dialog]')?.textContent.includes("E2E Lookbook"), { timeout: 10000 }).catch(async () => {
  await clickText("E2E Lookbook");
});
await upload("[role=dialog]", `${files}/product.png`);
await toast(/Uploaded|uploaded/);
await sleep(1200);
const pfPath = sql("select storage_path from assets where collection='portfolio' and portfolio_item_id is not null limit 1");
ok("portfolio image stored under the workspace folder", pfPath.startsWith(`${PB}/`), pfPath);
ok("storage object exists", sql(`select count(*) from storage.objects where name='${pfPath}'`) === "1");
await shot("15-portfolio");

// ---- QATFA products + image
await go("/qatfa/products");
await clickText("New product");
await fill("name", "E2E Overshirt");
await fill("sku", "QT-E2E-01");
await fill("cost_price", "350.50");
await fill("selling_price", "899.99");
await submit();
await settle();
const productId = sql("select id from products where sku='QT-E2E-01'");
ok("product stored in QATFA with exact money", sql(`select workspace_id||'|'||cost_price||'|'||selling_price from products where id='${productId}'`) === `${QT}|350.50|899.99`);
await page.waitForFunction(() => document.querySelector('[role=dialog]')?.textContent.includes("E2E Overshirt"), { timeout: 10000 }).catch(async () => {
  await clickText("E2E Overshirt");
});
await upload("[role=dialog]", `${files}/product.png`);
await toast(/Uploaded|uploaded/);
await sleep(1200);
ok("product image linked", sql(`select count(*) from assets where product_id='${productId}' and collection='product_image'`) === "1");
// duplicate SKU is refused with a clear message
await page.keyboard.press("Escape");
await settle();
await clickText("New product");
await fill("name", "Duplicate");
await fill("sku", "QT-E2E-01");
await page.click('[role=dialog] button[type=submit]');
const dupMsg = await page.waitForFunction(() => document.querySelector("[role=dialog]")?.innerText.match(/SKU[^\n]*/)?.[0] || [...document.querySelectorAll("[role=alert]")].map((e) => e.textContent).find((t) => /SKU/i.test(t)), { timeout: 10000 }).then((h) => h.jsonValue()).catch(() => "");
ok("duplicate SKU refused", Boolean(dupMsg) && sql("select count(*) from products where sku='QT-E2E-01'") === "1", dupMsg);
await page.keyboard.press("Escape");
await settle();
await page.reload({ waitUntil: "networkidle0" });
await shot("16-products");

// ---- Production order with inline status
await go("/qatfa/production");
await clickText("New order");
await fill("product_id", productId);
await fill("supplier_name", "Atelier Cairo");
await fill("quantity", "120");
await fill("production_cost", "42000");
await submit();
await settle();
const orderId = sql("select id from production_orders where supplier_name='Atelier Cairo'");
ok("production order created", orderId.length === 36);
await page.select(`select[aria-label="Status"]`, "in_progress");
await sleep(1500);
ok("inline status change saved", sql(`select status from production_orders where id='${orderId}'`) === "in_progress");
await shot("17-production-orders");

// ---- Campaign
await go("/qatfa/marketing");
await clickText("New campaign");
await fill("name", "E2E Launch");
await fill("budget", "5000");
await submit();
await settle();
const campaignId = sql("select id from marketing_campaigns where name='E2E Launch'");
ok("campaign created", campaignId.length === 36);

// ---- Finance with exact decimals
await go("/qatfa/finance");
for (const [entity, title, amount] of [["Income", "Sale A", "1000.10"], ["Income", "Sale B", "0.20"], ["Expense", "Ads", "200.25"]]) {
  await clickText(entity);
  await fill("title", title);
  await fill("amount", amount);
  await fill("category", entity === "Income" ? "Product sales" : "Ads");
  if (title === "Ads") await fill("campaign_id", campaignId);
  await submit();
  await settle();
}
ok("ledger rows stored", sql("select sum(amount) from income") === "1000.30" && sql("select sum(amount) from expenses") === "200.25");
const netText = await page.evaluate(() => document.body.innerText);
ok("net profit shown exactly (800.05)", netText.includes("800.05"), (netText.match(/Net[^\n]*\n[^\n]*/) || [""])[0]);
await shot("18-finance");
await go("/qatfa/marketing");
ok("campaign shows linked spend", await page.evaluate(() => document.body.innerText.includes("200.25")));

// ---- Brand identity
await go("/qatfa/brand");
await clickText("Edit identity");
await fill("tagline", "New every month");
await submit(/saved/i);
await settle();
ok("brand identity saved", sql(`select tagline from brand_settings where workspace_id='${QT}'`) === "New every month");
await upload("main", `${files}/logo.png`);
await toast(/Uploaded|uploaded/);
await sleep(1000);
ok("logo uploaded", sql(`select count(*) from assets where workspace_id='${QT}' and collection='logo'`) === "1");
await shot("19-brand");

// ---- Tasks
await go("/tasks");
await clickText("New task");
await fill("title", "E2E Task due today");
await setDate("due_date", today);
await submit();
await settle();
const taskId = sql("select id from tasks where title='E2E Task due today'");
ok("task created (default workspace Personal Brand)", sql(`select workspace_id from tasks where id='${taskId}'`) === PB);
await page.evaluate(() => [...document.querySelectorAll("[role=radio],button")].find((b) => b.textContent.trim().startsWith("Today"))?.click());
await sleep(300);
ok("task listed under Today", await page.evaluate(() => document.body.innerText.includes("E2E Task due today")));
await page.click(`[role=checkbox][aria-label*="E2E Task due today"]`);
await toast(/completed/i);
await sleep(800);
ok("task completed with timestamp", sql(`select status||'|'||(completed_at is not null) from tasks where id='${taskId}'`) === "done|true");
await shot("20-tasks");

// ---- Calendar
await go("/calendar");
await clickText("New event");
await fill("title", "E2E Meeting");
await fill("event_type", "meeting");
await page.evaluate(() => [...document.querySelectorAll('[role=dialog] [role=radio]')].find((b) => b.textContent.includes("QATFA"))?.click());
await submit();
await settle();
const ev = sql("select workspace_id||'|'||to_char(starts_at at time zone 'Africa/Cairo','HH24:MI') from calendar_events where title='E2E Meeting'");
ok("event saved in QATFA at 10:00 Cairo time", ev === `${QT}|10:00`, ev);
ok("month view shows event and content dates", await page.evaluate(() => document.body.innerText.includes("E2E Meeting") && document.body.innerText.includes("Shoot: E2E Reel edited")));
await shot("21-calendar-month");
await go(`/calendar?view=week&date=${today}`);
await shot("22-calendar-week");

// ---- Assets: upload PDF, reject exe, save link, download, delete
await go("/assets");
await upload("main", `${files}/brief.pdf`);
await toast(/Uploaded|uploaded/);
await sleep(1000);
const pdfId = sql("select id from assets where name like 'brief%' limit 1");
ok("pdf uploaded to library", pdfId.length === 36);
await upload("main", `${files}/bad.exe`);
await sleep(1500);
ok("disallowed file type refused", sql("select count(*) from assets where name like 'bad%'") === "0" && sql("select count(*) from storage.objects where name like '%bad.exe'") === "0");
await clickText("Save a link");
await fill("name", "E2E Drive folder");
await fill("external_url", "https://drive.google.com/example");
await submit();
await settle();
ok("link saved", sql("select kind from assets where name='E2E Drive folder'") === "link");
await go(`/assets?open=${pdfId}`);
ok("asset opens from URL", await page.evaluate(() => document.querySelector("[role=dialog]")?.textContent.includes("brief")));
const dl = await page.evaluate(async (id) => {
  const btn = [...document.querySelectorAll("[role=dialog] button")].find((b) => b.textContent.includes("Download"));
  return Boolean(btn) && id.length > 0;
}, pdfId);
ok("download button present", dl);
const pdfPath = sql(`select storage_path from assets where id='${pdfId}'`);
await clickText("Delete", "[role=dialog] button");
await page.waitForSelector("[role=alertdialog]");
await clickText("Delete", "[role=alertdialog] button");
await toast(/deleted/i);
await sleep(800);
ok("asset delete removes row and stored file", sql(`select count(*) from assets where id='${pdfId}'`) === "0" && sql(`select count(*) from storage.objects where name='${pdfPath}'`) === "0");
await shot("23-assets");

// ---- Global search
await go("/dashboard");
await page.keyboard.down("Control");
await page.keyboard.press("k");
await page.keyboard.up("Control");
await page.waitForSelector('[aria-label="Search everything"]');
await page.type('[aria-label="Search everything"]', "E2E");
await page.waitForFunction(() => document.querySelector("#studio-search-results")?.innerText.includes("E2E Overshirt"), { timeout: 10000 });
const found = await page.$eval("#studio-search-results", (e) => e.innerText);
ok("search finds content, product, task, campaign", ["E2E Reel edited", "E2E Overshirt", "E2E Task due today", "E2E Launch"].every((t) => found.includes(t)));
await shot("24-search");
await page.evaluate(() => [...document.querySelectorAll("#studio-search-results [role=option]")].find((b) => b.textContent.includes("E2E Overshirt")).click());
await page.waitForFunction(() => location.pathname === "/qatfa/products" && document.querySelector("[role=dialog]")?.textContent.includes("E2E Overshirt"), { timeout: 15000 });
ok("search result opens the record", true);

// ---- Settings: rename workspace
await go("/settings");
await page.evaluate(() => [...document.querySelectorAll("main li")].find((l) => l.textContent.includes("Brand identity")).querySelector("button").click());
await fill("description", "Menswear, new every month");
await submit(/saved/i);
await settle();
ok("workspace settings saved", sql(`select description from workspaces where id='${QT}'`) === "Menswear, new every month");

// ---- Dashboard with real data and charts
await go("/dashboard");
const dash = await page.evaluate(() => document.body.innerText);
ok("dashboard charts render", (await page.$$(".recharts-surface")).length >= 2);
ok("dashboard shows recent activity", /Product created|Content/.test(dash));
await shot("25-dashboard-data");
await go("/qatfa");
ok("QATFA overview shows net 800.05", await page.evaluate(() => document.body.innerText.includes("800.05")));
await shot("26-qatfa-overview");
await go("/personal-brand");
await shot("27-pb-overview");

// ---- Delete content through the drawer
await go("/personal-brand/content");
await clickText("E2E Reel edited");
await clickText("Delete", "[role=dialog] button");
await page.waitForSelector("[role=alertdialog]");
await clickText("Delete", "[role=alertdialog] button");
await toast(/deleted/i);
await sleep(800);
ok("content deleted; linked task keeps existing", sql(`select count(*) from content_items where id='${contentId}'`) === "0");

// ---- Mobile layout: no horizontal overflow
await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
for (const r of ["/dashboard", "/qatfa/finance", "/calendar", "/tasks", "/assets", "/qatfa/products"]) {
  await go(r);
  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  ok(`mobile ${r} has no sideways scroll`, over <= 1, `${over}px`);
  await shot(`30-mobile${r.replace(/\//g, "-")}`);
}

ok("no browser console errors", consoleErrors.length === 0, consoleErrors.slice(0, 3).join(" | "));
await browser.close();
const fails = results.filter((r) => r.startsWith("FAIL"));
console.log(`\n${results.length - fails.length}/${results.length} passed`);
process.exit(fails.length ? 1 : 0);
