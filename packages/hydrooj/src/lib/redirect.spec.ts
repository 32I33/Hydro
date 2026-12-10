import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { safeRedirectOf } from './redirect';

const ORIGIN = 'https://oj.example.com';

describe('safeRedirectOf', () => {
    it('站内绝对路径原样放行', () => {
        assert.equal(safeRedirectOf('/d/system/p/1000', ORIGIN), '/d/system/p/1000');
    });
    it('保留查询串与 hash', () => {
        assert.equal(safeRedirectOf('/p/1?x=2#a', ORIGIN), '/p/1?x=2#a');
    });
    it('完整同源 URL 收敛成路径', () => {
        assert.equal(safeRedirectOf('https://oj.example.com/p/1', ORIGIN), '/p/1');
    });
    it('协议相对 //evil.com 拒绝', () => {
        assert.equal(safeRedirectOf('//evil.com/x', ORIGIN), null);
    });
    it('反斜杠绕过 /\\evil.com 拒绝（原实现漏掉的就是这条）', () => {
        assert.equal(safeRedirectOf('/\\evil.com', ORIGIN), null);
        assert.equal(safeRedirectOf('/\\evil.com/path', ORIGIN), null);
    });
    it('绝对外站 URL 拒绝', () => {
        assert.equal(safeRedirectOf('https://evil.com/', ORIGIN), null);
        assert.equal(safeRedirectOf('javascript:alert(1)', ORIGIN), null);
    });
    it('空值与解析不了的值拒绝', () => {
        assert.equal(safeRedirectOf('', ORIGIN), null);
        assert.equal(safeRedirectOf('http://[', ORIGIN), null);
    });
});
