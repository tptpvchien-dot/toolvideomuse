const fs = require('fs');
const { execSync } = require('child_process');
const { chromium } = require('playwright');

function hasSystemBrowser() {
  const candidates = process.platform === 'win32'
    ? [
        'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
        `${process.env.LOCALAPPDATA || ''}\\Google\\Chrome\\Application\\chrome.exe`,
        'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
        'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
      ]
    : process.platform === 'darwin'
      ? [
          '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
          '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'
        ]
      : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'];

  return candidates.some((p) => p && fs.existsSync(p));
}

function ensurePlaywrightChromium({ silent = false } = {}) {
  try {
    const execPath = chromium.executablePath();
    if (execPath && fs.existsSync(execPath)) {
      if (!silent) console.log(`[Playwright] Chromium ready: ${execPath}`);
      return true;
    }
  } catch {
    // executablePath() can throw if browsers aren't installed yet
  }

  console.log('[Playwright] Chromium chưa được cài đặt. Đang tự động tải xuống (chỉ chạy 1 lần)...');
  try {
    execSync('npx playwright install chromium', {
      stdio: 'inherit',
      cwd: require('path').join(__dirname, '..')
    });
    const execPath = chromium.executablePath();
    if (execPath && fs.existsSync(execPath)) {
      console.log(`[Playwright] Đã cài đặt Chromium thành công: ${execPath}`);
      return true;
    }
  } catch (err) {
    console.warn('[Playwright] Không thể tự tải Chromium:', err.message);
    if (hasSystemBrowser()) {
      console.log('[Playwright] Sẽ sử dụng trình duyệt Chrome/Edge có sẵn trên máy.');
      return true;
    }
    return false;
  }
  return false;
}

if (require.main === module) {
  const ok = ensurePlaywrightChromium();
  if (!ok) {
    console.error('[Playwright] Vui lòng chạy thủ công: npx playwright install chromium');
    process.exitCode = 1;
  }
}

module.exports = { ensurePlaywrightChromium, hasSystemBrowser };
