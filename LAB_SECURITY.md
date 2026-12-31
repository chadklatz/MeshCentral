# Experimental dependency-security lab

This is an independent experiment built on the official [MeshCentral 1.3.3](https://github.com/MeshCentral-org/MeshCentral/tree/1.3.3) release, commit `a5a5cbde9fcdfc02b49b5dab7219dbe79a96c9df`, under the upstream Apache-2.0 license. All original attribution, license, and upstream history remain intact. This is not an official release or a claim of comprehensive security.

**Do not deploy in production or expose to a network.** The only supported purpose of these branches is isolated local evaluation without real accounts, remote agents, or sensitive data.

## Changes and observed results

The base patch upgrades node-forge 1.4.4 → 1.7.0, direct ws 8.23.2 → 8.23.4, nested express-ws's ws 7.5.15 → 7.5.16, and ua-parser-js 1.0.40 → 1.0.42. It preserves both WebSocket major-version families. The lockfile pins verified registry integrity values.

On 2026-12-31, using Node.js 24.24.0 and npm 11.21.3 and installing dependencies with lifecycle scripts disabled:

| Audit model | Critical | High | Moderate |
| --- | ---: | ---: | ---: |
| Original release (Linux dependencies) | 0 | 2 | 4 |
| Base patch (Linux dependencies) | 0 | 0 | 3 |
| Base patch plus mandatory Windows modules (lockfile only) | 3 | 0 | 3 |
| Windows candidate (lockfile only) | 0 | 0 | 3 |

The Windows candidate updates the dynamic Windows module pin to node-windows 1.0.0-beta.8; it is a beta / major-version change. **It has not been functionally tested on Windows.** Its audit result is a lockfile model only, not proof that Windows service installation, event logging, or remote-agent features work. Do not use it on a real workstation.

The Linux base passed syntax checks, an isolated HTTPS loopback GET with local CA and hostname validation, and benign SHA-256, UA parser, and WebSocket round-trip smoke tests. The test server was stopped. No agent, user account, authentication workflow, or remote-management workflow was tested. Audit counts are point-in-time and do not demonstrate absence of vulnerabilities. Three moderate findings in express-handlebars/glob/minimatch remain.

## Local review only

Use a disposable lab environment. Review the patch and the dependency tree before any execution: `npm ci --ignore-scripts --no-audit --no-fund`, `npm audit --omit=dev`, and `node --check meshcentral.js`. Do not use an automatic forced audit fix or introduce vulnerable runtime state into a real machine. Windows candidates require isolated VM testing, independent review, and updated upstream advisories before consideration for use.

Security advisories: [Forge](https://github.com/advisories/GHSA-9qhm-wq3j-j774), [ws](https://github.com/advisories/GHSA-8862-65x6-997w), [UAParser](https://github.com/advisories/GHSA-xmcr-vgrj-vxj8), [node-windows](https://github.com/advisories/GHSA-53xv-c2hx-5w6q). The original project's security policy and license are retained.
