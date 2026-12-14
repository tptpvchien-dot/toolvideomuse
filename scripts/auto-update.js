'use strict';

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT_DIR = path.resolve(__dirname, '..');
const VERSION_FILE = path.join(ROOT_DIR, '.muse_version');
const REPO_OWNER = 'tptpvchien-dot';
const REPO_NAME = 'toolvideomuse';
const BRANCH = 'main';

const API_COMMIT_URL = `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/commits/${BRANCH}`;
const ZIP_URL = `https://github.com/${REPO_OWNER}/${REPO_NAME}/archive/refs/heads/${BRANCH}.zip`;

const PRESERVED_DIRS = new Set(['profiles', 'uploads', 'outputs', 'data', 'node_modules', '.git']);

async function fetchJsonWithTimeout(url, timeoutMs = 5000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'MuseDirectorStudio-Updater',
        Accept: 'application/vnd.github+json'
      }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function downloadFile(url, destPath, timeoutMs = 60000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'MuseDirectorStudio-Updater' }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const ab = await res.arrayBuffer();
    fs.writeFileSync(destPath, Buffer.from(ab));
  } finally {
    clearTimeout(timer);
  }
}

function copyDirOverwrite(srcDir, dstDir) {
  if (!fs.existsSync(dstDir)) fs.mkdirSync(dstDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    if (dstDir === ROOT_DIR && PRESERVED_DIRS.has(entry.name)) continue;
    const srcPath = path.join(srcDir, entry.name);
    const dstPath = path.join(dstDir, entry.name);
    if (entry.isDirectory()) {
      copyDirOverwrite(srcPath, dstPath);
    } else {
      fs.copyFileSync(srcPath, dstPath);
    }
  }
}

function stopRunningServerOnPort(port = 3456) {
  if (process.platform !== 'win32') return;
  try {
    const out = execSync(`netstat -ano | findstr ":${port} " | findstr "LISTENING"`, { encoding: 'utf8' });
    const pids = new Set();
    for (const line of out.split(/\r?\n/)) {
      const parts = line.trim().split(/\s+/);
      const pid = parts[parts.length - 1];
      if (pid && /^\d+$/.test(pid) && pid !== '0') pids.add(pid);
    }
    for (const pid of pids) {
      execSync(`taskkill /F /PID ${pid}`, { stdio: 'ignore' });
    }
  } catch {
    // no server running on port
  }
}

async function main() {
  // Never self-overwrite the original source repo (detected by presence of src/ and scripts/build-protected.js)
  if (fs.existsSync(path.join(ROOT_DIR, 'src')) && fs.existsSync(path.join(ROOT_DIR, 'scripts', 'build-protected.js'))) {
    return;
  }

  let remoteSha = '';
  try {
    const data = await fetchJsonWithTimeout(API_COMMIT_URL, 5000);
    remoteSha = String(data && data.sha ? data.sha : '').trim();
  } catch {
    console.log('[Auto-Update] Khong the ket noi GitHub de kiem tra cap nhat, tiep tuc chay ban hien tai.');
    return;
  }

  if (!remoteSha) return;

  const localSha = fs.existsSync(VERSION_FILE) ? fs.readFileSync(VERSION_FILE, 'utf8').trim() : '';
  if (localSha === remoteSha) {
    console.log('[Auto-Update] Dang dung phien ban moi nhat.');
    return;
  }

  console.log('[Auto-Update] Phat hien ban cap nhat moi tren GitHub -> Dang tu dong tai ve...');
  const tmpZip = path.join(ROOT_DIR, '_muse_update.zip');
  const tmpExtract = path.join(ROOT_DIR, '_muse_update_tmp');

  try {
    if (fs.existsSync(tmpZip)) fs.rmSync(tmpZip, { force: true });
    if (fs.existsSync(tmpExtract)) fs.rmSync(tmpExtract, { recursive: true, force: true });

    await downloadFile(ZIP_URL, tmpZip, 60000);

    if (process.platform === 'win32') {
      execSync(
        `powershell -NoProfile -ExecutionPolicy Bypass -Command "Expand-Archive -LiteralPath '${tmpZip.replace(/'/g, "''")}' -DestinationPath '${tmpExtract.replace(/'/g, "''")}' -Force"`,
        { stdio: 'ignore' }
      );
    } else {
      execSync(`unzip -oq "${tmpZip}" -d "${tmpExtract}"`, { stdio: 'ignore' });
    }

    const extractedRoot = path.join(tmpExtract, `${REPO_NAME}-${BRANCH}`);
    if (!fs.existsSync(extractedRoot)) {
      throw new Error('Khong tim thay thu muc giai nen.');
    }

    const oldPkg = fs.existsSync(path.join(ROOT_DIR, 'package.json'))
      ? fs.readFileSync(path.join(ROOT_DIR, 'package.json'), 'utf8')
      : '';

    // Stop old background server so new runtime/muse.vault is loaded cleanly
    stopRunningServerOnPort(3456);

    copyDirOverwrite(extractedRoot, ROOT_DIR);
    fs.writeFileSync(VERSION_FILE, remoteSha, 'utf8');

    const newPkg = fs.existsSync(path.join(ROOT_DIR, 'package.json'))
      ? fs.readFileSync(path.join(ROOT_DIR, 'package.json'), 'utf8')
      : '';

    if (oldPkg !== newPkg) {
      console.log('[Auto-Update] package.json thay doi -> Dang cap nhat thu vien (npm install)...');
      execSync('npm install --no-audit --no-fund', { cwd: ROOT_DIR, stdio: 'inherit' });
    }

    console.log(`[Auto-Update] Da cap nhat thanh cong len phien ban moi (${remoteSha.slice(0, 7)})! Du lieu nguoi dung duoc giu nguyen.`);
  } catch (err) {
    console.warn('[Auto-Update] Cap nhat that bai, tiep tuc dung phien ban hien tai:', err.message);
  } finally {
    try { if (fs.existsSync(tmpZip)) fs.rmSync(tmpZip, { force: true }); } catch {}
    try { if (fs.existsSync(tmpExtract)) fs.rmSync(tmpExtract, { recursive: true, force: true }); } catch {}
  }
}

main();
