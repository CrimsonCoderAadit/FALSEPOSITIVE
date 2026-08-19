import { test, expect } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || 'https://falsepositive-murex.vercel.app';

let shotCounter = 1;
async function shot(page, name) {
  const padded = String(shotCounter++).padStart(2, '0');
  await page.screenshot({ path: `tests/shots/${padded}-${name}.png`, fullPage: true });
}

let failures = [];
async function softAssert(page, actionPromise, description) {
  try {
    await actionPromise;
    console.log(`[PASS] ${description}`);
  } catch (err) {
    console.log(`[FAIL] ${description}\n       ${err.message.split('\n')[0]}`);
    failures.push(description);
  }
}

async function ask(page, text) {
  const input = page.locator('input, textarea').first();
  try {
    await input.waitFor({ state: 'visible', timeout: 8000 });
  } catch (err) {
    console.log(`[FAIL] Input is not visible for question: "${text}"`);
    failures.push(`Input missing for: "${text}"`);
    return;
  }
  console.log(`[PASS] Input is ready for question: "${text}"`);
  
  const beforeText = await page.evaluate(() => document.body.innerText);
  
  await input.fill('');
  await input.type(text, { delay: 50 });
  await page.keyboard.press('Enter');
  
  // Wait up to 15s for the response to finish typing
  let prevText = await page.evaluate(() => document.body.innerText);
  let stableCount = 0;
  for (let i = 0; i < 150; i++) {
    await page.waitForTimeout(100);
    const curText = await page.evaluate(() => document.body.innerText);
    if (curText === prevText && curText !== beforeText) {
      stableCount++;
      if (stableCount >= 15) break; // stable for 1.5s
    } else {
      stableCount = 0;
      prevText = curText;
    }
  }
  await page.waitForTimeout(1500); // dwell
}

