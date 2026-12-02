/**
 * Electron `app.asar` arşivini paket dışı (`unpacked`) dosyaları ve bütünlüğü bozmadan
 * güvenli biçimde yeniden yazar, yedekler ve geri yükler.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { Readable } = require('node:stream');

/**
 * Antigravity Desktop kurulum yolu için varsayılan harici kısa yedek klasörünü belirler.
 */
function resolveBackupDir(archivePath, options = {}) {
  if (options.backupDir) return path.resolve(options.backupDir);
  const normalized = path.resolve(archivePath).toLowerCase();
  const desktopMarker = `${path.sep}programs${path.sep}antigravity${path.sep}`;
  if (normalized.includes(desktopMarker)) {
    return path.join(os.homedir(), '.ag-tr-bak');
  }
  return path.dirname(archivePath);
}

/**
 * Arşivin herhangi bir Türkçe yama içerip içermediğini hızlıca kontrol eder.
 */
function isArchivePatched(asar, archiveFile) {
  try {
    const preload = asar.extractFile(archiveFile, path.normalize('dist/preload.js')).toString('utf8');
    return preload.includes('ANTIGRAVITY-TR-PACK START') || preload.includes('ANTIGRAVITY DESKTOP TÜRKÇE CANLI ARAYÜZ ÇEVİRMENİ');
  } catch {
    return false;
  }
}

/**
 * Eski `resources` içindeki `app.asar.backup-*` kalıntılarını harici kısa klasöre taşır.
 */
function migrateLegacyBackups(archivePath, backupDir) {
  const sourceDir = path.dirname(archivePath);
  if (!fs.existsSync(sourceDir) || path.resolve(sourceDir) === path.resolve(backupDir)) return [];
  const legacyEntries = fs.readdirSync(sourceDir)
    .filter(name => /^app\.asar\.backup-\d+-[a-f0-9]+(?:\.unpacked)?$/i.test(name) || name === 'app.asar.bak')
    .sort();
  if (!legacyEntries.length) return [];

  fs.mkdirSync(backupDir, { recursive: true });
  const moved = [];
  let index = 1;
  for (const name of legacyEntries) {
    let target = path.join(backupDir, `legacy-${index}`);
    while (fs.existsSync(target)) {
      index += 1;
      target = path.join(backupDir, `legacy-${index}`);
    }
    fs.renameSync(path.join(sourceDir, name), target);
    moved.push({ from: name, to: target });
    index += 1;
  }
  return moved;
}

/**
 * Harici yedek klasöründeki yedekleri budar; en az bir temiz (yamasız) yedeği daima korur.
 */
function pruneBackups(backupDir, maxBackups = 3, asar = null) {
  if (!Number.isFinite(maxBackups) || maxBackups < 1 || !fs.existsSync(backupDir)) return [];
  const entries = fs.readdirSync(backupDir)
    .filter(name => /^(?:app|trpack)-\d+-[a-f0-9]+\.asar$/i.test(name))
    .map(name => {
      const fullPath = path.join(backupDir, name);
      const patched = asar ? isArchivePatched(asar, fullPath) : false;
      return { name, fullPath, mtimeMs: fs.statSync(fullPath).mtimeMs, patched };
    })
    .sort((a, b) => b.mtimeMs - a.mtimeMs);

  // En güncel yamasız (temiz) yedeklerden en az 1 tanesini budama dışı bırak.
  const cleanBackup = entries.find(e => !e.patched);
  const keepSet = new Set(entries.slice(0, maxBackups).map(e => e.fullPath));
  if (cleanBackup) keepSet.add(cleanBackup.fullPath);

  const removed = [];
  for (const entry of entries) {
    if (keepSet.has(entry.fullPath)) continue;
    fs.rmSync(entry.fullPath, { force: true });
    fs.rmSync(`${entry.fullPath}.unpacked`, { recursive: true, force: true });
    removed.push(entry.fullPath);
  }
  return removed;
}

/**
 * Paket dışı (`unpacked`) dosyaların tamamında SHA-256 bütünlük karması olup olmadığını denetler.
 */
function allUnpackedHaveIntegrity(asar, archivePath, names) {
  let hasUnpacked = false;
  for (const name of names) {
    const entry = asar.statFile(archivePath, path.normalize(name), false);
    if ('files' in entry || !entry.unpacked) continue;
    hasUnpacked = true;
    if (entry.integrity?.algorithm !== 'SHA256' || !entry.integrity?.hash) return false;
  }
  return hasUnpacked;
}

/**
 * Yama öncesi mevcut `app.asar` dosyasının anlık yedeğini alır.
 */
