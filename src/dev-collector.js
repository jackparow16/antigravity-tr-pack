/**
 * Geliştirici modu canlı eksik metin toplayıcı yönetimi.
 * Uygulama çalışırken sohbet dışı çevrilmemiş UI/pazar metinlerini yakalamak için kullanılır.
 */
const fs = require('node:fs');
const path = require('node:path');
const { getCollectorFiles } = require('./paths');
const { loadDictionaries, lookupTranslation } = require('./dictionary-loader');

/**
 * Canlı eksik metin toplayıcıyı açar veya kapatır.
 */
function setCollectorEnabled(enabled, overrides = {}) {
  const { installDir, flagFile } = getCollectorFiles(overrides);
  fs.mkdirSync(installDir, { recursive: true });
  if (enabled) {
    fs.writeFileSync(flagFile, new Date().toISOString() + '\n', 'utf8');
  } else {
    fs.rmSync(flagFile, { force: true });
  }
  return getCollectorStatus(overrides);
}

/**
 * Toplayıcının mevcut durumunu ve birikmiş kayıt sayısını döndürür.
 */
function getCollectorStatus(overrides = {}) {
  const { flagFile, dataFile } = getCollectorFiles(overrides);
  const enabled = fs.existsSync(flagFile);
  let rawCount = 0;
  if (fs.existsSync(dataFile)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
      rawCount = Object.keys(parsed || {}).length;
    } catch {
      rawCount = 0;
    }
  }
  return { enabled, flagFile, dataFile, rawCount };
}

/**
 * Toplanan kayıtları mevcut sözlüklere karşı süzerek gerçekten hâlâ eksik olanları dışa aktarır.
 */
function exportCollectedMissing(overrides = {}) {
  const { dataFile } = getCollectorFiles(overrides);
  const dictDir = overrides.dictDir || path.resolve(__dirname, '..', 'dictionaries');
  const loaded = loadDictionaries(dictDir);

  if (!fs.existsSync(dataFile)) {
    return { count: 0, entries: {}, byContext: {} };
  }

  let parsed = {};
  try {
    parsed = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
  } catch {
    return { count: 0, entries: {}, byContext: {} };
  }

  const entries = {};
  const byContext = {};
  for (const [text, meta] of Object.entries(parsed)) {
    if (lookupTranslation(loaded, text) !== null) continue;
    entries[text] = '';
    const ctx = (meta && meta.context) || 'ui';
    byContext[ctx] = (byContext[ctx] || 0) + 1;
  }

  return {
    count: Object.keys(entries).length,
    entries,
    byContext
  };
}

/**
 * Toplanmış eksik metin günlüğünü sıfırlar.
 */
function clearCollectedMissing(overrides = {}) {
  const { dataFile } = getCollectorFiles(overrides);
  fs.rmSync(dataFile, { force: true });
  return getCollectorStatus(overrides);
}

module.exports = {
  setCollectorEnabled,
  getCollectorStatus,
  exportCollectedMissing,
  clearCollectedMissing
};
