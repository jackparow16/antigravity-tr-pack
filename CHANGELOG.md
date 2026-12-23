# Değişiklik Günlüğü (*Changelog*)

## [1.4.3] - 2026-12-23

### Eklenenler ve İyileştirmeler
- **Antigravity Desktop v2.43.0 Tam Arayüz ve i18n Kapsamı (`dictionaries/ui-core.json` +172, `src/dynamic-rules.js` +17):**
  - v2.43.0 gömülü i18n kataloğundan gelen **Yanıt Dili (*Response Language*)**, **Bellek (*Memory* / *Saved memories*)**, **Özel Pazar Yerleri (*Add/Manage marketplaces*)**, **Uzak Bilgisayar İzinleri (*Remote Computer Permissions*)**, **Bulut Konuşması Arşivleme**, **Video/Ses Oynatıcı Kontrolleri**, **Kullandıkça Öde / Üçüncü Taraf Modeller** ve **Başka Yapay Zekâ Uygulamasından İçe Aktarma** metinleri eklendi (`ui-core.json` toplam `6.330` kayıt).
  - `Plugins (N)`, `N auto-updated`, `Imported N items.`, `Question X of Y`, `Your plan: ...`, `Managed by ...`, `No sites match “...”`, `Search for "..." in the Marketplace`, `Expires in ...` gibi 17 yeni dinamik şablon kuralı eklendi.
  - v2.43.0 `dist/menu.js` (`configureViewZoomMenu`) ve diğer 10 Electron ana süreç dosyasının yama uyumluluğu doğrulandı.
- **Yeni Yerleşik Beceri ve Güncellenen Eklenti/Beceri/README Çevirileri (`dictionaries/`):**
  - `plugins.json`: Yeni kurulan `earth-science` (açıklama + 3 önerilen istem) ile güncellenen `cad` ve `gemini-api` eklenti açıklamaları eklendi (`50/50` eklenti, `134/134` istem, 0 eksik).
  - `skills.json`: Yeni yerleşik `memory` becerisi, `earth-science` eklentisinin 6 becerisi ve `AGENTS.md` kural önizlemesi ile güncellenen `chembl-database`, `cheminformatics-ml`, `gemini-embeddings-rag` ve `gemini-live-api-dev` becerileri eklendi (`383/383` beceri, `14/14` kural, 0 eksik).
  - `readmes/cad.json` (+7) ve `readmes/gemini-api.json` (+2) güncellenen README blokları eklendi.

## [1.4.2] - 2026-12-18

### Eklenenler ve İyileştirmeler
- **Tüm Yerel ve Eklenti MCP İstem Açıklamaları (`dictionaries/ui-core.json` +33 kayıt):**
  - `/` (eğik çizgi) menüsünde görünen **Graphify** (3 istem), **KiCad** (23 istem), **REA / Reverse Engineer Anything** (6 istem) ve **Flutter / Dart** (1 istem) MCP sunucu istem açıklamaları eksiksiz Türkçeleştirildi.
  - AutoCAD (5), QGIS (4), Power BI (6) ve Access (1) MCP istemlerinin kapsandığı doğrulandı; `freecad-mcp` (`asset_creation_strategy`) isteminin sunucu tarafında boş açıklama döndürdüğü ve teknik komut adının (`mcp:...`) kasıtlı olarak korunduğu teyit edildi.
- **v2.42.0 Eksik Noktalama Varyantları ve Dinamik MCP/Eklenti Kuralları (`dictionaries/ui-core.json` +18, `src/dynamic-rules.js` +25):**
  - v2.42.0 i18n kataloğundan tespit edilen 18 üç nokta/nokta varyantı (`Loading…`, `Thinking…`, `Waiting…`, `Creating…`, `Processing...`, `Something went wrong.`, `Unknown error.` vb.) eklendi (`ui-core.json` toplam `6.158` kayıt).
  - MCP kimlik doğrulama, hata, eklenti kurulum/ortam ve oturum açma dinamik şablon kuralları ile yeni `jsdom` + dinamik kural birim testleri eklendi.

## [1.4.1] - 2026-12-18

