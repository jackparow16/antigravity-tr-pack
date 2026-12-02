/**
 * Kalıcı kurulum (%LOCALAPPDATA%\antigravity-tr-pack), zamanlanmış görev, masaüstü kısayolu
 * ve `antigravity-safe-update` beceri köprüsü yönetimi.
 */
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const {
  getAutomationPaths,
  getDefaultProjectRoot,
  getBackupDir,
  existsSafe
} = require('./paths');
const { isDesktopPatched } = require('./patcher');
const { getCollectorStatus } = require('./dev-collector');

const TASK_NAME = 'AntigravityTR-AutoPatch';

/**
 * Proje dosyalarını ve `@electron/asar` çalışma bağımlılığını kalıcı dizine kurar.
 */
function deployToInstallDir(projectRoot = getDefaultProjectRoot(), overrides = {}) {
  const paths = getAutomationPaths(overrides);
  const target = paths.installDir;
  fs.mkdirSync(target, { recursive: true });

  const copyItems = ['bin', 'src', 'dictionaries', 'scripts', 'package.json', 'README.md'];
  for (const item of copyItems) {
    const srcPath = path.join(projectRoot, item);
    if (!fs.existsSync(srcPath)) continue;
    const destPath = path.join(target, item);
    fs.cpSync(srcPath, destPath, { recursive: true, force: true });
  }

  // Yalnızca çalışma zamanında gereken node_modules kopyalanır (devDependencies hariç tutulabilir veya tam kopyalanır).
  const srcNodeModules = path.join(projectRoot, 'node_modules');
  const destNodeModules = path.join(target, 'node_modules');
  if (fs.existsSync(srcNodeModules)) {
    fs.cpSync(srcNodeModules, destNodeModules, { recursive: true, force: true });
  }

  return {
    deployed: true,
    installDir: target,
    cliEntry: paths.cliEntry
  };
}

/**
 * Gizli `.vbs` çalıştırıcısını ve Türkçe başlatıcı `.vbs` dosyasını oluşturur.
 */
function writeAutomationVbsFiles(overrides = {}) {
  const paths = getAutomationPaths(overrides);
  fs.mkdirSync(paths.installDir, { recursive: true });

  const nodeExe = process.execPath;
  const runnerVbs = [
    'Set shell = CreateObject("WScript.Shell")',
    `cmd = """${nodeExe}"" ""${paths.cliEntry}"" auto-patch"`,
    'shell.Run cmd, 0, False',
    ''
  ].join('\r\n');

  const launcherVbs = [
    'Set shell = CreateObject("WScript.Shell")',
    `patchCmd = """${nodeExe}"" ""${paths.cliEntry}"" auto-patch"`,
    'shell.Run patchCmd, 0, True',
    `appCmd = """${paths.desktopExe}"""`,
    'shell.Run appCmd, 1, False',
    ''
  ].join('\r\n');

  fs.writeFileSync(paths.hiddenRunnerVbs, runnerVbs, 'utf8');
  fs.writeFileSync(paths.launcherVbs, launcherVbs, 'utf8');
  return {
    hiddenRunnerVbs: paths.hiddenRunnerVbs,
    launcherVbs: paths.launcherVbs
  };
}

/**
 * Mevcut `antigravity-safe-update` becerisindeki `$trCli` yolunu yeni kalıcı CLI yoluna günceller.
 */
function generateSafeUpdateBridge(overrides = {}) {
  const paths = getAutomationPaths(overrides);
  const scriptPath = paths.safeUpdateScript;
  if (!fs.existsSync(scriptPath)) {
    return { updated: false, reason: `safe-update.ps1 bulunamadı: ${scriptPath}` };
  }

  const original = fs.readFileSync(scriptPath, 'utf8');
  const targetPattern = /\$trCli\s*=\s*['"][^'"]+['"]/;
  if (!targetPattern.test(original)) {
    return { updated: false, reason: 'safe-update.ps1 içinde $trCli tanımı bulunamadı.' };
  }

  const nextLine = `$trCli        = '${paths.cliEntry.replace(/'/g, "''")}'`;
  const updated = original.replace(targetPattern, nextLine);
  if (updated === original) {
    return { updated: false, alreadyCurrent: true, scriptPath, cliEntry: paths.cliEntry };
  }

  const backupPath = `${scriptPath}.bak-${Date.now()}`;
  fs.copyFileSync(scriptPath, backupPath);
  fs.writeFileSync(scriptPath, updated, 'utf8');
  return {
    updated: true,
    scriptPath,
    backupPath,
    cliEntry: paths.cliEntry
  };
}

