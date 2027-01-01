import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { periksaFolder, versiFolder } from '../dimotion/berkas.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sumber = path.join(ROOT, 'dimotion');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dimotion-berkas-'));
const salin = path.join(dir, 'app');
fs.cpSync(sumber, salin, { recursive: true, filter: p => !p.includes('hasil') });

test('periksaFolder menerima folder aplikasi ini apa adanya, termasuk sfx', () => {
  const versi = versiFolder(sumber);
  assert.ok(versi);
  const daftar = periksaFolder(salin, versi);
  assert.ok(daftar.includes('sfx/dengung.wav'));
  assert.ok(daftar.includes('dimotion.mjs'));
});

test('periksaFolder menolak berkas asing, berkas hilang, dan versi yang beda', () => {
  fs.writeFileSync(path.join(salin, 'jahat.exe'), 'x');
  assert.throws(() => periksaFolder(salin), /berkas yang tidak dikenal: jahat\.exe/);
  fs.rmSync(path.join(salin, 'jahat.exe'));
  fs.rmSync(path.join(salin, 'Mulai dimotion.bat'));
  assert.throws(() => periksaFolder(salin), /tidak lengkap: Mulai dimotion\.bat/);
  fs.writeFileSync(path.join(salin, 'Mulai dimotion.bat'), '@echo off\r\n');
  assert.throws(() => periksaFolder(salin, '9.9.9'), /Nomor versinya tidak cocok/);
});

test.after(() => fs.rmSync(dir, { recursive: true, force: true }));
