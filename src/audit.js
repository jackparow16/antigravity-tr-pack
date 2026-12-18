/**
 * Kurulu eklentiler, eklenti becerileri, yerleşik beceriler, kullanıcı becerileri ve
 * eklenti README dosyaları için kapsamlı Türkçe çeviri denetleyicisi.
 */
const fs = require('node:fs');
const path = require('node:path');
const { getScanRoots } = require('./paths');
const { loadDictionaries, lookupTranslation, normalizeKey } = require('./dictionary-loader');

// Yerleşik / (eğik çizgi) komutları için bilinen arayüz açıklamaları.
const BUILTIN_SLASH_DESCRIPTIONS = [
  { name: '/goal', text: 'Run until the specified goal is completely finished.' },
  { name: '/plan', text: 'Plan carefully before executing a task.' },
  { name: '/browser', text: 'Invoke a browser agent for web tasks.' },
  { name: '/schedule', text: 'Run an instruction on a recurring schedule or as a one-time timer.' },
  { name: '/swarm', text: 'Coordinates a parallel swarm of agents using a blackboard.' },
  { name: '/btw', text: 'Ask a quick question without interrupting the main conversation.' },
  { name: '/compact', text: 'Compact the conversation now (summarize history to free up the context window).' },
  { name: '/grill-me', text: 'Interview me to align on a plan.' },
  { name: '/learn', text: 'Reflect on recent successes or corrections to capture reusable skills or rules.' },
  { name: '/boost', text: 'Invoke the Boost multi-agent orchestrator for complex tasks.' },
  { name: '/teamwork', text: 'Preview the multi-agent teamwork workflow.' },
  { name: '/teamwork (live)', text: 'Invoke a team of agents to autonomously tackle large projects.' }
];

/**
 * `SKILL.md` başlığındaki YAML frontmatter içinden `name` ve `description` alanlarını ayrıştırır.
 * Tek satır, tırnaklı ve çok satırlı blok (`>`, `>-`, `|`, `|-`) sözdizimlerini destekler.
 */
function parseSkillFrontmatter(rawContent) {
  const clean = String(rawContent || '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const match = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(clean);
  if (!match) return {};

  const lines = match[1].split('\n');
  const result = {};
  let currentKey = null;
  let blockMode = null;
  let blockLines = [];

  const flushBlock = () => {
    if (!currentKey) return;
    if (blockMode === '>' || blockMode === '>-') {
      const paragraphs = [];
      let currentParagraph = [];
      for (const line of blockLines) {
        if (!line.trim()) {
          if (currentParagraph.length) {
            paragraphs.push(currentParagraph.join(' '));
            currentParagraph = [];
          }
        } else {
          currentParagraph.push(line.trim());
        }
      }
      if (currentParagraph.length) paragraphs.push(currentParagraph.join(' '));
      result[currentKey] = paragraphs.join('\n').trim();
    } else if (blockMode === '|' || blockMode === '|-') {
      result[currentKey] = blockLines.join('\n').trim();
    } else if (blockMode === 'plain') {
      let plainVal = blockLines.join(' ').trim();
      if ((plainVal.startsWith("'") && plainVal.endsWith("'")) || (plainVal.startsWith('"') && plainVal.endsWith('"'))) {
        plainVal = plainVal.slice(1, -1).replace(/''/g, "'").trim();
      }
      result[currentKey] = plainVal;
    }
    currentKey = null;
    blockMode = null;
    blockLines = [];
  };

  for (const line of lines) {
    const kv = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(line);
    if (kv && !line.startsWith(' ') && !line.startsWith('\t')) {
      flushBlock();
      const key = kv[1];
      let val = kv[2].trim();
      if (val === '>' || val === '>-' || val === '|' || val === '|-') {
        currentKey = key;
        blockMode = val;
        blockLines = [];
      } else if (!val) {
        currentKey = key;
        blockMode = 'plain';
        blockLines = [];
      } else {
        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
          val = val.slice(1, -1);
          if (kv[2].trim().startsWith("''") === false) {
            val = val.replace(/''/g, "'");
          }
        }
        result[key] = val.trim();
        currentKey = key;
        blockMode = 'inline';
        blockLines = [result[key]];
      }
    } else if (currentKey) {
      if (blockMode === 'inline') {
        // Bazen tek satırla başlayan değer bir sonraki girintili satırda devam edebilir.
        if (line.trim()) {
          blockMode = 'plain';
          blockLines.push(line.trim());
        }
      } else {
        blockLines.push(line.replace(/^\s+/, ''));
      }
    }
  }
  flushBlock();
  return result;
}