function createBackupSnapshot(asar, archivePath, names, options = {}) {
  const backupDir = resolveBackupDir(archivePath, options);
  const external = path.resolve(backupDir) !== path.resolve(path.dirname(archivePath));
  fs.mkdirSync(backupDir, { recursive: true });

  const suffix = `${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
  const backup = external
    ? path.join(backupDir, `trpack-${suffix}.asar`)
    : `${archivePath}.backup-${suffix}`;

  fs.copyFileSync(archivePath, backup, fs.constants.COPYFILE_EXCL);
  const now = new Date();
  try { fs.utimesSync(backup, now, now); } catch (_) {}

  const unpackedDir = `${archivePath}.unpacked`;
  const hasUnpackedFiles = names.some(name => {
    const entry = asar.statFile(archivePath, path.normalize(name), false);
    return !('files' in entry) && !!entry.unpacked;
  });

  if (hasUnpackedFiles && fs.existsSync(unpackedDir)) {
    const canSkipUnpackedCopy = external && !options.includeUnpacked && allUnpackedHaveIntegrity(asar, archivePath, names);
    if (!canSkipUnpackedCopy) {
      fs.cpSync(unpackedDir, `${backup}.unpacked`, { recursive: true, errorOnExist: true });
    }
  }

  if (external) {
    pruneBackups(backupDir, options.maxBackups ?? 3, asar);
  }
  return backup;
}

/**
 * `app.asar` arşivini güvenli geçici dosya üzerinden yamalar ve byte-byte doğrular.
 */
async function rewriteArchive(archivePath, replacements, options = {}) {
  const asar = await import('@electron/asar');
  asar.uncacheAll();
  const backupDir = resolveBackupDir(archivePath, options);
  if (path.resolve(backupDir) !== path.resolve(path.dirname(archivePath))) {
    migrateLegacyBackups(archivePath, backupDir);
  }

  const names = asar.listPackage(archivePath).map(name => name.replaceAll('\\', '/').replace(/^\//, ''));
  for (const name of replacements.keys()) {
    if (!names.includes(name)) throw new Error(`Arşivde dosya bulunamadı: ${name}`);
  }

  const streams = names.map(name => {
    const entry = asar.statFile(archivePath, path.normalize(name), false);
    if ('files' in entry) return { type: 'directory', path: name, unpacked: !!entry.unpacked };
    if ('link' in entry) throw new Error('Sembolik bağlantı içeren arşiv bu sürümde desteklenmiyor.');
    if (entry.unpacked && replacements.has(name)) throw new Error(`Paket dışı dosya değişikliği desteklenmiyor: ${name}`);
    const bytes = replacements.get(name) || asar.extractFile(archivePath, path.normalize(name));
    return {
      type: 'file',
      path: name,
      unpacked: !!entry.unpacked,
      stat: { size: bytes.length, mode: entry.executable ? 0o755 : 0o644 },
      streamGenerator: () => Readable.from([bytes])
    };
  });

  const temporary = fs.mkdtempSync(path.join(path.dirname(archivePath), '.ag-tr-pack-'));
  const candidate = path.join(temporary, 'app.asar');
  try {
    await asar.createPackageFromStreams(candidate, streams);
    asar.uncacheAll();
    for (const name of names) {
      const original = asar.statFile(archivePath, path.normalize(name), false);
      const next = asar.statFile(candidate, path.normalize(name), false);
      if (!!original.unpacked !== !!next.unpacked) throw new Error(`Paket türü değişti: ${name}`);
      if ('files' in original) continue;
      const expected = replacements.get(name) || asar.extractFile(archivePath, path.normalize(name));
      if (!expected.equals(asar.extractFile(candidate, path.normalize(name)))) {
        throw new Error(`Arşiv doğrulaması başarısız: ${name}`);
      }
    }
    const backup = createBackupSnapshot(asar, archivePath, names, options);
    fs.renameSync(candidate, archivePath);
    asar.uncacheAll();
    return { success: true, backup, changedFiles: [...replacements.keys()] };
  } finally {
    fs.rmSync(temporary, { recursive: true, force: true });
  }
}

/**
 * Yedek arşiv dosyasını sürüm ve SHA-256 bütünlük doğrulamasıyla geri yükler.
 */
async function restoreArchive(archivePath, backupPath, options = {}) {
  const asar = await import('@electron/asar');
  asar.uncacheAll();
  const readVersion = file => JSON.parse(asar.extractFile(file, 'package.json').toString()).version;
  if (readVersion(archivePath) !== readVersion(backupPath)) {
    throw new Error('Yedek ve kurulu uygulamanın sürümleri farklı; geri alma durduruldu.');
  }
  const temp = fs.mkdtempSync(path.join(path.dirname(archivePath), '.ag-tr-pack-restore-'));
  try {
    const staged = path.join(temp, 'app.asar');
    fs.copyFileSync(backupPath, staged);
    const names = asar.listPackage(backupPath).map(n => n.replaceAll('\\', '/').replace(/^\//, ''));
    for (const name of names) {
      const entry = asar.statFile(backupPath, path.normalize(name), false);
      if ('files' in entry) continue;
      if ('link' in entry) throw new Error('Sembolik bağlantı içeren yedek desteklenmiyor.');
      if (entry.unpacked) {
        const current = fs.readFileSync(path.join(archivePath + '.unpacked', name));
        const separate = path.join(backupPath + '.unpacked', name);
        const expectedHash = entry.integrity?.hash;
        if (fs.existsSync(separate)) {
          if (!current.equals(fs.readFileSync(separate))) throw new Error(`Paket dışı dosya farklı: ${name}`);
        } else if (!expectedHash || crypto.createHash('sha256').update(current).digest('hex') !== expectedHash) {
          throw new Error(`Paket dışı yedek doğrulanamadı: ${name}`);
        }
      } else {
        const bytes = asar.extractFile(backupPath, path.normalize(name));
        if (entry.integrity?.hash && crypto.createHash('sha256').update(bytes).digest('hex') !== entry.integrity.hash) {
          throw new Error(`Yedek bütünlüğü bozuk: ${name}`);
        }
      }
    }
    const saved = createBackupSnapshot(asar, archivePath, names, options);
    fs.renameSync(staged, archivePath);
    asar.uncacheAll();
    return { restored: true, backup: saved, restoredFrom: backupPath };
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
}

module.exports = {
  resolveBackupDir,
  isArchivePatched,
  migrateLegacyBackups,
  pruneBackups,
  rewriteArchive,
  restoreArchive
};