### Eklenenler ve İyileştirmeler
- **Antigravity Desktop v2.42.0 Pano Erişimi Diyalogu ve i18n Kapsamı (`src/patcher.js`, `test/patcher-and-archive.test.js`, `dictionaries/ui-core.json`):**
  - v2.42.0'da `dist/webviewBrowser.js` içine eklenen `Clipboard access` (*Pano erişimi*) yerel diyalogu (`Allow`/`Block` → `İzin Ver`/`Engelle`) yamaya ve birim testlerine eklendi.
  - v2.42.0 yeni gömülü i18n kataloğundan **+179** yeni arayüz metni (`10-digit pairing code`, `Remote Control settings`, `Add custom server`, `Native audio dictation`, `Fork in New Sandbox`, `Browser Use unavailable`, `All plugins updated` vb.) `ui-core.json` içine eklendi (`6.106` kayıt).
- **Yeni Robotik Eklenti Paketi ve CAD Beceri Güncellemeleri (`dictionaries/`):**
  - `plugins.json`: 6 eklenti açıklaması ve 14 önerilen istem eklendi (`+20` kayıt).
  - `skills.json`: `cad` ve yeni robotik eklentilerine ait 43 beceri + 2 kural eklendi (`+51` kayıt).
  - `dictionaries/readmes/`: 5 yeni robotik eklentisi (`human-robot-interaction`, `robotics-overview`, `robotics-planning-and-control`, `robotics-simulation`, `robotics-hardware-design`) için toplam `199` blokluk eksiksiz README çevirisi eklendi.

## [1.4.0] - 2026-12-18

### Eklenenler ve İyileştirmeler
- **Tam v2.41.3 i18n Arayüz Kataloğu Kapsamı (`dictionaries/ui-core.json` +1.752 kayıt):** Antigravity Desktop v2.41.3 gömülü i18n dil kataloğundan çıkarılan Ayarlar (*Settings*), MCP sunucuları, Eklentiler, Beceriler, Eklenti Pazarı, Tema (`/theme`), Bellek, Tarayıcı, Bilgisayar Kullanımı, Yardım, Kenar Çubuğu, Onay Kartları ve bildirim metinleri eklendi (`ui-core.json` toplam 5.926 kayıt).
- **Genişletilmiş Dinamik Çoğul ve Şablon Kuralları (`src/dynamic-rules.js`, `test/dynamic-rules.test.js`):** 32 yeni ICU çoğul ve şablon kuralı eklendi (`# tools disabled/excluded`, `# items selected`, `# hidden hosts`, `(# subagents)`, `# banked resets available`, `No settings match “...”`, `Mute/Unmute mic (...)`, `Choose model for ...`, `Import cookies from Chrome (...)` vb.).
- **Kapsamlı Eklenti README Yardım Çevirileri (`dictionaries/readmes/` +130 kayıt):** `cad.json` (+75), `graphify.json` (+23), `google-cloud-developer.json` (+8), `gemini-api.json` (+8), `robotics.json` (+7), `linear.json` (+4), `data-agent-kit-plugin.json` (+3), `android-cli-plugin.json` (+1) ve `monday.json` (+1) eksiksiz güncellendi.
- **Yeni Beceri, Eklenti Pazarı ve Yerel Türkçe Eklenti Denetimi (`src/audit.js`, `dictionaries/`):**
  - `src/audit.js`: Zaten Türkçe yazılmış yerel eklenti açıklamaları, önerilen istemler ve `README.md` dosyaları (`blender-mcp`, `freecad-mcp`, `shotcut-mcp`) otomatik kapsanan sayılacak biçimde güncellendi.
  - `skills.json`: `reverse-engineer-anything` kullanıcı becerisi eklendi (`401/401` beceri, 0 eksik).
  - `marketplace.json`: Güncellenen `google-cloud-developer` ile 7 yeni eklenti (`algolia-docsearch`, `braintrust`, `designkit`, `gc-ai`, `learnosity-build-aide`, `matrixify`, `tiiny-host`) ve 20 önerilen istem eklendi (`151/151` eklenti, `432/432` istem, 0 eksik).

## [1.3.9] - 2026-12-15

