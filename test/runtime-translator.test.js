/**
 * jsdom üzerinde canlı DOM çevirmeni, koruma alanları, çoklu README ve geliştirici toplayıcı testleri.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { JSDOM } = require('jsdom');
const { loadDictionaries } = require('../src/dictionary-loader');
const { buildPreloadTranslatorScript } = require('../src/runtime-translator');

async function mountDom(html, { readmeDictionaries, collectorEnabledDefault = false, ipcMock = null } = {}) {
  const loaded = loadDictionaries();
  const scriptSource = buildPreloadTranslatorScript({
    dictionary: loaded.merged,
    readmeDictionaries: readmeDictionaries || {
      common: loaded.readmeDictionaries.common,
      byPlugin: {
        firebase: { 'Connect your Firebase project in seconds.': 'Firebase projenizi saniyeler içinde bağlayın.' },
        notion: { 'Sync Notion databases seamlessly.': 'Notion veritabanlarını sorunsuz eşitleyin.' }
      }
    },
    collectorEnabledDefault
  });

  const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'https://antigravity.local/' });
  if (ipcMock) {
    dom.window.electron_1 = { ipcRenderer: ipcMock };
  }
  const vmContext = dom.getInternalVMContext();
  if (ipcMock) {
    vmContext.electron_1 = { ipcRenderer: ipcMock };
  }
  vm.runInContext(scriptSource, vmContext);

  if (dom.window.document.readyState === 'loading') {
    await new Promise(resolve => {
      dom.window.document.addEventListener('DOMContentLoaded', resolve, { once: true });
    });
  }
  await new Promise(r => setTimeout(r, 10));
  return dom;
}

test('Arayüz, Eklenti Pazarı, beceri açıklamaları ve öznitelikler çevrilmelidir', async () => {
  const dom = await mountDom(`<!DOCTYPE html><html><body>
    <button title="Settings" aria-label="Settings">Settings</button>
    <input placeholder="Search plugins..." />
    <div data-testid="customizations-marketplace">
      <h2>Science</h2>
      <p>Search, read, draft, and send emails in Gmail.</p>
      <p>ONLY for the native-swarm worker whose brief says it is the narrator.
      It watches the board and keeps the facts behind the user's Overview (view.json) current.
      Coordinators and other workers: do not load this.</p>
    </div>
    <span>16 skills</span>
  </body></html>`);

  const doc = dom.window.document;
  const btn = doc.querySelector('button');
  assert.equal(btn.textContent, 'Ayarlar');
  assert.equal(btn.title, 'Ayarlar');
  assert.equal(btn.getAttribute('aria-label'), 'Ayarlar');
  assert.equal(doc.querySelector('input').placeholder, 'Eklenti ara...');
  assert.equal(doc.querySelector('h2').textContent, 'Bilim');
  assert.ok(doc.body.textContent.includes("Gmail'de e-posta arayın"));
  assert.ok(doc.body.textContent.includes('anlatıcı (narrator)'));
  assert.equal(doc.querySelector('span').textContent, '16 beceri');
  dom.window.close();
});

test('Çoklu eklenti README panelleri satır içi bağlantıları ve kodu koruyarak çevrilmelidir', async () => {
  const loaded = loadDictionaries();
  const dom = await mountDom(`<!DOCTYPE html><html><body>
    <div id="plugin-detail-tabpanel">
      <section aria-label="Readme">
        <div data-markdown-root="true">
          <h1>Notion plugin for Antigravity</h1>
          <p>Connects <a href="https://antigravity.google/docs/plugins">Google Antigravity</a> to the <a href="https://developers.notion.com/docs/notion-mcp">Notion MCP server</a> and adds the <a href="../../skills/mcp-clients/">MCP client skills</a>.</p>
          <p>Notion MCP server at <code>https://mcp.notion.com/mcp</code> (OAuth)</p>
        </div>
      </section>
    </div>
    <div id="plugin-detail-tabpanel-2">
      <section aria-label="Readme">
        <div data-markdown-root="true">
          <p>Find and organize your Google Drive. Search across your files, tidy up folders,
          share them with the right people, and download or export them as PDF, CSV, or
          Markdown.</p>
        </div>
      </section>
    </div>
  </body></html>`, { readmeDictionaries: loaded.readmeDictionaries });

  const doc = dom.window.document;
  assert.ok(doc.body.textContent.includes('Antigravity için Notion Eklentisi'));
  assert.ok(doc.body.textContent.includes('bağlantısını kurar ve'));
  assert.ok(doc.body.textContent.includes('Notion MCP sunucusu'));
  const links = doc.querySelectorAll('#plugin-detail-tabpanel a');
  assert.equal(links.length, 3);
  assert.equal(links[0].getAttribute('href'), 'https://antigravity.google/docs/plugins');
  assert.equal(doc.querySelector('#plugin-detail-tabpanel code').textContent, 'https://mcp.notion.com/mcp');
  assert.ok(doc.querySelector('#plugin-detail-tabpanel-2').textContent.includes("Google Drive'ınızı bulun ve düzenleyin."));
  dom.window.close();
});

test('Sohbet mesajları, kod blokları, editör ve yoksayılan alanlara kesinlikle dokunulmamalıdır', async () => {
  const dom = await mountDom(`<!DOCTYPE html><html><body>
    <div data-message-author-role="assistant">
      <div class="markdown"><p>Settings</p><pre><code>Cancel</code></pre></div>
    </div>
    <div class="monaco-editor"><span>Settings</span></div>
    <textarea>Settings</textarea>
    <div data-antigravity-tr-ignore="true"><span>Settings</span></div>
    <div contenteditable="true">Settings</div>
    <button id="real-ui">Settings</button>
  </body></html>`);

  const doc = dom.window.document;
  assert.equal(doc.querySelector('[data-message-author-role="assistant"] p').textContent, 'Settings');
  assert.equal(doc.querySelector('pre code').textContent, 'Cancel');
  assert.equal(doc.querySelector('.monaco-editor span').textContent, 'Settings');
  assert.equal(doc.querySelector('textarea').value, 'Settings');
  assert.equal(doc.querySelector('[data-antigravity-tr-ignore] span').textContent, 'Settings');
  assert.equal(doc.querySelector('[contenteditable]').textContent, 'Settings');
  assert.equal(doc.querySelector('#real-ui').textContent, 'Ayarlar');
  dom.window.close();
});

test('MutationObserver ile sonradan eklenen düğümler sonsuz döngüye girmeden çevrilmelidir', async () => {
  const dom = await mountDom(`<!DOCTYPE html><html><body><div id="root"></div></body></html>`);
  const doc = dom.window.document;
  const el = doc.createElement('button');
  el.textContent = 'Check for Updates';
  doc.getElementById('root').appendChild(el);
  await new Promise(r => setTimeout(r, 30));
  assert.equal(el.textContent, 'Güncellemeleri Denetle');
  dom.window.close();
});

test('Geliştirici modu eksik toplayıcı yalnızca aktifken sohbet dışı eksik metinleri kuyruklamalıdır', async () => {
  const sentBatches = [];
  const ipcMock = {
    invoke: async () => true,
    send: (channel, items) => {
      if (channel === 'antigravity-tr-pack:missing') sentBatches.push(...items.map(i => JSON.parse(i)));
    }
  };
  const dom = await mountDom(`<!DOCTYPE html><html><body>
    <button id="untranslated">Brand New Experimental Panel</button>
    <div data-message-author-role="user"><p>User English Message Should Not Be Collected</p></div>
    <div class="url">https://example.com/path</div>
  </body></html>`, { collectorEnabledDefault: true, ipcMock });

  dom.window.dispatchEvent(new dom.window.Event('pagehide'));
  assert.ok(sentBatches.some(x => x.text === 'Brand New Experimental Panel'));
  assert.equal(sentBatches.some(x => x.text.includes('User English Message')), false);
  assert.equal(sentBatches.some(x => x.text.includes('https://example.com')), false);
  dom.window.close();
});

test('Slash menüsü açıklamaları, kısaltılmış beceri metinleri ve Harvey pazarı/README çevrilmelidir', async () => {
  const loaded = loadDictionaries();
  const dom = await mountDom(`<!DOCTYPE html><html><body>
    <div contenteditable="true" id="chat-box">
      <span>Settings</span>
      <div role="listbox">
        <div role="option">
          <span class="cmd-name">/grill-me</span>
          <span class="cmd-desc">Interview me to align on a plan.</span>
        </div>
        <div role="option">
          <span class="cmd-name">/dart-add-unit-test</span>
          <span class="cmd-desc">Write and organize unit tests for functions, methods, and classes...</span>
        </div>
      </div>
    </div>
    <div data-testid="customizations-marketplace">
      <p>Connect Harvey's legal AI to Antigravity for general legal Q&amp;A, Vault project document analysis, and specialized knowledge source research.</p>
      <p>What Vault projects do I have access to in Harvey, and what documents are in them?</p>
    </div>
    <div id="plugin-detail-tabpanel" data-plugin-slug="harvey">
      <section aria-label="Readme">
        <div data-markdown-root="true">
          <h1>Harvey</h1>
          <h2>What you can do</h2>
          <p>The Harvey MCP server connects your agent to Harvey (<code>https://api.harvey.ai/hosted_mcp/mcp</code>) so you can ask general legal questions.</p>
          <p>Each answer includes a "Continue in Harvey" link that opens the full thread in Harvey.</p>
        </div>
      </section>
    </div>
  </body></html>`, { readmeDictionaries: loaded.readmeDictionaries });

  const doc = dom.window.document;
  assert.equal(doc.querySelector('#chat-box > span').textContent, 'Settings');
  assert.equal(doc.querySelector('.cmd-name').textContent, '/grill-me');
  assert.equal(doc.querySelector('.cmd-desc').textContent, 'Bir plan üzerinde uzlaşmak için benimle etkileşimli soru-cevap yap.');
  const truncatedDesc = doc.querySelectorAll('.cmd-desc')[1].textContent;
  assert.ok(truncatedDesc.includes('birim testleri'), `Kısaltılmış beceri çevrilmeli, gelen: ${truncatedDesc}`);
  assert.ok(doc.body.textContent.includes('Harvey hukuk yapay zekâsını Antigravity'));
  assert.ok(doc.body.textContent.includes("Harvey'de hangi Vault projelerine erişimim var"));
  assert.ok(doc.body.textContent.includes('Neler yapabilirsiniz'));
  assert.ok(doc.body.textContent.includes('"Harvey\'de Devam Et" bağlantısı içerir.'));
  dom.window.close();
});

test('Arama vurgusuyla bölünmüş slash menüsü açıklamaları ve [data-mention-menu] hover kartı çevrilmelidir', async () => {
  const dom = await mountDom(`<!DOCTYPE html><html><body>
    <div contenteditable="true" id="editor">
      <div role="listbox" data-mention-menu="">
        <div role="option">
          <span data-testid="menu-option-label">goal</span>
          <span data-testid="menu-option-description"><span>Run until the specified <span data-testid="fuzzy-match-highlight">goal</span> is completely finished.</span></span>
        </div>
        <div role="option">
          <span data-testid="menu-option-label">btw</span>
          <span data-testid="menu-option-description"><span>Ask a quick question without interrupting the main conversation.</span></span>
        </div>
        <div role="option">
          <span data-testid="menu-option-label">teamwork</span>
          <span data-testid="menu-option-description"><span>Invoke a team of agents to autonomously tackle large projects.</span></span>
        </div>
        <div role="option">
          <span data-testid="menu-option-label">mcp:autocad:electrical</span>
          <span data-testid="menu-option-description"><span>Generate a prompt for creating an electrical schematic diagram.</span></span>
        </div>
      </div>
    </div>
    <div data-mention-menu="">
      <div data-testid="hover-card-description">Audits Flutter code for accessibility (a11y). Invoke this agent when you need to review an application, pull request, or specific widget for accessibility issues and WCAG compliance.</div>
    </div>
  </body></html>`);

  const doc = dom.window.document;
  const descs = doc.querySelectorAll('[data-testid="menu-option-description"]');
  assert.equal(descs[0].textContent, 'Belirtilen hedef tamamen tamamlanana kadar durmadan çalış.');
  assert.equal(descs[1].textContent, 'Ana konuşmayı bölmeden hızlı bir yan soru sor.');
  assert.equal(descs[2].textContent, 'Büyük projeleri otonom biçimde yürütmek için bir ajan ekibini çağır.');
  assert.equal(descs[3].textContent, 'Elektrik şeması diyagramı oluşturmak için istem üret.');
  const hoverDesc = doc.querySelector('[data-testid="hover-card-description"]').textContent;
  assert.ok(hoverDesc.includes('Flutter kodunu erişilebilirlik'), `Hover kartı çevrilmeli, gelen: ${hoverDesc}`);
  dom.window.close();
});

test('Geliştirici modu toplayıcı sonradan açıldığında odak yenilemesinde mevcut DOM eksik metinlerini yakalamalıdır', async () => {
  let enabledFlag = false;
  const sentBatches = [];
  const ipcMock = {
    invoke: async () => enabledFlag,
    send: (channel, items) => {
      if (channel === 'antigravity-tr-pack:missing') sentBatches.push(...items.map(i => JSON.parse(i)));
    }
  };
  const dom = await mountDom(`<!DOCTYPE html><html><body>
    <button id="late-untranslated">Unseen Late Marketplace Feature</button>
  </body></html>`, { collectorEnabledDefault: false, ipcMock });

  enabledFlag = true;
  dom.window.dispatchEvent(new dom.window.Event('focus'));
  await new Promise(r => setTimeout(r, 30));
  dom.window.dispatchEvent(new dom.window.Event('pagehide'));

  assert.ok(
    sentBatches.some(x => x.text === 'Unseen Late Marketplace Feature'),
    `Sonradan açılan toplayıcı mevcut DOM metnini yakalamalıydı, gelen: ${JSON.stringify(sentBatches)}`
  );
  dom.window.close();
});

test('@rules menüsündeki eklenti kural açıklamaları ve etiketleri çevrilmelidir', async () => {
  const dom = await mountDom(`<!DOCTYPE html><html><body>
    <div contenteditable="true" id="editor">
      <div role="listbox" aria-label="Mentions" data-mention-menu="">
        <div role="option">
          <span data-testid="menu-option-label">workers.md</span>
          <span data-testid="menu-option-description"><span>Guidance for writing, reviewing, or configuring Cloudflare Workers and applications deployed to Workers.</span></span>
          <span data-testid="menu-option-trailing-label">Model Decision</span>
        </div>
        <div role="option">
          <span data-testid="menu-option-label">mujoco_asset_standards.md</span>
          <span data-testid="menu-option-description"><span>Authoritative standards and best practices for constructing, <span data-testid="fuzzy-match-highlight">normalizing</span>, and validating MuJoCo 3D assets (MJCF XML and MjSpec). Use only when the user explicitly names MuJoCo, MJCF, .mjz, or MjSpec/mjSpec while building, importing, editing, or reviewing rigid and articulated objects, containers, tools, furniture, mechanisms, collision geometry, materials, affordance sites, or physical parameters in MuJoCo. Don't use for non-MuJoCo 3D assets or STEP/SDF/URDF/OpenUSD/USDZ/GLB/CAD-to-XML converters, furniture/ergonomics linters, or generic Blender scripts where MuJoCo is not explicitly named.</span></span>
        </div>
        <div role="option">
          <span data-testid="menu-option-label">flutter-hot-reload.md</span>
          <span data-testid="menu-option-description"><span>Proactively connect to running Dart/Flutter apps and trigger hot reload or hot restart upon editing .dart files under lib/.</span></span>
        </div>
      </div>
    </div>
  </body></html>`);

  const doc = dom.window.document;
  const descs = doc.querySelectorAll('[data-testid="menu-option-description"]');
  assert.ok(descs[0].textContent.includes('Cloudflare Workers'), `workers.md açıklaması çevrilmeli: ${descs[0].textContent}`);
  assert.ok(descs[0].textContent.includes('rehberi'), `workers.md Türkçe olmalı: ${descs[0].textContent}`);
  assert.ok(descs[1].textContent.includes('MuJoCo 3B varlıklarını'), `Vurgulu uzun kural açıklaması çevrilmeli: ${descs[1].textContent}`);
  assert.ok(descs[2].textContent.includes('proaktif olarak bağlanır'), `flutter-hot-reload.md açıklaması çevrilmeli: ${descs[2].textContent}`);
  assert.equal(doc.querySelector('[data-testid="menu-option-trailing-label"]').textContent, 'Model Kararı');
  dom.window.close();
});

test('@rules menüsündeki ham Markdown kural gövde önizlemeleri (tam metin ve kesilmiş) çevrilmelidir', async () => {
  const dom = await mountDom(`<!DOCTYPE html><html><body>
    <div contenteditable="true" id="editor">
      <div role="listbox" aria-label="Mentions" data-mention-menu="">
        <div role="option">
          <span data-testid="menu-option-label">remote-env-auth.md</span>
          <span data-testid="menu-option-description"><span># Remote Guidance for Firebase Environment Auth On headless remote sessions (Linux containers with no local browser for OAuth callbacks and no separate interactive user terminal), prefer environment-variable authentication.</span></span>
        </div>
        <div role="option">
          <span data-testid="menu-option-label">mujoco_asset_standards.md</span>
          <span data-testid="menu-option-description"><span>&lt;!-- disableFinding(LINK_RELATIVE_G3DOC) --&gt; # MuJoCo Asset Construction &amp; Best Practices &gt; [!IMPORTANT] &gt; &gt; **Context-Window Router**</span></span>
        </div>
        <div role="option">
          <span data-testid="menu-option-label">workers.md</span>
          <span data-testid="menu-option-description"><span># Cloudflare Workers Your knowledge of Cloudflare Workers APIs, types, and configuration may...</span></span>
        </div>
        <div role="option">
          <span data-testid="menu-option-label">AGENTS.md</span>
          <span data-testid="menu-option-description"><span># Science Visualization Priority Rules For any science visualization task, **prefer the interactive s...</span></span>
        </div>
        <div role="option">
          <span data-testid="menu-option-label">flutter-hot-reload.md</span>
          <span data-testid="menu-option-description"><span># Proactive Flutter Hot Reload Rule Whenever you edit or modify any \`.dart\` file under \`lib/\` in this project: 1. **When to Skip**</span></span>
        </div>
      </div>
    </div>
    <p id="outside-p"># Cloudflare Workers Your knowledge of Cloudflare Workers APIs, types, and configuration may be outdated. Extra custom paragraph outside menu.</p>
  </body></html>`);

  const doc = dom.window.document;
  const descs = doc.querySelectorAll('[data-testid="menu-option-description"]');
  assert.ok(descs[0].textContent.includes('Firebase Uzak Ortam Kimlik Doğrulama Rehberi'), `Firebase gövde önizlemesi çevrilmeli: ${descs[0].textContent}`);
  assert.ok(descs[1].textContent.includes('MuJoCo 3B Varlık Oluşturma'), `MuJoCo gövde önizlemesi çevrilmeli: ${descs[1].textContent}`);
  assert.ok(descs[2].textContent.includes('Cloudflare Workers:'), `Kesilmiş Workers gövdesi çevrilmeli: ${descs[2].textContent}`);
  assert.ok(descs[3].textContent.includes('Bilimsel Görselleştirme Öncelik Kuralları:'), `Kesilmiş AGENTS.md gövdesi çevrilmeli: ${descs[3].textContent}`);
  assert.ok(descs[4].textContent.includes('Proaktif Flutter Hot Reload Kuralı:'), `Flutter gövdesi çevrilmeli: ${descs[4].textContent}`);
  assert.ok(doc.getElementById('outside-p').textContent.includes('Extra custom paragraph outside menu.'), 'Menü dışındaki uzun paragraflar kural önekiyle ezilmemelidir');
  dom.window.close();
});

test('Slash menüsündeki Graphify, KiCad, REA ve Flutter MCP istem açıklamaları çevrilmelidir', async () => {
  const dom = await mountDom(`<!DOCTYPE html><html><body>
    <div contenteditable="true" id="editor">
      <div role="listbox" data-mention-menu="">
        <div role="option">
          <span data-testid="menu-option-label">mcp:freecad-mcp_freecad-live:asset_creation_strategy</span>
          <span data-testid="menu-option-description"><span></span></span>
        </div>
        <div role="option">
          <span data-testid="menu-option-label">mcp:graphify_graphify:explain_repo</span>
          <span data-testid="menu-option-description"><span>Explain a repository from its <span data-testid="fuzzy-match-highlight">code graph</span>: purpose, entry points.</span></span>
        </div>
        <div role="option">
          <span data-testid="menu-option-label">mcp:graphify_graphify:where_is</span>
          <span data-testid="menu-option-description"><span>Find where a symbol is defined and what it connects to.</span></span>
        </div>
        <div role="option">
          <span data-testid="menu-option-label">mcp:graphify_graphify:what_breaks</span>
          <span data-testid="menu-option-description"><span>Callers, linked tests and impact of changing a symbol.</span></span>
        </div>
        <div role="option">
          <span data-testid="menu-option-label">mcp:kicad:first_pcb</span>
          <span data-testid="menu-option-description"><span>Guide an agent through a first-board workflow.</span></span>
        </div>
        <div role="option">
          <span data-testid="menu-option-label">mcp:kicad:post_placement_routing</span>
          <span data-testid="menu-option-description"><span>Route a placed PCB through DSN, FreeRouting, SES import, and DRC.</span></span>
        </div>
        <div role="option">
          <span data-testid="menu-option-label">mcp:rea:trace_crash</span>
          <span data-testid="menu-option-description"><span>Correlate a crash symptom with static call and reference evidence plus optional process capture observations.</span></span>
        </div>
        <div role="option">
          <span data-testid="menu-option-label">mcp:flutter_dart-mcp-server:flutter_driver_user_journey_test</span>
          <span data-testid="menu-option-description"><span>Prompts the LLM to attempt to accomplish a user journey in the running app using flutter driver...</span></span>
        </div>
      </div>
    </div>
  </body></html>`);

  const doc = dom.window.document;
  const labels = doc.querySelectorAll('[data-testid="menu-option-label"]');
  const descs = doc.querySelectorAll('[data-testid="menu-option-description"]');
  assert.equal(labels[0].textContent, 'mcp:freecad-mcp_freecad-live:asset_creation_strategy');
  assert.equal(descs[1].textContent, 'Bir depoyu kod grafiği üzerinden açıkla: amaç ve giriş noktaları.');
  assert.equal(descs[2].textContent, 'Bir sembolün nerede tanımlandığını ve nelere bağlandığını bul.');
  assert.equal(descs[3].textContent, 'Bir sembolü değiştirmenin etkilediği çağıranlar, bağlantılı testler ve etki analizi.');
  assert.equal(descs[4].textContent, 'Ajanı ilk kart (PCB) tasarım iş akışı boyunca yönlendir.');
  assert.equal(descs[5].textContent, 'Yerleştirilmiş bir PCB’yi DSN dışa aktarımı, FreeRouting, SES içe aktarımı ve DRC adımlarıyla yollandır.');
  assert.ok(descs[6].textContent.includes('çökme belirtisini'), `REA açıklaması çevrilmeli: ${descs[6].textContent}`);
  assert.ok(descs[7].textContent.includes('flutter_driver'), `Kısaltılmış Flutter MCP açıklaması çevrilmeli: ${descs[7].textContent}`);
  dom.window.close();
});

test('v2.43.0 yeni arayüz metinleri, pazar yerleri ve memory yerleşik becerisi çevrilmelidir', async () => {
  const dom = await mountDom(`<!DOCTYPE html><html><body>
    <section id="settings-243">
      <h3>Response Language</h3>
      <p>Choose the preferred language for agent responses. Code, identifiers, and commands stay in their project language.</p>
      <h3>Memory</h3>
      <p>Remember your preferences across local chats. Uses your quota.</p>
      <button>Add marketplace</button>
      <span>Remote Computer Permissions</span>
    </section>
    <div contenteditable="true" id="editor">
      <div role="listbox" data-mention-menu="">
        <div role="option">
          <span data-testid="menu-option-label">memory</span>
          <span data-testid="menu-option-description"><span>Review, understand, update, or delete what the agent remembers across chats.</span></span>
        </div>
      </div>
    </div>
  </body></html>`);

  const doc = dom.window.document;
  assert.ok(doc.getElementById('settings-243').textContent.includes('Yanıt Dili'));
  assert.ok(doc.getElementById('settings-243').textContent.includes('Bellek'));
  assert.ok(doc.getElementById('settings-243').textContent.includes('Pazar yeri ekle'));
  assert.ok(doc.getElementById('settings-243').textContent.includes('Uzak Bilgisayar İzinleri'));
  assert.equal(
    doc.querySelector('[data-testid="menu-option-description"]').textContent,
    'Ajanın sohbetler arasında hatırladığı bilgileri inceleyin, anlayın, güncelleyin veya silin.'
  );
  dom.window.close();
});
