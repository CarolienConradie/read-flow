import { device } from 'detox';

/**
 * Detox init — runs once per test file.
 * Launches the app with default permissions before any test runs.
 *
 * The global detox lifecycle (init/cleanup) is handled by
 * detox/runners/jest/globalSetup and globalTeardown, configured
 * in e2e/jest.config.js.
 */
beforeAll(async () => {
  await device.launchApp({
    newInstance: true,
    permissions: { notifications: 'YES' },
  });
});
