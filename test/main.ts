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
            await agent.get('/home/settings/account').expect(200).expect('Content-Type', /html/).expect(/ax-account-avatar/);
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

    it('counts solved problems and current verdicts across replay and rejudging', async () => {
        const { RecordModel, ProblemModel, DomainModel, UserModel } = require('hydrooj');
        const { postJudge } = require('../packages/hydrooj/src/handler/judge');
        const { ObjectId } = require('mongodb');
        const domainId = 'system';
        const uid = await UserModel.create('verdict@example.com', 'verdictcheck', 'test-local-only');
        await ProblemModel.add(domainId, 'P901', 'Verdict sample', 'Example', 1);
        const pid = (await ProblemModel.get(domainId, 'P901')).docId;
        const a = new ObjectId();
        const b = new ObjectId();
        for (const [id, status, count, raw] of [[a, 1, 1, 1], [b, 1, 1, 2], [b, 2, 1, 1], [a, 2, 0, 0], [a, 1, 1, 1]]) {
            const row = {
                domainId, pid, uid, status, score: status === 1 ? 100 : 0, judgeAt: new Date(),
                lang: 'cc.cc11', code: 'int main(){}', time: 1, memory: 2, testCases: [],
            };
            // eslint-disable-next-line no-await-in-loop
            if (await RecordModel.coll.findOne({ _id: id })) await RecordModel.reset(domainId, id, true);
            await RecordModel.coll.updateOne({ _id: id }, { $set: row }, { upsert: true });
            const record = await RecordModel.coll.findOne({ _id: id });
            await postJudge(record);
            await postJudge(record);
            const problem = await ProblemModel.get(domainId, pid);
            assert.equal(problem.nAccept, count);
            assert.equal(problem.stats.AC || 0, raw);
            assert.equal((await DomainModel.collUser.findOne({ domainId, uid })).nAccept, count);
            assert.equal((await ProblemModel.getStatus(domainId, pid, uid)).status, count ? 1 : 2);
        }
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
