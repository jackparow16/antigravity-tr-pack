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

test('v1.4.0 ICU çoğul ve sık görülen i18n şablonları doğru çevrilmelidir', () => {
  assert.equal(translateDynamic('3 tools disabled'), '3 araç devre dışı');
  assert.equal(translateDynamic('2 tools excluded'), '2 araç hariç tutuldu');
  assert.equal(translateDynamic('4 items selected'), '4 öğe seçildi');
  assert.equal(translateDynamic('2 hidden hosts'), '2 gizli ana bilgisayar');
  assert.equal(translateDynamic('(3 subagents)'), '(3 alt ajan)');
  assert.equal(translateDynamic('Show 5 more'), '5 tane daha göster');
  assert.equal(translateDynamic('2 banked resets available'), '2 birikmiş sıfırlama kullanılabilir');
  assert.equal(translateDynamic('No settings match “theme”'), '“theme” ile eşleşen ayar bulunamadı');
  assert.equal(translateDynamic('Mute mic (Ctrl+M)'), 'Mikrofonu kapat (Ctrl+M)');
  assert.equal(translateDynamic('Choose model for Plan'), 'Plan için model seç');
  assert.equal(translateDynamic('Import cookies from Chrome (Default)'), 'Chrome’dan çerezleri içe aktar (Default)');
  assert.equal(
    translateDynamic('The MCP server "dak-kc" from plugin "data-agent-kit-plugin" failed to start.'),
    '"data-agent-kit-plugin" eklentisindeki "dak-kc" MCP sunucusu başlatılamadı.'
  );
  assert.equal(
    translateDynamic('The MCP server "matlab" failed to start.'),
    '"matlab" MCP sunucusu başlatılamadı.'
  );
  assert.equal(translateDynamic('6/6 steps'), '6/6 adım');
  assert.equal(translateDynamic('30s timer'), '30 sn zamanlayıcı');
  assert.equal(translateDynamic('28s left'), '28 sn kaldı');
  assert.equal(translateDynamic('Waiting for 30s timer, 22s left'), '30 sn zamanlayıcı bekleniyor, 22 sn kaldı');
  assert.equal(translateDynamic('Explored, ran command'), 'İncelendi, komut çalıştırıldı');
  assert.equal(translateDynamic('Message from Alt Ajan (self)'), 'Alt Ajan (self) tarafından mesaj');
  assert.equal(translateDynamic('Conversation: Test'), 'Konuşma: Test');
  assert.equal(translateDynamic('Uploaded Media 0 (Today 2:26 PM)'), 'Yüklenen Medya 0 (Bugün 2:26 PM)');
});

test('v1.4.2 MCP sunucu ve eklenti şablon kuralları doğru çevrilmelidir', () => {
  assert.equal(translateDynamic('MCP error: connection refused'), 'MCP hatası: connection refused');
  assert.equal(
    translateDynamic('MCP server graphify requires authentication: sign in to "graphify" in the Accounts section of plugin "Graphify"'),
    'graphify MCP sunucusu kimlik doğrulaması gerektiriyor: "Graphify" eklentisinin Hesaplar bölümünden "graphify" hesabıyla oturum açın'
  );
  assert.equal(translateDynamic('MCP server notion requires authentication'), 'notion MCP sunucusu kimlik doğrulaması gerektiriyor');
  assert.equal(translateDynamic('No MCP servers found for "kicad"'), '“kicad” için MCP sunucusu bulunamadı');
  assert.equal(translateDynamic('Updated 3 plugins'), '3 eklenti güncellendi');
  assert.equal(translateDynamic('Plugin installed: Graphify'), 'Eklenti kuruldu: Graphify');
  assert.equal(translateDynamic('Plugins environment: Local (Offline)'), 'Eklenti ortamı: Local (Çevrimdışı)');
  assert.equal(translateDynamic('Finish signing in to Notion in your browser.'), 'Notion için oturum açmayı tarayıcınızda tamamlayın.');
  assert.equal(translateDynamic('Managed by the CAD plugin'), 'CAD eklentisi tarafından yönetilir');
  assert.equal(translateDynamic('Server "kicad" not found in config'), '"kicad" sunucusu yapılandırmada bulunamadı');
});

test('v1.4.3 Antigravity v2.43.0 dinamik şablon kuralları doğru çevrilmelidir', () => {
  assert.equal(translateDynamic('Plugins (49)'), 'Eklentiler (49)');
  assert.equal(translateDynamic('3 auto-updated'), '3 otomatik güncellendi');
  assert.equal(translateDynamic('Imported 5 items.'), '5 öğe içe aktarıldı.');
  assert.equal(translateDynamic('2 images'), '2 görsel');
  assert.equal(translateDynamic('Question 2 of 5'), 'Soru 2 / 5');
  assert.equal(translateDynamic('Your plan: Google AI Pro'), 'Planınız: Google AI Pro');
  assert.equal(translateDynamic('Managed by Acme Corp'), 'Acme Corp tarafından yönetilir');
  assert.equal(translateDynamic('No sites match “example.com”.'), '“example.com” ile eşleşen site bulunamadı.');
  assert.equal(translateDynamic('Search for "kicad" in the Marketplace'), 'Eklenti Pazarı’nda "kicad" ara');
  assert.equal(translateDynamic('Authenticated as serdar'), 'serdar olarak doğrulandı');
  assert.equal(translateDynamic('Expires in 2 hours'), '2 saat içinde süresi dolar');
  assert.equal(translateDynamic('Open Subagent: Araştırmacı (flash)'), 'Alt Ajanı Aç: Araştırmacı (flash)');
});

test('Rastgele kullanıcı içeriği ve kod metinleri değiştirilmemelidir', () => {
  assert.equal(translateDynamic('const x = 42;'), 'const x = 42;');
  assert.equal(translateDynamic('README.md'), 'README.md');
  assert.equal(translateDynamic('Hello world from user chat'), 'Hello world from user chat');
});
