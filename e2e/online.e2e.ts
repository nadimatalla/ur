import { expect, test, type Browser, type Page } from '@playwright/test';

declare global {
  interface Window {
    testSockets: WebSocket[];
  }
}

/** Opens the game in its own browser, as a new guest. */
const newGuest = async (browser: Browser): Promise<Page> => {
  const context = await browser.newContext();
  await context.addInitScript(() => {
    window.testSockets = [];
    window.WebSocket = class extends WebSocket {
      constructor(url: string | URL, protocols?: string | string[]) {
        super(url, protocols);
        window.testSockets.push(this);
      }
    };
  });
  const page = await context.newPage();
  await page.goto('/');
  await page.getByLabel('Sign in as guest').click();
  await expect(page.getByLabel('Sign in as guest')).toBeHidden();
  return page;
};

/** One guest makes a private game and the other joins with its code. */
const startPrivateMatch = async (browser: Browser) => {
  const [host, guest] = await Promise.all([newGuest(browser), newGuest(browser)]);
  await Promise.all([host, guest].map((page) => page.goto('/lobby?mode=online')));

  await host.getByText(/^finkel rules$/i).click();
  const set = host.getByText(/^set$/i);
  if (await set.count()) await set.click();
  await host.getByText(/^private$/i).click();
  await host.getByText(/^create match$/i).last().click();
  const code = await host.getByText(/^[A-Z0-9]{8}$/).first().innerText();

  await guest.getByPlaceholder('Enter code').fill(code);
  await guest.getByText(/^join game$/i).click();
  await guest.waitForURL(/match/);
  await host.getByText(/^start game$/i).click();
  await host.waitForURL(/match/);
  return { host, guest };
};

const opponentLeft = (page: Page) => page.getByText(/^Opponent disconnected\. Holding/);

test('refreshing the page or losing the connection does not end the match', async ({ browser }) => {
  const { host, guest } = await startPrivateMatch(browser);
  await host.waitForTimeout(3_000);

  await guest.reload();
  await host.evaluate(() => window.testSockets.forEach((socket) => socket.close()));
  // Both are back within a few seconds. A player who isn't would be reported and lose after 15.
  await host.waitForTimeout(5_000);
  for (let second = 0; second < 15; second += 1) {
    await expect(opponentLeft(host)).toBeHidden();
    await expect(opponentLeft(guest)).toBeHidden();
    await host.waitForTimeout(1_000);
  }
  await expect(host.getByText('Victory', { exact: true })).toBeHidden();
  await expect(guest.getByText('Victory', { exact: true })).toBeHidden();
});

test('a player whose opponent leaves wins, and the page then stays connected', async ({ browser }) => {
  const { host, guest } = await startPrivateMatch(browser);
  await host.waitForTimeout(3_000);

  await guest.context().close();
  await expect(opponentLeft(host)).toBeVisible();
  await expect(host.getByText('Victory', { exact: true })).toBeVisible({ timeout: 40_000 });

  const socketsAtEnd = await host.evaluate(() => window.testSockets.length);
  await host.waitForTimeout(3_000);
  expect(await host.evaluate(() => window.testSockets.length)).toBe(socketsAtEnd);
});
