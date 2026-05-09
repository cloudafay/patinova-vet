import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { MongoMemoryServer } from 'mongodb-memory-server';

const host = process.env.HOST || '127.0.0.1';
const port = process.env.PORT || '3000';
const appUrl = `http://localhost:${port}`;

const tsxCli = join(process.cwd(), 'node_modules', 'tsx', 'dist', 'cli.mjs');
const nextCli = join(process.cwd(), 'node_modules', 'next', 'dist', 'bin', 'next');

function run(command: string, args: string[], env: NodeJS.ProcessEnv) {
  return new Promise<void>((resolve, reject) => {
    const child = spawn(command, args, {
      env,
      stdio: 'inherit',
      shell: false,
    });

    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`${command} exited with code ${code}`));
      }
    });
  });
}

async function main() {
  const mongo = await MongoMemoryServer.create({
    instance: {
      dbName: 'patinova-vet',
    },
  });

  const env = {
    ...process.env,
    MONGODB_URI: mongo.getUri('patinova-vet'),
    NEXTAUTH_URL: process.env.NEXTAUTH_URL || appUrl,
    NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET || 'local-dev-nextauth-secret',
  };

  console.log(`Local MongoDB started: ${env.MONGODB_URI}`);
  console.log('Seeding demo data...');
  await run(process.execPath, [tsxCli, 'scripts/seed-db.ts'], env);

  console.log(`Starting Next.js at ${appUrl}`);
  const next = spawn(process.execPath, [nextCli, 'dev', '--hostname', host, '--port', port], {
    env,
    stdio: 'inherit',
    shell: false,
  });

  const shutdown = async () => {
    next.kill();
    await mongo.stop();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  next.on('exit', async (code) => {
    await mongo.stop();
    process.exit(code ?? 0);
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