/**
 * Windows Zamanlanmış Görevini (`AntigravityTR-AutoPatch`) kalıcı kurulum yoluna kaydeder.
 */
function registerScheduledTask(overrides = {}) {
  const paths = getAutomationPaths(overrides);
  const vbs = writeAutomationVbsFiles(overrides);
  const wscriptExe = path.join(process.env.WINDIR || 'C:\\Windows', 'System32', 'wscript.exe');
  const psScript = `
$ErrorActionPreference = 'Stop'
$currentUser = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
if (Get-ScheduledTask -TaskName '${TASK_NAME}' -ErrorAction SilentlyContinue) {
  Stop-ScheduledTask -TaskName '${TASK_NAME}' -ErrorAction SilentlyContinue
}
$action = New-ScheduledTaskAction -Execute '${wscriptExe.replace(/'/g, "''")}' -Argument '//B "${vbs.hiddenRunnerVbs}"'
$triggerBoot = New-ScheduledTaskTrigger -AtLogOn -User $currentUser
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -MultipleInstances IgnoreNew
$principal = New-ScheduledTaskPrincipal -UserId $currentUser -LogonType Interactive -RunLevel Limited
Register-ScheduledTask -TaskName '${TASK_NAME}' -Action $action -Trigger $triggerBoot -Settings $settings -Principal $principal -Description 'Antigravity Desktop guncellemeleri sonrasinda Turkce dil paketini korur.' -Force | Out-Null
`;
  execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', psScript], {
    windowsHide: true,
    stdio: 'pipe',
    encoding: 'utf8'
  });
  return { taskName: TASK_NAME, runner: vbs.hiddenRunnerVbs };
}

/**
 * Masaüstü `Antigravity (Türkçe).lnk` kısayolunu kalıcı başlatıcıya yönlendirir.
 */
function createDesktopShortcut(overrides = {}) {
  const paths = getAutomationPaths(overrides);
  const vbs = writeAutomationVbsFiles(overrides);
  const wscriptExe = path.join(process.env.WINDIR || 'C:\\Windows', 'System32', 'wscript.exe');
  const psScript = `
$ErrorActionPreference = 'Stop'
$ws = New-Object -ComObject WScript.Shell
$sc = $ws.CreateShortcut('${paths.desktopShortcut.replace(/'/g, "''")}')
$sc.TargetPath = '${wscriptExe.replace(/'/g, "''")}'
$sc.Arguments = '//B "${vbs.launcherVbs}"'
$sc.WorkingDirectory = '${paths.desktopAppDir.replace(/'/g, "''")}'
$sc.IconLocation = '${paths.desktopExe.replace(/'/g, "''")},0'
$sc.Description = 'Antigravity Desktop (Türkçe)'
$sc.Save()
`;
  execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', psScript], {
    windowsHide: true,
    stdio: 'pipe',
    encoding: 'utf8'
  });
  return { desktopShortcut: paths.desktopShortcut, launcherVbs: vbs.launcherVbs };
}

/**
 * Mevcut sistem durumunu salt okunur özetler.
 */
async function getStatus(overrides = {}) {
  const paths = getAutomationPaths(overrides);
  const backupDir = getBackupDir(overrides);
  const patchState = await isDesktopPatched(overrides);
  const collector = getCollectorStatus(overrides);

  let backupCount = 0;
  if (fs.existsSync(backupDir)) {
    backupCount = fs.readdirSync(backupDir)
      .filter(n => /^(?:app|trpack)-\d+-[a-f0-9]+\.asar$/i.test(n) || /^legacy-\d+$/i.test(n))
      .length;
  }

  return {
    desktopVersion: patchState.version,
    desktopExists: patchState.exists,
    patchMode: patchState.mode,
    patchedWithNewPack: patchState.patched,
    installDir: paths.installDir,
    installedPermanently: existsSafe(paths.cliEntry),
    backupDir,
    backupCount,
    desktopShortcutExists: existsSafe(paths.desktopShortcut),
    collector
  };
}

module.exports = {
  TASK_NAME,
  deployToInstallDir,
  writeAutomationVbsFiles,
  generateSafeUpdateBridge,
  registerScheduledTask,
  createDesktopShortcut,
  getStatus
};
