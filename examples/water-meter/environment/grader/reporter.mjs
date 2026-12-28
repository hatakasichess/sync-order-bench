// A reporter for `node --test` that prints one JSON line for the scripts of this repository.
export default async function* reporter(events) {
  const tests = {}, messages = {};
  for await (const { type, data } of events) {
    if ((type !== 'test:pass' && type !== 'test:fail') || data.nesting !== 0 || data.details?.type === 'suite') continue;
    const id = `${(data.file ?? '').replace(/^.*\/meter\/test\//, '')} > ${data.name}`;
    tests[id] = type === 'test:pass' ? 'passed' : 'failed';
    if (type === 'test:fail') messages[id] = String(data.details.error?.cause?.message ?? data.details.error?.message ?? '').slice(0, 1500);
  }
  const editedProtected = (process.env.EDITED ?? '').split('\n').filter(Boolean);
  yield `@@REPORT@@${JSON.stringify({ tests, messages, editedProtected })}\n`;
}
