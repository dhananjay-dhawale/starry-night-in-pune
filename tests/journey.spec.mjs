import { test, expect } from "@playwright/test";
const base =
  process.env.SITE_URL || "http://localhost:4328/starry-night-in-pune/";
test.use({ launchOptions: { args: ["--enable-unsafe-swiftshader"] } });
test.setTimeout(120000);
const errors = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (res) => {
    if (res.status() >= 400 && !res.url().includes("formspree"))
      errors.push(res.url());
  });
});
test.afterEach(() => expect(errors).toEqual([]));
test("ride from the study across the river, return from Chess Analytics and use places", async ({
  page: p,
}) => {
  await p.goto(base);
  await p.click("#sound");
  await expect
    .poll(() => p.locator("audio").evaluate((a) => a.currentTime))
    .toBeGreaterThan(0);
  await p.click("#enter");
  await p.click("#skip");
  await expect(p.locator("#ride")).toBeVisible();
  await p.keyboard.press("b");
  await expect(p.locator("#ride")).toContainText("Dismount");
  await p.keyboard.down("w");
  await expect(p.locator("#stop")).toHaveText("Mutha bridge", {
    timeout: 35000,
  });
  await expect(p.locator("#action")).toHaveText(/Chess Analytics/, {
    timeout: 35000,
  });
  await p.keyboard.up("w");
  await p.keyboard.press("e");
  await expect(p.locator("dialog")).toBeVisible();
  await p.goBack();
  await expect(p.locator("dialog")).not.toBeVisible();
  await expect(p.locator("#ride")).toContainText("Ride");
  await p.click("#day");
  await expect(p.locator("body")).toHaveClass(/day/);
  for (const [i, label] of [
    [1, "About"],
    [2, "Projects"],
    [4, "Contact"],
  ]) {
    await p.click("#menu");
    await p.click('[data-go="' + i + '"]');
    await expect(p.locator("#action")).toContainText(label);
    await p.click("#action");
    await expect(p.locator("dialog")).toBeVisible();
    await p.keyboard.press("Escape");
  }
});
test("phone, silent entry, study, keyboard and itinerary", async ({
  browser,
}) => {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: "reduce",
  });
  p.on("pageerror", (err) => errors.push(err.message));
  await p.goto(base);
  await p.tap("#enter");
  await p.tap("#cup");
  await p.tap("#computer");
  await expect(p.locator('dialog input[type="text"]')).toBeVisible({
    timeout: 12000,
  });
  await p.fill('dialog input[type="text"]', "help");
  await p.keyboard.press("Enter");
  await p.tap("#close");
  await p.tap("#skip");
  await p.tap("#ride");
  await expect(p.locator("#ride")).toContainText("Dismount");
  await p.tap("#ride");
  await expect(p.locator("#ride")).toContainText("Ride");
  await p.setViewportSize({ width: 844, height: 390 });
  await p.tap("#menu");
  await p.tap('[data-go="3"]');
  await p.tap("#action");
  await expect(p.locator("#chess-analytics")).toBeVisible();
  expect(await p.locator("audio").evaluate((a) => a.paused)).toBe(true);
  await p.close();
});
test("contact, photos, five projects, static route and resume", async ({
  page: p,
}) => {
  await p.goto(base + "portfolio/");
  expect(await p.locator("article").count()).toBe(5);
  expect(await p.locator("figure").count()).toBe(4);
  await p.route("https://formspree.io/**", (route) =>
    route.fulfill({ status: 400, body: "{}" }),
  );
  await p.fill("input[name=email]", "test@example.com");
  await p.fill("textarea", "Test only");
  await p.click("form button");
  await expect(p.locator("[role=status]")).toContainText("Could not");
  await p.route("https://formspree.io/**", (route) =>
    route.fulfill({ status: 200, body: "{}" }),
  );
  await p.click("form button");
  await expect(p.locator("[role=status]")).toContainText("Thank you");
  expect((await p.request.get(base + "resume.pdf")).ok()).toBeTruthy();
});
test("automatic intro and tour", async ({ page: p }) => {
  await p.goto(base);
  await p.click("#enter");
  await expect(p.locator("#world")).toBeVisible({ timeout: 16000 });
  await expect(p.locator("#action")).toBeVisible({ timeout: 25000 });
  await p.goto(base + "board/");
  await p.click('button[data-id="1"]');
  await expect(p.locator("#title")).toContainText("Chess");
});
test("no webgl", async ({ page: p }) => {
  await p.addInitScript(() => {
    const f = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (k, ...a) {
      return k.includes("webgl") ? null : f.call(this, k, ...a);
    };
  });
  await p.goto(base);
  await p.click("#enter");
  await p.click("#skip");
  await expect(p.locator("#chess-analytics")).toBeVisible();
});
test("painted study controls align in portrait by day and night", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 390, height: 844 });
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.goto(base);
  await p.click("#enter");
  for (const name of ["studytall", "sunroomtall"]) {
    await expect(p.locator("#desk")).toHaveCSS(
      "background-image",
      new RegExp(name),
    );
    await p.mouse.click(325, 592);
    await expect(p.locator("#message")).toContainText("coffee");
    await p.mouse.click(54, 532);
    await expect(p.locator("#terminal")).toBeVisible();
    await p.click("#close");
    await expect(p).toHaveURL(base);
    await expect
      .poll(() => p.evaluate(() => document.elementFromPoint(218, 574)?.id))
      .toBe("knight");
    if (name === "studytall") {
      await p.click("#menu");
      await p.click("#theme");
      await p.click("#close");
      await expect(p).toHaveURL(base);
    }
  }
  await p.mouse.click(218, 574);
  await expect(p).toHaveURL(/board\//);
});
test("unobstructed view, steering, and rapid place changes", async ({
  page: p,
}) => {
  await p.goto(base);
  await p.click("#enter");
  await p.click("#skip");
  await p.click("#quiet");
  await expect(p.locator("body")).toHaveClass(/quiet/);
  await p.keyboard.press("h");
  await expect(p.locator("body")).not.toHaveClass(/quiet/);
  await p.mouse.move(610, 330);
  await p.mouse.down();
  await p.mouse.move(850, 400, { steps: 6 });
  await p.mouse.up();
  await p.keyboard.down("a");
  await p.waitForTimeout(600);
  await p.keyboard.up("a");
  await p.click("#menu");
  await p.click('[data-go="4"]');
  await expect(p.locator("#stop")).toHaveText(/café/);
  await p.click("#menu");
  await p.click('[data-go="1"]');
  await expect(p.locator("#ride")).toContainText("Call bike");
  await p.click("#ride");
  await expect(p.locator("#ride")).toHaveText(/Ride/);
  await p.click("#ride");
  await expect(p.locator("#ride")).toHaveText(/Dismount/);
  await p.click("#menu");
  await p.click('[data-go="2"]');
  await expect(p.locator("#action")).toHaveText(/Projects/);
  await p.click("#action");
  await expect(p.locator("dialog")).toBeVisible();
  await p.goBack();
  await expect(p.locator("dialog")).toBeHidden();
  await p.click("#ride");
  await expect(p.locator("#ride")).toContainText("Ride");
});
