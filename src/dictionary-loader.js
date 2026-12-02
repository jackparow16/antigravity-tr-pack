/**
 * Modüler Türkçe sözlük dosyalarını yükler, birleştirir ve bütünlüğünü doğrular.
 */
const fs = require('node:fs');
const path = require('node:path');

const CORE_DICTIONARY_FILES = [
  'ui-core.json',
  'marketplace.json',
  'plugins.json',
  'skills.json'
];

// İngilizce ve Türkçe yazımı teknik olarak aynı kalan izinli terimler.
const IDENTICAL_TRANSLATION_ALLOWLIST = new Set([
  'OK', 'Git', 'SSH', 'WSL', 'URL', 'URI', 'API', 'CLI', 'MCP', 'SQL',
  'JSON', 'YAML', 'HTML', 'CSS', 'DOM', 'PDF', 'CSV', 'Token', 'OAuth',
  'Terminal', 'Windows', 'Linux', 'macOS', 'Node.js', 'Python', 'Flutter',
  'Dart', 'Firebase', 'BigQuery', 'Notion', 'Dropbox', 'Android', 'Chrome',
  'Gemini', 'Claude', 'Antigravity', 'Google', 'Google Cloud', 'GitHub',
  'PyMOL', 'MuJoCo', 'RDKit', 'PubChem', 'ChEMBL', 'Ensembl', 'ClinVar',
  'UniProt', 'AlphaFold', 'AlphaGenome', 'PandaDoc', 'QGIS', 'AutoCAD',
  'MATLAB', 'Power BI', 'Excel', 'Word', 'PowerPoint', 'Access', 'Gmail',
  'Canva', 'Figma', 'ClickUp', 'Docusign', 'Granola', 'Cloudflare',
  'Netlify', 'Railway', 'Auth0', 'Base44', 'Databricks', 'Intercom',
  'Looker', 'Harvey', 'n8n', 'Arize AX', 'Bigin', 'invideo', 'Linear',
  'Monday', 'Trello', 'Context7', 'Playwright', 'TypeScript', 'JavaScript',
  'Markdown', 'GraphQL', 'REST', 'WebSocket', 'WebAuthn', 'Passkey',
  'DevTools', 'WebHID', 'WebUSB', 'Web Serial', 'Docker', 'Kubernetes',
  'UI', 'UX', 'Plan', 'Prompt', 'Fast', 'Pro', 'Ultra', 'Max', 'Ctrl',
  'Alt', 'Shift', 'Enter', 'Esc', 'Tab', 'Space', 'Auto', 'Debug',
  'Normal', 'Minimal', 'Standard', 'Default', 'Local', 'Remote', 'Online',
  'Offline', 'Status', 'Port', 'Host', 'Proxy', 'Timeout', 'Cache',
  'Regex', 'Glob', 'Diff', 'Patch', 'Commit', 'Branch', 'Merge', 'Pull',
  'Push', 'Fetch', 'Clone', 'Fork', 'Staged', 'Unstaged', 'Stashed'
]);

/**
 * Sözlük anahtarı karşılaştırmalarında satır sonlarını ve fazla boşlukları tek boşluğa indirger.
 */
function normalizeKey(text) {
  if (typeof text !== 'string') return '';
  return text.trim().replace(/\s+/g, ' ');
}

/**
 * Metin içindeki yer tutucu belirteçlerini (${...}, {0}, %s vb.) çıkarır.
 */
function extractPlaceholders(text) {
  if (typeof text !== 'string') return [];
  return (text.match(/\$\{[^{}]+\}|\{\d+\}|\[\[\d+\]\]|%[sdif]/g) || []).sort();
}

/**
 * Kaynak ve çeviri metinlerindeki yer tutucuların birebir eşleşip eşleşmediğini kontrol eder.
 */
function samePlaceholders(source, target) {
  return JSON.stringify(extractPlaceholders(source)) === JSON.stringify(extractPlaceholders(target));
}

/**
 * Tek bir JSON sözlük dosyasını güvenli biçimde okur.
 */
function readDictionaryFile(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const raw = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '');
  const parsed = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`Sözlük dosyası geçerli bir JSON nesnesi değil: ${filePath}`);
  }
  return parsed;
}

/**
 * Ana sözlük katmanlarını ve eklenti README sözlüklerini yükler.
 */
