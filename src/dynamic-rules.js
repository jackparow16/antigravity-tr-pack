/**
 * Antigravity Desktop arayüzündeki dinamik zaman, sayaç, durum ve model metinlerini çeviren
 * kendi kendine yeten (preload.js içine güvenle gömülebilen) saf fonksiyon.
 */
function translateDynamic(text) {
  if (typeof text !== 'string' || !text) return text;

  const modelEffort = /^(?:(Orchestrator|Orkestratör) )?((?:Gemini|Claude) [\w. -]+?) (Extra High|High|Medium|Low)$/.exec(text);
  if (modelEffort) {
    return (modelEffort[1] ? 'Orkestratör ' : '') + modelEffort[2] + ' ' + ({ 'Extra High': 'Çok Yüksek', High: 'Yüksek', Medium: 'Orta', Low: 'Düşük' }[modelEffort[3]]);
  }

  const editingFile = /^Editing (\S+\.[\w-]+)$/.exec(text);
  if (editingFile) return editingFile[1] + ' düzenleniyor';

  const buildGreeting = /^Hey ([^\r\n]+), what should we build today\?$/.exec(text);
  if (buildGreeting) return 'Merhaba ' + buildGreeting[1] + ', bugün ne geliştirelim?';

  const resumeGreeting = /^Welcome back, ([^\r\n]+)\. Where should we pick up\?$/.exec(text);
  if (resumeGreeting) return 'Tekrar hoş geldiniz, ' + resumeGreeting[1] + '. Nereden devam edelim?';

  const nextGreeting = /^Good to see you, ([^\r\n]+)\. What's next\?$/.exec(text);
  if (nextGreeting) return 'Sizi görmek güzel, ' + nextGreeting[1] + '. Sırada ne var?';

  const modelGroup = /^Models within this group: (.+)$/.exec(text);
  if (modelGroup) return 'Bu gruptaki modeller: ' + modelGroup[1];

  const shortGreeting = /^(Hi |Hello, |Welcome back, |Good to see you, )([^\r\n]+)\.$/.exec(text);
  if (shortGreeting) {
    return ({ 'Hi ': 'Merhaba ', 'Hello, ': 'Merhaba ', 'Welcome back, ': 'Tekrar hoş geldiniz, ', 'Good to see you, ': 'Sizi görmek güzel, ' }[shortGreeting[1]]) + shortGreeting[2] + '.';
  }

  const useVoice = /^Use ([A-Z][a-z]+)(?: voice)?$/.exec(text);
  if (useVoice && /^(Fola|Arlo|Cleo|Finn|Gero|Lora|Neno|Olin|Tari)$/.test(useVoice[1])) {
    return useVoice[1] + ' Sesini Kullan';
  }

  const greeting = /^Hi ([^\r\n]+), what can we get done today\?$/.exec(text);
  if (greeting) return 'Merhaba ' + greeting[1] + ', bugün neler yapalım?';

  const connectorCount = /^(\d+) on( for this conversation)?$/.exec(text);
  if (connectorCount) return connectorCount[2] ? 'Bu konuşmada ' + connectorCount[1] + ' etkin' : connectorCount[1] + ' etkin';

  // Eklenti, beceri, MCP sunucusu, araç ve çalışma öğesi sayaçları
  const entityCounters = [
    [/^(\d+) tools?$/, ' araç'],
    [/^(\d+) skills?$/, ' beceri'],
    [/^(\d+) plugins?$/, ' eklenti'],
    [/^(\d+) MCP servers?$/, ' MCP sunucusu'],
    [/^(\d+) commands?$/, ' komut'],
    [/^(\d+) rules?$/, ' kural'],
    [/^(\d+) hooks?$/, ' kanca'],
    [/^(\d+) agents?$/, ' ajan'],
    [/^(\d+) workflows?$/, ' iş akışı'],
    [/^(\d+) projects?$/, ' proje'],
    [/^(\d+) prompts?$/, ' istem'],
    [/^(\d+) connectors?$/, ' bağlayıcı'],
    [/^(\d+) installed$/, ' kurulu'],
    [/^(\d+) available$/, ' kullanılabilir']
  ];
  for (let i = 0; i < entityCounters.length; i++) {
    const m = entityCounters[i][0].exec(text);
    if (m) return m[1] + entityCounters[i][1];
  }

  const tabCount = /^(Installed|Available|Enabled|Disabled|Updates) \((\d+)\)$/.exec(text);
  if (tabCount) {
    const tabMap = { Installed: 'Kurulu', Available: 'Kullanılabilir', Enabled: 'Etkin', Disabled: 'Devre Dışı', Updates: 'Güncellemeler' };
    return tabMap[tabCount[1]] + ' (' + tabCount[2] + ')';
  }

  const deleteMcp = /^Are you sure you want to delete (.+)\? This will remove it from your MCP configuration\.$/.exec(text);
  if (deleteMcp) return deleteMcp[1] + ' adlı sunucuyu silmek istediğinizden emin misiniz? Bu işlem sunucuyu MCP yapılandırmanızdan kaldırır.';

  const uriError = /^Uri: ("[^"\r\n]+")[:] unknown uri scheme \(error ID: ([A-Za-z0-9-]+)\)$/.exec(text);
  if (uriError) return 'URI: ' + uriError[1] + ': bilinmeyen URI şeması (hata kimliği: ' + uriError[2] + ')';

  const remaining = /^(\d+(?:[.,]\d+)?)% left$/.exec(text);
  if (remaining) return '%' + remaining[1] + ' kaldı';

  const toolLabels = {
    'Running command': 'Komut çalıştırılıyor',
    'Searching': 'Aranıyor',
    'Generating image': 'Görsel oluşturuluyor'
  };
  if (Object.prototype.hasOwnProperty.call(toolLabels, text)) return toolLabels[text];

  let toolStatus = /^Finding files in (.+)$/.exec(text);
  if (toolStatus) return 'Dosyalar aranıyor: ' + toolStatus[1];

  toolStatus = /^Searching the web for ("(?:[^"\\]|\\.)*")$/.exec(text);
  if (toolStatus) return 'Web’de aranıyor: ' + toolStatus[1];

  toolStatus = /^Searching (.+) for ("(?:[^"\\]|\\.)*")$/.exec(text);
  if (toolStatus) return toolStatus[1] + ' içinde aranıyor: ' + toolStatus[2];

  const versionLabel = /^Version ([\d.]+(?:-[\w.]+)?)$/.exec(text);
  if (versionLabel) return 'Sürüm ' + versionLabel[1];

  const ultraQuota = /^Your plan's baseline quota will refresh on (.+?)\. You can upgrade to a Google AI Ultra plan to receive higher rate limits\.(?: See plans\.)?$/.exec(text);
  if (ultraQuota) {
    return 'Planınızın temel kotası ' + ultraQuota[1] + ' tarihinde yenilenecek. Daha yüksek kullanım limitleri için Google AI Ultra planına geçebilirsiniz.' + (text.endsWith('See plans.') ? ' Planları Görüntüle.' : '');
  }

  const feedbackAccount = /^Send feedback as (.+@[^ ]+)$/.exec(text);
  if (feedbackAccount) return feedbackAccount[1] + ' Hesabıyla Geri Bildirim Gönder';

  const enabledTools = /^(\d+) tools? enabled$/.exec(text);
  if (enabledTools) return enabledTools[1] + ' Araç Etkin';

  const seeMore = /^(\+\s*)?See (\d+) more$/.exec(text);
  if (seeMore) return (seeMore[1] || '') + seeMore[2] + ' Tane Daha Göster';

  const workedDuration = /^Worked for (\d+h(?: \d+m)?|\d+m(?: \d+s)?)$/.exec(text);
  if (workedDuration) return workedDuration[1].replace(/[hms]/g, unit => ({ h: ' saat', m: ' dakika', s: ' saniye' }[unit])) + ' çalıştı';

  const ago = /^(\d+)(s|m|h|d) ago$/.exec(text);
  if (ago) return ago[1] + ' ' + ({ s: 'Saniye', m: 'Dakika', h: 'Saat', d: 'Gün' }[ago[2]]) + ' Önce';

  const seeAll = /^See all \((\d+)\)$/.exec(text);
  if (seeAll) return 'Tümünü Gör (' + seeAll[1] + ')';

  const moreLines = /^(\+?\d+) more lines$/.exec(text);
  if (moreLines) return moreLines[1] + ' Satır Daha';

  const agentEdits = /^(.+) \(all agent edits\)$/.exec(text);
  if (agentEdits) return agentEdits[1] + ' (Tüm Ajan Düzenlemeleri)';

  const runningTasks = /^(\d+) tasks? running$/.exec(text);
  if (runningTasks) return runningTasks[1] + ' Görev Çalışıyor';

  const completedTask = /^(.+) finished$/.exec(text);
  if (completedTask) return completedTask[1] + ' Tamamlandı';

  const questionCount = /^(\d+) questions?$/.exec(text);
  if (questionCount) return questionCount[1] + ' Soru';

  const asked = /^Asked (\d+) questions?$/.exec(text);
  if (asked) return asked[1] + ' Soru Soruldu';

  const asking = /^Asking (\d+) questions?$/.exec(text);
  if (asking) return asking[1] + ' Soru Soruluyor';

  if (text.startsWith('(Recommended) ')) return '(Önerilen) ' + text.slice('(Recommended) '.length);

  const worked = /^Worked for (\d+)s$/.exec(text);
  if (worked) return worked[1] + ' saniye çalıştı';

  const completedActivities = {
    'Explored file': 'Dosya İncelendi',
    'Explored files': 'Dosyalar İncelendi',
    'Ran command': 'Komut Çalıştırıldı',
    'ran command': 'Komut Çalıştırıldı',
    'Ran commands': 'Komutlar Çalıştırıldı',
    'ran commands': 'Komutlar Çalıştırıldı',
    'Edited file': 'Dosya Düzenlendi',
    'edited file': 'Dosya Düzenlendi',
    'Edited files': 'Dosyalar Düzenlendi',
    'edited files': 'Dosyalar Düzenlendi'
  };
  const completedParts = text.split(', ');
  if (completedParts.every(part => Object.prototype.hasOwnProperty.call(completedActivities, part))) {
    return completedParts.map(part => completedActivities[part]).join(', ');
  }

  const activityParts = text.split(', ');
  const activities = {
    'Exploring file': 'Dosya inceleniyor',
    'Exploring files': 'Dosyalar inceleniyor',
    'running command': 'komut çalıştırılıyor',
    'running commands': 'komutlar çalıştırılıyor',
    'editing file': 'dosya düzenleniyor',
    'editing files': 'dosyalar düzenleniyor'
  };
  if (activityParts.length && activityParts.every(part => Object.prototype.hasOwnProperty.call(activities, part))) {
    return activityParts.map(part => activities[part]).join(', ');
  }

  const exploring = /^Exploring (\d+ files?(?:, \d+ tasks?)?)(?:, running (\d+) commands?)?$/.exec(text);
  if (exploring) {
    return exploring[1].replace(/files?/g, 'dosya').replace(/tasks?/g, 'görev') + ' inceleniyor' + (exploring[2] ? ', ' + exploring[2] + ' komut çalıştırılıyor' : '');
  }

  const explored = /^Explored (\d+ files?(?:, \d+ tasks?)?)(?:, ran (\d+) commands?)?$/.exec(text);
  if (explored) {
    return explored[1].replace(/files?/g, 'dosya').replace(/tasks?/g, 'görev') + ' incelendi' + (explored[2] ? ', ' + explored[2] + ' komut çalıştırıldı' : '');
  }

  const editingFiles = /^Editing (\d+) files?$/.exec(text);
  if (editingFiles) return editingFiles[1] + ' dosya düzenleniyor';

  const editedFiles = /^Edited (\d+) files?$/.exec(text);
  if (editedFiles) return editedFiles[1] + ' dosya düzenlendi';

  const runningCommands = /^Running (\d+) commands?$/.exec(text);
  if (runningCommands) return runningCommands[1] + ' komut çalıştırılıyor';

  const ranCommands = /^Ran (\d+) commands?$/.exec(text);
  if (ranCommands) return ranCommands[1] + ' komut çalıştırıldı';

  const commandAction = /^(Ran|Run|Canceled) ((?:python|node|npm|git|powershell|pwsh|Get-ChildItem|Get-Content|Select-String) .+)$/.exec(text);
  if (commandAction) return ({ Ran: 'Çalıştırıldı: ', Run: 'Çalıştır: ', Canceled: 'İptal edildi: ' }[commandAction[1]]) + commandAction[2];

  const taskAction = /^(Checked|Killed) task (.+)$/.exec(text);
  if (taskAction) return (taskAction[1] === 'Checked' ? 'Görev kontrol edildi: ' : 'Görev sonlandırıldı: ') + taskAction[2];

  const analyzed = /^Analyzed (.+)$/.exec(text);
  if (analyzed) return 'İncelendi: ' + analyzed[1];

  const retry = /^Model unavailable, retrying in (\d+)s \(attempt (\d+)\/(\d+)\)(\.\.\.|…)$/.exec(text);
  if (retry) return 'Model kullanılamıyor; ' + retry[1] + ' saniye sonra yeniden denenecek (deneme ' + retry[2] + '/' + retry[3] + ')' + retry[4];

  const thinkingFor = /^Thinking for (\d+(?:\.\d+)?)s$/.exec(text);
  if (thinkingFor) return thinkingFor[1] + ' saniye düşünüyor';

  const thought = /^Thought for (\d+(?:\.\d+)?)s$/.exec(text);
  if (thought) return thought[1] + ' saniye düşündü';

  const updatedTime = /^Updated (\d{1,2}:\d{2})$/.exec(text);
  if (updatedTime) return 'Güncellendi: ' + updatedTime[1];

  const consentPrefix = /^Yes, I agree to help improve Antigravity by allowing Google to collect and use my\s+Interactions data, subject to the(?=\s|$)/;
  if (consentPrefix.test(text)) {
    return text.replace(consentPrefix, 'Evet, Google’ın etkileşim verilerimi aşağıdaki koşullara tabi olarak toplamasına ve kullanmasına izin vererek Antigravity’nin geliştirilmesine katkıda bulunmayı kabul ediyorum:');
  }

  const updatedDate = /^Updated (\d{1,2} [A-Za-zÇçĞğİıÖöŞşÜü.]+, \d{1,2}:\d{2})$/.exec(text);
  if (updatedDate) return 'Güncellendi: ' + updatedDate[1];

  const baselineQuota = /^Your plan's baseline quota will refresh on (.+?)\.(?: To continue using this model now, enable AI Credit overages\.)?$/.exec(text);
  if (baselineQuota) {
    return 'Planınızın temel kotası ' + baselineQuota[1] + ' tarihinde yenilenecek.' + (text.endsWith('enable AI Credit overages.') ? ' Bu modeli şimdi kullanmaya devam etmek için AI kredisiyle kota aşımını etkinleştirin.' : '');
  }

  if (text === 'tokens (') return 'token (';
  const breakdown = /^Show (\d+) breakdowns?$/.exec(text);
  if (breakdown) return breakdown[1] + ' Ayrıntıyı Göster';

  const tokenBudget = /^([\d.,]+\s*\/\s*[\d.,]+) tokens (\([\d.,]+%\))$/.exec(text);
  if (tokenBudget) return tokenBudget[1] + ' token ' + tokenBudget[2];

  const changedFiles = /^(\d+) files? changed$/.exec(text);
  if (changedFiles) return changedFiles[1] + ' Dosya Değiştirildi';

  const readAll = /^Mark all (\d+) conversations as read$/.exec(text);
  if (readAll) return readAll[1] + ' Konuşmanın Tümünü Okundu Olarak İşaretle';

  const credits = /^Available AI Credits:\s*([\d.,]+)$/.exec(text);
  if (credits) return 'Kullanılabilir AI Kredisi: ' + credits[1];

  if (text === 'tokens)') return 'token)';

  function duration(value) {
    if (!/^(?:\d+\s*(?:days?|hours?|minutes?|seconds?|d|h|m|s)(?:,?\s*|$))+$/.test(value)) return null;
    return value.replace(/(\d+)\s*(days?|hours?|minutes?|seconds?|d|h|m|s)\b/g,
      (_, n, unit) => n + ' ' + ({ d: 'gün', h: 'saat', m: 'dakika', s: 'saniye' }[unit[0]]));
  }

  const weeklyReset = /^Weekly limit, resets in (.+)$/.exec(text);
  if (weeklyReset) {
    const time = duration(weeklyReset[1]);
    if (time) return 'Haftalık limit, ' + time + ' sonra yenilenir';
  }

  let match = /^Resets in (.+)$/.exec(text);
  if (match) {
    const time = duration(match[1]);
    return time ? time + ' sonra yenilenir' : text;
  }

  match = /^You have hit your weekly limit, the 5-hour limit does not currently apply\. Your weekly limit will fully refresh in (.+)\.$/.exec(text);
  if (match) {
    const time = duration(match[1]);
    return time ? 'Haftalık limitinize ulaştınız; beş saatlik limit şu anda geçerli değil. Haftalık limitiniz ' + time + ' sonra tamamen yenilenir.' : text;
  }

  match = /^(Claude (?:Sonnet|Opus) [\d.]+|GPT-OSS \d+B) \((Thinking|Medium|High|Low)\)$/.exec(text);
  if (match) return match[1] + ' (' + ({ Thinking: 'Düşünme', Medium: 'Orta', High: 'Yüksek', Low: 'Düşük' }[match[2]]) + ')';

  match = /^You have used some of your (weekly|5-hour) limit, it will fully refresh in (.+)\.$/.exec(text);
  if (match) {
    const time = duration(match[2]);
    return time ? (match[1] === 'weekly' ? 'Haftalık' : 'Beş saatlik') + ' limitinizin bir kısmını kullandınız. Limit ' + time + ' sonra tamamen yenilenir.' : text;
  }

  match = /^You have hit your 5-hour limit, so the weekly limit does not currently apply\. Your 5-hour limit will refresh in (.+)\.$/.exec(text);
  if (match) {
    const time = duration(match[1]);
    return time ? 'Beş saatlik limitinize ulaştınız; haftalık limit şu anda geçerli değil. Beş saatlik limitiniz ' + time + ' sonra yenilenir.' : text;
  }

  match = /^You have hit your (weekly|5-hour) limit, it (?:will refresh|refreshes) in (.+)\. If on a supported paid plan, you can use AI credits in the interim( or upgrade to a higher tier)?\.$/.exec(text);
  if (match) {
    const time = duration(match[2]);
    return time ? (match[1] === 'weekly' ? 'Haftalık' : 'Beş saatlik') + ' limitinize ulaştınız. Limit ' + time + ' sonra yenilenir. Desteklenen ücretli bir plandaysanız bu sırada AI kredilerini kullanabilirsiniz' + (match[3] ? ' veya daha yüksek bir plana geçebilirsiniz.' : '.') : text;
  }

  match = /^(\(?[\d.,]+) tokens(\)?)$/.exec(text);
  if (match) return match[1] + ' token' + match[2];

  const writingFile = /^Writing (\S+\.[\w-]+)$/.exec(text);
  if (writingFile) return writingFile[1] + ' yazılıyor';

  const stillThinking = /^Still thinking, (\d+) seconds?$/.exec(text);
  if (stillThinking) return stillThinking[1] + ' saniyedir hâlâ düşünüyor';

  const voiceStarted = /^Started voice chat · (\d{1,2}:\d{2})$/.exec(text);
  if (voiceStarted) return 'Sesli sohbet başladı · ' + voiceStarted[1];

  const voiceStopped = /^Stopped voice chat · (\d+h(?: \d+m)?|\d+m(?: \d+s)?|\d+s)$/.exec(text);
  if (voiceStopped) {
    return 'Sesli sohbet durduruldu · ' + voiceStopped[1].replace(/[hms]/g, u => ({ h: ' sa', m: ' dk', s: ' sn' }[u]));
  }

  const uploadedMedia = /^Uploaded Media \((.+)\)$/.exec(text);
  if (uploadedMedia) {
    return 'Yüklenen Medya (' + uploadedMedia[1].replace(/^Today\b/, 'Bugün').replace(/^Yesterday\b/, 'Dün') + ')';
  }

  // v1.4.0: ICU çoğul ve sık görülen i18n şablon kuralları
  const disabledTools = /^(\d+) tools? disabled$/.exec(text);
  if (disabledTools) return disabledTools[1] + ' araç devre dışı';

  const excludedTools = /^(\d+) tools? excluded$/.exec(text);
  if (excludedTools) return excludedTools[1] + ' araç hariç tutuldu';

  const itemsSelected = /^(\d+) items? selected$/.exec(text);
  if (itemsSelected) return itemsSelected[1] + ' öğe seçildi';

  const hiddenHosts = /^(\d+) hidden hosts?$/.exec(text);
  if (hiddenHosts) return hiddenHosts[1] + ' gizli ana bilgisayar';

  const subagentParen = /^\((\d+) subagents?\)$/.exec(text);
  if (subagentParen) return '(' + subagentParen[1] + ' alt ajan)';

  const showMoreSimple = /^Show (\d+) more$/.exec(text);
  if (showMoreSimple) return showMoreSimple[1] + ' tane daha göster';

  const showMoreRemaining = /^Show (\d+) more \((\d+) remaining\)$/.exec(text);
  if (showMoreRemaining) return showMoreRemaining[1] + ' tane daha göster (' + showMoreRemaining[2] + ' kaldı)';

  const showMoreSubagent = /^Show (\d+) more subagents?$/.exec(text);
  if (showMoreSubagent) return showMoreSubagent[1] + ' alt ajan daha göster';

  const plusMoreShowAll = /^\+(\d+) more \(Show all\)$/.exec(text);
  if (plusMoreShowAll) return '+' + plusMoreShowAll[1] + ' daha (Tümünü göster)';

  const bankedResets = /^(\d+) banked resets? available$/.exec(text);
  if (bankedResets) return bankedResets[1] + ' birikmiş sıfırlama kullanılabilir';

  const activeConvs = /^(\d+) active conversations?$/.exec(text);
  if (activeConvs) return activeConvs[1] + ' etkin konuşma';

  const markedRead = /^Marked (\d+) conversations? as read$/.exec(text);
  if (markedRead) return markedRead[1] + ' konuşma okundu olarak işaretlendi';

  const linesAdded = /^(\d+) lines? added$/.exec(text);
  if (linesAdded) return linesAdded[1] + ' satır eklendi';

  const linesRemoved = /^(\d+) lines? removed$/.exec(text);
  if (linesRemoved) return linesRemoved[1] + ' satır silindi';

  const linesAboveHidden = /^… \((\d+) lines? above hidden\)$/.exec(text);
  if (linesAboveHidden) return '… (yukarıda ' + linesAboveHidden[1] + ' satır gizli)';

  const commentCount = /^(\d+) comments?$/.exec(text);
  if (commentCount) return commentCount[1] + ' yorum';

  const reviewComments = /^Review (\d+) comments?$/.exec(text);
  if (reviewComments) return reviewComments[1] + ' yorumu incele';

  const resultCount = /^(\d+) results?$/.exec(text);
  if (resultCount) return resultCount[1] + ' sonuç';

  const conflictCount = /^(\d+) Conflicts?$/.exec(text);
  if (conflictCount) return conflictCount[1] + ' Çakışma';

  const stoppingTasks = /^Stopping (\d+) tasks?$/.exec(text);
  if (stoppingTasks) return stoppingTasks[1] + ' görev durduruluyor';

  const stopSelected = /^Stop (\d+) selected$/.exec(text);
  if (stopSelected) return 'Seçili ' + stopSelected[1] + ' öğeyi durdur';

  const stopItems = /^Stop (\d+) items?\?$/.exec(text);
  if (stopItems) return stopItems[1] + ' öğe durdurulsun mu?';

  const commitChanges = /^Commit (\d+) file changes?$/.exec(text);
  if (commitChanges) return commitChanges[1] + ' dosya değişikliğini commit et';

  const preparingTools = /^Preparing tool calls \((\d+)\)$/.exec(text);
  if (preparingTools) return 'Araç çağrıları hazırlanıyor (' + preparingTools[1] + ')';

  const importedItems = /^Imported (\d+) items? into Antigravity\.$/.exec(text);
  if (importedItems) return importedItems[1] + ' öğe Antigravity’ye içe aktarıldı.';

  const noSettingsMatch = /^No settings match [“"](.+)[”"]$/.exec(text);
  if (noSettingsMatch) return '“' + noSettingsMatch[1] + '” ile eşleşen ayar bulunamadı';

  const openInWs = /^Open in (.+)$/.exec(text);
  if (openInWs && openInWs[1].length <= 80 && !/^(Browser|Terminal|New Tab|New Window)$/.test(openInWs[1])) {
    return openInWs[1] + ' içinde aç';
  }

  const chooseModelFor = /^Choose model for (.+)$/.exec(text);
  if (chooseModelFor) return chooseModelFor[1] + ' için model seç';

  const micToggle = /^(Mute|Unmute) mic \(([^)]+)\)$/.exec(text);
  if (micToggle) return (micToggle[1] === 'Mute' ? 'Mikrofonu kapat (' : 'Mikrofonu aç (') + micToggle[2] + ')';

  const reqRead = /^Requesting permission to read (.+)$/.exec(text);
  if (reqRead) return 'Okuma izni isteniyor: ' + reqRead[1];

  const quotaResetAt = /^Your quota for this model resets at (.+)$/.exec(text);
  if (quotaResetAt) return 'Bu model için kotanız şu saatte sıfırlanır: ' + quotaResetAt[1];

  const importCookiesChrome = /^Import cookies from Chrome \(([^)]+)\)$/.exec(text);
  if (importCookiesChrome) return 'Chrome’dan çerezleri içe aktar (' + importCookiesChrome[1] + ')';

  const mcpPluginFailed = /^The MCP server "([^"]+)" from plugin "([^"]+)" failed to start\.$/.exec(text);
  if (mcpPluginFailed) return '"' + mcpPluginFailed[2] + '" eklentisindeki "' + mcpPluginFailed[1] + '" MCP sunucusu başlatılamadı.';

  const mcpFailed = /^The MCP server "([^"]+)" failed to start\.$/.exec(text);
  if (mcpFailed) return '"' + mcpFailed[1] + '" MCP sunucusu başlatılamadı.';

  const stepsRatio = /^(\d+\/\d+) steps$/.exec(text);
  if (stepsRatio) return stepsRatio[1] + ' adım';

  const timerLabel = /^(\d+)([smh]) timer$/.exec(text);
  if (timerLabel) return timerLabel[1] + ({ s: ' sn', m: ' dk', h: ' sa' }[timerLabel[2]]) + ' zamanlayıcı';

  const timeLeftShort = /^(\d+)([smh]) left$/.exec(text);
  if (timeLeftShort) return timeLeftShort[1] + ({ s: ' sn', m: ' dk', h: ' sa' }[timeLeftShort[2]]) + ' kaldı';

  const waitingTimer = /^Waiting for (\d+)([smh]) timer, (\d+)([smh]) left$/.exec(text);
  if (waitingTimer) {
    const u = { s: ' sn', m: ' dk', h: ' sa' };
    return waitingTimer[1] + u[waitingTimer[2]] + ' zamanlayıcı bekleniyor, ' + waitingTimer[3] + u[waitingTimer[4]] + ' kaldı';
  }

  if (text === 'Explored, ran command') return 'İncelendi, komut çalıştırıldı';
  if (text === 'Explored, ran commands') return 'İncelendi, komutlar çalıştırıldı';

  const msgFrom = /^Message from (.+)$/.exec(text);
  if (msgFrom) return msgFrom[1] + ' tarafından mesaj';

  const convPrefix = /^Conversation: (.+)$/.exec(text);
  if (convPrefix) return 'Konuşma: ' + convPrefix[1];

  const uploadedMediaIdx = /^Uploaded Media (\d+) \((.+)\)$/.exec(text);
  if (uploadedMediaIdx) {
    return 'Yüklenen Medya ' + uploadedMediaIdx[1] + ' (' + uploadedMediaIdx[2].replace(/^Today\b/, 'Bugün').replace(/^Yesterday\b/, 'Dün') + ')';
  }

  // v1.4.2: MCP sunucu ve eklenti şablon kuralları
  const mcpErr = /^MCP error: (.+)$/.exec(text);
  if (mcpErr) return 'MCP hatası: ' + mcpErr[1];

  const mcpAuthPlugin = /^MCP server (.+) requires authentication: sign in to "([^"]+)" in the Accounts section of plugin "([^"]+)"$/.exec(text);
  if (mcpAuthPlugin) {
    return mcpAuthPlugin[1] + ' MCP sunucusu kimlik doğrulaması gerektiriyor: "' + mcpAuthPlugin[3] + '" eklentisinin Hesaplar bölümünden "' + mcpAuthPlugin[2] + '" hesabıyla oturum açın';
  }

  const mcpAuth = /^MCP server (.+) requires authentication$/.exec(text);
  if (mcpAuth) return mcpAuth[1] + ' MCP sunucusu kimlik doğrulaması gerektiriyor';

  const noMcpFound = /^No MCP servers found for [“"](.+)[”"]$/.exec(text);
  if (noMcpFound) return '“' + noMcpFound[1] + '” için MCP sunucusu bulunamadı';

  const errRefreshMcp = /^Error refreshing MCP servers: (.+)$/.exec(text);
  if (errRefreshMcp) return 'MCP sunucuları yenilenirken hata oluştu: ' + errRefreshMcp[1];

  const errRestart = /^Error restarting (.+?): (.+)$/.exec(text);
  if (errRestart) return errRestart[1] + ' yeniden başlatılırken hata oluştu: ' + errRestart[2];

  const failTurnOn = /^Failed to turn on (.+?): (.+)$/.exec(text);
  if (failTurnOn) return failTurnOn[1] + ' etkinleştirilemedi: ' + failTurnOn[2];

  const failAddServer = /^Failed to add server: (.+)$/.exec(text);
  if (failAddServer) return 'Sunucu eklenemedi: ' + failAddServer[1];

  const addedFailedStart = /^Added (.+), but it failed to start$/.exec(text);
  if (addedFailedStart) return addedFailedStart[1] + ' eklendi ancak başlatılamadı';

  const errToggleTool = /^Error toggling tool: (.+)$/.exec(text);
  if (errToggleTool) return 'Araç durumu değiştirilirken hata oluştu: ' + errToggleTool[1];

  const updatedPlugins = /^Updated (\d+) plugins?$/.exec(text);
  if (updatedPlugins) return updatedPlugins[1] + ' eklenti güncellendi';

  const pluginInstalled = /^Plugin installed: (.+)$/.exec(text);
  if (pluginInstalled) return 'Eklenti kuruldu: ' + pluginInstalled[1];

  const pluginsEnvOffline = /^Plugins environment: (.+) \(Offline\)$/.exec(text);
  if (pluginsEnvOffline) return 'Eklenti ortamı: ' + pluginsEnvOffline[1] + ' (Çevrimdışı)';

  const pluginsEnv = /^Plugins environment: (.+)$/.exec(text);
  if (pluginsEnv) return 'Eklenti ortamı: ' + pluginsEnv[1];

  const pluginsDot = /^Plugins · (.+)$/.exec(text);
  if (pluginsDot) return 'Eklentiler · ' + pluginsDot[1];

  const pluginsIn = /^Plugins in (.+)$/.exec(text);
  if (pluginsIn) return pluginsIn[1] + ' bölümündeki eklentiler';

  const pluginPrefix = /^Plugin: (.+)$/.exec(text);
  if (pluginPrefix) return 'Eklenti: ' + pluginPrefix[1];

  const toolPrefix = /^Tool: (.+)$/.exec(text);
  if (toolPrefix) return 'Araç: ' + toolPrefix[1];

  const commandPrefix = /^Command: (.+)$/.exec(text);
  if (commandPrefix) return 'Komut: ' + commandPrefix[1];

  const signInTo = /^Sign in to (.+)$/.exec(text);
  if (signInTo && signInTo[1].length <= 60) return signInTo[1] + ' ile oturum aç';

  const signedInAs = /^Signed in: (.+)$/.exec(text);
  if (signedInAs) return 'Oturum açıldı: ' + signedInAs[1];

  const finishSignIn = /^Finish signing in to (.+) in your browser\.$/.exec(text);
  if (finishSignIn) return finishSignIn[1] + ' için oturum açmayı tarayıcınızda tamamlayın.';

  const needsSignIn = /^(.+) needs you to sign in before it can be used\.$/.exec(text);
  if (needsSignIn) return needsSignIn[1] + ' kullanılabilmesi için önce oturum açmanız gerekiyor.';

  const managedByPlugin = /^Managed by the (.+) plugin$/.exec(text);
  if (managedByPlugin) return managedByPlugin[1] + ' eklentisi tarafından yönetilir';

  const moreActionsFor = /^More actions for (.+)$/.exec(text);
  if (moreActionsFor) return moreActionsFor[1] + ' için diğer işlemler';

  const serverNotInConfig = /^Server "([^"]+)" not found in config$/.exec(text);
  if (serverNotInConfig) return '"' + serverNotInConfig[1] + '" sunucusu yapılandırmada bulunamadı';

  // v1.4.3: Antigravity v2.43.0 dinamik şablon kuralları
  const pluginsCount = /^Plugins \((\d+)\)$/.exec(text);
  if (pluginsCount) return 'Eklentiler (' + pluginsCount[1] + ')';

  const autoUpdatedCount = /^(\d+) auto-updated$/.exec(text);
  if (autoUpdatedCount) return autoUpdatedCount[1] + ' otomatik güncellendi';

  const importedSimple = /^Imported (\d+) items?\.$/.exec(text);
  if (importedSimple) return importedSimple[1] + ' öğe içe aktarıldı.';

  const imageCount = /^(\d+) images?$/.exec(text);
  if (imageCount) return imageCount[1] + ' görsel';

  const runningSimple = /^(\d+) running$/.exec(text);
  if (runningSimple) return runningSimple[1] + ' çalışıyor';

  const questionOf = /^Question (\d+) of (\d+)$/.exec(text);
  if (questionOf) return 'Soru ' + questionOf[1] + ' / ' + questionOf[2];

  const yourPlan = /^Your plan: (.+)$/.exec(text);
  if (yourPlan) return 'Planınız: ' + yourPlan[1];

  const managedByOrg = /^Managed by (.+)$/.exec(text);
  if (managedByOrg && !/^the .+ plugin$/.test(managedByOrg[1]) && managedByOrg[1].length <= 80) {
    return managedByOrg[1] + ' tarafından yönetilir';
  }

  const quotaReached = /^Your quota for (.+?) has been reached\. Switch to another available model to continue\.$/.exec(text);
  if (quotaReached) {
    return quotaReached[1] + ' için kotanıza ulaştınız. Devam etmek için kullanılabilir başka bir modele geçin.';
  }

  const quotaModelResets = /^Your quota for (.+?) resets at (.+)\.$/.exec(text);
  if (quotaModelResets) {
    return quotaModelResets[1] + ' için kotanız şu saatte sıfırlanır: ' + quotaModelResets[2] + '.';
  }

  const marketplaceNotSynced = /^(.+) has not synced yet\. Its plugins show up here once it has\.$/.exec(text);
  if (marketplaceNotSynced) {
    return marketplaceNotSynced[1] + ' henüz eşitlenmedi. Eşitlendiğinde eklentileri burada görünecektir.';
  }

  const noSitesMatch = /^No sites match [“"](.+)[”"]\.$/.exec(text);
  if (noSitesMatch) return '“' + noSitesMatch[1] + '” ile eşleşen site bulunamadı.';

  const searchMarketplace = /^Search for "([^"]+)" in the Marketplace$/.exec(text);
  if (searchMarketplace) return 'Eklenti Pazarı’nda "' + searchMarketplace[1] + '" ara';

  const moveConv = /^Move this conversation to "([^"]+)"\?$/.exec(text);
  if (moveConv) return 'Bu konuşma "' + moveConv[1] + '" projesine taşınsın mı?';

  const authAs = /^Authenticated as (.+)$/.exec(text);
  if (authAs) return authAs[1] + ' olarak doğrulandı';

  const expiresIn = /^Expires in (.+)$/.exec(text);
  if (expiresIn) {
    const time = duration(expiresIn[1]);
    return (time ? time : expiresIn[1]) + ' içinde süresi dolar';
  }

  const openSubagent = /^Open Subagent: (.+) \(([^)]+)\)$/.exec(text);
  if (openSubagent) return 'Alt Ajanı Aç: ' + openSubagent[1] + ' (' + openSubagent[2] + ')';

  return text;
}

module.exports = { translateDynamic };
