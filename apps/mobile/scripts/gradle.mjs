// Runs the Android project's Gradle wrapper on Windows, macOS and Linux:
// `node scripts/gradle.mjs assembleDebug`.
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const android = join(dirname(fileURLToPath(import.meta.url)), '..', 'android');
const win = process.platform === 'win32';
const result = spawnSync(win ? 'gradlew.bat' : './gradlew', process.argv.slice(2), {
  cwd: android,
  stdio: 'inherit',
  shell: win,
});
process.exit(result.status ?? 1);