### Eklenenler ve İyileştirmeler
- **Graphify Eklenti Kuralı ve README Kapsamı (`dictionaries/`):**
  - `skills.json`: `graphify/rules/graphify.md` kural açıklaması ve gövde önizlemesi eklendi (`13/13` kural, 0 eksik).
  - `dictionaries/readmes/graphify.json`: `graphify` eklentisinin README başlıkları, açıklamaları ve araç tablosu çevirileri eklendi (`24/24` README, 0 eksik).

## [1.3.8] - 2026-12-15

### Eklenenler ve İyileştirmeler
- **Antigravity Desktop v2.41.1 Doğrulaması, Yerleşik Beceriler ve Eklenti Pazarı Güncellemesi (`dictionaries/`):**
  - `skills.json`: v2.41.1 ile gelen/güncellenen `antigravity-guide`, `document_deliverables` ve `theme` yerleşik becerileri eklendi (`400/400` beceri, 0 eksik).
  - `marketplace.json`: `graphify` eklentisinin Eklenti Pazarı açıklaması ve 3 önerilen istemi eklendi (`144/144` eklenti, `412/412` istem, 0 eksik); `v2.41.1` arşivinde `app.asar` uyumluluğu doğrulandı.

## [1.3.7] - 2026-12-15

### Eklenenler ve İyileştirmeler
- **Antigravity Desktop v2.40.1 ve Yeni Eklenti/Beceri/README Kapsamı (`dictionaries/`):**
  - `skills.json`: `aiven`, `cad`, `gmail` ve `obsidian` eklentilerinin 17 becerisi ile `cad/rules/AGENTS.md` kural önizlemesi eklendi (`398/398` beceri, `12/12` kural, 0 eksik).
  - `marketplace.json`: 7 yeni Eklenti Pazarı eklenti açıklaması (`ai-puffer`, `comethru`, `remote-desktop-commander`, `subframe`, `tolstoy`, `tripo-3d`, `wixel`) ve 21 önerilen istem eklendi (`143/143` eklenti, `409/409` istem, 0 eksik).
  - `readmes/cad.json` ve `readmes/gmail.json`: `cad` ve `gmail` eklenti README çevirileri eklendi (`23/23` README, 0 eksik).

## [1.3.6] - 2026-12-13

### Eklenenler ve İyileştirmeler
- **Antigravity Desktop v2.40.0 Pencere Düğmeleri Uyumluluğu (`src/patcher.js`, `test/patcher-and-archive.test.js`):** v2.40.0'da `dist/loadingOverlay.js` içinden ayrılıp `dist/customWindowControls.js` modülüne taşınan `Minimize`, `Maximize`, `Close` pencere denetimi etiketleri için yama desteği ve birim testi eklendi.
- **Yeni Eklenti Pazarı ve Arayüz Sözlük Güncellemeleri (`dictionaries/`):**
  - `skills.json`: v2.40.0 ile güncellenen yerleşik `automation` beceri açıklaması eklendi (`381/381` beceri, 0 eksik).
  - `marketplace.json`: 6 yeni Eklenti Pazarı eklenti açıklaması (`cad`, `aiven`, `bird`, `firecrawl`, `obsidian`, `solve-eu`) ve 18 önerilen istem eklendi (`135/135` eklenti, `385/385` istem, 0 eksik).
  - `ui-core.json`: Yeni kenar çubuğu özelleştirme, API anahtarı, sesli sohbet geri bildirimi, bilgisayar kullanımı, tarayıcı çerez aktarımı, banka sıfırlamaları (*Banked Resets*) ve model seçimi arayüz metinleri eklendi.

## [1.3.5] - 2026-12-09

