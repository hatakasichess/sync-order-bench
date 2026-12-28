/** Keeps only plain names of test files: whatever a model sends must not become an option or leave the folder. */
export function testFiles(files, { testsFolder, testPattern }) {
  const pattern = new RegExp(testPattern);
  return (Array.isArray(files) ? files : [])
    .map((f) => String(f).replace(/^\.\//, ''))
    .map((f) => (f.startsWith(`${testsFolder}/`) ? f.slice(testsFolder.length + 1) : f))
    .filter((f) => /^\w[\w.-]*$/.test(f) && pattern.test(f));
}

const describe = (workspace) => ({
  name: 'run_tests',
  description: `Runs the tests in ${workspace.testsFolder} on the current state of your working copy and returns the output. ` +
    'Test files that you add there run too. Pass `files` to run only some of them; this is faster.',
  inputSchema: { type: 'object', properties: { files: { type: 'array', items: { type: 'string' } } } }
});

/** Answers one JSON-RPC message of the MCP client. Notifications get no answer. */
export async function handle({ id, method, params }, workspace, runTests) {
  if (id === undefined) return null;
  const result = (r) => ({ jsonrpc: '2.0', id, result: r });
  if (method === 'initialize') {
    return result({ protocolVersion: params.protocolVersion, capabilities: { tools: {} }, serverInfo: { name: 'repo', version: '1.0.0' } });
  }
  if (method === 'ping') return result({});
  if (method === 'tools/list') return result({ tools: [describe(workspace)] });
  if (method === 'tools/call' && params?.name === 'run_tests') {
    return result({ content: [{ type: 'text', text: await runTests(params.arguments?.files) }] });
  }
  return { jsonrpc: '2.0', id, error: { code: -32601, message: 'Method not found' } };
}