/**
 * Bir dizin ağacını tarayarak `plugin.json`, `SKILL.md` ve kök `README.md` öğelerini toplar.
 */
function collectEntriesFromRoot(rootDir, sourceKind) {
  const entries = {
    plugins: [],
    suggestedPrompts: [],
    skills: [],
    agents: [],
    rules: [],
    readmes: []
  };
  if (!rootDir || !fs.existsSync(rootDir)) return entries;

  function walk(currentDir) {
    for (const item of fs.readdirSync(currentDir, { withFileTypes: true })) {
      const fullPath = path.join(currentDir, item.name);
      if (item.isDirectory()) {
        walk(fullPath);
        continue;
      }
      if (!item.isFile()) continue;

      const relPath = path.relative(rootDir, fullPath).split(path.sep).join('/');
      try {
        if (item.name === 'plugin.json' && sourceKind === 'plugin') {
          const manifest = JSON.parse(fs.readFileSync(fullPath, 'utf8').replace(/^\uFEFF/, ''));
          const pluginSlug = relPath.split('/')[0];
          if (typeof manifest.description === 'string' && manifest.description.trim()) {
            entries.plugins.push({
              sourceKind,
              plugin: pluginSlug,
              file: relPath,
              text: manifest.description.trim()
            });
          }
          if (Array.isArray(manifest.suggestedPrompts)) {
            manifest.suggestedPrompts.forEach((prompt, idx) => {
              if (typeof prompt === 'string' && prompt.trim()) {
                entries.suggestedPrompts.push({
                  sourceKind,
                  plugin: pluginSlug,
                  file: `${relPath}#suggestedPrompts.${idx}`,
                  text: prompt.trim()
                });
              }
            });
          }
        } else if (item.name === 'SKILL.md') {
          const raw = fs.readFileSync(fullPath, 'utf8');
          const fm = parseSkillFrontmatter(raw);
          const desc = typeof fm.description === 'string' ? fm.description.trim() : '';
          entries.skills.push({
            sourceKind,
            name: fm.name || relPath,
            file: relPath,
            text: desc,
            unparseable: !desc
          });
        } else if (sourceKind === 'plugin' && (relPath.includes('/agents/') || relPath.startsWith('agents/')) && item.name.endsWith('.md')) {
          const raw = fs.readFileSync(fullPath, 'utf8');
          const fm = parseSkillFrontmatter(raw);
          const desc = typeof fm.description === 'string' ? fm.description.trim() : '';
          if (desc) {
            entries.agents.push({
              sourceKind,
              plugin: relPath.split('/')[0],
              name: fm.name || item.name.replace(/\.md$/, ''),
              file: relPath,
              text: desc
            });
          }
        } else if (sourceKind === 'plugin' && (relPath.includes('/rules/') || relPath.startsWith('rules/')) && item.name.endsWith('.md')) {
          const raw = fs.readFileSync(fullPath, 'utf8');
          const fm = parseSkillFrontmatter(raw);
          const desc = typeof fm.description === 'string' ? fm.description.trim() : '';
          const cleanBody = raw.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/^---\n[\s\S]*?\n---(?:\n|$)/, '').trim().replace(/\s+/g, ' ');
          const bodyPreview = cleanBody.slice(0, 180);
          if (desc || bodyPreview) {
            entries.rules.push({
              sourceKind,
              plugin: relPath.split('/')[0],
              name: fm.name || item.name.replace(/\.md$/, ''),
              file: relPath,
              text: desc,
              bodyPreview
            });
          }
        } else if (item.name === 'README.md' && sourceKind === 'plugin' && relPath.split('/').length === 2) {
          const pluginSlug = relPath.split('/')[0].toLowerCase();
          entries.readmes.push({
            sourceKind,
            plugin: pluginSlug,
            file: relPath
          });
        }
      } catch (error) {
        entries.skills.push({
          sourceKind,
          file: relPath,
          text: '',
          unparseable: true,
          error: error.message
        });
      }
    }
  }

  walk(rootDir);
  return entries;
}