### Eklenenler ve İyileştirmeler
- **Antigravity Desktop v2.39.0 Sistem Tepsisi Uyumluluğu (`src/patcher.js`, `test/patcher-and-archive.test.js`, `dictionaries/ui-core.json`):** v2.39.0'da `dist/tray.js` içindeki ajan sayacının `formatRunningAgentsLabel` işlevine taşınmasıyla değişen girinti için eşleştirme girinti bağımsız düzenli ifadeye dönüştürüldü, birim testi eklendi ve `Stop all desktop agents` etiketi eklendi.
- **Yeni Beceri ve Eklenti Pazarı Sözlük Güncellemeleri (`dictionaries/`):**
  - `skills.json`: `inspect-in-devtools` (`chrome-devtools-plugin`) ve güncellenen `gemini-live-api-dev` (`gemini-api`) beceri açıklamaları eklendi (`379/379` beceri, 0 eksik).
  - `marketplace.json`: 12 yeni Eklenti Pazarı eklenti açıklaması (`boardwise`, `cortex-appsec`, `directcase-legal-search`, `expo`, `ideals`, `mumo`, `res-ipsa`, `sinch`, `smarter-drafter`, `syntheia`, `vasara`, `whenever`) ve 33 önerilen istem eklendi (`129/129` eklenti, `367/367` istem, 0 eksik).

## [1.3.4] - 2026-12-06

### Eklenenler ve İyileştirmeler
- **Çift Yönlü Menü Önek Eşleştirici (`src/runtime-translator.js`):** `@rules` menüsünün YAML `description` yerine Markdown dosya gövdesini (`# Başlık ...`) göstermesi nedeniyle `lookupPrefixTranslation` fonksiyonuna menü bağlamında (`[data-testid="menu-option-description"]`, `[data-mention-menu]`, `[role="listbox"]`) 40+ karakterlik anahtar önekiyle uzun gövde eşleştirme (`normText.startsWith(key)`) desteği eklendi; menü dışındaki uzun metinler korundu.
- **10 Eklenti Kuralının Markdown Gövde Önizlemeleri (`dictionaries/skills.json`):** `cloudflare/workers.md`, `firebase/remote-env-auth.md`, `flutter/flutter-hot-reload.md`, `google-cloud-developer/google-cloud-discovery.md`, `google-cloud-developer/remote-env-auth.md`, `google-home-developer/AGENTS.md`, `robotics/mujoco_asset_standards.md`, `robotics/mujoco_studio_workflow.md`, `robotics/physical_robot_safety.md` ve `structural-biology/AGENTS.md` kural gövde başlangıçları eklendi.
- **Gövde Önizlemeli Kural Denetimi (`src/audit.js`):** Frontmatter'sız `AGENTS.md` kuralları dâhil tüm `rules/*.md` dosyalarının gövde önizlemeleri de `audit` kapsamına alındı (`11/11` eklenti kuralı, eksik: `0`).

## [1.3.3] - 2026-12-06

### Eklenenler ve İyileştirmeler
- **`@rules` Menüsü Eklenti Kural Açıklamaları (`dictionaries/skills.json`, `dictionaries/ui-core.json`):** `@` ile bağlanılan kurallar menüsündeki 8 eklenti kuralı (`cloudflare/workers.md`, `firebase/remote-env-auth.md`, `flutter/flutter-hot-reload.md`, `google-cloud-developer/google-cloud-discovery.md`, `google-cloud-developer/remote-env-auth.md`, `robotics/mujoco_asset_standards.md`, `robotics/mujoco_studio_workflow.md`, `robotics/physical_robot_safety.md`) ile kural menüsü/tetikleyici etiketleri (`Always On`, `Model Decision`, `Model decision`, `No rules found`, `Global rule`, `Workspace rule`, `Plugin rule`, `Project rule`, `MCP Resources`, `Science Visualization Priority Rules`) Türkçeleştirildi.
- **Kural Denetim Kapsamı (`src/audit.js`, `bin/antigravity-tr-pack.js`):** Kurulu eklentilerdeki `rules/*.md` açıklamaları otomatik denetim (`audit`) kapsamına alındı (zaten Türkçe yazılmış kural açıklamaları otomatik olarak kapsanan sayılır).

## [1.3.2] - 2026-12-04

