import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const ui = new URL('../packages/ui-default/', import.meta.url);
const read = (file) => readFileSync(new URL(file, ui), 'utf8');
const tokens = read('theme/aicoj/tokens.css');

test('every page uses the shared layout or a known standalone document', () => {
    const fragments = new Set(['domain_user_raw.html', 'record_main_tr.html', 'record_detail_status.html', 'record_detail_summary.html']);
    const standalone = new Set(['bsod.html', 'contest_scoreboard_download_html.html', 'layout/mail.html']);
    for (const file of readdirSync(new URL('templates/', ui))) {
        if (!file.endsWith('.html') || fragments.has(file)) continue;
        let current = file;
        const seen = new Set();
        while (current !== 'layout/html5.html' && !standalone.has(current)) {
            assert.ok(!seen.has(current), 'Layout cycle in ' + file);
            seen.add(current);
            const parent = read('templates/' + current).match(/{%\s*extends\s+["']([^"']+)["']/);
            assert.ok(parent, 'Missing theme layout for ' + file);
            current = parent[1];
        }
    }
    for (const doc of standalone) {
        const html = read('templates/' + doc);
        assert.match(html, /#faf9f4/i, doc);
        assert.match(html, /#141b2d/i, doc);
    }
});

test('theme entry loads all AICOJ styles and resolves shared variables', () => {
    const entry = read('theme/default.js');
    const declared = new Set([...tokens.matchAll(/(--ax-[\w-]+):/g)].map((m) => m[1]));
    for (const file of readdirSync(new URL('theme/aicoj/', ui)).filter((name) => name.endsWith('.css'))) {
        assert.ok(entry.includes('./aicoj/' + file), file);
        for (const [, name] of read('theme/aicoj/' + file).matchAll(/var\((--ax-[\w-]+)/g)) {
            assert.ok(declared.has(name), file + ' references missing ' + name);
        }
    }
});

test('normal text maintains at least 4.5:1 contrast on its surface', () => {
    function luminance(name) {
        const raw = tokens.match(new RegExp('--ax-' + name + ': ([^;]+);'))[1];
        if (raw.startsWith('var(')) return luminance(raw.slice(9, -1));
        assert.match(raw, /^#[0-9a-f]{6}$/i);
        const [r, g, b] = raw.slice(1).match(/../g).map((hex) => {
            const c = parseInt(hex, 16) / 255;
            return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    }
    for (const [fg, bg] of [['on-bright', 'primary-bright'], ['surface', 'primary'],
        ['muted', 'bg'], ['muted', 'surface-2'], ['primary', 'surface'], ['green', 'mint-soft'],
        ['red', 'red-soft'], ['code-ln', 'code-bg'], ['code-text', 'code-bg']]) {
        const [dark, light] = [luminance(fg), luminance(bg)].sort((a, b) => a - b);
        assert.ok((light + 0.05) / (dark + 0.05) >= 4.5, fg + ' on ' + bg);
    }
});

test('React roots follow the site scheme without changing browser preferences', () => {
    assert.match(read('templates/layout/html5.html'), /set theme = 'light'/);
    assert.doesNotMatch(read('templates/partials/footer.html'), /set_theme/);
    const provider = read('components/SiteProvider.tsx');
    assert.match(provider, /forceColorScheme="light"/);
    assert.doesNotMatch(provider, /localStorage/);
    for (const dir of ['components', 'pages']) {
        for (const file of readdirSync(new URL(dir + '/', ui), { recursive: true })) {
            if (!/\.tsx?$/.test(file) || file === 'SiteProvider.tsx') continue;
            assert.doesNotMatch(read(dir + '/' + file), /\bMantineProvider\b/, file);
        }
    }
});
