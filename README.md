# Antigravity Desktop Türkçe Dil Paketi (`antigravity-tr-pack`)

**Google Antigravity Desktop (`v2.37.0` ve sonrası)** için Windows üzerinde geliştirilmiş bağımsız, modüler ve sürüm bağımsız Türkçe arayüz dil paketi.

Bu proje Google'ın resmî ürünü değildir. Yerel kurulumdaki Electron uygulama arşivini (`app.asar`) bütünlük doğrulamasıyla yamalar; diskteki özgün eklenti ve beceri dosyalarına (`SKILL.md`, `plugin.json`) kesinlikle dokunmaz ve sohbet mesajları ile kod bloklarını korur.

## Özellikler

- **Tam Desktop Arayüzü:** Ana menüler, sağ tık bağlam menüleri, ayarlar ekranları, diyaloglar, bildirimler ve dinamik durum/kota metinleri.
- **Eklentiler ve Önerilen İstemler:** Kurulu tüm eklenti açıklamaları ve önerilen istemler (*Suggested Prompts*).
- **Eklenti ve Yerleşik Beceriler:** Eklenti becerileri, yerleşik (*built-in*) beceriler ve kullanıcı becerilerinin tüm `SKILL.md` açıklamaları.
- **Eklenti Pazarı (*Agent Marketplace*):** Raf başlıkları, kategoriler ve öne çıkan eklenti kartı açıklamaları.
- **Çoklu Eklenti README Desteği:** Eklenti ayrıntı panelindeki `Readme` sekmesi için eklenti bazlı ve ortak sözlük desteği.
- **Sürüm Bağımsız Güvenli Yamalama:** Sabit sürüm listesi yerine yapısal imza doğrulaması ve her değişen dosya için `vm.Script` sözdizimi denetimi.
- **Geliştirici Modu Eksik Toplayıcı (`dev-collector`):** İsteğe bağlı açıldığında sohbet ve kod alanları dışında ekranda görülen çevrilmemiş metinleri günlüğe kaydeder.
- **Güvenli Yedekleme ve Geri Alma:** Her yama öncesi temiz yedeği `%USERPROFILE%\.ag-tr-bak` altında saklar ve SHA-256 doğrulamasıyla geri yükler.

## Gereksinimler

- Windows üzerinde kurulu **Google Antigravity Desktop** (`%LOCALAPPDATA%\Programs\antigravity`)
- **Node.js 22.12** veya üzeri (`npm` ile)

## Kurulum

1. Bağımlılıkları yükleyin:
   ```powershell
   npm install --ignore-scripts
   ```
2. Önce değişiklik yapmadan deneme doğrulaması (*dry-run*) çalıştırabilirsiniz:
   ```powershell
   node bin/antigravity-tr-pack.js install --dry-run
   ```
3. Antigravity Desktop'ı kapatıp kalıcı kurulum ve yamalamayı uygulayın:
   ```powershell
   ./scripts/install.ps1 -RegisterAutomation -UpdateSafeUpdateSkill
   ```
   *(Çalışan Antigravity Desktop pencerelerini otomatik kapatmak için `-AutoClose` ekleyebilirsiniz.)*

## Kullanım Komutları

- **Durum kontrolü:**
  ```powershell
  node bin/antigravity-tr-pack.js status
  ```
- **Eklenti ve beceri çeviri kapsama denetimi:**
  ```powershell
  node bin/antigravity-tr-pack.js audit
  ```
- **Sözlük doğrulama ve otomatik testler:**
  ```powershell
  npm run validate-dicts
  npm test
  ```
- **Geliştirici modu canlı eksik metin toplayıcı:**
  ```powershell
  node bin/antigravity-tr-pack.js dev-collector on
  node bin/antigravity-tr-pack.js dev-collector export --out missing.json
  node bin/antigravity-tr-pack.js dev-collector off
  ```
- **Özgün sürüme geri alma:**
  ```powershell
  ./scripts/restore.ps1
  ```

## Klasör Yapısı

```text
├── bin/
│   └── antigravity-tr-pack.js     # Komut satırı arayüzü
├── src/
│   ├── archive.js                 # app.asar okuma, yedekleme ve bütünlük doğrulama
│   ├── audit.js                   # Eklenti, beceri, istem ve README tarayıcısı
│   ├── automation.js              # Kalıcı kurulum (%LOCALAPPDATA%\antigravity-tr-pack) ve görev yönetimi
│   ├── dev-collector.js           # Geliştirici modu canlı eksik metin toplayıcısı
│   ├── dictionary-loader.js       # Modüler sözlük yükleyici ve doğrulayıcı
│   ├── dynamic-rules.js           # Dinamik süre, sayaç, kota ve durum kuralları
│   ├── patcher.js                 # Sürüm bağımsız Electron yama motoru
│   ├── paths.js                   # Standart Windows yol çözümleyicisi
│   └── runtime-translator.js      # Sohbet/kod korumalı canlı DOM çevirmeni
├── dictionaries/
│   ├── ui-core.json               # Çekirdek arayüz, menüler, ayarlar ve v2.37.0 etiketleri
│   ├── marketplace.json           # Eklenti Pazarı rafları, kategorileri ve kartları
│   ├── plugins.json               # Eklenti açıklamaları ve önerilen istemler
│   ├── skills.json                # Eklenti, yerleşik ve kullanıcı beceri açıklamaları
│   └── readmes/                   # Eklenti README ortak ve 21 eklentiye özel sözlükleri
├── scripts/                       # PowerShell kurulum/geri alma ve doğrulama betikleri
└── test/                          # Otomatik birim, DOM, arşiv ve otomasyon testleri
```

## Terminoloji İlkesi

Bu paket **dengeli teknik Türkçe** yaklaşımını izler:
- Türkçeleştirilen genel kavramlar: `Plugin → Eklenti`, `Skill → Beceri`, `Agent → Ajan`, `Workspace → Çalışma Alanı`, `Workflow → İş Akışı`, `Prompt → İstem`, `Swarm → Sürü`.
- Korunan ifadeler: Marka ve ürün adları, `MCP`, `API`, `CLI`, `SQL`, `Git`, `OAuth`, `Token`, dosya adları (`SKILL.md`, `plugin.json`), eğik çizgi komutları (`/grill-me`) ve kod blokları.

## Yol Haritası

- **Aşama 1 (Tamamlandı):** Çekirdek motor, v2.37.0 arayüzü, tüm eklenti açıklamaları, önerilen istemler, tüm beceriler, Eklenti Pazarı ve canlı eksik toplayıcı.
- **Aşama 2 (Tamamlandı):** Kurulu 21 eklentinin `README.md` panelleri için `dictionaries/readmes/*.json` çeviri dosyaları, satır içi öğe korumalı README motoru ve GitHub depo hazırlığı.
