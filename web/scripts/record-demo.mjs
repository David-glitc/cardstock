import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";

const base = process.env.DEMO_URL || "http://localhost:3000";
await mkdir("videos", { recursive: true });

const browser = await chromium.launch({ args: ["--no-sandbox"] });
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  recordVideo: { dir: "videos", size: { width: 1440, height: 900 } },
});
const page = await context.newPage();
page.setDefaultTimeout(60_000);

async function shot(name) {
  await page.screenshot({ path: `videos/${name}.png`, fullPage: false });
}

async function connect(p) {
  const btn = p.getByRole("button", { name: /^Connect wallet$/ });
  if (await btn.count()) {
    await btn.click();
    await p.getByRole("button", { name: /Demo wallet/i }).click();
    await p.waitForTimeout(800);
  }
}

try {
  await page.goto(base, { waitUntil: "networkidle" });
  await connect(page);
  await shot("01-home");

  await page.getByRole("link", { name: /Make a card/i }).first().click();
  await page.waitForURL(/\/create/);
  await connect(page);
  await page.getByRole("button", { name: "$25" }).click();
  await page.getByPlaceholder("gm. for you.").fill("for you. gm.");
  await shot("02-create");

  const mintBtn = page.getByRole("button", { name: /^Mint card/ });
  await mintBtn.click();
  await page.getByText(/is yours\./).waitFor();
  const success = await page.locator("h1").first().innerText();
  const id = Number(success.match(/#(\d+)/)?.[1] || "0");
  console.log("minted", id);
  await shot("03-minted");

  await page.getByRole("button", { name: /Gift this card/i }).click();
  await page.getByPlaceholder("pick a secret phrase").fill("base-maxxing");
  await page.getByRole("button", { name: /Put card in escrow/i }).click();
  await page.getByText("Claim link").waitFor();
  await shot("04-gifted");

  const gift = await context.newPage();
  gift.setDefaultTimeout(60_000);
  await gift.goto(`${base}/gift/${id}`, { waitUntil: "networkidle" });
  await connect(gift);
  console.log("gift url", gift.url(), "inputs", await gift.locator("input").count());
  await gift.locator('input[placeholder="secret phrase"]').waitFor({ state: "visible" });
  await gift.getByPlaceholder("secret phrase").fill("base-maxxing");
  await gift.getByRole("button", { name: /Claim card/i }).click();
  await gift.waitForURL(/\/card\/\d+/);
  await gift.screenshot({ path: "videos/05-claimed.png" });
  await gift.close();

  await page.goto(`${base}/treasury`, { waitUntil: "networkidle" });
  await connect(page);
  await shot("06-treasury");
  const dist = page.getByRole("button", { name: /Swap into .* & distribute/i }).first();
  if (await dist.count()) {
    await dist.click();
    await page.getByText(/Swapped .* USDC into/).waitFor();
    await shot("07-distributed");
  }

  await page.goto(`${base}/build`, { waitUntil: "networkidle" });
  await shot("08-build");

  const metrics = await (await page.request.get(`${base}/api/metrics`)).json();
  console.log("metrics", JSON.stringify(metrics).slice(0, 400));
} finally {
  await context.close();
  await browser.close();
}