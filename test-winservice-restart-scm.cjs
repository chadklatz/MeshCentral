'use strict';
const assert = require('node:assert/strict');
const restart = require('./winservice-restart');
const service = { id: 'meshcentral', exists: true };
async function run(name, states, expected, commands, failure) {
    let i = 0, calls = [], exits = [];
    const scm = { state: async () => states[Math.min(i++, states.length - 1)], command: async action => { calls.push(action); if (action === failure) throw Error('mock access denied'); } };
    const code = await restart(service, { scm, log() {}, onExit: c => exits.push(c), timeoutMs: 120, pollMs: 1 });
    assert.equal(code, expected, name);
    assert.deepEqual(exits, [expected], name);
    assert.deepEqual(calls, commands, name);
    console.log(name + ' PASS');
}
(async () => {
    await run('running slow stop', [4,4,3,3,1,2,4], 0, ['stop','start']);
    await run('already stopped', [1,2,4], 0, ['start']);
    await run('initial stop pending', [3,3,1,2,4], 0, ['start']);
    await run('initial start pending', [2,2,4,3,1,2,4], 0, ['stop','start']);
    await run('false stop success', [4,3], 1, ['stop']);
    await run('false start success', [1,1], 1, ['start']);
    await run('stop access denied', [4], 1, ['stop'], 'stop');
    await run('start access denied', [1], 1, ['start'], 'start');
    await run('paused', [7], 1, []);
    await run('unexpected state', [4,7], 1, ['stop']);
    console.log('SCM_REGRESSION_PASS (10 mocked cases; no Windows services touched)');
})().catch(e => { console.error(e); process.exitCode = 1; });
