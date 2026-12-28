import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PERM } from '../packages/common/permission.ts';

test('coach grants have distinct bits and never extend ordinary accounts or rejudge permissions', () => {
    const names = ['PERM_VIEW_COACH_REPORT', 'PERM_FOLLOW_COACH_STUDENT', 'PERM_MANAGE_COACH'];
    const restricted = PERM.PERM_REJUDGE | PERM.PERM_REJUDGE_PROBLEM | PERM.PERM_READ_RECORD_CODE;
    for (const name of names) {
        const grant = PERM[name];
        assert.equal(typeof grant, 'bigint');
        assert.equal(grant & (grant - 1n), 0n);
        assert.equal(grant & PERM.PERM_DEFAULT, 0n);
        assert.equal(grant & restricted, 0n);
        assert.equal(grant & PERM.PERM_ADMIN, grant);
        assert.deepEqual(Object.keys(PERM).filter(key => PERM[key] === grant), [name]);
    }
});
