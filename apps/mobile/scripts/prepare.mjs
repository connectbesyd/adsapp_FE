// Runs before every `cap sync` (pnpm sync) for this build's CAP_SERVER_URL:
// - www/: the only files bundled in the app (the offline page needs to know
//   where "Try again" goes; Capacitor requires an index.html).
// - network_security_config.xml: cleartext http only for an http (dev)
//   server. `cap sync` turns it on for http but never off again, so a release
//   synced after a dev build would still allow it.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const serverUrl = process.env.CAP_SERVER_URL ?? 'http://10.0.2.2:3100';
const { protocol } = new URL(serverUrl);
if (protocol !== 'http:' && protocol !== 'https:')
  throw new Error(`CAP_SERVER_URL must be http(s): ${serverUrl}`);

const template = readFileSync(join(root, 'src', 'offline.html'), 'utf8');
const page = template.replaceAll('__SERVER_URL__', JSON.stringify(serverUrl).slice(1, -1));
mkdirSync(join(root, 'www'), { recursive: true });
writeFileSync(join(root, 'www', 'offline.html'), page);
writeFileSync(join(root, 'www', 'index.html'), page);

const cleartext = protocol === 'http:';
writeFileSync(
  join(root, 'android', 'app', 'src', 'main', 'res', 'xml', 'network_security_config.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
    <!-- Written by apps/mobile/scripts/prepare.mjs: cleartext only for an http (dev) server. -->
    <base-config cleartextTrafficPermitted="${cleartext}" />
</network-security-config>
`,
);

console.log(
  `Prepared for ${serverUrl}${cleartext ? ' (development: cleartext http allowed)' : ''}`,
);