/**
 * Önbellekteki Eklenti Pazarı (official + partners) katalog dosyalarını tarar.
 */
function collectMarketplaceEntries(marketplaceCacheDir) {
  const plugins = [];
  const suggestedPrompts = [];
  if (!marketplaceCacheDir || !fs.existsSync(marketplaceCacheDir)) {
    return { plugins, suggestedPrompts };
  }
  for (const catalog of ['antigravity-plugins-official', 'antigravity-plugins-partners']) {
    const jsonPath = path.join(marketplaceCacheDir, catalog, 'marketplace.json');
    if (!fs.existsSync(jsonPath)) continue;
    try {
      const data = JSON.parse(fs.readFileSync(jsonPath, 'utf8').replace(/^\uFEFF/, ''));
      for (const p of (data.plugins || [])) {
        if (typeof p.description === 'string' && p.description.trim()) {
          plugins.push({ catalog, plugin: p.name, text: p.description.trim() });
        }
        if (Array.isArray(p.suggestedPrompts)) {
          p.suggestedPrompts.forEach((prompt, idx) => {
            if (typeof prompt === 'string' && prompt.trim()) {
              suggestedPrompts.push({ catalog, plugin: p.name, index: idx, text: prompt.trim() });
            }
          });
        }
      }
    } catch (_) {}
  }
  return { plugins, suggestedPrompts };
}

/**
 * Kurulu eklentiler, yerleşik beceriler, kullanıcı becerileri, eklenti README dosyaları ve
 * Eklenti Pazarı kataloğu için sözlük kapsama denetimi yapar.
 */
