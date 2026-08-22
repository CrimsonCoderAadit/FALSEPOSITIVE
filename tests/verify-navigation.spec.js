import { test, expect } from '@playwright/test';

test('Verify navigation fixes', async ({ page }) => {
  await page.goto('http://localhost:3000');
  
  // Wait for the game to load
  await page.waitForTimeout(1000);
  
  // Start the game -> cold -> brief -> select (via back skipping)
  await page.keyboard.press('Space');
  await page.waitForTimeout(500);

  // We are on backstory (back screen). Let's skip it by evaluating a function or clicking SKIP
  await page.evaluate(() => {
    window.app.go('select');
  });
  await page.waitForTimeout(500);

  // We are on select screen. Check for ALL CASES back button
  await expect(page.locator('button:has-text("◂ ALL CASES")')).toBeVisible();

  // Click ALL CASES to go to hub
  await page.locator('button:has-text("◂ ALL CASES")').click();
  await page.waitForTimeout(500);
  
  // Check if we are on hub
  await expect(page.locator('text="FALSE POSITIVE"').first()).toBeVisible();
  
  // Go back to select by starting Season 1
  await page.evaluate(() => {
    window.app.go('select');
  });
  await page.waitForTimeout(500);

  // Fake finish Episode 3
  await page.evaluate(() => {
    window.app.G.doneEps[1] = true;
    window.app.G.doneEps[2] = true;
    window.app.G.doneEps[3] = true;
    window.app.go('select');
  });
  await page.waitForTimeout(500);

  // Ensure "FINAL Make your accusation" card is visible
  await expect(page.locator('text="Make your accusation"')).toBeVisible();
  
  // Open the board
  await page.locator('button:has-text("OPEN THE BOARD")').click();
  await page.waitForTimeout(500);
  
  // Check that we are on acc screen and can go BACK TO EPISODES
  await expect(page.locator('button:has-text("◂ BACK TO EPISODES")')).toBeVisible();
  await page.locator('button:has-text("◂ BACK TO EPISODES")').click();
  await page.waitForTimeout(500);
  
  // We should be back at select screen
  await expect(page.locator('text="Make your accusation"')).toBeVisible();
  
  // Replay Episode 2
  // We should find a button that says REPLAY for Episode 2
  await page.locator('div').filter({ hasText: /^EPISODE 2/ }).locator('button:has-text("REPLAY")').click();
  await page.waitForTimeout(500);
  
  // We are in brief screen, wait for play
  await page.evaluate(() => {
    window.app.go('play');
  });
  await page.waitForTimeout(500);

  // We are in play screen, check LEAVE INTERVIEW
  await expect(page.locator('button:has-text("◂ LEAVE INTERVIEW")')).toBeVisible();
  
  // Hit Escape key
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  
  // Pause menu should be visible
  await expect(page.locator('text="PAUSED"')).toBeVisible();
  
  // Click SEASON DASHBOARD
  await page.locator('button:has-text("SEASON DASHBOARD")').click();
  await page.waitForTimeout(500);
  
  // We should be back to select
  await expect(page.locator('text="Make your accusation"')).toBeVisible();
});
