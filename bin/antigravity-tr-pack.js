#!/usr/bin/env node
/**
 * Antigravity Desktop Türkçe Dil Paketi (antigravity-tr-pack) komut satırı aracı.
 */
const fs = require('node:fs');
const path = require('node:path');
const { patchDesktopApp, restoreDesktopApp, isDesktopPatched } = require('../src/patcher');
const { auditTranslations } = require('../src/audit');
const {
  deployToInstallDir,
  registerScheduledTask,
  createDesktopShortcut,
  generateSafeUpdateBridge,
  getStatus
} = require('../src/automation');
const {
  setCollectorEnabled,
  getCollectorStatus,
  exportCollectedMissing,
  clearCollectedMissing
} = require('../src/dev-collector');
const { getArchivePath, getDefaultProjectRoot, getInstallDir } = require('../src/paths');

function parseArgs(argv) {
  const positional = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith('--')) {
      const key = arg.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith('--')) {
        flags[key] = next;
        i++;
      } else {
        flags[key] = true;
      }
    } else {
      positional.push(arg);
    }
  }
  return { command: positional[0] || 'status', args: positional.slice(1), flags };
}

function printJson(data) {
  console.log(JSON.stringify(data, null, 2));
}

function printHelp() {
  console.log(`Antigravity Desktop Türkçe Dil Paketi (antigravity-tr-pack)

Kullanım:
  node bin/antigravity-tr-pack.js <komut> [seçenekler]

Komutlar:
  install [--dry-run] [--deploy] [--register-automation] [--update-safe-update-skill] [--archive <yol>]
      Antigravity Desktop app.asar arşivini Türkçeleştirir (--dry-run diske yazmaz).
  auto-patch [--takeover] [--force-takeover]
      Otomatik yama ve güncelleme sonrası koruma komutu.
  restore [yedekYolu]
      En son temiz yedeği (veya belirtilen yedeği) geri yükler.
  audit [--json] [--out <dosya>]
      Kurulu eklentileri, önerilen istemleri, becerileri ve README dosyalarını denetler.
  status [--json]
      Mevcut Desktop sürümü, yama durumu, yedekler ve kalıcı kurulum durumunu gösterir.
  dev-collector <on|off|status|export|clear> [--out <dosya>]
      Geliştirici modu canlı eksik metin toplayıcıyı yönetir.
`);
}