### Eklenenler ve İyileştirmeler
- **Antigravity Desktop v2.38.0 Uyumluluğu (`src/patcher.js`, `test/patcher-and-archive.test.js`):** v2.38.0'da `dist/menu.js` içine eklenen `configureEditMenu` işlevinin Türkçeleştirilmiş `Düzenle` menüsünü de tanıması için koruma eklendi; arşiv testleri sabit `2.37.0` yerine sürüm bağımsız doğrulamaya geçirildi ve `configureEditMenu` birim testi eklendi.
- **Yeni Eklenti, Beceri ve Eklenti Pazarı Sözlük Güncellemeleri (`dictionaries/`):**
  - `plugins.json`: `netlify` eklenti açıklaması eklendi (`37/37` eklenti, 0 eksik).
  - `marketplace.json`: `LegalQuants` ve `PolicyMate` eklenti açıklamaları ile önerilen 6 istem eklendi (`118/118` eklenti, `337/337` istem, 0 eksik).
  - `skills.json`: `clickup`, `cloudflare`, `data-agent-kit-plugin` ve `netlify` becerileri eklendi (`378/378` beceri, 0 eksik).
  - `ui-core.json`: v2.38.0 Bilgisayar Kullanımı (*Computer Use*) sistem tepsisi ve yerleşik tarayıcı çerez/Chrome aktarım metinleri eklendi (`+11` kayıt).

## [1.3.1] - 2026-12-02

### Eklenenler ve İyileştirmeler
- **Yerel MCP İstem Açıklamaları ve `/teamwork` Canlı Açıklaması:** Canlı eksik toplayıcıyla yakalanan AutoCAD, QGIS, Power BI, Notion ve Microsoft Access MCP sunucularına ait 18 istem açıklaması ile `/teamwork` komutunun canlı arayüz açıklaması `ui-core.json` ve `src/audit.js` kapsamına eklendi.
- **Sesli Sohbet ve Dinamik Durum Kuralları (`src/dynamic-rules.js`):** `Writing <dosya>`, `Still thinking, N seconds`, `Started voice chat · HH:MM`, `Stopped voice chat · <süre>` ve `Uploaded Media (...)` dinamik kuralları ile sesli sohbet / ajan durum etiketleri (`Permissions cannot be changed while the agent is running`, `Connecting…`, `Listening. Ask anything.`, `In progress`, `Not started`, `Writing`) eklendi.

## [1.3.0] - 2026-12-02

### Eklenenler ve İyileştirmeler
- **Slash (`/`) Menüsü Vurgulama ve Hover Kartı Düzeltmesi (`src/runtime-translator.js`):** Kullanıcı `/` yazıp filtreleme yaptığında `fuzzy-match-highlight` alt `<span>` öğelerine bölünen menü açıklamalarını (`[data-testid="menu-option-description"]`) birleştirerek çeviren `translateMenuDescription` eklendi; açılır hover kartları (`[data-mention-menu]` -> `[data-testid="hover-card-description"]`) koruma istisnasına alındı.
- **Canlı Eksik Toplayıcı (`dev-collector`) Odak/Döngü Senkronizasyonu:** Toplayıcı sonradan açıldığında yalnızca açılışta değil, `window.focus` ve 4 saniyelik arka plan eşitlemesinde de mevcut DOM'u tarayarak eksik metinleri yakalayacak biçimde güncellendi (`jsdom` uyumlu `.unref()` ve `unload` temizliği ile).
- **Yerleşik `/` Komutları ve 12 Eklenti Ajanı (`src/audit.js`, `bin/antigravity-tr-pack.js`, `dictionaries/`):** `/goal`, `/plan`, `/browser`, `/schedule`, `/swarm`, `/btw`, 5 deneysel/orkestrasyon komutu ve `plugins/*/agents/*.md` altındaki 12 eklenti ajanı sözlüklere ve `audit` kapsamına eklendi.
- **Genişletilmiş v2.37.0 Arayüz ve Eklenti Pazarı Sözlükleri:** Canlı arayüz paketinden doğrulanan Eklenti Pazarı/Detay, MCP sunucu/kimlik doğrulama, akış/onay kartları, yan sorular (`/btw`), ayarlar, yerleşik tarayıcı/çerezler ve ortam/sır arayüz metinleri (`skills.json` +12, `marketplace.json` +40, `ui-core.json` +501) eklendi.

## [1.2.0] - 2026-12-02

