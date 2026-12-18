/**
 * Gerçek temiz app.asar yedeği (v2.37.0+) ve mevcut canlı yamalı app.asar dosyasının
 * geçici kopyaları üzerinde yamalama, tekrar yamalama, eski yama devralma ve geri alma testleri.
 * CANLI app.asar DOSYASINA ASLA YAZMAZ.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { patchDesktopApp, restoreDesktopApp, isDesktopPatched, transformDesktopSources } = require('../src/patcher');
const { isArchivePatched } = require('../src/archive');
const { getArchivePath, getBackupDir } = require('../src/paths');

async function findCleanBackupArchive() {
  const bakDir = getBackupDir();
  if (!fs.existsSync(bakDir)) return null;
  const asar = await import('@electron/asar');
  const candidates = fs.readdirSync(bakDir)
    .filter(name => /^(?:app|trpack)-\d+-[a-f0-9]+\.asar$/i.test(name))
    .map(name => path.join(bakDir, name))
    .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
  return candidates.find(file => !isArchivePatched(asar, file)) || null;
}

function linkUnpackedIfPresent(resDir, liveArchive) {
  const liveUnpacked = `${liveArchive}.unpacked`;
  const tmpUnpacked = path.join(resDir, 'app.asar.unpacked');
  if (fs.existsSync(liveUnpacked) && !fs.existsSync(tmpUnpacked)) {
    fs.symlinkSync(liveUnpacked, tmpUnpacked, 'junction');
    return tmpUnpacked;
  }
  return null;
}

test('Temiz app.asar yedeği kopyası yamalanabilmeli, tekrar yamalanabilmeli ve birebir geri alınabilmelidir', async (t) => {
  const cleanBackup = await findCleanBackupArchive();
  if (!cleanBackup) {
    t.skip('Temiz yedek arşivi bulunamadı');
    return;
  }

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-tr-pack-clean-'));
  let tmpUnpackedLink = null;
  try {
    const appDir = path.join(tmpRoot, 'antigravity');
    const resDir = path.join(appDir, 'resources');
    const bakDir = path.join(tmpRoot, 'backups');
    fs.mkdirSync(resDir, { recursive: true });
    const tmpArchive = path.join(resDir, 'app.asar');
    fs.copyFileSync(cleanBackup, tmpArchive);
    tmpUnpackedLink = linkUnpackedIfPresent(resDir, getArchivePath());
    const originalBytes = fs.readFileSync(tmpArchive);

    // 1. Dry-run doğrulaması
    const dry = await patchDesktopApp({ archivePath: tmpArchive, backupDir: bakDir, dryRun: true });
    assert.equal(dry.success, true, dry.reason);
    assert.equal(dry.dryRun, true);
    assert.ok(dry.changedFiles.includes('dist/preload.js'));
    assert.ok(dry.changedFiles.includes('dist/menu.js'));
    assert.ok(dry.changedFiles.includes('dist/ipcHandlers.js'));
    assert.equal(fs.readFileSync(tmpArchive).equals(originalBytes), true, 'Dry-run arşivi değiştirmemeli');

    // 2. İlk yamalama
    const first = await patchDesktopApp({ archivePath: tmpArchive, backupDir: bakDir });
    assert.equal(first.success, true, first.reason);
    assert.match(first.version, /^\d+\.\d+\.\d+/);
    assert.equal(first.version, dry.version);
    const state1 = await isDesktopPatched({ archivePath: tmpArchive });
    assert.equal(state1.patched, true);
    assert.equal(state1.mode, 'antigravity-tr-pack');

    // 3. Tekrar yamalama (idempotency)
    const second = await patchDesktopApp({ archivePath: tmpArchive, backupDir: bakDir });
    assert.equal(second.success, true, second.reason);
    const state2 = await isDesktopPatched({ archivePath: tmpArchive });
    assert.equal(state2.patched, true);

    // 4. Geri alma ve byte eşitliği
    const restored = await restoreDesktopApp({ archivePath: tmpArchive, backupDir: bakDir });
    assert.equal(restored.restored, true, restored.reason);
    const stateAfterRestore = await isDesktopPatched({ archivePath: tmpArchive });
    assert.equal(stateAfterRestore.mode, 'unpatched');
    assert.equal(fs.readFileSync(tmpArchive).equals(originalBytes), true, 'Geri alınan arşiv orijinaliyle birebir aynı olmalı');
  } finally {
    if (tmpUnpackedLink && fs.existsSync(tmpUnpackedLink)) fs.unlinkSync(tmpUnpackedLink);
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('Mevcut antigravity-tr ile yamalı canlı app.asar kopyası temizce devralınabilmelidir', async (t) => {
  const liveArchive = getArchivePath();
  if (!fs.existsSync(liveArchive)) {
    t.skip('Canlı app.asar bulunamadı');
    return;
  }

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-tr-pack-takeover-'));
  let tmpUnpackedLink = null;
  try {
    const resDir = path.join(tmpRoot, 'resources');
    const bakDir = path.join(tmpRoot, 'backups');
    fs.mkdirSync(resDir, { recursive: true });
    const tmpArchive = path.join(resDir, 'app.asar');
    fs.copyFileSync(liveArchive, tmpArchive);
    tmpUnpackedLink = linkUnpackedIfPresent(resDir, liveArchive);

    const patchRes = await patchDesktopApp({ archivePath: tmpArchive, backupDir: bakDir });
    assert.equal(patchRes.success, true, patchRes.reason);

    const state = await isDesktopPatched({ archivePath: tmpArchive });
    assert.equal(state.patched, true);
    assert.equal(state.legacyPatched, false);
    assert.equal(state.mode, 'antigravity-tr-pack');
  } finally {
    if (tmpUnpackedLink && fs.existsSync(tmpUnpackedLink)) fs.unlinkSync(tmpUnpackedLink);
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('v2.38.0+ menu.js içindeki configureEditMenu Türkçeleştirilmiş Düzenle menüsünü de tanımalıdır', () => {
  const sampleMenu = [
    '"use strict";',
    'function configureEditMenu(appMenu) {',
    "  const editSubmenu = appMenu.items?.find((item) => item.label === 'Edit')?.submenu;",
    '  return editSubmenu;',
    '}',
    'function init(menu) {',
    '  electron_1.Menu.setApplicationMenu(menu);',
    '}'
  ].join('\n');
  const sources = new Map([
    ['dist/menu.js', sampleMenu],
    ['dist/preload.js', '"use strict";\n// preload\n']
  ]);

  const patchedOnce = transformDesktopSources(sources);
  const patchedMenu = patchedOnce.get('dist/menu.js');
  assert.ok(patchedMenu.includes("item.label === 'Edit' || item.label === 'Düzenle'"));

  const patchedTwice = transformDesktopSources(patchedOnce);
  assert.equal(patchedTwice.get('dist/menu.js'), patchedMenu, 'menu.js ikinci yamalamada özdeş kalmalıdır');
});

test('v2.39.0+ tray.js içindeki formatRunningAgentsLabel girintiden bağımsız Türkçeleştirilmelidir', () => {
  const sampleTray = [
    '"use strict";',
    'function formatRunningAgentsLabel(count) {',
    "    return ((count > 0 ? `${count}` : 'No') +",
    "        ' agent' +",
    "        (count === 1 ? '' : 's') +",
    "        ' running');",
    '}'
  ].join('\n');
  const sources = new Map([
    ['dist/tray.js', sampleTray],
    ['dist/preload.js', '"use strict";\n// preload\n']
  ]);

  const patched = transformDesktopSources(sources);
  const patchedTray = patched.get('dist/tray.js');
  assert.ok(patchedTray.includes("(count > 0 ? `${count} ajan çalışıyor` : 'Çalışan ajan yok')"));
  assert.equal(patchedTray.includes("' running'"), false);
});

test('v2.40.0+ customWindowControls.js içindeki pencere düğme etiketleri Türkçeleştirilmelidir', () => {
  const sampleControls = [
    '"use strict";',
    'const WINDOW_CONTROL_LABELS = {',
    "    minimize: 'Minimize',",
    "    maximize: 'Maximize',",
    "    close: 'Close',",
    '};'
  ].join('\n');
  const sources = new Map([
    ['dist/customWindowControls.js', sampleControls],
    ['dist/preload.js', '"use strict";\n// preload\n']
  ]);

  const patched = transformDesktopSources(sources);
  const out = patched.get('dist/customWindowControls.js');
  assert.ok(out.includes("minimize: 'Simge Durumuna Küçült'"));
  assert.ok(out.includes("maximize: 'Ekranı Kapla'"));
  assert.ok(out.includes("close: 'Kapat'"));
});

test('v2.42.0+ webviewBrowser.js içindeki Pano erişimi diyalogu Türkçeleştirilmelidir', () => {
  const sampleWebview = [
    '"use strict";',
    'const promptOptions = {',
    "  buttons: ['Allow', 'Block'],",
    "  title: 'Clipboard access',",
    '  message: `${origin} wants to read your clipboard.`,',
    "  detail: 'Only allow clipboard access if you expect this site to paste text or data.',",
    '};'
  ].join('\n');
  const sources = new Map([
    ['dist/webviewBrowser.js', sampleWebview],
    ['dist/preload.js', '"use strict";\n// preload\n']
  ]);

  const patched = transformDesktopSources(sources);
  const out = patched.get('dist/webviewBrowser.js');
  assert.ok(out.includes("buttons: ['İzin Ver', 'Engelle']"));
  assert.ok(out.includes("title: 'Pano erişimi'"));
  assert.ok(out.includes('`${origin} panonuzu okumak istiyor.`'));
  assert.ok(out.includes('pano erişimine izin verin.'));
});
