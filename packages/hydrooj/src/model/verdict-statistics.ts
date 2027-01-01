import type { RecordDoc } from '../interface';
import { STATUS, STATUS_SHORT_TEXTS } from './builtin';
import * as document from './document';
import domain from './domain';
import record from './record';

// Serialize only projections sharing a key. The next callback always rereads the
// authoritative records, including after a failed write or a duplicate delivery.
const writes = new Map<string, Promise<void>>();
async function serialize(key: string, project: () => Promise<void>) {
    const previous = writes.get(key) ?? Promise.resolve();
    const next = previous.then(project, project);
    writes.set(key, next);
    try {
        await next;
    } finally {
        if (writes.get(key) === next) writes.delete(key);
    }
}

const counted = [
    STATUS.STATUS_ACCEPTED, STATUS.STATUS_WRONG_ANSWER, STATUS.STATUS_TIME_LIMIT_EXCEEDED,
    STATUS.STATUS_MEMORY_LIMIT_EXCEEDED, STATUS.STATUS_OUTPUT_LIMIT_EXCEEDED,
    STATUS.STATUS_RUNTIME_ERROR, STATUS.STATUS_COMPILE_ERROR, STATUS.STATUS_HACKED, STATUS.STATUS_IGNORED,
];

export async function projectVerdict({ domainId, pid, uid, contest }: RecordDoc) {
    const scope = { domainId, pid, contest: { $nin: [record.RECORD_PRETEST, record.RECORD_GENERATE] } };
    const accepted = STATUS.STATUS_ACCEPTED;
    const problemWrite = serialize(JSON.stringify([domainId, 'problem', pid]), async () => {
        // Count people for nAccept and individual current verdicts for the histogram.
        const buckets = await record.coll.aggregate<{ _id: { status: STATUS, score: number }, count: number }>([
            { $match: { ...scope, status: { $in: counted } } },
            { $group: { _id: { status: '$status', score: { $floor: '$score' } }, count: { $sum: 1 } } },
        ]).toArray();
        const stats: Record<string, number> = {};
        for (const { _id, count } of buckets) {
            for (const key of [STATUS_SHORT_TEXTS[_id.status], `s${_id.score}`]) stats[key] = (stats[key] || 0) + count;
        }
        const solved = await record.coll.distinct('uid', { ...scope, status: accepted });
        await document.coll.updateOne({ domainId, docType: document.TYPE_PROBLEM, docId: pid },
            { $set: { stats, nAccept: solved.length } });
    });
    const studentWrite = serialize(JSON.stringify([domainId, 'user', uid]), async () => {
        // A rejudged AC may have another valid AC on the same problem.
        const best = await record.coll.findOne({ ...scope, uid, status: accepted }, { sort: { _id: -1 }, projection: { score: 1 } });
        if (best) await document.setStatus(domainId, document.TYPE_PROBLEM, pid, uid,
            { rid: best._id, status: accepted, score: best.score });
        if (contest) return;
        const solved = await record.coll.distinct('pid', { domainId, uid, contest: null, status: accepted });
        await domain.setUserInDomain(domainId, uid, { nAccept: solved.length });
    });
    await Promise.all([problemWrite, studentWrite]);
}
