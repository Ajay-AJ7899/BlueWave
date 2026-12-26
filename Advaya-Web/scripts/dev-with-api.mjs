import { spawn } from 'node:child_process';

const isWindows = process.platform === 'win32';
const children = [];

function spawnProcess(command, args, label) {
  const child = spawn(command, args, {
    stdio: 'inherit',
    shell: isWindows,
    env: {
      ...process.env,
      FORCE_COLOR: '1',
    },
  });

  child.on('exit', (code) => {
    if (code !== 0) {
      console.error(`${label} exited with code ${code ?? 'unknown'}.`);
    }
  });

  children.push(child);
  return child;
}

function killChild(child) {
  if (!child || child.killed || child.exitCode !== null) {
    return;
  }

  if (isWindows) {
    spawn('taskkill', ['/pid', String(child.pid), '/t', '/f'], {
      stdio: 'ignore',
      shell: true,
    });
    return;
  }

  child.kill('SIGTERM');
}

function shutdown() {
  for (const child of children) {
    killChild(child);
  }
}

process.on('SIGINT', () => {
  shutdown();
  process.exit(0);
});

process.on('SIGTERM', () => {
  shutdown();
  process.exit(0);
});

process.on('exit', shutdown);

spawnProcess(
  'python',
  ['-m', 'uvicorn', 'app.main:app', '--reload', '--host', '127.0.0.1', '--port', '8000'],
  'Backend API',
);

spawnProcess('npx', ['vite', '--host', '127.0.0.1'], 'Vite dev server');
