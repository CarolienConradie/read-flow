import { device, expect, element, by, waitFor } from 'detox';

const BUNDLED_PASSAGE_TITLE = 'The Deep Ocean';

describe('Critical User Flow', () => {
  beforeAll(async () => {
    await device.launchApp({ newInstance: true });
  });

  beforeEach(async () => {
    await device.reloadReactNative();
  });

  it('should log in via demo mode', async () => {
    await waitFor(element(by.text('Welcome back')))
      .toBeVisible()
      .withTimeout(15000);

    await element(by.id('demo-button')).tap();
  });

  it('should display the home dashboard with demo user', async () => {
    await waitFor(element(by.text('Demo Reader')))
      .toBeVisible()
      .withTimeout(10000);

    await expect(element(by.text('Start your first session'))).toBeVisible();
  });

  it('should navigate to session setup and start reading', async () => {
    await waitFor(element(by.id('start-session-cta')))
      .toBeVisible()
      .withTimeout(5000);

    await element(by.id('start-session-cta')).tap();

    await waitFor(element(by.text('Ready to read?')))
      .toBeVisible()
      .withTimeout(5000);

    await expect(element(by.text(BUNDLED_PASSAGE_TITLE))).toBeVisible();

    await element(by.id('start-reading-button')).tap();
  });

  it('should read the passage and finish', async () => {
    await waitFor(element(by.text("I've Finished Reading →")))
      .toBeVisible()
      .withTimeout(5000);

    await element(by.id('reading-scroll')).scroll(500, 'down');

    await waitFor(element(by.text("I've Finished Reading →")))
      .toBeVisible()
      .withTimeout(5000);

    await element(by.id('finish-reading-button')).tap();
  });

  it('should answer all comprehension questions and submit', async () => {
    await waitFor(element(by.text('Comprehension Check')))
      .toBeVisible()
      .withTimeout(10000);

    const optionsToAnswer = [
      'More than 80%',
      'Attracting prey, finding mates, and confusing predators',
      'The global conveyor belt of cold water distributing heat',
      'Remotely operated vehicles and autonomous robots',
      'Exceeding 11,000 meters',
    ];

    for (const optionText of optionsToAnswer) {
      await element(by.text(optionText)).tap();
    }

    await waitFor(element(by.id('submit-answers-button')))
      .toBeVisible()
      .withTimeout(5000);

    await element(by.id('submit-answers-button')).tap();
  });

  it('should view results and navigate back to dashboard', async () => {
    await waitFor(element(by.text('Session Complete')))
      .toBeVisible()
      .withTimeout(5000);

    await expect(element(by.text(BUNDLED_PASSAGE_TITLE))).toBeVisible();

    await element(by.id('back-to-dashboard')).tap();

    await waitFor(element(by.text('Demo Reader')))
      .toBeVisible()
      .withTimeout(5000);
  });

  it('should navigate to analytics and verify data', async () => {
    await waitFor(element(by.text('Demo Reader')))
      .toBeVisible()
      .withTimeout(5000);

    await element(by.id('see-all-link')).tap();

    await waitFor(element(by.text('Analytics')))
      .toBeVisible()
      .withTimeout(5000);

    await expect(element(by.text('1 sessions'))).toBeVisible();
  });
});
