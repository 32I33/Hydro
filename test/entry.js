process.env.CI = 'true';
// The integration suite asserts rendered HTML. Never read or edit the developer's profile.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'hydro-test-'));
process.env.HOME = home;
fs.mkdirSync(path.join(home, '.hydro'));
fs.writeFileSync(path.join(home, '.hydro', 'addon.json'), JSON.stringify(['@hydrooj/ui-default']));
process.on('exit', () => fs.rmSync(home, { recursive: true, force: true }));
// Keep the challenge deterministic only in this isolated test process.
require('@hydrooj/register');
const captcha = require.resolve('../packages/hydrooj/src/lib/captcha');
const original = require(captcha);
require.cache[captcha].exports = { ...original, generateCaptchaText: () => 'ABCD' };
require('hydrooj/bin/hydrooj');
require('./main');
