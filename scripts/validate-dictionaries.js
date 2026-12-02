/**
 * Tüm sözlük JSON dosyalarını doğrulayan bağımsız betik.
 */
const { validateDictionaries } = require('../src/dictionary-loader');

const report = validateDictionaries();
console.log(JSON.stringify(report, null, 2));
if (!report.ok) {
  process.exitCode = 1;
}
