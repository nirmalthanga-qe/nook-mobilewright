import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '../..');

export const NOOK_CONFIG = {
  appName: 'nook',
  appPackage: 'com.personalhub.app',
  appActivity: 'com.personalhub.app/.MainActivity',
  apkPath:
    process.env.NOOK_APK_PATH ||
    '/Users/nirmal-macbook/.gemini/antigravity/scratch/nook/android/app/build/outputs/apk/release/app-release.apk',
  testPin: process.env.NOOK_TEST_PIN || '123456',
  wrongPin: '654321',
  backupPassword: process.env.NOOK_BACKUP_PASSWORD || 'NookTest#2026',
  defaultGreetingName: 'Nirmal',
  deviceDownloadsDir: '/sdcard/Download',
  fixtures: {
    sampleLogoLocal: path.join(projectRoot, 'tests/fixtures/sample-logo.png'),
    sampleDocLocal: path.join(projectRoot, 'tests/fixtures/sample-doc.pdf'),
    sampleLogoRemote: '/sdcard/Download/sample-logo.png',
    sampleDocRemote: '/sdcard/Download/sample-doc.pdf',
  },
} as const;
