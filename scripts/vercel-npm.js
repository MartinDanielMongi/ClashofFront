import { execSync } from 'node:child_process';

// Vercel puede inyectar esta opción de pnpm, que npm no reconoce.
delete process.env.npm_config_cache_dir;
delete process.env.NPM_CONFIG_CACHE_DIR;

const step = process.argv[2];
if (step !== 'install' && step !== 'build') throw new Error('Se esperaba install o build.');
execSync(step === 'install' ? 'npm ci' : 'npm run build', { stdio: 'inherit' });
