process.env.CI = true;
// Keep the challenge deterministic only in this isolated test process.
require('@hydrooj/register');
const captcha = require.resolve('../packages/hydrooj/src/lib/captcha');
const original = require(captcha);
require.cache[captcha].exports = { ...original, generateCaptchaText: () => 'ABCD' };
require('hydrooj/bin/hydrooj');
require('./main');
