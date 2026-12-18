/**
 * Antigravity Desktop (v2.37.0 ve sonraki 2.x/3.x sürümleri) Türkçe yama motoru.
 * Sürüm listesine bağlı kalmadan yapısal imza doğrulamasıyla çalışır.
 */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { getArchivePath, getBackupDir, getCollectorFiles } = require('./paths');
const { loadDictionaries } = require('./dictionary-loader');
const { translateDynamic } = require('./dynamic-rules');
const {
  PRELOAD_START_MARKER,
  PRELOAD_END_MARKER,
  buildPreloadTranslatorScript
} = require('./runtime-translator');
const { rewriteArchive, restoreArchive, resolveBackupDir, isArchivePatched } = require('./archive');

const MENU_START_MARKER = '// === ANTIGRAVITY-TR-PACK MENU START ===';
const MENU_END_MARKER = '// === ANTIGRAVITY-TR-PACK MENU END ===';
const IPC_CONTEXT_START_MARKER = '// === ANTIGRAVITY-TR-PACK CONTEXT START ===';
const IPC_CONTEXT_END_MARKER = '// === ANTIGRAVITY-TR-PACK CONTEXT END ===';
const IPC_NOTIF_START_MARKER = '// === ANTIGRAVITY-TR-PACK NOTIF START ===';
const IPC_NOTIF_END_MARKER = '// === ANTIGRAVITY-TR-PACK NOTIF END ===';
const IPC_COLLECTOR_START_MARKER = '// === ANTIGRAVITY-TR-PACK COLLECTOR START ===';
const IPC_COLLECTOR_END_MARKER = '// === ANTIGRAVITY-TR-PACK COLLECTOR END ===';

// Ana menü ve bağlam menüleri için Türkçe etiket eşleme tablosu.
const NATIVE_MENU_LABELS = {
  'File': 'Dosya',
  'Edit': 'Düzenle',
  'View': 'Görünüm',
  'Window': 'Pencere',
  'Help': 'Yardım',
  'Undo': 'Geri Al',
  'Redo': 'Yinele',
  'Cut': 'Kes',
  'Copy': 'Kopyala',
  'Paste': 'Yapıştır',
  'Delete': 'Sil',
  'Select All': 'Tümünü Seç',
  'Reload': 'Yeniden Yükle',
  'Force Reload': 'Zorla Yeniden Yükle',
  'Toggle Developer Tools': 'Geliştirici Araçlarını Aç/Kapat',
  'Toggle Full Screen': 'Tam Ekranı Aç/Kapat',
  'Actual Size': 'Gerçek Boyut',
  'Zoom In': 'Yakınlaştır',
  'Zoom Out': 'Uzaklaştır',
  'Minimize': 'Simge Durumuna Küçült',
  'Maximize': 'Ekranı Kapla',
  'Zoom': 'Büyüt',
  'Close': 'Kapat',
  'New Conversation': 'Yeni Konuşma',
  'Create Project': 'Proje Oluştur',
  'Command Palette': 'Komut Paleti',
  'New Window': 'Yeni Pencere',
  'Quit': 'Çıkış',
  'Docs': 'Belgeler',
  'Check for Updates': 'Güncellemeleri Denetle',
  'Checking for Updates...': 'Güncellemeler Denetleniyor...',
  'Downloading Update...': 'Güncelleme İndiriliyor...',
  'Restart to Update': 'Güncellemek İçin Yeniden Başlat',
  'Connect to WSL': "WSL'ye Bağlan",
  'Reopen Locally': 'Yerel Olarak Yeniden Aç',
  'Split': 'Böl',
  'Archive': 'Arşivle',
  'Rename': 'Yeniden Adlandır',
  'Pin': 'Sabitle',
  'Unpin': 'Sabitlemeyi Kaldır',
  'Remote Control': 'Uzaktan Kontrol',
  'Terminal': 'Terminal'
};

