import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { answerConstraint } from '../packages/hydrooj/src/lib/problem-filter.ts';

test('answer filter uses the complete submission history, excluding stars without a record', async () => {
    for (const [state, expected, key] of [
        ['pass', 1, '$in'], ['try', { $ne: 1 }, '$in'], ['none', undefined, '$nin'],
    ]) {
        const ids = Array.from({ length: 76 }, (_, i) => i + 1);
        const constraint = await answerConstraint(state, 1, async (query) => {
            assert.deepEqual(query.rid, { $exists: true });
            assert.deepEqual(query.status, expected);
            return ids.map((docId) => ({ docId }));
        });
        assert.deepEqual(constraint, { docId: { [key]: ids } });
    }
});

test('new learner has no accepted matches and can see all unattempted problems', async () => {
    assert.deepEqual(await answerConstraint('pass', 1, async () => []), { docId: { $in: [] } });
    assert.deepEqual(await answerConstraint('none', 1, async () => []), { docId: { $nin: [] } });
});

const controller = readFileSync(new URL('../packages/ui-default/templates/partials/problem_submit_console.html', import.meta.url), 'utf8');
const caseRows = new Function('formatMsg', [
    controller.slice(controller.indexOf('  var STATUS_TEXT'), controller.indexOf('  function setStatus')),
    controller.slice(controller.indexOf('  function verdictKind'), controller.indexOf('  var ridLink')),
    'return caseRows;',
].join('\n'))((text) => text || '');

test('focus first failure, skip ignored cases and escape all judge output', () => {
    const html = caseRows([{ status: 30 }, { status: 1 },
        { id: 8, status: 2, message: 'On line 3: Read <img>, expect 27.' },
        { status: 3, message: '<script>' }]);
    assert.match(html, /首个失败点 #8/);
    assert.match(html, /输出第 3 行/);
    assert.match(html, /实际 <code>&lt;img&gt;<\/code>/);
    assert.match(html, /预期 <code>27<\/code>/);
    assert.match(html, /查看全部 4 个测试点/);
    assert.doesNotMatch(html, /<(?:img|script)>/);
    assert.equal(html.match(/ax-judge__cid/g).length, 4);
});

test('passing, pending and single case results need no disclosure', () => {
    assert.equal(caseRows([]), '');
    for (const values of [[1, 1], [1, 20], [2]]) {
        const html = caseRows(values.map((status) => ({ status })));
        assert.doesNotMatch(html, /<details/);
        assert.match(html, /<table/);
    }
});

test('a single mismatch still explains the actual and expected output without a collapsed table', () => {
    const html = caseRows([{ status: 2, message: 'On line 1: Read -1, expect 3.' }]);
    assert.match(html, /实际 <code>-1<[/]code>/);
    assert.match(html, /预期 <code>3<[/]code>/);
    assert.doesNotMatch(html, /<details/);
});

test('case messages translate numeric mismatches but keep other judge messages escaped', () => {
    const html = caseRows([{ status: 2, message: 'On line 7: Read -1, expect 3.' },
        { status: 2, message: 'expected <result>' }]);
    assert.match(html, /第 7 行，实际 -1，预期 3</);
    assert.doesNotMatch(html, /On line/);
    assert.match(html, /expected &lt;result&gt;/);
});

test('mobile expansion preserves the form, adapts to viewport and exits on Escape or desktop', () => {
    const events = new Map();
    const target = {
        addEventListener(name, fn) { events.set(name, fn); },
        removeEventListener(name, fn) { if (events.get(name) === fn) events.delete(name); },
    };
    const screen = { ...target, matches: true };
    const button = { ...target, setAttribute(name, value) { this[name] = value; }, focus() {} };
    const style = {
        setProperty(name, value) { this[name] = value; },
        removeProperty(name) { delete this[name]; },
    };
    const panel = {
        querySelector: () => ({ before(node) { assert.equal(node, button); } }),
        classList: { add() {}, remove() {} }, style,
    };
    const viewport = { ...target, height: 760, offsetTop: 0 };
    const setup = new Function('form', 'window', 'document',
        controller.slice(controller.indexOf('  function setupEditorExpansion'), controller.indexOf('  var collapseEditor'))
        + '\nreturn setupEditorExpansion();');
    const close = setup({ closest: () => panel }, { matchMedia: () => screen, visualViewport: viewport },
        { ...target, createElement: () => button });
    assert.equal(button.type, 'button');
    events.get('click')();
    assert.equal(button['aria-pressed'], 'true');
    viewport.height = 390;
    events.get('resize')();
    assert.equal(style['--editor-height'], '390px');
    events.get('keydown')({ key: 'Escape' });
    assert.equal(button['aria-pressed'], 'false');
    assert.deepEqual([...events.keys()], ['click']);
    events.get('click')();
    screen.matches = false;
    events.get('change')();
    close();
    assert.equal(button['aria-pressed'], 'false');
    assert.equal(style['--editor-height'], undefined);
    assert.deepEqual([...events.keys()], ['click']);
});

test('home counts only active mistakes and selects three after filtering', () => {
    const home = readFileSync(new URL('../packages/ui-default/templates/partials/homepage/ai_home.html', import.meta.url), 'utf8');
    const select = new Function('p', [
        'const nPat = {}, nProb = {}, nMas = {};',
        home.slice(home.indexOf('var totals ='), home.indexOf("root.querySelector('.axh-grid').hidden")),
        'return [nPat.textContent, pats.map(item => item.displayName)];',
    ].join('\n'));
    const other = [{ tagKind: 'knowledge' }, { tagKind: 'code_quality' }];
    assert.deepEqual(select({ activePatterns: other }), [0, []]);
    const mistakes = ['a', 'b', 'c', 'd'].map((displayName) => ({ tagKind: 'mistake', displayName }));
    assert.deepEqual(select({ activePatterns: [...other, ...mistakes] }), [4, ['a', 'b', 'c']]);
});
