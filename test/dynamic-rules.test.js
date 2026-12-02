/**
 * Dinamik metin çeviri kuralları için birim testleri.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { translateDynamic } = require('../src/dynamic-rules');

test('Sayaç ve sekme kalıpları doğru çevrilmelidir', () => {
  assert.equal(translateDynamic('16 skills'), '16 beceri');
  assert.equal(translateDynamic('1 plugin'), '1 eklenti');
  assert.equal(translateDynamic('3 MCP servers'), '3 MCP sunucusu');
  assert.equal(translateDynamic('Installed (33)'), 'Kurulu (33)');
  assert.equal(translateDynamic('Available (12)'), 'Kullanılabilir (12)');
  assert.equal(translateDynamic('5 tools enabled'), '5 Araç Etkin');
});

test('Ajan etkinlikleri, süreler, kotalar ve karşılama metinleri çevrilmelidir', () => {
  assert.equal(translateDynamic('Thinking for 4.2s'), '4.2 saniye düşünüyor');
  assert.equal(translateDynamic('Thought for 12s'), '12 saniye düşündü');
  assert.equal(translateDynamic('Worked for 2m 15s'), '2 dakika 15 saniye çalıştı');
  assert.equal(translateDynamic('3h ago'), '3 Saat Önce');
  assert.equal(translateDynamic('(Recommended) Default option'), '(Önerilen) Default option');
  assert.equal(translateDynamic('Exploring 3 files, running 2 commands'), '3 dosya inceleniyor, 2 komut çalıştırılıyor');
  assert.equal(translateDynamic('Weekly limit, resets in 2 days, 4 hours'), 'Haftalık limit, 2 gün, 4 saat sonra yenilenir');
  assert.equal(translateDynamic('Hey Alex, what should we build today?'), 'Merhaba Alex, bugün ne geliştirelim?');
  assert.equal(translateDynamic('Writing app.js'), 'app.js yazılıyor');
  assert.equal(translateDynamic('Still thinking, 16 seconds'), '16 saniyedir hâlâ düşünüyor');
  assert.equal(translateDynamic('Started voice chat · 14:51'), 'Sesli sohbet başladı · 14:51');
  assert.equal(translateDynamic('Stopped voice chat · 39s'), 'Sesli sohbet durduruldu · 39 sn');
  assert.equal(translateDynamic('Uploaded Media (Today 2:51 PM)'), 'Yüklenen Medya (Bugün 2:51 PM)');
});

test('Rastgele kullanıcı içeriği ve kod metinleri değiştirilmemelidir', () => {
  assert.equal(translateDynamic('const x = 42;'), 'const x = 42;');
  assert.equal(translateDynamic('README.md'), 'README.md');
  assert.equal(translateDynamic('Hello world from user chat'), 'Hello world from user chat');
});