// Güvenli JS nesne/çağrı özellik metinlerini dönüştürür (yalnızca tek satırlık eşleşen literalleri değiştirir).
const DIALOG_PROPERTY_MAP = {
  'Connect a device': 'Cihaz bağla',
  'Select a device:': 'Bir cihaz seçin:',
  'No compatible devices found.': 'Uyumlu cihaz bulunamadı.',
  'HID device': 'HID cihazı',
  'USB device': 'USB cihazı',
  'Unknown device': 'Bilinmeyen cihaz',
  'Select Download Folder': 'İndirme Klasörünü Seç',
  'Open workspace': 'Çalışma Alanını Aç',
  'Open workspaces': 'Çalışma Alanlarını Aç',
  'Folder is on the Windows filesystem': 'Klasör Windows dosya sisteminde',
  'WSL distro not found': 'WSL dağıtımı bulunamadı',
  'WSL setup failed': 'WSL kurulumu başarısız',
  'Binary not found': 'İkili dosya bulunamadı',
  'Startup failed': 'Başlatma başarısız',
  'Confirm Quit': 'Çıkışı Onayla',
  'Are you sure you want to quit?': 'Çıkmak istediğinizden emin misiniz?',
  'There may be agents or background tasks running.': 'Ajanlar veya arka plan görevleri çalışıyor olabilir.',
  'Cancel': 'İptal',
  'Choose a Passkey': 'Geçiş Anahtarı Seç',
  'Sign in to ${rpLabel}': '${rpLabel} hesabında oturum aç',
  'Select a passkey account to continue:': 'Devam etmek için bir geçiş anahtarı hesabı seçin:',
  'Antigravity opened on Windows instead.': 'Antigravity Windows üzerinde açıldı.',
  'The WSL distro "${WSL_DISTRO}" is no longer installed.': '"${WSL_DISTRO}" WSL dağıtımı artık yüklü değil.'
};

/**
 * Yalnızca güvenli tek satırlı özellik/atama dizelerini çevirir.
 */
