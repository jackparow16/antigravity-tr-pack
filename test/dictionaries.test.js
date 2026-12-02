/**
 * Sözlük bütünlüğü, yer tutucu uyumu ve kurulu eklenti/beceri kapsama testleri.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { validateDictionaries, loadDictionaries, lookupTranslation } = require('../src/dictionary-loader');
const { auditTranslations } = require('../src/audit');

test('Tüm sözlük dosyaları geçerli JSON ve sıfır hatalı olmalıdır', () => {
  const result = validateDictionaries();
  assert.equal(result.ok, true, `Sözlük hataları: ${JSON.stringify(result.errors)}`);
  assert.ok(result.counts['ui-core.json'] > 3000, 'ui-core.json yeterli kayıt içermeli');
  assert.ok(result.counts['plugins.json'] >= 120, 'plugins.json eklenti ve istemleri içermeli');
  assert.ok(result.counts['skills.json'] >= 240, 'skills.json beceri açıklamalarını içermeli');
  assert.ok(result.counts['marketplace.json'] >= 70, 'marketplace.json pazar metinlerini içermeli');
  assert.ok(result.counts['readmes/common.json'] >= 30, 'readmes/common.json ortak başlıkları içermeli');
});

test('Çok satırlı veya fazla boşluklu anahtarlar normalize edilerek bulunabilmelidir', () => {
  const loaded = loadDictionaries();
  const sample = 'Write and organize unit tests for functions, methods,   and classes\nusing `package:test`. Use when creating new logic or fixing bugs to ensure code remains correct and regression-free.';
  const tr = lookupTranslation(loaded, sample);
  assert.ok(tr && tr.includes('birim testleri'), 'Normalize edilmiş beceri açıklaması çevrilmeli');
});

test('Kurulu eklentiler, önerilen istemler ve tüm beceriler için eksik çeviri sıfır olmalıdır', () => {
  const report = auditTranslations();
  assert.equal(report.missingCount.plugins, 0, `Eksik eklentiler: ${JSON.stringify(report.missing.plugins)}`);
  assert.equal(report.missingCount.suggestedPrompts, 0, `Eksik istemler: ${JSON.stringify(report.missing.suggestedPrompts)}`);
  assert.equal(report.missingCount.skills, 0, `Eksik beceriler: ${JSON.stringify(report.missing.skills)}`);
  assert.equal(report.missingCount.unparseableSkills, 0, `Okunamayan beceriler: ${JSON.stringify(report.missing.unparseableSkills)}`);
  assert.equal(report.phase2Pending.readmes, 0, `Bekleyen README dosyaları: ${JSON.stringify(report.phase2Pending.plugins)}`);
  assert.equal(report.covered.readmes, report.totals.readmes);
  if (report.totals.marketplacePlugins > 0) {
    assert.equal(report.missingCount.marketplacePlugins, 0, `Eksik Pazar eklentileri: ${JSON.stringify(report.missing.marketplacePlugins)}`);
    assert.equal(report.missingCount.marketplacePrompts, 0, `Eksik Pazar istemleri: ${JSON.stringify(report.missing.marketplacePrompts)}`);
  }
  assert.ok(report.totals.plugins >= 33);
  assert.ok(report.totals.builtinSkills >= 16);
});
