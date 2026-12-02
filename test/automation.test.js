/**
 * Kalıcı kurulum, geliştirici modu toplayıcısı ve safe-update.ps1 köprüsü testleri.
 * Tüm testler izole geçici klasörlerde çalışır.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { deployToInstallDir, writeAutomationVbsFiles, generateSafeUpdateBridge } = require('../src/automation');
const {
  setCollectorEnabled,
  getCollectorStatus,
  exportCollectedMissing,
  clearCollectedMissing
} = require('../src/dev-collector');

test('deployToInstallDir kalıcı dizine gerekli tüm proje dosyalarını kopyalamalıdır', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-tr-pack-deploy-'));
  try {
    const installDir = path.join(tmpRoot, 'antigravity-tr-pack');
    const res = deployToInstallDir(path.resolve(__dirname, '..'), { installDir });
    assert.equal(res.deployed, true);
    assert.equal(fs.existsSync(path.join(installDir, 'bin', 'antigravity-tr-pack.js')), true);
    assert.equal(fs.existsSync(path.join(installDir, 'dictionaries', 'ui-core.json')), true);
    assert.equal(fs.existsSync(path.join(installDir, 'dictionaries', 'skills.json')), true);

    const vbs = writeAutomationVbsFiles({ installDir, desktopAppDir: path.join(tmpRoot, 'app') });
    assert.equal(fs.existsSync(vbs.hiddenRunnerVbs), true);
    assert.equal(fs.existsSync(vbs.launcherVbs), true);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('dev-collector aç/kapa/dışa aktar/temizle akışı doğru çalışmalıdır', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-tr-pack-collector-'));
  try {
    const installDir = path.join(tmpRoot, 'install');
    const onState = setCollectorEnabled(true, { installDir });
    assert.equal(onState.enabled, true);

    fs.writeFileSync(onState.dataFile, JSON.stringify({
      'Settings': { context: 'ui', firstSeen: '2026-12-02T10:00:00Z' },
      'Unseen Brand New UI Label': { context: 'marketplace', firstSeen: '2026-12-02T10:00:00Z' }
    }), 'utf8');

    const exported = exportCollectedMissing({ installDir });
    assert.equal(exported.count, 1);
    assert.equal(Object.hasOwn(exported.entries, 'Unseen Brand New UI Label'), true);
    assert.equal(Object.hasOwn(exported.entries, 'Settings'), false);

    const cleared = clearCollectedMissing({ installDir });
    assert.equal(cleared.rawCount, 0);

    const offState = setCollectorEnabled(false, { installDir });
    assert.equal(offState.enabled, false);
    assert.equal(getCollectorStatus({ installDir }).enabled, false);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('generateSafeUpdateBridge geçici safe-update.ps1 kopyasındaki $trCli yolunu güncellemelidir', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-tr-pack-bridge-'));
  try {
    const installDir = path.join(tmpRoot, 'antigravity-tr-pack');
    const safeScript = path.join(tmpRoot, 'safe-update.ps1');
    fs.writeFileSync(safeScript, "$trCli = 'C:\\old\\antigravity-tr.js'\n", 'utf8');

    const res = generateSafeUpdateBridge({ installDir, safeUpdateScript: safeScript });
    assert.equal(res.updated, true);
    assert.equal(fs.existsSync(res.backupPath), true);
    const updatedContent = fs.readFileSync(safeScript, 'utf8');
    assert.ok(updatedContent.includes('antigravity-tr-pack.js'));
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});
