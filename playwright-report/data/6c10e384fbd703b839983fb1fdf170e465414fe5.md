# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: playthrough.spec.js >> Full visible playthrough
- Location: tests/playthrough.spec.js:56:1

# Error details

```
Error: page.waitForTimeout: Target page, context or browser has been closed
```

# Test source

```ts
  1   | import { test, expect } from '@playwright/test';
  2   | 
  3   | const BASE_URL = process.env.BASE_URL || 'https://falsepositive-murex.vercel.app';
  4   | 
  5   | let shotCounter = 1;
  6   | async function shot(page, name) {
  7   |   const padded = String(shotCounter++).padStart(2, '0');
  8   |   await page.screenshot({ path: `tests/shots/${padded}-${name}.png`, fullPage: true });
  9   | }
  10  | 
  11  | let failures = [];
  12  | async function softAssert(page, actionPromise, description) {
  13  |   try {
  14  |     await actionPromise;
  15  |     console.log(`[PASS] ${description}`);
  16  |   } catch (err) {
  17  |     console.log(`[FAIL] ${description}\n       ${err.message.split('\n')[0]}`);
  18  |     failures.push(description);
  19  |   }
  20  | }
  21  | 
  22  | async function ask(page, text) {
  23  |   const input = page.locator('input, textarea').first();
  24  |   try {
  25  |     await input.waitFor({ state: 'visible', timeout: 8000 });
  26  |   } catch (err) {
  27  |     console.log(`[FAIL] Input is not visible for question: "${text}"`);
  28  |     failures.push(`Input missing for: "${text}"`);
  29  |     return;
  30  |   }
  31  |   console.log(`[PASS] Input is ready for question: "${text}"`);
  32  |   
  33  |   const beforeText = await page.evaluate(() => document.body.innerText);
  34  |   
  35  |   await input.fill('');
  36  |   await input.type(text, { delay: 50 });
  37  |   await page.keyboard.press('Enter');
  38  |   
  39  |   // Wait up to 15s for the response to finish typing
  40  |   let prevText = await page.evaluate(() => document.body.innerText);
  41  |   let stableCount = 0;
  42  |   for (let i = 0; i < 150; i++) {
> 43  |     await page.waitForTimeout(100);
      |                ^ Error: page.waitForTimeout: Target page, context or browser has been closed
  44  |     const curText = await page.evaluate(() => document.body.innerText);
  45  |     if (curText === prevText && curText !== beforeText) {
  46  |       stableCount++;
  47  |       if (stableCount >= 15) break; // stable for 1.5s
  48  |     } else {
  49  |       stableCount = 0;
  50  |       prevText = curText;
  51  |     }
  52  |   }
  53  |   await page.waitForTimeout(1500); // dwell
  54  | }
  55  | 
  56  | test('Full visible playthrough', async ({ page }) => {
  57  |   console.log(`Starting playthrough against ${BASE_URL}`);
  58  | 
  59  |   // TITLE
  60  |   await page.goto(BASE_URL);
  61  |   await page.waitForTimeout(2000);
  62  |   await page.keyboard.press('Space');
  63  |   console.log('[PASS] Started game');
  64  | 
  65  |   // BACKSTORY
  66  |   for (let i = 0; i < 5; i++) {
  67  |     await page.waitForTimeout(3000);
  68  |     await page.keyboard.press('Space');
  69  |   }
  70  |   console.log('[PASS] Navigated backstory');
  71  | 
  72  |   // DASHBOARD
  73  |   await page.waitForTimeout(2000);
  74  |   await shot(page, 'dashboard-locked-episodes');
  75  | 
  76  |   // EPISODE 1
  77  |   await softAssert(page, page.getByRole('button', { name: 'PLAY', exact: true }).first().click(), 'Click Episode 1 start');
  78  |   await page.waitForTimeout(2000);
  79  |   await page.keyboard.press('Space'); // Briefing
  80  | 
  81  |   // Ask Reyes
  82  |   await softAssert(page, page.getByRole('button', { name: /Reyes/i }).click(), 'Select Reyes');
  83  |   await ask(page, 'What was the time of death?');
  84  |   await shot(page, 'ep1-reyes-time');
  85  |   await ask(page, 'What was the cause of death?');
  86  |   await shot(page, 'ep1-reyes-cause');
  87  |   await ask(page, 'Tell me about the scene.');
  88  |   await shot(page, 'ep1-reyes-scene');
  89  | 
  90  |   // Ask Nadia
  91  |   await softAssert(page, page.getByRole('button', { name: /Nadia/i }).click(), 'Select Nadia');
  92  |   await ask(page, 'What did you see?');
  93  |   await ask(page, 'What are the three names?');
  94  |   await ask(page, 'What were your movements?');
  95  | 
  96  |   // Conversational
  97  |   await ask(page, 'How are you holding up?');
  98  |   await ask(page, 'Do you follow the football?');
  99  | 
  100 |   // Conclude
  101 |   await softAssert(page, page.getByRole('button', { name: /CONCLUDE/i }).first().click(), 'Conclude Episode 1');
  102 |   
  103 |   // Watch cliffhanger
  104 |   await page.waitForTimeout(3000);
  105 |   await softAssert(page, page.getByRole('button', { name: /CONTINUE/i }).click(), 'Skip cliffhanger');
  106 | 
  107 |   // EPISODE 2
  108 |   await page.waitForTimeout(3000);
  109 |   for (let i = 0; i < 5; i++) {
  110 |     await shot(page, `ep2-recap-${i}`);
  111 |     await page.waitForTimeout(3000);
  112 |   }
  113 |   await softAssert(page, page.getByRole('button', { name: /SKIP RECAP|CONTINUE/i }).first().click(), 'Skip Ep 2 recap');
  114 |   
  115 |   // Ep 2 Dashboard & Briefing
  116 |   await page.waitForTimeout(2000);
  117 |   await softAssert(page, page.getByRole('button', { name: 'PLAY', exact: true }).first().click(), 'Click Episode 2 start');
  118 |   await page.waitForTimeout(2000);
  119 |   await page.keyboard.press('Space'); // Briefing
  120 | 
  121 |   // Lin
  122 |   await softAssert(page, page.getByRole('button', { name: /Lin/i }).click(), 'Select Lin');
  123 |   await ask(page, 'Tell me about the garage.');
  124 |   await ask(page, 'Tell me about the garage again.');
  125 |   await ask(page, 'what did the reg say');
  126 |   
  127 |   await shot(page, 'lin-stance-before');
  128 |   await ask(page, 'why has that camera been dead since February');
  129 |   await shot(page, 'lin-stance-after');
  130 | 
  131 |   // Cole
  132 |   await softAssert(page, page.getByRole('button', { name: /Cole/i }).click(), 'Select Cole');
  133 |   await ask(page, 'Tell me about the badge log.');
  134 |   await ask(page, 'Tell me about the prints.');
  135 |   await ask(page, 'Tell me about the phone.');
  136 | 
  137 |   // Evidence board
  138 |   await page.keyboard.press('b');
  139 |   await page.waitForTimeout(1000);
  140 |   await shot(page, 'evidence-board');
  141 | 
  142 |   // Find contradiction button - trying generic text
  143 |   const presentBtn = page.getByRole('button', { name: /PRESENT/i }).first();
```