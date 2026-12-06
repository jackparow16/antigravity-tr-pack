# Değişiklik Günlüğü (*Changelog*)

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