function translateDialogLiterals(source, map) {
  let out = source;
  for (const [en, tr] of Object.entries(map)) {
    const escapedSingle = en.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    const trSingle = tr.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    const escapedDouble = en.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
    const trDouble = tr.replace(/\\/g, '\\\\').replace(/"/g, '\\"');

    // title: '...', message: '...', detail: '...', label: '...' ve showErrorBox('...', ...)
    out = out
      .replaceAll(`title: '${escapedSingle}'`, `title: '${trSingle}'`)
      .replaceAll(`message: '${escapedSingle}'`, `message: '${trSingle}'`)
      .replaceAll(`detail: '${escapedSingle}'`, `detail: '${trSingle}'`)
      .replaceAll(`label: '${escapedSingle}'`, `label: '${trSingle}'`)
      .replaceAll(`title: "${escapedDouble}"`, `title: "${trDouble}"`)
      .replaceAll(`message: "${escapedDouble}"`, `message: "${trDouble}"`)
      .replaceAll(`detail: "${escapedDouble}"`, `detail: "${trDouble}"`)
      .replaceAll(`showErrorBox('${escapedSingle}'`, `showErrorBox('${trSingle}'`)
      .replaceAll(`buttons: ['Cancel', 'Quit']`, `buttons: ['İptal', 'Çıkış']`)
      .replaceAll(`buttons: ['${escapedSingle}']`, `buttons: ['${trSingle}']`);
  }
  return out;
}

/**
 * İşaretlenmiş yamalı blokları kaynak koddan temiz biçimde çıkarır.
 */
function stripMarkedBlock(content, startMarker, endMarker) {
  const startIdx = content.indexOf(startMarker);
  if (startIdx < 0) return content;
  const endIdx = content.indexOf(endMarker, startIdx);
  if (endIdx < 0) {
    throw new Error(`Yama bloğu bitiş işaretçisi bulunamadı: ${endMarker}`);
  }
  const before = content.slice(0, startIdx).replace(/\s+$/, '');
  const after = content.slice(endIdx + endMarker.length).replace(/^\s+/, '');
  if (!before) return after;
  if (!after) return before;
  return before + '\n' + after;
}

/**
 * Hem eski `antigravity-tr` hem mevcut `antigravity-tr-pack` yamalarını soyar.
 */
function stripPreviousPatches(sources) {
  const next = new Map(sources);

  // 1. dist/preload.js temizliği
  if (next.has('dist/preload.js')) {
    let preload = next.get('dist/preload.js');
    preload = stripMarkedBlock(preload, PRELOAD_START_MARKER, PRELOAD_END_MARKER);

    // Eski antigravity-tr preload yamasını soy.
    const legacyMarker = 'ANTIGRAVITY DESKTOP TÜRKÇE CANLI ARAYÜZ ÇEVİRMENİ';
    const legacyIdx = preload.indexOf(legacyMarker);
    if (legacyIdx >= 0) {
      const start = preload.lastIndexOf('// ═', legacyIdx);
      const end = preload.indexOf('\n})();', legacyIdx);
      if (start < 0 || end < 0) {
        throw new Error('Eski antigravity-tr preload yaması sınırları doğrulanamadı.');
      }
      const before = preload.slice(0, start).trimEnd();
      const after = preload.slice(end + 6).trimStart();
      preload = after ? `${before}\n${after}` : before;
    }
    next.set('dist/preload.js', preload);
  }

  // 2. dist/menu.js temizliği
  if (next.has('dist/menu.js')) {
    let menu = next.get('dist/menu.js');
    menu = stripMarkedBlock(menu, MENU_START_MARKER, MENU_END_MARKER);
    if (menu.trimStart().startsWith('function menuToTemplate(menu)')) {
      const originalStart = menu.indexOf('"use strict";');
      if (originalStart < 0 || !menu.slice(0, originalStart).includes('function rebuildLocalizedMenu(menu)')) {
        throw new Error('Eski antigravity-tr menü yaması sınırları doğrulanamadı.');
      }
      menu = menu.slice(originalStart);
    }
    menu = menu
      .replace(/electron_1\.Menu\.setApplicationMenu\((?:trRebuildLocalizedMenu|rebuildLocalizedMenu)\(menu\)\);/g, 'electron_1.Menu.setApplicationMenu(menu);')
      .replace(
        "const submenuItem = appMenu.items.find((item) => item.label === submenuLabel || item.label === ({'File':'Dosya','Help':'Yardım','View':'Görünüm','Window':'Pencere','Edit':'Düzenle'}[submenuLabel] || submenuLabel));",
        'const submenuItem = appMenu.items.find((item) => item.label === submenuLabel);'
      )
      .replace(
        "const viewMenuItem = appMenu.items?.find((item) => item.label === 'View' || item.label === 'Görünüm');",
        "const viewMenuItem = appMenu.items?.find((item) => item.label === 'View');"
      )
      .replace(
        "const editSubmenu = appMenu.items?.find((item) => item.label === 'Edit' || item.label === 'Düzenle')?.submenu;",
        "const editSubmenu = appMenu.items?.find((item) => item.label === 'Edit')?.submenu;"
      );
    next.set('dist/menu.js', menu);
  }

  // 3. dist/ipcHandlers.js temizliği
  if (next.has('dist/ipcHandlers.js')) {
    let ipc = next.get('dist/ipcHandlers.js');
    ipc = stripMarkedBlock(ipc, IPC_CONTEXT_START_MARKER, IPC_CONTEXT_END_MARKER);
    ipc = stripMarkedBlock(ipc, IPC_NOTIF_START_MARKER, IPC_NOTIF_END_MARKER);
    ipc = stripMarkedBlock(ipc, IPC_COLLECTOR_START_MARKER, IPC_COLLECTOR_END_MARKER);
    // Eski antigravity-tr sağ tık yamasını soy.
    ipc = ipc.replace(/\n    \/\/ ANTIGRAVITY_TR_NATIVE_CONTEXT\n    const labels = [^\n]+;\n    items = items\.map\(item => \([^\n]*?\}\)\);/g, '');
    // Eski bildirim yaması kalıntılarını temizle.
    ipc = ipc
      .replace("title: options.title === 'Action requires your attention' ? 'İşlem için müdahaleniz gerekiyor' : options.title,", 'title: options.title,')
      .replace("body: options.body === 'The agent is waiting for your input.' ? 'Ajan sizden giriş bekliyor.' : typeof options.body === 'string' && options.body.startsWith('Agent finished: ') ? 'Ajan tamamladı: ' + options.body.slice('Agent finished: '.length) : options.body,", 'body: options.body,');
    next.set('dist/ipcHandlers.js', ipc);
  }

  return next;
}