### Eklenenler ve İyileştirmeler
- **Slash (`/`) Menüsü ve Önek Eşleştirme:** `runtime-translator.js` içinde açılır menüler (`[role="listbox"]`, `[role="menu"]`, `[role="option"]`) için korumalı alan istisnası, Markdown sadeleştirme indeksi ve `...`/`…` ile kesilmiş veya ilk cümlesi gösterilen beceri/komut açıklamaları için 24 karakterlik önek eşleştiricisi eklendi.
- **Yerleşik Slash Komutları ve Kategori Etiketleri:** `/grill-me`, `/compact`, `/learn`, `/boost`, `/teamwork`, `/schedule`, `/goal`, `Swarm` ve Eklenti Pazarı kategori rozetleri (`Legal`, `Security`, `Observability`, `Databases` vb.) `ui-core.json` içine eklendi.
- **Tam Eklenti Pazarı Kapsamı (116/116 Eklenti + 331/331 İstem):** Resmî ve partner kataloglarındaki (`marketplace.json`) eksik 8 eklenti açıklaması ve **Harvey** dâhil 229 önerilen istem `marketplace.json` içine eklendi.
- **Harvey ve Swarm README Çevirileri:** `dictionaries/readmes/harvey.json` ve `dictionaries/readmes/swarm.json` eklendi.
- **Geliştirilmiş Denetim (`audit`):** Eklenti Pazarı katalog kapsamasını denetleyen `collectMarketplaceEntries` eklendi ve `parseSkillFrontmatter` çok satırlı tırnak soyma düzeltildi.

## [1.1.0] - 2026-12-02

### Eklenenler (Aşama 2)
- **21 Eklenti README Çevirisi:** Kurulu 21 eklentinin `README.md` panelleri için `dictionaries/readmes/<eklenti>.json` dosyaları eklendi (`modern-web-guidance-plugin` içindeki 277'lik teknik Web API listesi ve kod blokları özgün hâliyle korunarak).
- **Satır İçi Öğe Korumalı README Çevirisi:** `runtime-translator.js` içine `[[0]]`, `[[1]]` yer tutucularıyla `<a>`, `<code>`, `<strong>` öğelerinin bağlantı hedeflerini ve kodlarını koruyarak paragrafları Türkçe cümle dizilimine oturtan `translateReadmeElement` motoru eklendi.
- **Birleşik README Fallback & Odak Senkronizasyonu:** Başlıksız (`<h1>` olmayan) README panelleri için birleşik arama ve pencere odağında `collector-state` yenilemesi eklendi.
- **GitHub Hazırlığı:** `MIT LICENSE` ve `CHANGELOG.md` eklendi; testlerdeki kişisel yol ve ad referansları temizlendi.

## [1.0.0] - 2026-12-02

### Eklenenler (Aşama 1)
- **Sürüm Bağımsız Electron Yama Motoru (`src/patcher.js`, `src/archive.js`):** Antigravity Desktop (`v2.37.0+`) için yapısal imza doğrulamalı, `vm.Script` sözdizimi denetimli, eski yamaları temizce devralabilen ve SHA-256 bütünlüğüyle geri alınabilen motor.
- **Tam Arayüz, Eklenti, Beceri ve Pazar Sözlükleri (`dictionaries/`):**
  - `ui-core.json` (3.486 kayıt)
  - `plugins.json` (33/33 eklenti + 93/93 önerilen istem)
  - `skills.json` (eklenti, yerleşik ve kullanıcı becerilerinin tamamı)
  - `marketplace.json` (83 Eklenti Pazarı raf, kategori ve kart açıklaması)
- **Geliştirici Modu Eksik Toplayıcı (`dev-collector`):** Sohbet ve kod alanları dışında kalan çevrilmemiş arayüz metinlerini toplayan isteğe bağlı IPC mekanizması.
- **Otomasyon ve Komut Satırı (`bin/antigravity-tr-pack.js`, `scripts/install.ps1`):** Kalıcı `%LOCALAPPDATA%\antigravity-tr-pack` kurulumu, zamanlanmış görev ve güvenli güncelleme köprüsü.
