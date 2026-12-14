'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');
const vm = require('vm');
const Module = require('module');
const inspector = require('inspector');

const APP_ROOT = process.pkg ? path.dirname(process.execPath) : path.resolve(__dirname, '..');
const VAULT_FILE = path.join(APP_ROOT, 'runtime', 'muse.vault');

// Injected uniquely on every build (split XOR-masked 32-byte build secret)
const __M = [99,148,101,36,16,175,163,188,166,12,52,20,163,199,162,112,179,161,153,200,164,229,100,204,166,154,231,155,206,111,133,151];
const __C0 = [25,160,207,234,91,22,88,222];
const __C1 = [130,127,194,127,143,82,211,215];
const __C2 = [243,123,47,0,26,53,12,198];
const __C3 = [226,85,212,132,191,211,117,194];

function fail(msg) {
  console.error('\n================================================================');
  console.error('[MUSE SECURITY / BAN QUYEN] ' + msg);
  console.error('Phan mem nay thuoc ban quyen doc quyen (xem file LICENSE).');
  console.error('Nghiem cam moi hanh vi chinh sua, giai ma hoac can thiep ma nguon.');
  console.error('================================================================\n');
  process.exit(1);
}

function assertCleanEnvironment() {
  if (inspector && typeof inspector.url === 'function' && inspector.url()) {
    fail('Phat hien trinh go loi (Inspector/Debugger) dang duoc gan.');
  }
  const combinedFlags = []
    .concat(process.execArgv || [])
    .concat(String(process.env.NODE_OPTIONS || '').split(/\s+/))
    .map((s) => String(s || '').trim().toLowerCase())
    .filter(Boolean);

  const blocked = [
    '--inspect',
    '--debug',
    '--require',
    '-r',
    '--import',
    '--loader',
    '--experimental-loader',
    '--eval',
    '-e',
    '--print',
    '-p',
    '--preload'
  ];

  for (const flag of combinedFlags) {
    for (const b of blocked) {
      if (flag === b || flag.startsWith(b + '=')) {
        fail('Phat hien co chay khong hop le (' + b + '). Khong duoc phep go loi hoac chen ma ngoai.');
      }
    }
  }

  if (!process.pkg) {
    const expectedEntry = path.resolve(APP_ROOT, 'server.js');
    if (!require.main || path.resolve(require.main.filename) !== expectedEntry) {
      fail('Khoi chay sai diem vao he thong. Vui long chay qua Start_Muse_Tool hoac node server.js.');
    }
  }
}