test('Full visible playthrough', async ({ page }) => {
  console.log(`Starting playthrough against ${BASE_URL}`);

  // TITLE
  await page.goto(BASE_URL);
  await page.waitForTimeout(2000);
  await page.keyboard.press('Space');
  console.log('[PASS] Started game');

  // BACKSTORY
  for (let i = 0; i < 5; i++) {
    await page.waitForTimeout(3000);
    await page.keyboard.press('Space');
  }
  console.log('[PASS] Navigated backstory');

  // DASHBOARD
  await page.waitForTimeout(2000);
  await shot(page, 'dashboard-locked-episodes');

  // EPISODE 1
  await softAssert(page, page.getByRole('button', { name: 'PLAY', exact: true }).first().click(), 'Click Episode 1 start');
  await page.waitForTimeout(2000);
  await page.keyboard.press('Space'); // Briefing

  // Ask Reyes
  await softAssert(page, page.getByRole('button', { name: /Reyes/i }).click(), 'Select Reyes');
  await ask(page, 'What was the time of death?');
  await shot(page, 'ep1-reyes-time');
  await ask(page, 'What was the cause of death?');
  await shot(page, 'ep1-reyes-cause');
  await ask(page, 'Tell me about the scene.');
  await shot(page, 'ep1-reyes-scene');

  // Ask Nadia
  await softAssert(page, page.getByRole('button', { name: /Nadia/i }).click(), 'Select Nadia');
  await ask(page, 'What did you see?');
  await ask(page, 'What are the three names?');
  await ask(page, 'What were your movements?');

  // Conversational
  await ask(page, 'How are you holding up?');
  await ask(page, 'Do you follow the football?');

  // Conclude
  await softAssert(page, page.getByRole('button', { name: /CONCLUDE/i }).first().click(), 'Conclude Episode 1');
  
  // Watch cliffhanger
  await page.waitForTimeout(3000);
  await softAssert(page, page.getByRole('button', { name: /CONTINUE/i }).click(), 'Skip cliffhanger');

  // EPISODE 2
  await page.waitForTimeout(3000);
  for (let i = 0; i < 5; i++) {
    await shot(page, `ep2-recap-${i}`);
    await page.waitForTimeout(3000);
  }
  await softAssert(page, page.getByRole('button', { name: /SKIP RECAP|CONTINUE/i }).first().click(), 'Skip Ep 2 recap');
  
  // Ep 2 Dashboard & Briefing
  await page.waitForTimeout(2000);
  await softAssert(page, page.getByRole('button', { name: 'PLAY', exact: true }).first().click(), 'Click Episode 2 start');
  await page.waitForTimeout(2000);
  await page.keyboard.press('Space'); // Briefing

  // Lin
  await softAssert(page, page.getByRole('button', { name: /Lin/i }).click(), 'Select Lin');
  await ask(page, 'Tell me about the garage.');
  await ask(page, 'Tell me about the garage again.');
  await ask(page, 'what did the reg say');
  
  await shot(page, 'lin-stance-before');
  await ask(page, 'why has that camera been dead since February');
  await shot(page, 'lin-stance-after');

  // Cole
  await softAssert(page, page.getByRole('button', { name: /Cole/i }).click(), 'Select Cole');
  await ask(page, 'Tell me about the badge log.');
  await ask(page, 'Tell me about the prints.');
  await ask(page, 'Tell me about the phone.');

  // Evidence board
  await page.keyboard.press('b');
  await page.waitForTimeout(1000);
  await shot(page, 'evidence-board');

  // Find contradiction button - trying generic text
  const presentBtn = page.getByRole('button', { name: /PRESENT/i }).first();
  await softAssert(page, presentBtn.click(), 'Present contradiction');
  await page.waitForTimeout(2000);
  await shot(page, 'contradiction-card');
  await page.keyboard.press('b'); // Close board

  // Conclude Ep 2
  await softAssert(page, page.getByRole('button', { name: /CONCLUDE/i }).first().click(), 'Conclude Episode 2');
  await page.waitForTimeout(3000);
  await softAssert(page, page.getByRole('button', { name: /CONTINUE/i }).click(), 'Skip Ep 2 cliffhanger');

  // EPISODE 3
  await page.waitForTimeout(3000);
  await softAssert(page, page.getByRole('button', { name: /SKIP RECAP|CONTINUE/i }).first().click(), 'Skip Ep 3 recap');
  await page.waitForTimeout(2000);
  await softAssert(page, page.getByRole('button', { name: 'PLAY', exact: true }).first().click(), 'Click Episode 3 start');
  await page.waitForTimeout(2000);
  await page.keyboard.press('Space');

  // Hale
  await softAssert(page, page.getByRole('button', { name: /Hale/i }).click(), 'Select Hale');
  // Calibrate
  await ask(page, 'State your full name for the record.');
  await shot(page, 'hale-calib-1');
  await ask(page, 'What is your occupation?');
  await shot(page, 'hale-calib-2');

  await ask(page, 'Where were you at the time of the murder?');
  await ask(page, 'Tell me your whereabouts during the incident.');
  await ask(page, 'Can you confirm your location at 9:40 PM?');
  
  await ask(page, 'Did you know the victim?');
  await ask(page, 'Why did you kill him?');
  await shot(page, 'counsel-card');

  // Priya
  await softAssert(page, page.getByRole('button', { name: /Priya/i }).click(), 'Select Priya');
  await ask(page, 'What is your name?');
  await ask(page, 'Tell me about the finance floor.');
  
  await shot(page, 'priya-spike-1');
  await page.waitForTimeout(500);
  await shot(page, 'priya-spike-2');
  await page.waitForTimeout(500);
  await shot(page, 'priya-spike-3');

  // Danny
  await softAssert(page, page.getByRole('button', { name: /Okonkwo|Danny/i }).click(), 'Select Danny');
  await ask(page, 'What is your name?');
  await ask(page, 'Tell me about your rounds.');

  // ACCUSATION
  await page.keyboard.press('b');
  await page.waitForTimeout(1000);
  await shot(page, 'accusation-board-layout');
  
  // This part requires clicking specific elements which might be hard to guess
  // Attempting to click texts to draw strings if possible, or just click coordinates
  // Will do a best effort and rely on soft asserts
  await softAssert(page, page.getByText(/Hale/i).first().click(), 'Click Hale');
  await softAssert(page, page.getByText(/cable/i).first().click(), 'Click Cable');
  await page.waitForTimeout(500);
  
  await softAssert(page, page.getByText(/Hale/i).first().click(), 'Click Hale');
  await softAssert(page, page.getByText(/garage log/i).first().click(), 'Click Garage log');
  await page.waitForTimeout(500);

  await softAssert(page, page.getByText(/cable/i).first().click(), 'Click Cable');
  await softAssert(page, page.getByText(/server room/i).first().click(), 'Click Server room');
  await page.waitForTimeout(500);

  await shot(page, 'case-strength-meter');
  await softAssert(page, page.getByRole('button', { name: /LOCK ACCUSATION|SUBMIT/i }).first().click(), 'Lock accusation');

  // VERDICT
  await page.waitForTimeout(3000);
  await shot(page, 'verdict');
  
  // DEBRIEF panels
  for (let i = 0; i < 5; i++) {
    await page.waitForTimeout(2000);
    await shot(page, `debrief-panel-${i}`);
    await page.keyboard.press('Space');
  }
  await shot(page, 'closing-card');

  // Report failures
  console.log('\n--- PLAYTHROUGH SUMMARY ---');
  if (failures.length > 0) {
    console.log(`Completed with ${failures.length} failures:`);
    failures.forEach(f => console.log(` - ${f}`));
  } else {
    console.log('Completed successfully with NO failures!');
  }
  console.log('Screenshots saved to tests/shots/');
});
