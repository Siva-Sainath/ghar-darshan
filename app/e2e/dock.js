// A phone keeps the typing field away until the small keyboard button is pressed.
export async function typeIn(page, words) {
  const keys = page.getByRole('button', { name: 'Type instead' });
  if (await keys.isVisible()) await keys.click();
  await page.fill('#prompt', words);
}
export async function ask(page, words) {
  await typeIn(page, words);
  await page.keyboard.press('Enter');
}
// In the house: the bar is there, with the talk button on it.
export const inside = page => page.locator('.dock').getByRole('button', { name: /^(Tap to talk|Listening for \d+ seconds?\. Tap to send|Stop)$|^Or just tell me/ });
