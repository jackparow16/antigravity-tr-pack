/**
 * Antigravity Desktop Türkçe Dil Paketi için Windows dosya ve klasör yolları.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

/**
 * Ortam veya test geçersiz kılmalarını kullanarak temel kullanıcı dizinlerini çözer.
 */
function resolveBaseDirs(overrides = {}) {
  const homeDir = overrides.homeDir || os.homedir();
  const localAppData = overrides.localAppData || process.env.LOCALAPPDATA || path.join(homeDir, 'AppData', 'Local');
  const appData = overrides.appData || process.env.APPDATA || path.join(homeDir, 'AppData', 'Roaming');
  return { homeDir, localAppData, appData };
}

/**
 * Antigravity Desktop kurulum dizinini döndürür.
 */
function getDesktopAppDir(overrides = {}) {
  if (overrides.desktopAppDir) return path.resolve(overrides.desktopAppDir);
  const { localAppData } = resolveBaseDirs(overrides);
  return path.join(localAppData, 'Programs', 'antigravity');
}

/**
 * Antigravity Desktop `app.asar` arşiv yolunu döndürür.
 */
function getArchivePath(overrides = {}) {
  if (overrides.archivePath) return path.resolve(overrides.archivePath);
  return path.join(getDesktopAppDir(overrides), 'resources', 'app.asar');
}

/**
 * Dil paketinin kalıcı kurulum klasörünü (`%LOCALAPPDATA%\antigravity-tr-pack`) döndürür.
 */
function getInstallDir(overrides = {}) {
  if (overrides.installDir) return path.resolve(overrides.installDir);
  const { localAppData } = resolveBaseDirs(overrides);
  return path.join(localAppData, 'antigravity-tr-pack');
}

/**
 * Yedeklerin tutulacağı kısa ve güvenli harici klasörü (`%USERPROFILE%\.ag-tr-bak`) döndürür.
 */
function getBackupDir(overrides = {}) {
  if (overrides.backupDir) return path.resolve(overrides.backupDir);
  const { homeDir } = resolveBaseDirs(overrides);
  return path.join(homeDir, '.ag-tr-bak');
}

/**
 * Kurulu eklenti ve becerilerin salt okunur taranacağı kök klasörleri döndürür.
 */
function getScanRoots(overrides = {}) {
  const { homeDir } = resolveBaseDirs(overrides);
  return {
    pluginsDir: overrides.pluginsDir || path.join(homeDir, '.gemini', 'config', 'plugins'),
    builtinSkillsDir: overrides.builtinSkillsDir || path.join(homeDir, '.gemini', 'antigravity', 'builtin', 'skills'),
    userSkillsDir: overrides.userSkillsDir || path.join(homeDir, '.gemini', 'config', 'skills'),
    marketplaceCacheDir: overrides.marketplaceCacheDir || path.join(homeDir, '.gemini', 'antigravity', 'cache', 'marketplaces')
  };
}

/**
 * Geliştirici modu canlı eksik metin toplayıcısı için bayrak ve çıktı dosyalarını döndürür.
 */
function getCollectorFiles(overrides = {}) {
  const installDir = getInstallDir(overrides);
  return {
    installDir,
    flagFile: overrides.collectorFlagFile || path.join(installDir, 'collector.enabled'),
    dataFile: overrides.collectorDataFile || path.join(installDir, 'collected-missing.json')
  };
}

/**
 * Otomasyon, kısayol ve güvenli güncelleme becerisi yollarını döndürür.
 */
function getAutomationPaths(overrides = {}) {
  const { homeDir, appData } = resolveBaseDirs(overrides);
  const installDir = getInstallDir(overrides);
  const desktopAppDir = getDesktopAppDir(overrides);
  const startMenuPrograms = path.join(appData, 'Microsoft', 'Windows', 'Start Menu', 'Programs');
  const taskbarPinned = path.join(appData, 'Microsoft', 'Internet Explorer', 'Quick Launch', 'User Pinned', 'TaskBar');

  return {
    homeDir,
    installDir,
    desktopAppDir,
    desktopExe: path.join(desktopAppDir, 'Antigravity.exe'),
    cliEntry: path.join(installDir, 'bin', 'antigravity-tr-pack.js'),
    logFile: path.join(installDir, 'auto-patch.log'),
    lockFile: path.join(installDir, 'auto-patch.lock'),
    hiddenRunnerVbs: path.join(installDir, 'run-auto-patch.vbs'),
    launcherVbs: path.join(installDir, 'launch-antigravity-tr.vbs'),
    desktopShortcut: path.join(homeDir, 'Desktop', 'Antigravity (Türkçe).lnk'),
    standardDesktopShortcut: path.join(homeDir, 'Desktop', 'Antigravity.lnk'),
    startMenuShortcut: path.join(startMenuPrograms, 'Antigravity.lnk'),
    taskbarShortcut: path.join(taskbarPinned, 'Antigravity.lnk'),
    safeUpdateScript: overrides.safeUpdateScript || path.join(homeDir, '.gemini', 'config', 'skills', 'antigravity-safe-update', 'scripts', 'safe-update.ps1')
  };
}

/**
 * Proje kök dizinini bulur.
 */
function getDefaultProjectRoot() {
  return path.resolve(__dirname, '..');
}

/**
 * Dosya veya dizinin var olup olmadığını güvenli biçimde denetler.
 */
function existsSafe(targetPath) {
  try {
    return fs.existsSync(targetPath);
  } catch {
    return false;
  }
}

module.exports = {
  resolveBaseDirs,
  getDesktopAppDir,
  getArchivePath,
  getInstallDir,
  getBackupDir,
  getScanRoots,
  getCollectorFiles,
  getAutomationPaths,
  getDefaultProjectRoot,
  existsSafe
};