function normalizeText(str) {
  return String(str || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
}

function sha256Hex(str) {
  return crypto.createHash('sha256').update(Buffer.from(str, 'utf8')).digest('hex');
}

function hmacSha256(key, data) {
  return crypto.createHmac('sha256', key).update(data).digest();
}

function rebuildSecret() {
  const joined = __C0.concat(__C1, __C2, __C3);
  const out = Buffer.alloc(joined.length);
  for (let i = 0; i < joined.length; i++) {
    out[i] = (joined[i] ^ __M[i]) & 0xff;
  }
  return out;
}

function deriveKeys(secret, salt, contextBuf) {
  const prk = hmacSha256(salt, Buffer.concat([secret, contextBuf]));
  let u = prk;
  const idxBuf = Buffer.allocUnsafe(4);
  for (let i = 0; i < 2048; i++) {
    idxBuf.writeUInt32BE(i, 0);
    u = hmacSha256(prk, Buffer.concat([u, idxBuf]));
  }
  const encKey = hmacSha256(u, Buffer.concat([Buffer.from('MUSE_ENC_KEY_V1', 'utf8'), Buffer.from([1])]));
  const macKey = hmacSha256(u, Buffer.concat([Buffer.from('MUSE_MAC_KEY_V1', 'utf8'), Buffer.from([2])]));
  prk.fill(0);
  u.fill(0);
  return { encKey, macKey };
}

function loadVaultPayload() {
  const licensePath = path.join(APP_ROOT, 'LICENSE');
  const pkgPath = path.join(APP_ROOT, 'package.json');
  const entryPath = path.join(APP_ROOT, 'server.js');

  if (!fs.existsSync(licensePath)) {
    fail('Thieu tap tin ban quyen LICENSE.');
  }
  if (!fs.existsSync(pkgPath) || !fs.existsSync(entryPath) || !fs.existsSync(VAULT_FILE)) {
    fail('Thieu tap tin he thong bat buoc (package.json, server.js hoac runtime/muse.vault).');
  }

  let pkg;
  try {
    pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  } catch {
    fail('Tap tin package.json bi hong hoac da bi chinh sua.');
  }

  if (pkg.license !== 'SEE LICENSE IN LICENSE') {
    fail('Thong tin giay phep trong package.json da bi thay doi trai phep.');
  }

  const licenseHash = sha256Hex(normalizeText(fs.readFileSync(licensePath, 'utf8')));
  const entryHash = sha256Hex(normalizeText(fs.readFileSync(entryPath, 'utf8')));
  const pkgMeta = String(pkg.name || '') + '|' + String(pkg.author || '') + '|' + String(pkg.license || '');
  const contextBuf = Buffer.from('MUSE-DRM-V1|' + licenseHash + '|' + entryHash + '|' + pkgMeta, 'utf8');

  const raw = fs.readFileSync(VAULT_FILE);
  if (raw.length < 88 || raw.subarray(0, 8).toString('ascii') !== 'MUSEVLT1') {
    fail('Tap tin bao mat runtime/muse.vault khong hop le hoac bi hong.');
  }

  const salt = raw.subarray(8, 40);
  const iv = raw.subarray(40, 56);
  const ciphertext = raw.subarray(56, raw.length - 32);
  const actualMac = raw.subarray(raw.length - 32);

  const secret = rebuildSecret();
  const { encKey, macKey } = deriveKeys(secret, salt, contextBuf);
  secret.fill(0);

  const expectedMac = hmacSha256(macKey, Buffer.concat([raw.subarray(0, raw.length - 32), contextBuf]));
  macKey.fill(0);

  if (actualMac.length !== expectedMac.length || !crypto.timingSafeEqual(actualMac, expectedMac)) {
    encKey.fill(0);
    fail('Phat hien thay doi trai phep o LICENSE, package.json, server.js hoac runtime/muse.vault!');
  }

  let gzBuf;
  let jsonBuf;
  try {
    const decipher = crypto.createDecipheriv('aes-256-cbc', encKey, iv);
    gzBuf = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    jsonBuf = zlib.gunzipSync(gzBuf);
    const parsed = JSON.parse(jsonBuf.toString('utf8'));
    return parsed;
  } catch {
    fail('Khong the xac thuc goi thuc thi bao mat. Tep he thong co the da bi sua doi.');
  } finally {
    encKey.fill(0);
    if (gzBuf) gzBuf.fill(0);
    if (jsonBuf) jsonBuf.fill(0);
  }
}

function bootProtectedApp(payload) {
  const vFiles = (payload && payload.files) || {};
  const vCache = Object.create(null);
  const rootRequire = Module.createRequire(path.join(APP_ROOT, 'package.json'));

  const virtualPublicDir = path.resolve(APP_ROOT, 'public');
  const virtualHashesPath = path.resolve(APP_ROOT, 'src', 'auth_hashes.json');

  const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.ico': 'image/x-icon'
  };

  function createMemoryStatic() {
    return function memoryStaticMiddleware(req, res, next) {
      if (req.method !== 'GET' && req.method !== 'HEAD') return next();
      let reqPath = String(req.path || '/').split('?')[0];
      if (reqPath === '/') reqPath = '/index.html';
      const clean = path.posix.normalize(reqPath).replace(/^\/+/, '');
      if (!clean || clean.startsWith('..') || clean.includes('..')) return next();
      const key = 'public/' + clean;
      if (!Object.prototype.hasOwnProperty.call(vFiles, key)) return next();
      const content = vFiles[key];
      const ext = path.posix.extname(clean).toLowerCase();
      res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('X-Frame-Options', 'DENY');
      if (req.method === 'HEAD') return res.status(200).end();
      return res.status(200).send(content);
    };
  }

  let wrappedExpressCache = null;
  function getWrappedExpress() {
    if (wrappedExpressCache) return wrappedExpressCache;
    const realExpress = rootRequire('express');
    wrappedExpressCache = new Proxy(realExpress, {
      get(target, prop, receiver) {
        if (prop === 'static') {
          return function wrappedStatic(rootPath, opts) {
            if (typeof rootPath === 'string' && path.resolve(rootPath) === virtualPublicDir) {
              return createMemoryStatic();
            }
            return target.static(rootPath, opts);
          };
        }
        return Reflect.get(target, prop, receiver);
      }
    });
    return wrappedExpressCache;
  }

  const realFs = rootRequire('fs');
  const wrappedAuthFs = Object.create(realFs);
  wrappedAuthFs.existsSync = function (p) {
    if (typeof p === 'string' && path.resolve(p) === virtualHashesPath) {
      return Object.prototype.hasOwnProperty.call(vFiles, 'src/auth_hashes.json');
    }
    return realFs.existsSync(p);
  };
  wrappedAuthFs.readFileSync = function (p, opts) {
    if (typeof p === 'string' && path.resolve(p) === virtualHashesPath) {
      const data = vFiles['src/auth_hashes.json'];
      if (opts === 'utf8' || (opts && opts.encoding === 'utf8')) return data;
      return Buffer.from(data, 'utf8');
    }
    return realFs.readFileSync(p, opts);
  };

  function resolveVirtual(fromKey, request) {
    const baseDir = path.posix.dirname(fromKey);
    const joined = path.posix.normalize(path.posix.join(baseDir === '.' ? '' : baseDir, request));
    const candidates = [joined, joined + '.js', joined + '.json', joined + '/index.js'];
    for (const c of candidates) {
      if (Object.prototype.hasOwnProperty.call(vFiles, c)) return c;
    }
    return null;
  }

  function loadVirtual(vKey) {
    if (vCache[vKey]) return vCache[vKey].exports;
    const source = vFiles[vKey];
    if (typeof source !== 'string') {
      fail('Khong tim thay module bao mat: ' + vKey);
    }
    if (vKey.endsWith('.json')) {
      const parsed = JSON.parse(source);
      vCache[vKey] = { exports: parsed };
      return parsed;
    }
    const mod = { exports: {} };
    vCache[vKey] = mod;

    const vFilename = path.resolve(APP_ROOT, ...vKey.split('/'));
    const vDirname = path.dirname(vFilename);

    const localRequire = function (req) {
      if (req === 'express' && vKey === 'server.js') return getWrappedExpress();
      if (req === 'fs' && vKey === 'src/auth.js') return wrappedAuthFs;
      if (req.startsWith('.')) {
        const target = resolveVirtual(vKey, req);
        if (target) return loadVirtual(target);
        return rootRequire(path.resolve(vDirname, req));
      }
      return rootRequire(req);
    };
    localRequire.resolve = rootRequire.resolve;

    const wrapper = '(function(exports, require, module, __filename, __dirname) {\n' + source + '\n})';
    const compiled = vm.runInThisContext(wrapper, { filename: 'muse://protected/' + vKey });
    compiled(mod.exports, localRequire, mod, vFilename, vDirname);
    return mod.exports;
  }

  loadVirtual('server.js');
}

assertCleanEnvironment();
const payload = loadVaultPayload();
bootProtectedApp(payload);