/**
 * `dist/menu.js` dosyasına dinamik Türkçe menü sarıcısını ve alt menü eşleşmesini uygular.
 */
function patchMenuSource(content) {
  if (!content.includes('electron_1.Menu.setApplicationMenu(menu);')) {
    throw new Error('dist/menu.js içinde Menu.setApplicationMenu(menu) ankrajı bulunamadı.');
  }

  const helperCode = `${MENU_START_MARKER}
const TR_MENU_LABELS = ${JSON.stringify(NATIVE_MENU_LABELS)};
function trMenuToTemplate(menu) {
  if (!menu || !menu.items) return [];
  return menu.items.map(item => {
    const label = Object.prototype.hasOwnProperty.call(TR_MENU_LABELS, item.label) ? TR_MENU_LABELS[item.label] : item.label;
    const opts = {
      label: label,
      type: item.type,
      role: item.role,
      accelerator: item.accelerator,
      click: item.click,
      enabled: item.enabled,
      visible: item.visible,
      checked: item.checked,
      id: item.id
    };
    if (item.submenu) {
      opts.submenu = trMenuToTemplate(item.submenu);
    }
    return opts;
  });
}
function trRebuildLocalizedMenu(menu) {
  if (!menu) return menu;
  try {
    return electron_1.Menu.buildFromTemplate(trMenuToTemplate(menu));
  } catch (_) {
    return menu;
  }
}
${MENU_END_MARKER}`;

  let out = content;
  out = out
    .replace(/'New Window'/g, "'Yeni Pencere'")
    .replace(/'Connect to WSL'/g, "'WSL\\'ye Bağlan'")
    .replace(/'Reopen Locally'/g, "'Yerel Olarak Yeniden Aç'")
    .replace(/'Docs'/g, "'Belgeler'")
    .replace(/'Check for Updates'/g, "'Güncellemeleri Denetle'");

  out = out.replace(
    'const submenuItem = appMenu.items.find((item) => item.label === submenuLabel);',
    "const submenuItem = appMenu.items.find((item) => item.label === submenuLabel || item.label === ({'File':'Dosya','Help':'Yardım','View':'Görünüm','Window':'Pencere','Edit':'Düzenle'}[submenuLabel] || submenuLabel));"
  );

  // `configureViewZoomMenu` ve `configureEditMenu` (v2.38.0+) çağrıldığında menüler Türkçeleşmişse yine bulabilsin.
  out = out.replace(
    "const viewMenuItem = appMenu.items?.find((item) => item.label === 'View');",
    "const viewMenuItem = appMenu.items?.find((item) => item.label === 'View' || item.label === 'Görünüm');"
  );
  out = out.replace(
    "const editSubmenu = appMenu.items?.find((item) => item.label === 'Edit')?.submenu;",
    "const editSubmenu = appMenu.items?.find((item) => item.label === 'Edit' || item.label === 'Düzenle')?.submenu;"
  );

  out = out.replace(
    /electron_1\.Menu\.setApplicationMenu\(menu\);/g,
    'electron_1.Menu.setApplicationMenu(trRebuildLocalizedMenu(menu));'
  );

  const strictIdx = out.indexOf('"use strict";');
  if (strictIdx >= 0) {
    out = out.slice(0, strictIdx + '"use strict";'.length) + '\n' + helperCode + out.slice(strictIdx + '"use strict";'.length);
  } else {
    out = helperCode + '\n' + out;
  }
  return out;
}

/**
 * `dist/ipcHandlers.js` dosyasına sağ tık menü sözlüğü, bildirim çevirisi ve
 * isteğe bağlı geliştirici modu eksik metin toplayıcısı ekler.
 */