async function main() {
  const { command, args, flags } = parseArgs(process.argv.slice(2));
  const overrides = {};
  if (typeof flags.archive === 'string') overrides.archivePath = flags.archive;
  if (typeof flags.installDir === 'string') overrides.installDir = flags.installDir;
  if (typeof flags.backupDir === 'string') overrides.backupDir = flags.backupDir;

  if (command === 'help' || flags.help) {
    printHelp();
    return;
  }

  if (command === 'status' || command === 'auto-status') {
    const status = await getStatus(overrides);
    if (flags.json || command === 'auto-status') {
      printJson(status);
      return;
    }
    console.log('=== Antigravity Türkçe Dil Paketi Durumu ===');
    console.log(`Desktop sürümü       : ${status.desktopVersion || 'bulunamadı'}`);
    console.log(`Yama durumu          : ${status.patchMode}`);
    console.log(`Kalıcı kurulum       : ${status.installedPermanently ? 'Evet' : 'Hayır'} (${status.installDir})`);
    console.log(`Yedek sayısı         : ${status.backupCount} (${status.backupDir})`);
    console.log(`Masaüstü kısayolu    : ${status.desktopShortcutExists ? 'Var' : 'Yok'}`);
    console.log(`Eksik toplayıcı      : ${status.collector.enabled ? 'Açık' : 'Kapalı'} (${status.collector.rawCount} kayıt)`);
    return;
  }

  if (command === 'audit') {
    const report = auditTranslations(overrides);
    if (typeof flags.out === 'string') {
      fs.writeFileSync(path.resolve(flags.out), JSON.stringify(report, null, 2), 'utf8');
    }
    if (flags.json) {
      printJson(report);
    } else {
      console.log('=== Türkçe Çeviri Kapsama Denetimi ===');
      console.log(`Eklenti açıklamaları : ${report.covered.plugins}/${report.totals.plugins} (eksik: ${report.missingCount.plugins})`);
      console.log(`Önerilen istemler    : ${report.covered.suggestedPrompts}/${report.totals.suggestedPrompts} (eksik: ${report.missingCount.suggestedPrompts})`);
      console.log(`Beceriler (toplam)   : ${report.covered.skills}/${report.totals.skills} (eksik: ${report.missingCount.skills}, okunamayan: ${report.missingCount.unparseableSkills})`);
      console.log(`  - Eklenti becerisi : ${report.totals.pluginSkills}`);
      console.log(`  - Yerleşik beceri  : ${report.totals.builtinSkills}`);
      console.log(`  - Kullanıcı beceri : ${report.totals.userSkills}`);
      console.log(`Eklenti ajanları     : ${report.covered.agents}/${report.totals.agents} (eksik: ${report.missingCount.agents})`);
      console.log(`Eklenti kuralları    : ${report.covered.rules}/${report.totals.rules} (eksik: ${report.missingCount.rules})`);
      console.log(`Yerleşik / komutları : ${report.covered.slashCommands}/${report.totals.slashCommands} (eksik: ${report.missingCount.slashCommands})`);
      console.log(`Eklenti README (A2)  : ${report.covered.readmes}/${report.totals.readmes} (Aşama 2 bekleyen: ${report.phase2Pending.readmes})`);
      console.log(`Eklenti Pazarı (kat.): ${report.covered.marketplacePlugins}/${report.totals.marketplacePlugins} açıklama (eksik: ${report.missingCount.marketplacePlugins}), ${report.covered.marketplacePrompts}/${report.totals.marketplacePrompts} istem (eksik: ${report.missingCount.marketplacePrompts})`);
    }
    if (
      report.missingCount.plugins > 0 ||
      report.missingCount.suggestedPrompts > 0 ||
      report.missingCount.skills > 0 ||
      report.missingCount.agents > 0 ||
      report.missingCount.rules > 0 ||
      report.missingCount.slashCommands > 0 ||
      report.missingCount.unparseableSkills > 0 ||
      report.missingCount.marketplacePlugins > 0 ||
      report.missingCount.marketplacePrompts > 0
    ) {
      process.exitCode = 2;
    }
    return;
  }

  if (command === 'install' || command === 'auto-patch') {
    const dryRun = Boolean(flags['dry-run']);
    const dictDir = path.join(getDefaultProjectRoot(), 'dictionaries');

    if (command === 'auto-patch' && !flags.force && !dryRun) {
      const currentState = await isDesktopPatched(overrides);
      if (currentState.exists && currentState.mode === 'antigravity-tr-pack') {
        printJson({
          status: 'already-patched',
          patched: true,
          version: currentState.version,
          mode: currentState.mode
        });
        return;
      }
    }

    if (dryRun) {
      const res = await patchDesktopApp({ ...overrides, dictDir, dryRun: true });
      printJson(res);
      if (!res.success) process.exitCode = 1;
      return;
    }

    let deployRes = null;
    if (flags.deploy) {
      deployRes = deployToInstallDir(getDefaultProjectRoot(), overrides);
    }

    const patchRes = await patchDesktopApp({
      ...overrides,
      dictDir: flags.deploy ? path.join(getInstallDir(overrides), 'dictionaries') : dictDir
    });

    let taskRes = null;
    let shortcutRes = null;
    if (patchRes.success && flags['register-automation']) {
      if (!deployRes) deployRes = deployToInstallDir(getDefaultProjectRoot(), overrides);
      taskRes = registerScheduledTask(overrides);
      shortcutRes = createDesktopShortcut(overrides);
    }

    let bridgeRes = null;
    if (patchRes.success && flags['update-safe-update-skill']) {
      bridgeRes = generateSafeUpdateBridge(overrides);
    }

    const output = {
      status: patchRes.success ? 'ok' : 'error',
      ...patchRes,
      deploy: deployRes,
      scheduledTask: taskRes,
      shortcut: shortcutRes,
      safeUpdateBridge: bridgeRes
    };
    printJson(output);
    if (!patchRes.success) process.exitCode = 1;
    return;
  }

  if (command === 'restore') {
    const selectedBackup = args[0] || (typeof flags.backup === 'string' ? flags.backup : undefined);
    const res = await restoreDesktopApp(overrides, selectedBackup);
    printJson(res);
    if (!res.restored) process.exitCode = 1;
    return;
  }

  if (command === 'dev-collector') {
    const sub = args[0] || 'status';
    if (sub === 'on') {
      printJson(setCollectorEnabled(true, overrides));
    } else if (sub === 'off') {
      printJson(setCollectorEnabled(false, overrides));
    } else if (sub === 'status') {
      printJson(getCollectorStatus(overrides));
    } else if (sub === 'clear') {
      printJson(clearCollectedMissing(overrides));
    } else if (sub === 'export') {
      const exported = exportCollectedMissing({
        ...overrides,
        dictDir: path.join(getDefaultProjectRoot(), 'dictionaries')
      });
      if (typeof flags.out === 'string') {
        fs.writeFileSync(path.resolve(flags.out), JSON.stringify(exported.entries, null, 2) + '\n', 'utf8');
      }
      printJson(exported);
    } else {
      throw new Error(`Bilinmeyen dev-collector alt komutu: ${sub}`);
    }
    return;
  }

  console.error(`Bilinmeyen komut: ${command}. Yardım için --help kullanın.`);
  process.exitCode = 1;
}

main().catch((error) => {
  console.error(JSON.stringify({ status: 'error', message: error.message }));
  process.exitCode = 1;
});
