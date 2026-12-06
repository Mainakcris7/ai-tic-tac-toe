#!/usr/bin/env node
import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = dirname(fileURLToPath(import.meta.url));
const backendDir = join(rootDir, 'backend');
const frontendDir = join(rootDir, 'frontend');
const isWin = process.platform === 'win32';

const COLORS = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  cyan: '\x1b[36m',
  yellow: '\x1b[33m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  brightCyan: '\x1b[96m',
};

let backendReady = false;
let frontendReady = false;
let bannerShown = false;

function printReadyBanner() {
  if (bannerShown || !backendReady || !frontendReady) return;
  bannerShown = true;

  const border = `${COLORS.cyan}╔══════════════════════════════════════════════════════╗${COLORS.reset}`;
  const bottom = `${COLORS.cyan}╚══════════════════════════════════════════════════════╝${COLORS.reset}`;
  const side = `${COLORS.cyan}║${COLORS.reset}`;

  console.log('');
  console.log(border);
  console.log(
    `${side}  ${COLORS.bold}${COLORS.green}✨ Tic-Tac-Toe · Gemini Decision AI is Ready!${COLORS.reset}       ${side}`
  );
  console.log(
    `${side}                                                      ${side}`
  );
  console.log(
    `${side}  ${COLORS.bold}Play now:${COLORS.reset}  ${COLORS.bold}${COLORS.brightCyan}http://localhost:5173${COLORS.reset}                    ${side}`
  );
  console.log(
    `${side}  ${COLORS.dim}API Docs:  http://127.0.0.1:8000/docs${COLORS.reset}               ${side}`
  );
  console.log(
    `${side}                                                      ${side}`
  );
  console.log(
    `${side}  ${COLORS.dim}Press Ctrl+C anytime to stop both servers.${COLORS.reset}          ${side}`
  );
  console.log(bottom);
  console.log('');
}

function prefixStream(stream, label, color, onLine) {
  let buffer = '';
  stream.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      if (line.length > 0) {
        process.stdout.write(`${color}[${label}]${COLORS.reset} ${line}\n`);
        onLine?.(line);
      }
    }
  });
  stream.on('end', () => {
    if (buffer.length > 0) {
      process.stdout.write(`${color}[${label}]${COLORS.reset} ${buffer}\n`);
      onLine?.(buffer);
    }
  });
}

function getBackendCommand() {
  const venvPython = isWin
    ? join(backendDir, '.venv', 'Scripts', 'python.exe')
    : join(backendDir, '.venv', 'bin', 'python');

  const uvicornArgs = [
    '-m',
    'uvicorn',
    'tic_tac_toe.app:app',
    '--host',
    '127.0.0.1',
    '--port',
    '8000',
  ];

  if (existsSync(venvPython)) {
    return { cmd: venvPython, args: uvicornArgs, shell: false };
  }

  return {
    cmd: 'uv',
    args: ['run', 'python', ...uvicornArgs],
    shell: isWin,
  };
}

function ensureFrontendDeps() {
  const nodeModulesDir = join(frontendDir, 'node_modules');
  if (existsSync(nodeModulesDir)) return;

  console.log(`${COLORS.yellow}[frontend]${COLORS.reset} Installing dependencies...`);
  const result = spawnSync(isWin ? 'npm.cmd' : 'npm', ['install'], {
    cwd: frontendDir,
    stdio: 'inherit',
    shell: isWin,
  });

  if (result.status !== 0) {
    console.error(`${COLORS.red}Failed to install frontend dependencies.${COLORS.reset}`);
    process.exit(result.status ?? 1);
  }
}

function killTree(child) {
  if (!child || child.killed || child.exitCode !== null || !child.pid) return;
  if (isWin) {
    spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], {
      stdio: 'ignore',
    });
  } else {
    child.kill('SIGTERM');
  }
}

ensureFrontendDeps();

const backendSpec = getBackendCommand();
console.log(`${COLORS.green}Starting Tic-Tac-Toe (Backend + Frontend)...${COLORS.reset}\n`);

const backend = spawn(backendSpec.cmd, backendSpec.args, {
  cwd: backendDir,
  shell: backendSpec.shell,
  stdio: ['ignore', 'pipe', 'pipe'],
});

const frontend = spawn(isWin ? 'npm.cmd' : 'npm', ['run', 'dev'], {
  cwd: frontendDir,
  shell: isWin,
  stdio: ['ignore', 'pipe', 'pipe'],
});

const checkBackendReady = (line) => {
  if (!backendReady && (line.includes('Uvicorn running') || line.includes('Application startup complete'))) {
    backendReady = true;
    printReadyBanner();
  }
};

const checkFrontendReady = (line) => {
  if (!frontendReady && (line.includes('Local:') || line.includes('ready in'))) {
    frontendReady = true;
    printReadyBanner();
  }
};

prefixStream(backend.stdout, 'backend', COLORS.cyan, checkBackendReady);
prefixStream(backend.stderr, 'backend', COLORS.cyan, checkBackendReady);
prefixStream(frontend.stdout, 'frontend', COLORS.yellow, checkFrontendReady);
prefixStream(frontend.stderr, 'frontend', COLORS.yellow, checkFrontendReady);

let shuttingDown = false;

function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`\n${COLORS.green}Stopping servers...${COLORS.reset}`);
  killTree(backend);
  killTree(frontend);
  process.exit(exitCode);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

backend.on('exit', (code) => {
  if (!shuttingDown) {
    console.error(`${COLORS.red}[backend] exited with code ${code ?? 0}${COLORS.reset}`);
    shutdown(code ?? 1);
  }
});

frontend.on('exit', (code) => {
  if (!shuttingDown) {
    console.error(`${COLORS.red}[frontend] exited with code ${code ?? 0}${COLORS.reset}`);
    shutdown(code ?? 1);
  }
});
