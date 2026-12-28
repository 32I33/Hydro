export const answerStates = ['pass', 'try', 'none'] as const;
export type AnswerState = typeof answerStates[number];

/** Only submitted problems count. A star alone also creates a document_status row. */
export async function answerConstraint(
    state: AnswerState,
    accepted: number,
    load: (filter: { rid: { $exists: true }; status?: number | { $ne: number } }) => Promise<{ docId: number }[]>,
) {
    const status = state === 'pass' ? { status: accepted }
        : state === 'try' ? { status: { $ne: accepted } } : {};
    const docs = await load({ rid: { $exists: true }, ...status });
    const ids = docs.map(({ docId }) => docId);
    return { docId: state === 'none' ? { $nin: ids } : { $in: ids } };
}
