// Builds the public site: the SLEIGH website at the root and the game at /play/.
import { execSync } from 'node:child_process';
import { cpSync, rmSync } from 'node:fs';

const out = 'dist-pages';
rmSync(out, { recursive: true, force: true });
execSync(`npx vite build --outDir ${out}/play --emptyOutDir`, { stdio: 'inherit' });
cpSync('site', out, { recursive: true });
console.log(`site + game written to ${out}/`);
