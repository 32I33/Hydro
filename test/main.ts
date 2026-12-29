import assert from 'assert';
import { writeFileSync } from 'fs';
import autocannon from 'autocannon';
import {
    after, before, describe, it,
} from 'node:test';
import * as supertest from 'supertest';

describe('App', () => {
    let agent;
    before(async () => {
        const init = Date.now();
        await new Promise((resolve) => {
            process.send = ((send) => (data) => {
                if (data === 'ready') {
                    agent = supertest.agent(require('hydrooj').httpServer);
                    resolve(null);
                }
                return send?.(data) || false;
            })(process.send);
        });
        console.log('Application inited in %d ms', Date.now() - init);
    }, { timeout: 30000 });

    const routes = ['/', '/p', '/contest', '/homework', '/user/1', '/training'];
    for (const route of routes) {
        // eslint-disable-next-line ts/no-loop-func
        it(`GET ${route}`, () => agent.get(route).expect(200));
    }

    it('returns the built-in account and no profile for a missing user', async () => {
        await agent.get('/api/user?args={"id":1}&projection=uname').expect(200, { uname: 'AICOJ' });
        const response = await agent.get('/api/user?args={"id":999999}&projection=uname').expect(200);
        assert.strictEqual(response.body, null);
    });

    it('does not expose public account registration', async () => {
        await agent.post('/register').send({ mail: 'test@example.com' }).expect(404);
    });

    it('signs in a provisioned student with a fresh captcha', async (t) => {
        const { UserModel } = require('hydrooj');
        const student = { uname: 'teststudent', password: 'student-test-only' };
        const uid = await UserModel.create('student@example.com', student.uname, student.password);
        await agent.post('/login').send(student).expect(400);
        await agent.get('/login/captcha').expect(200).expect('Cache-Control', /no-store/);
        await agent.post('/login').send({ ...student, captcha: 'ABCD' }).expect(302);
        await agent.get('/api/user').query({ args: JSON.stringify({ id: uid }), projection: 'uname' })
            .expect(200, { uname: student.uname });
        await t.test('renders account and class settings', async () => {
            await agent.get('/home/settings/account').expect(200).expect(/ax-account-avatar/);
            await agent.get('/home/domain').expect(200).expect(/ax-classes/);
        });
        await t.test('only shows personal controls on the student’s own profile', async () => {
            await agent.get(`/user/${uid}`).expect(200).expect(/ax-profile__identity/).expect(/ax-account-menu/);
            const other = await agent.get('/user/1').expect(200);
            assert.doesNotMatch(other.text, /ax-account-menu/);
        });
        await t.test('preserves the waiting status and personal record scope', async () => {
            const history = await agent.get('/record').query({ uidOrName: uid }).expect(200);
            assert.match(history.text, /aria-current="page">我的提交/);
            assert.match(history.text, /还没有提交代码/);
            const waiting = await agent.get('/record').query({ uidOrName: uid, status: 0 }).expect(200);
            assert.match(waiting.text, /ax-history-filter" open/);
            assert.match(waiting.text, /option value="0" selected/);
        });
    });

    const results: Record<string, autocannon.Result> = {};
    if (process.env.BENCHMARK) {
        for (const route of routes) {
            it(`Performance test ${route}`, { timeout: 60000 }, async () => {
                const result = await autocannon({ url: `http://localhost:8888${route}` });
                assert(result.errors === 0, `test ${route} returns errors`);
                results[route] = result;
            });
        }
    }

    after(() => {
        if (process.env.BENCHMARK) {
            const metrics = Object.entries(results).map(([k, v]) => ({
                name: `Benchmark - ${k} - Req/sec`,
                unit: 'Req/sec',
                value: v.requests.average,
            }));
            writeFileSync('./benchmark.json', JSON.stringify(metrics, null, 2));
        }
    });
});