function loadDictionaries(dictDir = path.resolve(__dirname, '..', 'dictionaries')) {
  const layers = {};
  const merged = {};
  const normalizedIndex = {};

  for (const fileName of CORE_DICTIONARY_FILES) {
    const filePath = path.join(dictDir, fileName);
    const data = readDictionaryFile(filePath);
    layers[fileName] = data;
    for (const [key, value] of Object.entries(data)) {
      if (typeof key !== 'string' || typeof value !== 'string') continue;
      const trimmedKey = key.trim();
      if (!trimmedKey || !value.trim()) continue;
      merged[trimmedKey] = value;
      normalizedIndex[normalizeKey(trimmedKey)] = value;
    }
  }

  const readmeDir = path.join(dictDir, 'readmes');
  const readmeCommon = {};
  const readmeByPlugin = {};
  const readmeAll = {};

  if (fs.existsSync(readmeDir)) {
    for (const entry of fs.readdirSync(readmeDir, { withFileTypes: true })) {
      if (!entry.isFile() || !entry.name.endsWith('.json')) continue;
      const slug = entry.name.slice(0, -'.json'.length).toLowerCase();
      const data = readDictionaryFile(path.join(readmeDir, entry.name));
      if (slug === 'common') {
        Object.assign(readmeCommon, data);
      } else {
        readmeByPlugin[slug] = data;
      }
      for (const [k, v] of Object.entries(data)) {
        if (typeof k === 'string' && typeof v === 'string' && k.trim() && v.trim()) {
          readmeAll[k.trim()] = v;
        }
      }
    }
  }

  return {
    dictDir,
    layers,
    merged,
    normalizedIndex,
    readmeDictionaries: {
      common: readmeCommon,
      byPlugin: readmeByPlugin,
      all: readmeAll
    }
  };
}

/**
 * Sözlükte ham veya boşluk-normalleştirilmiş anahtar karşılığını arar.
 */
function lookupTranslation(loaded, source) {
  if (typeof source !== 'string') return null;
  const trimmed = source.trim();
  if (!trimmed) return null;
  if (Object.prototype.hasOwnProperty.call(loaded.merged, trimmed)) {
    return loaded.merged[trimmed];
  }
  const normalized = normalizeKey(trimmed);
  if (Object.prototype.hasOwnProperty.call(loaded.normalizedIndex, normalized)) {
    return loaded.normalizedIndex[normalized];
  }
  return null;
}

/**
 * Tüm sözlük dosyalarını sözdizimi, boş değer, yer tutucu eşitliği ve tekrar açısından denetler.
 */
function validateDictionaries(dictDir = path.resolve(__dirname, '..', 'dictionaries')) {
  const errors = [];
  const warnings = [];
  const counts = {};

  const checkEntries = (label, data) => {
    let validCount = 0;
    for (const [key, value] of Object.entries(data)) {
      if (typeof value !== 'string') {
        errors.push({ file: label, key, reason: 'non-string-value' });
        continue;
      }
      if (!key.trim() || !value.trim()) {
        errors.push({ file: label, key, reason: 'empty-key-or-value' });
        continue;
      }
      if (!samePlaceholders(key, value)) {
        errors.push({
          file: label,
          key,
          reason: 'placeholder-mismatch',
          expected: extractPlaceholders(key),
          actual: extractPlaceholders(value)
        });
        continue;
      }
      if (key.trim() === value.trim() && !IDENTICAL_TRANSLATION_ALLOWLIST.has(key.trim()) && !/[çğıöşüÇĞİÖŞÜ]/.test(key) && key.trim().length > 2) {
        warnings.push({ file: label, key, reason: 'identical-to-source' });
      }
      validCount++;
    }
    counts[label] = validCount;
  };

  for (const fileName of CORE_DICTIONARY_FILES) {
    const filePath = path.join(dictDir, fileName);
    if (!fs.existsSync(filePath)) {
      errors.push({ file: fileName, reason: 'missing-file' });
      counts[fileName] = 0;
      continue;
    }
    try {
      const data = readDictionaryFile(filePath);
      checkEntries(fileName, data);
    } catch (error) {
      errors.push({ file: fileName, reason: 'invalid-json', message: error.message });
    }
  }

  const readmeDir = path.join(dictDir, 'readmes');
  if (fs.existsSync(readmeDir)) {
    for (const entry of fs.readdirSync(readmeDir, { withFileTypes: true })) {
      if (!entry.isFile() || !entry.name.endsWith('.json')) continue;
      const rel = `readmes/${entry.name}`;
      try {
        const data = readDictionaryFile(path.join(readmeDir, entry.name));
        checkEntries(rel, data);
      } catch (error) {
        errors.push({ file: rel, reason: 'invalid-json', message: error.message });
      }
    }
  }

  return {
    ok: errors.length === 0,
    counts,
    errors,
    warnings
  };
}

module.exports = {
  CORE_DICTIONARY_FILES,
  IDENTICAL_TRANSLATION_ALLOWLIST,
  normalizeKey,
  extractPlaceholders,
  samePlaceholders,
  readDictionaryFile,
  loadDictionaries,
  lookupTranslation,
  validateDictionaries
};