function patchIpcHandlersSource(content, contextLabels, collectorFiles) {
  let out = content;

  // 1. Yerel sağ tık bağlam menüsü
  const ctxAnchor = 'function buildContextMenuTemplate(items, onSelect) {';
  if (!out.includes(ctxAnchor)) {
    throw new Error('dist/ipcHandlers.js içinde buildContextMenuTemplate ankrajı bulunamadı.');
  }
  const ctxInjection = `${ctxAnchor}
    ${IPC_CONTEXT_START_MARKER}
    const trContextLabels = ${JSON.stringify(contextLabels)};
    items = items.map(item => ({
      ...item,
      label: typeof item.label === 'string' && Object.prototype.hasOwnProperty.call(trContextLabels, item.label)
        ? trContextLabels[item.label]
        : item.label
    }));
    ${IPC_CONTEXT_END_MARKER}`;
  out = out.replace(ctxAnchor, ctxInjection);

  // 2. Bildirim çevirisi (hem v2.37.0 multi-line Notification hem önceki sürümlerle uyumlu)
  const notifAnchor = "electron_1.ipcMain.handle('notification:send', (event, options) => {";
  if (out.includes(notifAnchor)) {
    const notifHelper = `${notifAnchor}
        ${IPC_NOTIF_START_MARKER}
        const trNotifTitle = (val) => val === 'Action requires your attention' ? 'İşlem için müdahaleniz gerekiyor' : val;
        const trNotifBody = (val) => val === 'The agent is waiting for your input.'
          ? 'Ajan sizden giriş bekliyor.'
          : typeof val === 'string' && val.startsWith('Agent finished: ')
            ? 'Ajan tamamladı: ' + val.slice('Agent finished: '.length)
            : val;
        if (options && typeof options === 'object') {
          options = { ...options, title: trNotifTitle(options.title), body: trNotifBody(options.body) };
        }
        ${IPC_NOTIF_END_MARKER}`;
    out = out.replace(notifAnchor, notifHelper);
  }

  // 3. Geliştirici modu canlı eksik toplayıcı IPC işleyicileri (yalnızca bayrak dosyası varsa yazar)
  const flagFileLiteral = JSON.stringify(collectorFiles.flagFile);
  const dataFileLiteral = JSON.stringify(collectorFiles.dataFile);
  const collectorBlock = `
${IPC_COLLECTOR_START_MARKER}
(function registerAntigravityTrPackCollector() {
  try {
    const fsNode = require('node:fs');
    const pathNode = require('node:path');
    const flagFile = ${flagFileLiteral};
    const dataFile = ${dataFileLiteral};
    const isEnabled = () => {
      try { return fsNode.existsSync(flagFile); } catch { return false; }
    };
    if (typeof electron_1 !== 'undefined' && electron_1.ipcMain) {
      electron_1.ipcMain.removeHandler('antigravity-tr-pack:collector-state');
      electron_1.ipcMain.handle('antigravity-tr-pack:collector-state', () => isEnabled());
      electron_1.ipcMain.removeAllListeners('antigravity-tr-pack:missing');
      electron_1.ipcMain.on('antigravity-tr-pack:missing', (_event, batch) => {
        try {
          if (!isEnabled() || !Array.isArray(batch) || !batch.length) return;
          fsNode.mkdirSync(pathNode.dirname(dataFile), { recursive: true });
          let current = {};
          if (fsNode.existsSync(dataFile)) {
            try { current = JSON.parse(fsNode.readFileSync(dataFile, 'utf8')); } catch { current = {}; }
          }
          const keys = Object.keys(current);
          if (keys.length >= 2000) return;
          const now = new Date().toISOString();
          for (const rawItem of batch) {
            let parsed;
            try { parsed = typeof rawItem === 'string' ? JSON.parse(rawItem) : rawItem; } catch { continue; }
            if (!parsed || typeof parsed.text !== 'string') continue;
            if (!Object.prototype.hasOwnProperty.call(current, parsed.text)) {
              if (Object.keys(current).length >= 2000) break;
              current[parsed.text] = { context: parsed.context || 'ui', firstSeen: now };
            }
          }
          fsNode.writeFileSync(dataFile, JSON.stringify(current, null, 2), 'utf8');
        } catch (_) {}
      });
    }
  } catch (_) {}
})();
${IPC_COLLECTOR_END_MARKER}`;
  out = out.trimEnd() + '\n' + collectorBlock + '\n';
  return out;
}

/**
 * Hedef `dist/` kaynak dosyalarını Türkçe yerelleştirme ile dönüştürür ve `vm.Script` ile doğrular.
 */
