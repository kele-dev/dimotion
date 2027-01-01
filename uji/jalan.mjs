#!/usr/bin/env node
// Satu perintah untuk semua uji mesin: node uji/jalan.mjs
// Tanpa glob, jadi jalan di PowerShell, cmd, dan bash.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const sini = path.dirname(fileURLToPath(import.meta.url));
const berkas = fs.readdirSync(sini).filter(f => f.endsWith('.mjs') && f !== 'jalan.mjs').sort();
const liput = process.argv.includes('--coverage');
const hasil = spawnSync(process.execPath, ['--test', ...(liput ? ['--experimental-test-coverage'] : []), ...berkas.map(f => path.join(sini, f))], { stdio: 'inherit' });
process.exit(hasil.status ?? 1);
