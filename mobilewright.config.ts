import { MobileNextDriver } from '@mobilewright/driver-mobilenext';
import { defineConfig, type MobilewrightConfig } from 'mobilewright';
import { NOOK_CONFIG } from './tests/config/nook.config.js';

const requestedDeviceType = process.env.NOOK_DEVICE_TYPE as 'emulator' | 'real' | 'any' | undefined;

const isSharded = process.env.SHARD_MODE === 'true';

const config: MobilewrightConfig = {
  platform: 'android',
  bundleId: NOOK_CONFIG.appPackage,
  deviceId: process.env.ANDROID_SERIAL || undefined,
  deviceType: requestedDeviceType === 'any' ? undefined : (requestedDeviceType ?? 'emulator'),
  testDir: './tests/specs',
  testMatch: '**/*.spec.ts',
  timeout: 120_000,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  fullyParallel: false,
  autoAppLaunch: true,
  viewTree: 'on-failure',
  use: {
    platform: 'android',
    bundleId: NOOK_CONFIG.appPackage,
    animations: 'off',
    screenshot: 'only-on-failure',
    actionTimeout: 10_000,
    appLaunchTimeout: 30_000,
  },
  expect: {
    timeout: 10_000,
  },
  reporter: isSharded
    ? [
        ['list'],
        ['blob', { outputDir: 'blob-report' }],
        ['junit', { outputFile: 'test-results/junit.xml' }],
      ]
    : [['list'], ['html', { open: 'never' }], ['junit', { outputFile: 'test-results/junit.xml' }]],
};

// Automatically switch to Mobile Next Cloud real devices when MOBILENEXT_API_KEY is set
if (process.env.MOBILENEXT_API_KEY) {
  config.driver = new MobileNextDriver();
  config.deviceId = undefined;
  config.deviceType = 'real';
  config.installApps = [NOOK_CONFIG.apkPath];
  config.use = {
    ...config.use,
    deviceType: 'real',
    installApps: [NOOK_CONFIG.apkPath],
  };
}

export default defineConfig(config);
