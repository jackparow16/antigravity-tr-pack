/**
 * Electron `preload.js` içine eklenen canlı DOM Türkçe çevirmen betiğini üretir.
 * Sohbet mesajları, kod blokları ve düzenleyici alanları kesinlikle korunur.
 */
const { translateDynamic } = require('./dynamic-rules');

const PRELOAD_START_MARKER = '// === ANTIGRAVITY-TR-PACK START ===';
const PRELOAD_END_MARKER = '// === ANTIGRAVITY-TR-PACK END ===';

/**
 * Verilen sözlükler ve dinamik kurallarla `preload.js` içine gömülecek IIFE betiğini döndürür.
 */
function buildPreloadTranslatorScript({
  dictionary = {},
  readmeDictionaries = { common: {}, byPlugin: {}, all: {} },
  dynamicFnSource = translateDynamic.toString(),
  collectorEnabledDefault = false
} = {}) {
  return `${PRELOAD_START_MARKER}
(function() {
  const dictionary = ${JSON.stringify(dictionary)};
  const readmeCommon = ${JSON.stringify(readmeDictionaries.common || {})};
  const readmeByPlugin = ${JSON.stringify(readmeDictionaries.byPlugin || {})};
  const readmeAll = ${JSON.stringify(readmeDictionaries.all || {})};
  const translateDynamic = ${dynamicFnSource};
  function stripInlineMd(s) {
    return String(s || '')
      .replace(/\\x60([^\\x60]+)\\x60/g, '$1')
      .replace(/\\*\\*([^*]+)\\*\\*/g, '$1')
      .replace(/\\s+/g, ' ')
      .trim();
  }
  function buildNormalizedMap(obj) {
    const out = Object.create(null);
    if (!obj) return out;
    const keys = Object.keys(obj);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const nk = k.trim().replace(/\\s+/g, ' ');
      if (nk) out[nk] = obj[k];
    }
    return out;
  }
  const normalizedDict = buildNormalizedMap(dictionary);
  const prefixBuckets = new Map();
  const normKeys = Object.keys(normalizedDict);
  for (let i = 0; i < normKeys.length; i++) {
    const nk = normKeys[i];
    const val = normalizedDict[nk];
    const plain = stripInlineMd(nk);
    if (plain && !Object.prototype.hasOwnProperty.call(normalizedDict, plain)) {
      normalizedDict[plain] = val;
    }
    const variants = plain && plain !== nk ? [nk, plain] : [nk];
    for (let vIdx = 0; vIdx < variants.length; vIdx++) {
      const cand = variants[vIdx];
      if (cand.length < 35) continue;
      const pfx = cand.slice(0, 24);
      let bucket = prefixBuckets.get(pfx);
      if (!bucket) {
        bucket = [];
        prefixBuckets.set(pfx, bucket);
      }
      bucket.push([cand, val]);
    }
  }
  function firstTurkishSentence(tr) {
    if (typeof tr !== 'string') return tr;
    const dotIdx = tr.search(/\\.\\s+(?=[A-ZÇĞİÖŞÜ0-9"'(])/);
    if (dotIdx >= 18) return tr.slice(0, dotIdx + 1);
    return tr;
  }
  function lookupPrefixTranslation(normText, allowKeyPrefix) {
    if (typeof normText !== 'string' || normText.length < 24) return null;
    const truncated = /(?:\\.{3}|…)$/.test(normText);
    if (truncated) {
      const stem = normText.replace(/(?:\\.{3}|…)$/, '').trim();
      if (stem.length < 24) return null;
      const bucket = prefixBuckets.get(stem.slice(0, 24));
      if (!bucket) return null;
      for (let i = 0; i < bucket.length; i++) {
        const key = bucket[i][0];
        if (key.startsWith(stem)) return bucket[i][1];
        if (allowKeyPrefix && key.length >= 40 && stem.startsWith(key)) return bucket[i][1];
      }
      return null;
    }
    if (normText.length >= 28) {
      const bucket = prefixBuckets.get(normText.slice(0, 24));
      if (!bucket) return null;
      for (let i = 0; i < bucket.length; i++) {
        const key = bucket[i][0];
        if (key.startsWith(normText + ' ') || key.startsWith(normText + '\\n')) {
          return firstTurkishSentence(bucket[i][1]);
        }
        if (allowKeyPrefix && key.length >= 40 && normText.startsWith(key)) {
          return bucket[i][1];
        }
      }
    }
    return null;
  }
  const normalizedReadmeCache = new WeakMap();
  const translatedReadmeBlocks = new WeakSet();

  const translatedTextParts = new WeakMap();
  const translatedSplitParts = new WeakMap();
  const translatedMenuDescParts = new WeakMap();
  const splitStatusLabels = new Set([
    'Exploring', 'Explored', 'Exploring file', 'Exploring files', 'Explored file', 'Explored files',
    'Running', 'Ran', 'Running command', 'Running commands', 'Ran command', 'Ran commands',
    'Editing', 'Edited', 'Editing file', 'Editing files', 'Edited file', 'Edited files',
    'Thinking', 'Thinking...', 'Thought', 'Thought Process', 'Working', 'Waiting',
    'Searching', 'Searched', 'Reading', 'Analyzing', 'Analyzed', 'Creating', 'Created', 'Deleting', 'Deleted'
  ]);

  // İsteğe bağlı geliştirici modu canlı eksik metin toplayıcı durumu (yalnızca açık olduğunda IPC'ye gönderir).
  let collectorEnabled = ${Boolean(collectorEnabledDefault)};
  const collectedBatch = new Set();
  const reportedMissing = new Set();
  let collectorTimer = null;

  function getIpcRenderer() {
    try {
      if (typeof electron_1 !== 'undefined' && electron_1 && electron_1.ipcRenderer) {
        return electron_1.ipcRenderer;
      }
    } catch (_) {}
    try {
      if (typeof require === 'function') {
        const el = require('electron');
        if (el && el.ipcRenderer) return el.ipcRenderer;
      }
    } catch (_) {}
    return null;
  }

  function flushCollectedMissing() {
    collectorTimer = null;
    if (!collectorEnabled || !collectedBatch.size) return;
    const ipc = getIpcRenderer();
    if (!ipc || typeof ipc.send !== 'function') return;
    const items = Array.from(collectedBatch);
    collectedBatch.clear();
    try {
      ipc.send('antigravity-tr-pack:missing', items);
    } catch (_) {}
  }

  function recordMissingCandidate(text, sourceContext) {
    if (!collectorEnabled || typeof text !== 'string') return;
    const trimmed = text.trim().replace(/\\s+/g, ' ');
    if (trimmed.length < 2 || trimmed.length > 400) return;
    if (reportedMissing.has(trimmed)) return;
    if (!/[A-Za-z]{2,}/.test(trimmed)) return;
    if (/^(?:https?:\\/\\/|file:\\/\\/|mailto:|\\/|\\.\\.?\\/|[A-Za-z]:\\\\|@?[\\w.-]+@[\\w.-]+\\.[A-Za-z]{2,}|[\\d.,:%+-]+$)/.test(trimmed)) return;
    if (/^[a-z0-9_.-]+(?:\\/[a-z0-9_.-]+)+$/.test(trimmed)) return;
    reportedMissing.add(trimmed);
    collectedBatch.add(JSON.stringify({ text: trimmed, context: sourceContext || 'ui' }));
    if (!collectorTimer && typeof setTimeout === 'function') {
      collectorTimer = setTimeout(flushCollectedMissing, 3000);
    }
  }

  function syncCollectorState() {
    const ipc = getIpcRenderer();
    if (!ipc || typeof ipc.invoke !== 'function') return;
    try {
      Promise.resolve(ipc.invoke('antigravity-tr-pack:collector-state')).then((enabled) => {
        const wasEnabled = collectorEnabled;
        collectorEnabled = Boolean(enabled);
        if (!wasEnabled && collectorEnabled && typeof document !== 'undefined' && document.body) {
          translateTree(document.body);
        }
      }).catch(() => {});
    } catch (_) {}
  }

  function normalizePluginSlug(text) {
    return String(text || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  function resolvePluginReadmeDictionary(pluginReadmeEl) {
    if (!pluginReadmeEl) return null;
    if (normalizedReadmeCache.has(pluginReadmeEl)) {
      return normalizedReadmeCache.get(pluginReadmeEl);
    }
    const merged = Object.assign(Object.create(null), readmeAll, readmeCommon);
    const panel = pluginReadmeEl.closest('#plugin-detail-tabpanel, [data-plugin-id], [data-plugin-slug]');
    const slugCandidates = [];
    if (panel) {
      const attrSlug = panel.getAttribute('data-plugin-slug') || panel.getAttribute('data-plugin-id');
      if (attrSlug) slugCandidates.push(normalizePluginSlug(attrSlug));
    }
    const heading = pluginReadmeEl.querySelector('h1, h2');
    if (heading && heading.textContent) {
      slugCandidates.push(normalizePluginSlug(heading.textContent));
    }
    for (let i = 0; i < slugCandidates.length; i++) {
      const slug = slugCandidates[i];
      if (slug && Object.prototype.hasOwnProperty.call(readmeByPlugin, slug)) {
        Object.assign(merged, readmeByPlugin[slug]);
      }
    }
    const result = { raw: merged, norm: buildNormalizedMap(merged) };
    normalizedReadmeCache.set(pluginReadmeEl, result);
    return result;
  }

  function translateInlineTextNodes(inlineEl, readmePair) {
    if (!inlineEl || isProtectedNode(inlineEl)) return;
    const walker = document.createTreeWalker(inlineEl, NodeFilter.SHOW_TEXT, null, false);
    let tn;
    while ((tn = walker.nextNode())) {
      const parent = tn.parentElement;
      if (!parent || isProtectedNode(parent)) continue;
      const val = tn.nodeValue;
      if (!val || !val.trim()) continue;
      const tr = lookupFrom(readmePair.raw, readmePair.norm, val) || lookupFrom(dictionary, normalizedDict, val);
      if (tr && tr !== val.trim()) {
        tn.nodeValue = val.replace(val.trim(), tr);
      }
    }
  }

  function translateReadmeElement(el) {
    if (!el || el.nodeType !== 1 || translatedReadmeBlocks.has(el)) return false;
    const pluginReadme = getPluginReadmeContainer(el);
    if (!pluginReadme) return false;
    if (!el.matches('p,li,td,th,h1,h2,h3,h4,blockquote,summary')) return false;
    if (el.closest('pre,code,.monaco-editor,[data-antigravity-tr-ignore]')) return false;
    if (el.querySelector('p,ul,ol,div,table,pre,h1,h2,h3,h4,blockquote,details')) return false;
    if (!el.children || !el.children.length) return false;

    const readmePair = resolvePluginReadmeDictionary(pluginReadme);
    if (!readmePair) return false;

    const inlineNodes = [];
    let rawTemplate = '';
    for (let i = 0; i < el.childNodes.length; i++) {
      const child = el.childNodes[i];
      if (child.nodeType === 3) {
        rawTemplate += child.nodeValue || '';
      } else if (child.nodeType === 1) {
        const idx = inlineNodes.length;
        inlineNodes.push(child);
        rawTemplate += '[[' + idx + ']]';
      }
    }
    const normalizedTpl = rawTemplate.trim().replace(/\\s+/g, ' ');
    if (!normalizedTpl) return false;

    const translatedTpl = lookupFrom(readmePair.raw, readmePair.norm, normalizedTpl);
    if (!translatedTpl || translatedTpl === normalizedTpl) return false;

    for (let i = 0; i < inlineNodes.length; i++) {
      translateInlineTextNodes(inlineNodes[i], readmePair);
    }

    const frag = document.createDocumentFragment();
    const tokens = translatedTpl.split(/(\\[\\[\\d+\\]\\])/g);
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      if (!tok) continue;
      const m = /^\\[\\[(\\d+)\\]\\]$/.exec(tok);
      if (m) {
        const refIdx = Number(m[1]);
        if (refIdx < inlineNodes.length) frag.appendChild(inlineNodes[refIdx]);
      } else {
        frag.appendChild(document.createTextNode(tok));
      }
    }
    el.replaceChildren(frag);
    translatedReadmeBlocks.add(el);
    return true;
  }

  function lookupFrom(dictObj, normalizedObj, rawText) {
    const trimmed = rawText.trim();
    if (!trimmed) return null;
    if (Object.prototype.hasOwnProperty.call(dictObj, trimmed)) return dictObj[trimmed];
    if (normalizedObj) {
      const norm = trimmed.replace(/\\s+/g, ' ');
      if (Object.prototype.hasOwnProperty.call(normalizedObj, norm)) return normalizedObj[norm];
    }
    return null;
  }

  function isProtectedNode(el) {
    if (!el) return true;
    const tag = el.tagName ? el.tagName.toLowerCase() : '';
    if (tag === 'script' || tag === 'style' || tag === 'pre' || tag === 'code' || tag === 'textarea' || tag === 'input') return true;
    if (el.closest && el.closest('script,style,pre,code,textarea,input,.monaco-editor,[data-antigravity-tr-ignore]')) return true;
    // Slash veya @ açılır menü öğeleri bazen contenteditable ebeveyn içinde yer alabilir; kendi input değilse çeviriye izin ver.
    if (el.closest && el.closest('[role="listbox"],[role="menu"],[role="option"],[data-mention-menu]')) {
      if (el.matches && el.matches('input,textarea,[contenteditable="true"],[contenteditable=""]')) return true;
      return false;
    }
    if (el.isContentEditable) return true;
    if (el.closest && el.closest('[contenteditable="true"],[contenteditable=""],[contenteditable="plaintext-only"]')) return true;
    return false;
  }

  function getPluginReadmeContainer(el) {
    if (!el || !el.closest) return null;
    return el.closest('#plugin-detail-tabpanel section[aria-label="Readme"] [data-markdown-root], #plugin-detail-tabpanel [data-markdown-root], section[aria-label="Readme"] [data-markdown-root]');
  }

  function isSplitStatusCandidate(el) {
    if (!el || el.nodeType !== 1 || !el.matches('span,div,p')) return false;
    if (el.closest('script,style,pre,code,textarea,input,.monaco-editor,.markdown,[data-markdown-root],[data-message-author-role],[data-antigravity-tr-ignore],[contenteditable="true"],[contenteditable=""],[contenteditable="plaintext-only"]')) return false;
    if (el.isContentEditable || el.querySelector('svg,button,a,input,textarea,select')) return false;
    const descendants = el.querySelectorAll('*');
    if (!descendants.length || descendants.length > 24) return false;
    for (let i = 0; i < descendants.length; i++) {
      if (descendants[i].tagName.toLowerCase() !== 'span') return false;
    }
    return true;
  }

  function translateSplitStatus(el) {
    if (!isSplitStatusCandidate(el)) return false;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null, false);
    const textNodes = [];
    let n;
    while ((n = walker.nextNode())) textNodes.push(n);
    if (textNodes.length <= 1) return false;
    const originals = textNodes.map(tn => {
      const prev = translatedSplitParts.get(tn);
      return prev && tn.nodeValue === prev.translated ? prev.source : tn.nodeValue;
    });
    const raw = originals.join('');
    const combined = raw.trim().replace(/\\s+/g, ' ');
    if (!combined || combined.length > 80) return false;
    const isStatus = splitStatusLabels.has(combined) ||
      /^(?:Exploring|Explored|Running|Ran|Editing|Edited|Thinking|Thought)\\b/.test(combined);
    if (!isStatus) return false;
    const direct = lookupFrom(dictionary, normalizedDict, combined);
    const translatedCombined = direct !== null ? direct : translateDynamic(combined);
    if (translatedCombined === combined) return false;
    for (let i = 0; i < textNodes.length; i++) {
      const nextVal = i === 0 ? raw.replace(raw.trim(), translatedCombined) : '';
      translatedSplitParts.set(textNodes[i], { source: originals[i], translated: nextVal });
      if (textNodes[i].nodeValue !== nextVal) textNodes[i].nodeValue = nextVal;
    }
    return true;
  }

  function translateMenuDescription(el) {
    if (!el || el.nodeType !== 1 || !el.matches('[data-testid="menu-option-description"],[data-testid="hover-card-description"]')) return false;
    if (isProtectedNode(el)) return false;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null, false);
    const textNodes = [];
    let n;
    while ((n = walker.nextNode())) textNodes.push(n);
    if (!textNodes.length) return false;
    const originals = textNodes.map(tn => {
      const prev = translatedMenuDescParts.get(tn);
      return prev && tn.nodeValue === prev.translated ? prev.source : tn.nodeValue;
    });
    const raw = originals.join('');
    const combined = raw.trim().replace(/\\s+/g, ' ');
    if (!combined) return false;
    let translated = lookupFrom(dictionary, normalizedDict, combined);
    if (translated === null) translated = lookupPrefixTranslation(combined, true);
    if (translated === null) {
      const dyn = translateDynamic(combined);
      if (dyn !== combined) translated = dyn;
    }
    if (!translated || translated === combined) return false;
    for (let i = 0; i < textNodes.length; i++) {
      const nextVal = i === 0 ? raw.replace(raw.trim(), translated) : '';
      translatedMenuDescParts.set(textNodes[i], { source: originals[i], translated: nextVal });
      if (textNodes[i].nodeValue !== nextVal) textNodes[i].nodeValue = nextVal;
    }
    return true;
  }

  function translateTextNode(node) {
    if (!node || node.nodeType !== 3) return;
    if (translatedMenuDescParts.has(node) && translatedMenuDescParts.get(node).translated === node.nodeValue) return;
    const parent = node.parentElement;
    if (!parent || isProtectedNode(parent)) return;

    const pluginReadme = getPluginReadmeContainer(parent);
    if (parent.closest('.markdown,[data-markdown-root],[data-message-author-role]') && !pluginReadme && !parent.closest('[role=tooltip],[data-testid=code-block-preview-button],[data-testid=code-block-raw-button]')) {
      return;
    }

    const val = node.nodeValue;
    if (!val) return;
    const trimmed = val.trim();
    if (!trimmed) return;

    if (parent.matches && parent.matches('span[data-screenshot-volatile="true"].min-w-4') && parent.closest('.select-none.cursor-pointer')) {
      const timestamp = /^(\\d+)(mo|d|h|m|s)$/.exec(trimmed);
      if (timestamp) {
        node.nodeValue = val.replace(trimmed, timestamp[1] + ' ' + ({ mo: 'ay', d: 'gün', h: 'sa', m: 'dk', s: 'sn' }[timestamp[2]]));
        return;
      }
    }

    const readmePair = pluginReadme ? resolvePluginReadmeDictionary(pluginReadme) : null;

    // React tarafından birden fazla komşu metin düğümüne bölünmüş ifadeleri birleştirip çevir.
    let first = node;
    while (first.previousSibling && first.previousSibling.nodeType === 3) first = first.previousSibling;
    const parts = [];
    for (let part = first; part && part.nodeType === 3; part = part.nextSibling) parts.push(part);
    if (parts.length > 1) {
      const originals = parts.map(part => {
        const previous = translatedTextParts.get(part);
        return previous && part.nodeValue === previous.translated ? previous.source : part.nodeValue;
      });
      const raw = originals.join('');
      const combined = raw.trim().replace(/\\s+/g, ' ');
      let combinedTranslation = null;
      if (pluginReadme) {
        combinedTranslation = lookupFrom(readmePair.raw, readmePair.norm, combined) || lookupFrom(dictionary, normalizedDict, combined);
      } else {
        combinedTranslation = lookupFrom(dictionary, normalizedDict, combined);
        if (combinedTranslation === null) combinedTranslation = translateDynamic(combined);
      }
      if (combinedTranslation && combinedTranslation !== combined) {
        for (let i = 0; i < parts.length; i++) {
          const translated = i === 0 ? raw.replace(raw.trim(), combinedTranslation) : '';
          translatedTextParts.set(parts[i], { source: originals[i], translated });
          if (parts[i].nodeValue !== translated) parts[i].nodeValue = translated;
        }
        return;
      }
      for (let i = 0; i < parts.length; i++) {
        translatedTextParts.delete(parts[i]);
        if (parts[i].nodeValue !== originals[i]) parts[i].nodeValue = originals[i];
      }
    }

    const normalized = trimmed.replace(/\\s+/g, ' ');
    let translated = null;
    if (pluginReadme) {
      translated = lookupFrom(readmePair.raw, readmePair.norm, normalized) || lookupFrom(dictionary, normalizedDict, normalized);
    } else {
      translated = lookupFrom(dictionary, normalizedDict, normalized);
      if (translated === null) {
        const isMenuContext = Boolean(parent.closest && parent.closest('[data-mention-menu],[role="listbox"],[role="option"]'));
        translated = lookupPrefixTranslation(normalized, isMenuContext);
      }
      if (translated === null) {
        const dyn = translateDynamic(normalized);
        if (dyn !== normalized) translated = dyn;
      }
    }

    if (['Enter Queues after the turn', 'Alt+Enter Sends immediately', 'Alt+Enter On empty prompt, sends next in queue', 'Queues after the turn', 'Sends immediately', 'On empty prompt, sends next in queue'].includes(trimmed)) {
      parent.style.whiteSpace = 'normal';
      parent.style.overflowWrap = 'anywhere';
      parent.style.minWidth = '0';
    }

    if (translated && translated !== trimmed) {
      node.nodeValue = val.replace(trimmed, translated);
    } else if (!translated && collectorEnabled && !parent.closest('[data-message-author-role]')) {
      recordMissingCandidate(normalized, pluginReadme ? 'readme' : (parent.closest('[data-testid="customizations-marketplace"]') ? 'marketplace' : 'ui'));
    }
  }

  function translateAttributes(el) {
    if (!el || el.nodeType !== 1) return;
    if (el.closest && el.closest('[data-message-author-role],.monaco-editor,[data-antigravity-tr-ignore]')) return;

    const translateAttrValue = (val) => {
      if (typeof val !== 'string' || !val.trim()) return null;
      const direct = lookupFrom(dictionary, normalizedDict, val);
      if (direct && direct !== val) return direct;
      const dyn = translateDynamic(val.trim());
      if (dyn && dyn !== val.trim()) return dyn;
      return null;
    };

    if (el.placeholder) {
      const tr = translateAttrValue(el.placeholder);
      if (tr) el.placeholder = tr;
    }
    if (el.title) {
      const tr = translateAttrValue(el.title);
      if (tr) el.title = tr;
    }
    const attrNames = ['aria-label', 'data-placeholder', 'aria-placeholder'];
    for (let i = 0; i < attrNames.length; i++) {
      const attr = attrNames[i];
      const cur = el.getAttribute(attr);
      if (cur) {
        const tr = translateAttrValue(cur);
        if (tr) el.setAttribute(attr, tr);
      }
    }
  }

  function translateConsentBlocks(root) {
    if (!root || !root.querySelectorAll) return;
    const candidates = Array.from(root.querySelectorAll('label,div,p,span')).reverse();
    for (let idx = 0; idx < candidates.length; idx++) {
      const el = candidates[idx];
      if (el.closest('.markdown,[data-message-author-role],[data-antigravity-tr-ignore]')) continue;
      const link = el.querySelector('a');
      if (!link || !/^Yes, I agree to help improve Antigravity/.test((el.textContent || '').trim())) continue;
      const range = document.createRange();
      range.selectNodeContents(el);
      range.setEndBefore(link);
      const prefix = range.toString().replace(/\\s+/g, ' ').trim();
      if (!prefix.includes('Interactions data, subject to the')) continue;
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const beforeLink = [];
      let part;
      while ((part = walker.nextNode())) {
        if (link.contains(part)) break;
        if (!part.parentElement.closest('button,input,a')) beforeLink.push(part);
      }
      if (beforeLink.length) {
        beforeLink[0].nodeValue = 'Evet, Google Antigravity Hizmet Şartları ve Google Gizlilik Politikası kapsamında Google’ın etkileşim verilerimi toplamasına ve kullanmasına izin vererek Antigravity’nin geliştirilmesine katkıda bulunmayı kabul ediyorum. İlgili koşullar: ';
        for (let i = 1; i < beforeLink.length; i++) beforeLink[i].nodeValue = '';
      }
    }
  }

  function translateTree(root) {
    if (!root) return;
    translateConsentBlocks(root);

    if (root.nodeType === 3) {
      translateTextNode(root);
      return;
    }
    if (root.nodeType === 1) {
      translateAttributes(root);
      translateSplitStatus(root);
      translateMenuDescription(root);
      translateReadmeElement(root);
    }

    if (root.querySelectorAll) {
      try {
        const menuDescs = root.querySelectorAll('[data-testid="menu-option-description"],[data-testid="hover-card-description"]');
        for (let i = 0; i < menuDescs.length; i++) {
          translateMenuDescription(menuDescs[i]);
        }
      } catch (_) {}
      try {
        const readmeBlocks = root.querySelectorAll('#plugin-detail-tabpanel [data-markdown-root] p, #plugin-detail-tabpanel [data-markdown-root] li, #plugin-detail-tabpanel [data-markdown-root] td, #plugin-detail-tabpanel [data-markdown-root] th, #plugin-detail-tabpanel [data-markdown-root] h1, #plugin-detail-tabpanel [data-markdown-root] h2, #plugin-detail-tabpanel [data-markdown-root] h3, #plugin-detail-tabpanel [data-markdown-root] h4, #plugin-detail-tabpanel [data-markdown-root] blockquote, #plugin-detail-tabpanel [data-markdown-root] summary, section[aria-label="Readme"] [data-markdown-root] p, section[aria-label="Readme"] [data-markdown-root] li, section[aria-label="Readme"] [data-markdown-root] td, section[aria-label="Readme"] [data-markdown-root] th, section[aria-label="Readme"] [data-markdown-root] h1, section[aria-label="Readme"] [data-markdown-root] h2, section[aria-label="Readme"] [data-markdown-root] h3, section[aria-label="Readme"] [data-markdown-root] h4, section[aria-label="Readme"] [data-markdown-root] blockquote, section[aria-label="Readme"] [data-markdown-root] summary');
        for (let i = 0; i < readmeBlocks.length; i++) {
          translateReadmeElement(readmeBlocks[i]);
        }
      } catch (_) {}
      try {
        const splitCandidates = root.querySelectorAll('span,div,p');
        for (let i = 0; i < splitCandidates.length; i++) {
          translateSplitStatus(splitCandidates[i]);
        }
      } catch (_) {}
    }

    try {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false);
      let n;
      while ((n = walker.nextNode())) {
        translateTextNode(n);
      }
    } catch (_) {}

    if (root.querySelectorAll) {
      try {
        const els = root.querySelectorAll('[placeholder],[title],[aria-label],[data-placeholder],[aria-placeholder]');
        for (let i = 0; i < els.length; i++) {
          translateAttributes(els[i]);
        }
      } catch (_) {}
    }
  }

  function initTranslator() {
    syncCollectorState();
    if (document.body) {
      translateTree(document.body);
    }

    const options = {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['placeholder', 'title', 'aria-label', 'data-placeholder', 'aria-placeholder']
    };
    const observedRoot = document.documentElement || document.body;
    if (!observedRoot) return;
    const observer = new MutationObserver((mutations) => {
      observer.disconnect();
      try {
        for (let i = 0; i < mutations.length; i++) {
          const m = mutations[i];
          if (m.type === 'childList') {
            for (let j = 0; j < m.addedNodes.length; j++) {
              translateTree(m.addedNodes[j]);
            }
          } else if (m.type === 'characterData') {
            translateTextNode(m.target);
            const menuDescHost = m.target && m.target.parentElement && m.target.parentElement.closest && m.target.parentElement.closest('[data-testid="menu-option-description"],[data-testid="hover-card-description"]');
            if (menuDescHost) translateMenuDescription(menuDescHost);
            let host = m.target && m.target.parentElement;
            for (let depth = 0; host && depth < 3; depth++, host = host.parentElement) {
              if (translateSplitStatus(host)) break;
            }
          } else if (m.type === 'attributes') {
            translateAttributes(m.target);
          }
        }
      } finally {
        observer.observe(observedRoot, options);
      }
    });
    observer.observe(observedRoot, options);
    window.addEventListener('focus', syncCollectorState);
    const collectorPollTimer = typeof setInterval === 'function' ? setInterval(syncCollectorState, 4000) : null;
    if (collectorPollTimer && typeof collectorPollTimer.unref === 'function') {
      collectorPollTimer.unref();
    }
    const cleanupTranslator = () => {
      if (collectorPollTimer && typeof clearInterval === 'function') clearInterval(collectorPollTimer);
      window.removeEventListener('focus', syncCollectorState);
      observer.disconnect();
      flushCollectedMissing();
    };
    window.addEventListener('pagehide', cleanupTranslator, { once: true });
    window.addEventListener('unload', cleanupTranslator, { once: true });
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initTranslator);
    } else {
      initTranslator();
    }
  }
})();
${PRELOAD_END_MARKER}`;
}

module.exports = {
  PRELOAD_START_MARKER,
  PRELOAD_END_MARKER,
  buildPreloadTranslatorScript
};