function transformDesktopSources(inputSources, options = {}) {
  const dictDir = options.dictDir || path.resolve(__dirname, '..', 'dictionaries');
  const loaded = options.loadedDictionaries || loadDictionaries(dictDir);
  const collectorFiles = options.collectorFiles || getCollectorFiles(options.pathOverrides);

  const cleaned = stripPreviousPatches(inputSources);
  const sources = new Map(cleaned);

  // 1. dist/updater.js
  if (sources.has('dist/updater.js')) {
    sources.set(
      'dist/updater.js',
      sources.get('dist/updater.js')
        .replace(/'Check for Updates'/g, "'Güncellemeleri Denetle'")
        .replace(/'No updates available'/g, "'Yeni güncelleme yok'")
    );
  }

  // 2. dist/loadingOverlay.js ve dist/customWindowControls.js (v2.40.0+ pencere düğmeleri)
  for (const winCtrlFile of ['dist/loadingOverlay.js', 'dist/customWindowControls.js']) {
    if (sources.has(winCtrlFile)) {
      sources.set(
        winCtrlFile,
        sources.get(winCtrlFile)
          .replace("minimize: 'Minimize'", "minimize: 'Simge Durumuna Küçült'")
          .replace("maximize: 'Maximize'", "maximize: 'Ekranı Kapla'")
          .replace("close: 'Close'", "close: 'Kapat'")
          .replace('Loading Antigravity', 'Antigravity Yükleniyor...')
      );
    }
  }

  // 3. dist/provisionSplash.js
  if (sources.has('dist/provisionSplash.js')) {
    sources.set(
      'dist/provisionSplash.js',
      sources.get('dist/provisionSplash.js').replace('Setting up WSL:', 'WSL Yapılandırılıyor:')
    );
  }

  // 4. dist/tray.js ve dist/main.js
  if (sources.has('dist/tray.js')) {
    sources.set(
      'dist/tray.js',
      sources.get('dist/tray.js')
        .replace('No agents running', 'Çalışan ajan yok')
        .replace(/'Quit'/g, "'Çıkış'")
        .replace(
          /\(count > 0 \? `\$\{count\}` : 'No'\)\s*\+\s*' agent'\s*\+\s*\(count === 1 \? '' : 's'\)\s*\+\s*' running'/g,
          "(count > 0 ? `${count} ajan çalışıyor` : 'Çalışan ajan yok')"
        )
    );
  }

  if (sources.has('dist/main.js')) {
    sources.set(
      'dist/main.js',
      sources.get('dist/main.js')
        .replace(/'No agents running'/g, "'Çalışan ajan yok'")
        .replace(/'Quit'/g, "'Çıkış'")
        .replace(/'New Window'/g, "'Yeni Pencere'")
        .replace('`Open ${electron_1.app.getName()}`', '`Antigravity’yi Aç`')
    );
  }

  // 5. dist/menu.js
  if (sources.has('dist/menu.js')) {
    sources.set('dist/menu.js', patchMenuSource(sources.get('dist/menu.js')));
  }

  // 6. dist/ipcHandlers.js
  if (sources.has('dist/ipcHandlers.js')) {
    const contextLabels = { ...(loaded.layers['ui-core.json'] || {}), ...NATIVE_MENU_LABELS };
    sources.set(
      'dist/ipcHandlers.js',
      patchIpcHandlersSource(sources.get('dist/ipcHandlers.js'), contextLabels, collectorFiles)
    );
  }

  // 7. dist/preload.js (ana arayüz + eklenti + beceri + pazar + README canlı DOM çevirmeni)
  if (!sources.has('dist/preload.js')) {
    throw new Error('dist/preload.js arşivde bulunamadı.');
  }
  const fullDictionary = { ...loaded.merged, ...NATIVE_MENU_LABELS };
  const translatorScript = buildPreloadTranslatorScript({
    dictionary: fullDictionary,
    readmeDictionaries: loaded.readmeDictionaries,
    dynamicFnSource: translateDynamic.toString(),
    collectorEnabledDefault: Boolean(options.collectorEnabledDefault)
  });
  sources.set('dist/preload.js', sources.get('dist/preload.js').trimEnd() + '\n' + translatorScript + '\n');

  // 8. Diyalog ve pencere başlıkları (v2.42.0+ webviewBrowser.js pano erişim diyalogu dâhil)
  for (const name of ['deviceChooser.js', 'webauthn.js', 'main.js', 'ipcHandlers.js', 'remote/disconnectedPage.js', 'webviewBrowser.js']) {
    const key = 'dist/' + name;
    if (sources.has(key)) {
      let src = translateDialogLiterals(sources.get(key), DIALOG_PROPERTY_MAP);
      if (key === 'dist/webviewBrowser.js') {
        src = src
          .replace("buttons: ['Allow', 'Block']", "buttons: ['İzin Ver', 'Engelle']")
          .replace("title: 'Clipboard access'", "title: 'Pano erişimi'")
          .replace('message: `${origin} wants to read your clipboard.`', 'message: `${origin} panonuzu okumak istiyor.`')
          .replace(
            "detail: 'Only allow clipboard access if you expect this site to paste text or data.'",
            "detail: 'Yalnızca bu sitenin metin veya veri yapıştırmasını bekliyorsanız pano erişimine izin verin.'"
          );
      }
      sources.set(key, src);
    }
  }

  // 9. Tüm değiştirilmiş JavaScript dosyalarında sözdizimi doğrulaması
  for (const [name, source] of sources) {
    new vm.Script(source, { filename: name });
  }

  return sources;
}

