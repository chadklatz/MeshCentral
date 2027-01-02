'use strict';
// Windows SCM commands must complete in order. A node-windows elevation callback
// can fire before the detached NET command completes, so do not use it as proof.
const path = require('node:path');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const exec = promisify(execFile);
const S = { stopped: 1, starting: 2, stopping: 3, running: 4 };
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

function scmBackend(serviceName) {
    const system = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32');
    const ps = path.join(system, 'WindowsPowerShell', 'v1.0', 'powershell.exe');
    const sc = path.join(system, 'sc.exe');
    // Service name is validated below; numeric state is independent of locale.
    return {
        async state(timeout) {
            const { stdout } = await exec(ps, ['-NoProfile', '-NonInteractive', '-Command',
                "$ErrorActionPreference='Stop'; [int](Get-Service -Name '" + serviceName + "').Status"],
                { timeout, windowsHide: true });
            const value = Number(stdout.trim());
            if (![1, 2, 3, 4, 5, 6, 7].includes(value)) throw Error('Invalid SCM status');
            return value;
        },
        async command(action, timeout) {
            // Inherit the caller's permissions. Never silently elevate.
            await exec(sc, [action, serviceName], { timeout, windowsHide: true });
        }
    };
}

module.exports = async function restartWindowsService(svc, opts = {}) {
    const log = opts.log || console.log;
    const exit = opts.onExit || (code => { process.exitCode = code; });
    const timeout = opts.timeoutMs == null ? 120000 : opts.timeoutMs;
    const interval = opts.pollMs == null ? 500 : opts.pollMs;
    const deadline = Date.now() + timeout;
    function remaining() {
        const ms = deadline - Date.now();
        if (ms <= 0) throw Error('Timed out waiting for Windows SCM');
        return Math.min(ms, 10000);
    }
    try {
        if (!svc || svc.id !== 'meshcentral' || !svc.exists) throw Error('MeshCentral service is not installed');
        const scm = opts.scm || scmBackend(svc.id + '.exe');
        const query = () => scm.state(remaining());
        async function waitFor(expected, pending) {
            for (;;) {
                const state = await query();
                if (state === expected) return;
                if (!pending.includes(state)) throw Error('Unexpected SCM state ' + state + ' while waiting for ' + expected);
                await pause(Math.min(interval, remaining()));
            }
        }
        let state = await query();
        if (state === S.starting) { await waitFor(S.running, [S.starting]); state = S.running; }
        if (state === S.running) {
            await scm.command('stop', remaining());
            await waitFor(S.stopped, [S.running, S.stopping]);
        } else if (state === S.stopping) {
            await waitFor(S.stopped, [S.stopping]);
        } else if (state !== S.stopped) {
            throw Error('Cannot restart MeshCentral from SCM state ' + state);
        }
        log('MeshCentral service stopped; SCM confirmed.');
        await scm.command('start', remaining());
        await waitFor(S.running, [S.starting, S.stopped]);
        log('MeshCentral service started; SCM confirmed.');
        exit(0);
        return 0;
    } catch (err) {
        log('MeshCentral restart failed: ' + (err.message || String(err)) + '. Check service state and run with authorized service-control permissions.');
        exit(1);
        return 1;
    }
};
