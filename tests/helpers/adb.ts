import { execFileSync } from 'node:child_process';
import { NOOK_CONFIG } from '../config/nook.config.js';

function resolveAdbSerial(preferred?: string): string | undefined {
  const candidate = preferred || process.env.ANDROID_SERIAL;
  const output = execFileSync('adb', ['devices'], { encoding: 'utf-8', timeout: 15_000 });
  const serials = output
    .split('\n')
    .slice(1)
    .map((line) => line.trim().split(/\s+/))
    .filter((parts) => parts.length >= 2 && parts[1] === 'device')
    .map((parts) => parts[0]);

  if (candidate && serials.includes(candidate)) {
    return candidate;
  }
  return serials[0];
}

export function runAdb(args: string[], deviceId?: string): string {
  const serial = resolveAdbSerial(deviceId);
  const fullArgs = serial ? ['-s', serial, ...args] : args;
  return execFileSync('adb', fullArgs, {
    encoding: 'utf-8',
    timeout: 30_000,
  }).trim();
}

export function grantNookPermissions(deviceId?: string): void {
  if (process.env.MOBILENEXT_API_KEY) return;
  const pkg = NOOK_CONFIG.appPackage;
  for (const perm of [
    'android.permission.CAMERA',
    'android.permission.POST_NOTIFICATIONS',
    'android.permission.READ_MEDIA_IMAGES',
  ]) {
    try {
      runAdb(['shell', 'pm', 'grant', pkg, perm], deviceId);
    } catch {
      // Ignore if permission isn't applicable on the current API level
    }
  }
}

export function mediaScanFile(remotePath: string, deviceId?: string): void {
  if (process.env.MOBILENEXT_API_KEY) return;
  try {
    runAdb(
      [
        'shell',
        'am',
        'broadcast',
        '-a',
        'android.intent.action.MEDIA_SCANNER_SCAN_FILE',
        '-d',
        `file://${remotePath}`,
      ],
      deviceId
    );
  } catch {
    // Non-fatal on newer Android versions that auto-index MediaStore
  }
}

export function pushTestFixtures(deviceId?: string): void {
  if (process.env.MOBILENEXT_API_KEY) return;
  runAdb(
    ['push', NOOK_CONFIG.fixtures.sampleLogoLocal, NOOK_CONFIG.fixtures.sampleLogoRemote],
    deviceId
  );
  runAdb(
    ['push', NOOK_CONFIG.fixtures.sampleDocLocal, NOOK_CONFIG.fixtures.sampleDocRemote],
    deviceId
  );
  // Also copy sample-logo.png into /sdcard/Pictures so Android Photo Picker indexes it immediately
  try {
    runAdb(
      ['push', NOOK_CONFIG.fixtures.sampleLogoLocal, '/sdcard/Pictures/sample-logo.png'],
      deviceId
    );
  } catch {
    // Ignore if Pictures directory is restricted
  }
  mediaScanFile(NOOK_CONFIG.fixtures.sampleLogoRemote, deviceId);
  mediaScanFile('/sdcard/Pictures/sample-logo.png', deviceId);
  mediaScanFile(NOOK_CONFIG.fixtures.sampleDocRemote, deviceId);
}

/**
 * Triggers a simulated fingerprint touch on an Android Emulator (when enrolled).
 */
export function triggerEmulatorFingerprint(fingerId = 1, deviceId?: string): boolean {
  if (process.env.MOBILENEXT_API_KEY) return false;
  try {
    runAdb(['emu', 'finger', 'touch', String(fingerId)], deviceId);
    return true;
  } catch {
    return false;
  }
}

/**
 * Resets Nook local data for deterministic first-launch PIN setup tests,
 * then re-grants runtime permissions (cleared by `pm clear`).
 */
export function resetNookAppState(deviceId?: string): void {
  if (process.env.MOBILENEXT_API_KEY) return;
  runAdb(['shell', 'pm', 'clear', NOOK_CONFIG.appPackage], deviceId);
  grantNookPermissions(deviceId);
}

/**
 * Clears the Android logcat ring buffer before a test starts (best-effort, local ADB only).
 */
export function clearAdbLogcat(deviceId?: string): void {
  if (process.env.MOBILENEXT_API_KEY) return;
  try {
    runAdb(['logcat', '-c'], deviceId);
  } catch {
    // Non-fatal
  }
}

/**
 * Captures recent Android / React Native / Fatal logcat entries for failure diagnostics.
 */
export function captureAdbLogcat(deviceId?: string, maxLines = 250): string | null {
  if (process.env.MOBILENEXT_API_KEY) return null;
  try {
    const raw = runAdb(['logcat', '-d', '-t', String(maxLines), '-v', 'time'], deviceId);
    const filtered = raw
      .split('\n')
      .filter((line) =>
        /personalhub|ReactNative|AndroidRuntime|FATAL|Exception|Error|Crash|ANR/i.test(line)
      );
    return (filtered.length > 0 ? filtered : raw.split('\n').slice(-80)).join('\n');
  } catch {
    return null;
  }
}