/**
 * Arşivin durumunu ve yama türünü (yamasız / eski antigravity-tr / antigravity-tr-pack) denetler.
 */
async function isDesktopPatched(options = {}) {
  const archive = getArchivePath(options);
  if (!fs.existsSync(archive)) {
    return { exists: false, version: null, patched: false, mode: 'missing' };
  }
  const asar = await import('@electron/asar');
  asar.uncacheAll();
  const version = JSON.parse(asar.extractFile(archive, 'package.json').toString()).version;
  const preload = asar.extractFile(archive, path.normalize('dist/preload.js')).toString('utf8');
  const menu = asar.extractFile(archive, path.normalize('dist/menu.js')).toString('utf8');

  const isNewPack = preload.includes(PRELOAD_START_MARKER) && menu.includes('function trRebuildLocalizedMenu');
  const isLegacy = preload.includes('ANTIGRAVITY DESKTOP TÜRKÇE CANLI ARAYÜZ ÇEVİRMENİ') && menu.includes('function rebuildLocalizedMenu');

  return {
    exists: true,
    archive,
    version,
    patched: isNewPack,
    legacyPatched: isLegacy,
    mode: isNewPack ? 'antigravity-tr-pack' : (isLegacy ? 'legacy-antigravity-tr' : 'unpatched')
  };
}

/**
 * Antigravity Desktop `app.asar` arşivini yapısal doğrulama ile Türkçeleştirir.
 * `options.dryRun = true` verildiğinde diske hiçbir şey yazmaz.
 */