function auditTranslations(options = {}) {
  const dictDir = options.dictDir || path.resolve(__dirname, '..', 'dictionaries');
  const loaded = loadDictionaries(dictDir);
  const roots = getScanRoots(options);

  const pluginScan = collectEntriesFromRoot(roots.pluginsDir, 'plugin');
  const builtinScan = collectEntriesFromRoot(roots.builtinSkillsDir, 'builtin');
  const userScan = collectEntriesFromRoot(roots.userSkillsDir, 'user');
  const mpScan = collectMarketplaceEntries(roots.marketplaceCacheDir);

  const allSkills = [...pluginScan.skills, ...builtinScan.skills, ...userScan.skills];
  const allAgents = [...pluginScan.agents];
  const allRules = [...pluginScan.rules];

  const missing = {
    plugins: [],
    suggestedPrompts: [],
    skills: [],
    agents: [],
    rules: [],
    slashCommands: [],
    unparseableSkills: [],
    marketplacePlugins: [],
    marketplacePrompts: []
  };

  const isAlreadyTurkish = (val) =>
    typeof val === 'string' &&
    (/[çğıöşüÇĞİÖŞÜ]/.test(val) || /\b(ile|kontrol et|listele|incele|durumunu|kurulum|ortam|dosya)\b/i.test(val));

  let translatedPlugins = 0;
  for (const item of pluginScan.plugins) {
    if (lookupTranslation(loaded, item.text) !== null || isAlreadyTurkish(item.text)) {
      translatedPlugins++;
    } else {
      missing.plugins.push({ ...item, normalized: normalizeKey(item.text) });
    }
  }

  let translatedPrompts = 0;
  for (const item of pluginScan.suggestedPrompts) {
    if (lookupTranslation(loaded, item.text) !== null || isAlreadyTurkish(item.text)) {
      translatedPrompts++;
    } else {
      missing.suggestedPrompts.push({ ...item, normalized: normalizeKey(item.text) });
    }
  }

  let translatedSkills = 0;
  for (const item of allSkills) {
    if (item.unparseable || !item.text) {
      missing.unparseableSkills.push(item);
      continue;
    }
    if (lookupTranslation(loaded, item.text) !== null) {
      translatedSkills++;
    } else {
      missing.skills.push({ ...item, normalized: normalizeKey(item.text) });
    }
  }

  let translatedMpPlugins = 0;
  for (const item of mpScan.plugins) {
    if (lookupTranslation(loaded, item.text) !== null) {
      translatedMpPlugins++;
    } else {
      missing.marketplacePlugins.push({ ...item, normalized: normalizeKey(item.text) });
    }
  }

  let translatedMpPrompts = 0;
  for (const item of mpScan.suggestedPrompts) {
    if (lookupTranslation(loaded, item.text) !== null) {
      translatedMpPrompts++;
    } else {
      missing.marketplacePrompts.push({ ...item, normalized: normalizeKey(item.text) });
    }
  }

  let translatedAgents = 0;
  for (const item of allAgents) {
    if (lookupTranslation(loaded, item.text) !== null) {
      translatedAgents++;
    } else {
      missing.agents.push({ ...item, normalized: normalizeKey(item.text) });
    }
  }

  const mergedKeys = Object.keys(loaded.normalizedIndex || {});
  const hasPrefixCoverage = (preview) => {
    if (!preview) return true;
    const norm = normalizeKey(preview);
    if (/[çğıöşüÇĞİÖŞÜ]/.test(norm)) return true;
    if (lookupTranslation(loaded, norm) !== null) return true;
    return mergedKeys.some(k => k.length >= 40 && (norm.startsWith(k) || k.startsWith(norm)));
  };

  let translatedRules = 0;
  for (const item of allRules) {
    const descOk = !item.text || lookupTranslation(loaded, item.text) !== null || /[çğıöşüÇĞİÖŞÜ]/.test(item.text);
    const bodyOk = hasPrefixCoverage(item.bodyPreview);
    if (descOk && bodyOk) {
      translatedRules++;
    } else {
      missing.rules.push({ ...item, normalized: normalizeKey(item.bodyPreview || item.text) });
    }
  }

  let translatedSlashCommands = 0;
  for (const item of BUILTIN_SLASH_DESCRIPTIONS) {
    if (lookupTranslation(loaded, item.text) !== null) {
      translatedSlashCommands++;
    } else {
      missing.slashCommands.push({ ...item, normalized: normalizeKey(item.text) });
    }
  }

  const readmeCovered = [];
  const readmePending = [];
  for (const rm of pluginScan.readmes) {
    const entries = loaded.readmeDictionaries.byPlugin[rm.plugin];
    let nativeTurkish = false;
    if (!entries || Object.keys(entries).length === 0) {
      try {
        const rawMd = fs.readFileSync(path.join(roots.pluginsDir, rm.file), 'utf8');
        const trChars = (rawMd.match(/[çğıöşüÇĞİÖŞÜ]/g) || []).length;
        nativeTurkish = trChars >= 10;
      } catch (_) {}
    }
    if ((entries && Object.keys(entries).length > 0) || nativeTurkish) {
      readmeCovered.push(rm);
    } else {
      readmePending.push(rm);
    }
  }

  return {
    roots,
    totals: {
      plugins: pluginScan.plugins.length,
      suggestedPrompts: pluginScan.suggestedPrompts.length,
      skills: allSkills.length,
      pluginSkills: pluginScan.skills.length,
      builtinSkills: builtinScan.skills.length,
      userSkills: userScan.skills.length,
      agents: allAgents.length,
      rules: allRules.length,
      slashCommands: BUILTIN_SLASH_DESCRIPTIONS.length,
      readmes: pluginScan.readmes.length,
      marketplacePlugins: mpScan.plugins.length,
      marketplacePrompts: mpScan.suggestedPrompts.length
    },
    covered: {
      plugins: translatedPlugins,
      suggestedPrompts: translatedPrompts,
      skills: translatedSkills,
      agents: translatedAgents,
      rules: translatedRules,
      slashCommands: translatedSlashCommands,
      readmes: readmeCovered.length,
      marketplacePlugins: translatedMpPlugins,
      marketplacePrompts: translatedMpPrompts
    },
    missingCount: {
      plugins: missing.plugins.length,
      suggestedPrompts: missing.suggestedPrompts.length,
      skills: missing.skills.length,
      agents: missing.agents.length,
      rules: missing.rules.length,
      slashCommands: missing.slashCommands.length,
      unparseableSkills: missing.unparseableSkills.length,
      marketplacePlugins: missing.marketplacePlugins.length,
      marketplacePrompts: missing.marketplacePrompts.length
    },
    phase2Pending: {
      readmes: readmePending.length,
      plugins: readmePending.map(r => r.plugin)
    },
    missing
  };
}

module.exports = {
  BUILTIN_SLASH_DESCRIPTIONS,
  parseSkillFrontmatter,
  collectEntriesFromRoot,
  collectMarketplaceEntries,
  auditTranslations
};
