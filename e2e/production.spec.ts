import { expect, test } from "@playwright/test";

const publicPages = [
  { path: "/login", title: /sign in/i },
  { path: "/signup", title: /sign up|create account/i },
  { path: "/forgot-password", title: /password/i },
  { path: "/about", title: /about|wordmargin/i },
  { path: "/company", title: /company|wordmargin/i },
  { path: "/contact", title: /contact|wordmargin/i },
];

const protectedPaths = ["/", "/planner", "/reading", "/listening", "/settings"];

test.describe("public pages", () => {
  for (const { path, title } of publicPages) {
    test(`${path} loads`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.ok()).toBeTruthy();
      await expect(page).toHaveTitle(title);
    });
  }
});

test.describe("login page", () => {
  test("shows sign-in flow and signup link", async ({ page }) => {
    await page.goto("/login");

    await expect(page.getByRole("heading", { name: /welcome back/i })).toBeVisible();
    await expect(page.getByPlaceholder("you@email.com")).toBeVisible();
    await expect(page.getByRole("button", { name: /continue/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /create an account/i })).toBeVisible();

    await page.getByPlaceholder("you@email.com").fill("learner@example.com");
    await page.getByRole("button", { name: /continue/i }).click();

    await expect(page.getByPlaceholder("Password")).toBeVisible();
    await expect(page.getByRole("button", { name: /sign in/i })).toBeVisible();
  });
});

test.describe("auth middleware", () => {
  for (const path of protectedPaths) {
    test(`${path} redirects unauthenticated users to login`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login$/);
    });
  }
});

test.describe("api routes", () => {
  test("reject unauthenticated POST /api/ai/complete", async ({ request }) => {
    const response = await request.post("/api/ai/complete", {
      data: { prompt: "test", task: "lookup" },
    });
    expect(response.status()).toBe(401);
    await expect(response.json()).resolves.toEqual({ error: "Unauthorized" });
  });

  test("reject unauthenticated POST /api/listening/transcript", async ({ request }) => {
    const response = await request.post("/api/listening/transcript", {
      data: { url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" },
    });
    expect(response.status()).toBe(401);
    await expect(response.json()).resolves.toEqual({ error: "Unauthorized" });
  });

  test("reject unauthenticated GET /api/planner/activities", async ({ request }) => {
    const response = await request.get("/api/planner/activities?weekStart=2025-06-23");
    expect(response.status()).toBe(401);
    await expect(response.json()).resolves.toEqual({ error: "Unauthorized" });
  });
});