async function patchDesktopApp(options = {}) {
  try {
    const asar = await import('@electron/asar');
    const archive = getArchivePath(options);
    if (!fs.existsSync(archive)) {
      throw new Error(`Antigravity Desktop arşivi bulunamadı: ${archive}`);
    }
    asar.uncacheAll();
    const version = JSON.parse(asar.extractFile(archive, 'package.json').toString('utf8')).version;
    if (!/^\d+\.\d+\.\d+/.test(String(version || ''))) {
      throw new Error(`Geçersiz uygulama sürümü: ${version}`);
    }

    const entries = new Set(
      asar.listPackage(archive).map(entry => entry.replace(/^[/\\]/, '').replaceAll('\\', '/'))
    );

    const requiredFiles = ['dist/preload.js', 'dist/menu.js', 'dist/ipcHandlers.js'];
    for (const req of requiredFiles) {
      if (!entries.has(req)) {
        throw new Error(`Beklenen kritik dosya arşivde bulunamadı: ${req}`);
      }
    }

    const candidateFiles = [
      'dist/loadingOverlay.js',
      'dist/customWindowControls.js',
      'dist/provisionSplash.js',
      'dist/tray.js',
      'dist/menu.js',
      'dist/preload.js',
      'dist/main.js',
      'dist/ipcHandlers.js',
      'dist/updater.js',
      'dist/deviceChooser.js',
      'dist/webauthn.js',
      'dist/webviewBrowser.js',
      'dist/remote/disconnectedPage.js'
    ];

    const sources = new Map();
    for (const key of candidateFiles) {
      if (entries.has(key)) {
        sources.set(key, asar.extractFile(archive, path.normalize(key)).toString('utf8'));
      }
    }

    const next = transformDesktopSources(sources, options);
    const changes = new Map(
      [...next]
        .filter(([name, value]) => value !== sources.get(name))
        .map(([name, value]) => [name, Buffer.from(value, 'utf8')])
    );

    if (options.dryRun) {
      return {
        success: true,
        dryRun: true,
        archive,
        version,
        changedFiles: [...changes.keys()],
        message: 'Deneme yaması (dry-run) başarıyla doğrulandı; diske yazılmadı.'
      };
    }

    if (!changes.size) {
      return { success: true, archive, version, changedFiles: [], message: 'Yama zaten güncel.' };
    }

    const backupDir = options.backupDir || getBackupDir(options);
    const res = await rewriteArchive(archive, changes, {
      backupDir,
      maxBackups: options.maxBackups ?? 3
    });
    return { ...res, archive, version };
  } catch (error) {
    return { success: false, reason: error.message };
  }
}

/**
 * Harici ve eski yedek klasörlerinden uygun temiz `app.asar` yedeğini bulup geri yükler.
 */
async function restoreDesktopApp(options = {}, selectedBackup) {
  const archive = getArchivePath(options);
  const backupDir = options.backupDir || getBackupDir(options);
  let backup = selectedBackup;

  if (!backup) {
    const asar = await import('@electron/asar');
    asar.uncacheAll();
    const targetVersion = fs.existsSync(archive)
      ? JSON.parse(asar.extractFile(archive, 'package.json').toString()).version
      : null;

    const candidates = [];
    const addCandidate = (full, priorityBase) => {
      try {
        if (!fs.statSync(full).isFile()) return;
        const ver = JSON.parse(asar.extractFile(full, 'package.json').toString()).version;
        if (targetVersion && ver !== targetVersion) return;
        const patched = isArchivePatched(asar, full);
        const tsMatch = /^(?:app|trpack)-(\d+)-/i.exec(path.basename(full));
        const order = tsMatch ? Number(tsMatch[1]) : fs.statSync(full).mtimeMs;
        // Yamasız (temiz) yedekleri daima öne al.
        const cleanBonus = patched ? 0 : 10;
        candidates.push({ full, priority: priorityBase + cleanBonus, order });
      } catch (_) {}
    };

    if (fs.existsSync(backupDir)) {
      for (const name of fs.readdirSync(backupDir)) {
        if (/^(?:app|trpack)-\d+-[a-f0-9]+\.asar$/i.test(name)) addCandidate(path.join(backupDir, name), 2);
        else if (/^legacy-\d+$/i.test(name)) addCandidate(path.join(backupDir, name), 1);
      }
    }
    if (fs.existsSync(archive + '.bak')) addCandidate(archive + '.bak', 1);
    if (fs.existsSync(path.dirname(archive))) {
      for (const name of fs.readdirSync(path.dirname(archive))) {
        if (/^app\.asar\.backup-\d+-[a-f0-9]+$/i.test(name)) addCandidate(path.join(path.dirname(archive), name), 0);
      }
    }

    candidates.sort((a, b) => (b.priority - a.priority) || (b.order - a.order));
    backup = candidates[0]?.full;
  }

  if (!backup) return { restored: false, reason: 'Uygun sürümde yedek bulunamadı.' };
  try {
    return await restoreArchive(archive, path.resolve(backup), {
      backupDir: resolveBackupDir(archive, { backupDir })
    });
  } catch (error) {
    return { restored: false, reason: error.message };
  }
}

module.exports = {
  NATIVE_MENU_LABELS,
  DIALOG_PROPERTY_MAP,
  stripPreviousPatches,
  transformDesktopSources,
  isDesktopPatched,
  patchDesktopApp,
  restoreDesktopApp
};
