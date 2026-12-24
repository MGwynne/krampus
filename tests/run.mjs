// Runs every test: node run.mjs. Starts its own server on port 8199, so nothing else is disturbed.
import { spawn } from 'node:child_process';
import { readdirSync } from 'node:fs';
const here = new URL('.', import.meta.url).pathname, port = process.env.PORT || '8199';
const server = spawn('python3', [here + '../serve.py', '--local', '--port', port], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 700));
const files = readdirSync(here).filter(f => f.endsWith('.test.mjs')).map(f => here + f);
const t = spawn(process.execPath, ['--test', '--test-concurrency=4', '--test-reporter=spec', ...files], { stdio: 'inherit', env: { ...process.env, BASE: `http://localhost:${port}` } });
t.on('exit', c => { server.kill(); process.exit(c ?? 1); });
