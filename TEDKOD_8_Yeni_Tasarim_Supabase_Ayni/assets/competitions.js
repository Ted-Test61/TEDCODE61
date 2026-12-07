/* TEDKOD competition directory. Editorial data; follow preferences stay on this device. */
(() => {
  'use strict';
  const zone = 'Europe/Istanbul';
  const storageKey = 'tedkod:followed-competitions:v1';
  const day = 86400000;
  const formatDate = (value, options = {}) => new Intl.DateTimeFormat('tr-TR', {timeZone: zone, day: 'numeric', month: 'long', year: 'numeric', ...options}).format(value);

  function parseDate(value, endOfDay = false) {
    if (typeof value !== 'string') return null;
    const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
    if (!dateOnly && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?(?:Z|[+-]\d{2}:\d{2})$/.test(value)) return null;
    const calendarDate = new Date(`${value.slice(0, 10)}T12:00:00Z`);
    if (!Number.isFinite(calendarDate.getTime()) || calendarDate.toISOString().slice(0, 10) !== value.slice(0, 10)) return null;
    const parsed = new Date(dateOnly ? `${value}T${endOfDay ? '23:59:59' : '00:00:00'}+03:00` : value);
    return Number.isFinite(parsed.getTime()) ? parsed : null;
  }

  const exactDeadline = value => typeof value === 'string' && value.includes('T') ? parseDate(value) : null;

  function temporal(item, now = new Date()) {
    const deadline = exactDeadline(item.deadline);
    if (deadline) {
      if (now.getTime() >= deadline.getTime()) return {key: 'closed', label: 'Başvuru sona erdi', deadline, countdown: 'Son başvuru tarihi geçti'};
      const opening = parseDate(item.applicationOpen);
      const remaining = deadline.getTime() - now.getTime();
      const days = Math.floor(remaining / day), hours = Math.floor(remaining % day / 3600000), minutes = Math.floor(remaining % 3600000 / 60000);
      const countdown = days > 0 ? `${days} gün ${hours} saat kaldı` : hours > 0 ? `${hours} saat ${minutes} dakika kaldı` : minutes > 0 ? `${minutes} dakika kaldı` : 'Son bir dakika';
      if (opening && now < opening) return {key: 'upcoming', label: 'Başvuru dönemi yaklaşıyor', deadline, countdown: `${formatDate(opening)} tarihinde başlıyor`};
      return {key: 'open', label: 'Başvuru dönemi', deadline, countdown};
    }
    const eventStart = parseDate(item.eventStart), eventEnd = parseDate(item.eventEnd, true);
    if (eventStart) {
      if ((eventEnd || eventStart).getTime() < now.getTime()) return {key: 'closed', label: 'Etkinlik dönemi sona erdi', deadline: null, countdown: 'Bu tarihler etkinlik dönemine aittir'};
      return {key: 'event', label: now < eventStart ? 'Etkinlik takvimi yayımlandı' : 'Etkinlik dönemi', deadline: null, countdown: 'Son başvuru tarihi doğrulanmadı'};
    }
    return {key: 'watch', label: item.statusLabel || 'Takvim doğrulanmayı bekliyor', deadline: null, countdown: ''};
  }

  function safeURL(value) {
    try {const u = new URL(value);return u.protocol === 'https:' ? u.href : null;} catch {return null;}
  }

  const escapeICS = value => String(value).replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');
  const utcStamp = value => value.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  function foldICS(line) {
    const encoder = new TextEncoder();
    let current = '', bytes = 0;
    const lines = [];
    for (const character of line) {
      const width = encoder.encode(character).length;
      if (bytes + width > 75) {lines.push(current);current = ' ';bytes = 1;}
      current += character;bytes += width;
    }
    lines.push(current);
    return lines.join('\r\n');
  }

  function makeICS(item, now = new Date()) {
    const deadline = exactDeadline(item.deadline), url = safeURL(item.sourceURL);
    if (!deadline || !url) return null;
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//TEDKOD//Yarisma Takvimi//TR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT', `UID:tedkod-${item.id}-deadline@konferanstakip.com`, `DTSTAMP:${utcStamp(now)}`, `DTSTART:${utcStamp(deadline)}`, `SUMMARY:${escapeICS(`${item.shortTitle || item.title} — Son başvuru`)}`, `DESCRIPTION:${escapeICS(`Son başvuru hatırlatıcısı. Başvuru bu takvim kaydıyla yapılmaz. Güncel koşulları ve olası tarih değişikliklerini resmî duyurudan kontrol et.\n${url}`)}`, `URL:${url}`, 'STATUS:CONFIRMED', 'TRANSP:TRANSPARENT', 'END:VEVENT', 'END:VCALENDAR'];
    return lines.map(foldICS).join('\r\n') + '\r\n';
  }

  const normalizeText = value => String(value || '').toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
  const categoryGroup = value => normalizeText(value).includes('robotik') ? 'Robotik' : normalizeText(value).includes('arastirma') ? 'Araştırma projeleri' : 'Teknoloji ve inovasyon';
  // Pure helpers allow offline date/calendar verification without a DOM or network.
  if (typeof module === 'object' && module.exports) {module.exports = {parseDate, temporal, safeURL, escapeICS, foldICS, makeICS, normalizeText, categoryGroup};return;}

  function init() {
    const root = document.querySelector('.competitions-main');
    if (!root) return;
    const $ = id => document.getElementById(id);
    const state = {items: [], followed: new Set(), tab: 'all', query: '', category: 'all', status: 'all', storageAvailable: true, loading: false, loaded: false};
    const nodes = new Map();
    let requestId = 0;

    function storageNotice() {
      const notice = $('comp-storage-note');
      notice.hidden = state.storageAvailable;
      notice.textContent = 'Tarayıcı depolaması kullanılamıyor. Takip listen bu sayfa açıkken tutulur; sayfayı kapatınca kaybolabilir.';
    }

    try {
      const saved = JSON.parse(window.localStorage.getItem(storageKey) || '[]');
      if (Array.isArray(saved)) state.followed = new Set(saved.filter(id => typeof id === 'string' && /^[a-z0-9_-]{1,100}$/.test(id)));
    } catch {state.storageAvailable = false;}
    storageNotice();

    function saveFollowed() {
      try {window.localStorage.setItem(storageKey, JSON.stringify([...state.followed]));state.storageAvailable = true;}
      catch {state.storageAvailable = false;}
      storageNotice();
    }

    function make(tag, className, text) {
      const el = document.createElement(tag);
      if (className) el.className = className;
      if (text !== undefined) el.textContent = text;
      return el;
    }

    function icon(kind) {
      const paths = {
        bookmark: '<path d="M6 4h12v17l-6-4-6 4V4Z"/>',
        calendar: '<rect x="4" y="6" width="16" height="15" rx="2"/><path d="M8 3v5M16 3v5M4 11h16M8 15h3M8 18h3"/>',
        people: '<path d="M4 21v-2a5 5 0 0 1 10 0v2M15 4a4 4 0 0 1 0 8M17 16a4 4 0 0 1 3 4v1"/><circle cx="9" cy="7" r="4"/>',
        category: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M17.5 14v7M14 17.5h7"/>'
      };
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');svg.setAttribute('fill', 'none');svg.setAttribute('stroke', 'currentColor');svg.setAttribute('stroke-width', '1.7');svg.setAttribute('stroke-linecap', 'round');svg.setAttribute('stroke-linejoin', 'round');svg.setAttribute('aria-hidden', 'true');
      // Only these static, local icon paths enter SVG markup. Editorial data uses textContent.
      svg.innerHTML = paths[kind] || paths.category;
      return svg;
    }

    function externalLink(label, url, className) {
      const link = make('a', className, label);
      link.href = url;link.target = '_blank';link.rel = 'noopener noreferrer';
      link.append(make('span', 'comp-sr-only', ' (yeni sekmede açılır)'));
      return link;
    }

    function downloadCalendar(item) {
      const content = makeICS(item);
      if (!content) return;
      const url = URL.createObjectURL(new Blob([content], {type: 'text/calendar;charset=utf-8'}));
      const link = document.createElement('a');
      link.href = url;link.download = `TEDKOD_${item.id}_son-basvuru.ics`;
      document.body.append(link);link.click();link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    }

    function card(item) {
      const article = make('article', 'comp-card');
      article.dataset.compId = item.id;
      const top = make('div', 'comp-card-top');
      const category = make('span', 'comp-category');category.append(icon('category'), document.createTextNode(item.category));
      const follow = make('button', 'comp-follow');follow.type = 'button';follow.dataset.action = 'follow';
      const followLabel = make('span', '', 'Takip et');follow.append(icon('bookmark'), followLabel);
      follow.addEventListener('click', () => {
        if (state.followed.has(item.id)) state.followed.delete(item.id); else state.followed.add(item.id);
        saveFollowed();render();
        if (article.isConnected && !article.hidden) follow.focus({preventScroll: true});
        else $('comp-tab-followed').focus({preventScroll: true});
      });
      top.append(category, follow);
      const organizer = make('p', 'comp-organizer', `${item.organizer}${item.season ? ' · ' + item.season : ''}`);
      const title = make('h2', '', item.title);
      title.id = `comp-title-${item.id}`;
      article.setAttribute('aria-labelledby', title.id);
      const description = make('p', 'comp-description', item.description);
      const eligibility = make('div', 'comp-eligibility');
      const eligibleText = make('p');eligibleText.append(make('strong', '', item.levelLabel || 'Katılım koşullarını kontrol et'));
      eligibility.append(icon('people'), eligibleText);
      const calendar = make('div', 'comp-calendar');
      const dateLabel = make('span', 'comp-date-label');
      const dateText = make('strong', 'comp-date');
      const qualifier = make('p', 'comp-date-qualifier');
      const statusRow = make('div', 'comp-state-row');
      const badge = make('span', 'comp-status');
      const countdown = make('span', 'comp-countdown');
      statusRow.append(badge, countdown);calendar.append(dateLabel, dateText, qualifier, statusRow);
      const details = make('details', 'comp-details');
      details.append(make('summary', '', 'Katılım koşulları ve tarih notu'));
      const eligibilityFull = make('p', '', item.eligibility || 'Katılım koşulları için resmî duyuruyu incele.');
      const verification = make('p', '', item.verificationNote || 'Başvurmadan önce resmî duyuruyu kontrol et.');
      details.append(eligibilityFull, verification);
      const calendarURL = safeURL(item.calendarURL);
      if (calendarURL) details.append(externalLink('Resmî turnuva takvimi', calendarURL, 'comp-detail-link'));
      const actions = make('div', 'comp-card-actions');
      actions.append(externalLink('Resmî duyuru', item.sourceURL, 'button'));
      const ics = make('button', 'comp-ics');ics.type = 'button';ics.append(icon('calendar'), document.createTextNode('Takvime ekle'));ics.addEventListener('click', () => downloadCalendar(item));
      ics.setAttribute('aria-label', `${item.shortTitle || item.title} son başvurusunu takvime ekle`);actions.append(ics);
      const verified = parseDate(item.verifiedAt);
      const updated = make('p', 'comp-updated', verified ? `Kaynak kontrolü: ${formatDate(verified)}` : 'Resmî kaynağı kontrol et');
      article.append(top, organizer, title, description, eligibility, calendar, details, actions, updated);
      nodes.set(item.id, {article, follow, followLabel, dateLabel, dateText, qualifier, badge, countdown, ics});
      return article;
    }

    function updateCard(item, now) {
      const node = nodes.get(item.id), dateState = temporal(item, now);
      node.article.classList.toggle('is-open', dateState.key === 'open');
      node.article.dataset.status = dateState.key;
      node.badge.textContent = dateState.label;node.badge.dataset.status = dateState.key;
      node.countdown.textContent = dateState.countdown;
      const followed = state.followed.has(item.id);
      node.follow.setAttribute('aria-pressed', String(followed));
      node.follow.setAttribute('aria-label', `${item.shortTitle || item.title}: ${followed ? 'takibi bırak' : 'takip et'}`);
      node.followLabel.textContent = followed ? 'Takip ediliyor' : 'Takip et';
      if (dateState.deadline) {
        node.dateLabel.textContent = 'Son başvuru';
        node.dateText.textContent = `${formatDate(dateState.deadline)} · ${new Intl.DateTimeFormat('tr-TR', {timeZone: zone, hour: '2-digit', minute: '2-digit', hour12: false}).format(dateState.deadline)} TSİ`;
        node.qualifier.textContent = 'Türkiye saati · Başvuru son tarihi';
      } else if (parseDate(item.eventStart)) {
        node.dateLabel.textContent = 'Etkinlik dönemi';
        node.dateText.textContent = item.dateLabel || `${formatDate(parseDate(item.eventStart))}${item.eventEnd ? ' – ' + formatDate(parseDate(item.eventEnd)) : ''}`;
        node.qualifier.textContent = 'Bu tarihler başvuru son tarihi değildir.';
      } else {
        node.dateLabel.textContent = 'Yeni dönem';
        node.dateText.textContent = item.dateLabel || 'Takvim doğrulanmayı bekliyor';
        node.qualifier.textContent = 'Tarih kesinleştiğinde resmî duyuruda yayımlanır.';
      }
      node.ics.hidden = !dateState.deadline || dateState.key === 'closed';
      return dateState;
    }

    function render() {
      if (!state.loaded) return;
      const now = new Date(), query = normalizeText(state.query);
      let visible = 0;
      for (const item of state.items) {
        const dateState = updateCard(item, now);
        const text = normalizeText([item.title, item.organizer, item.category, item.description, item.eligibility, ...(item.topics || [])].join(' '));
        const matches = (state.tab !== 'followed' || state.followed.has(item.id)) && (state.category === 'all' || state.category === item.filterCategory) && (state.status === 'all' || state.status === dateState.key) && (!query || text.includes(query));
        nodes.get(item.id).article.hidden = !matches;
        if (matches) visible++;
      }
      const followingCount = state.items.filter(item => state.followed.has(item.id)).length;
      $('comp-all-count').textContent = String(state.items.length);
      $('comp-followed-count').textContent = String(followingCount);
      $('comp-result-count').textContent = `${visible} yarışma gösteriliyor${state.tab === 'followed' ? ' · Takip listen' : ''}`;
      $('comp-empty').hidden = visible !== 0;
      $('comp-cards').hidden = visible === 0;
      const noFollowed = state.tab === 'followed' && followingCount === 0;
      $('comp-empty-title').textContent = noFollowed ? 'Henüz takip ettiğin bir yarışma yok.' : 'Bu filtrelere uygun yarışma bulunamadı.';
      $('comp-empty-text').textContent = noFollowed ? 'İlgini çeken yarışmaların üzerindeki Takip et düğmesine basabilirsin.' : 'Farklı bir kelime ara veya filtreleri temizle.';
      $('comp-reset').textContent = noFollowed ? 'Tüm yarışmaları göster' : 'Filtreleri temizle';
    }

    function setTab(value, focus = false) {
      state.tab = value;
      document.querySelectorAll('[data-comp-tab]').forEach(button => {const active = button.dataset.compTab === value;button.setAttribute('aria-selected', String(active));button.tabIndex = active ? 0 : -1;if (active && focus) button.focus();});
      $('comp-results').setAttribute('aria-labelledby', value === 'all' ? 'comp-tab-all' : 'comp-tab-followed');
      render();
    }

    async function load() {
      if (state.loading) return;
      state.loading = true;
      const id = ++requestId;
      $('comp-loading').hidden = false;$('comp-load-error').hidden = true;$('comp-empty').hidden = true;
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 12000);
      try {
        const dataURL = new URL(root.dataset.competitionsSrc, window.location.href);
        if (dataURL.origin !== window.location.origin) throw new Error('Unexpected data origin');
        const response = await fetch(dataURL.href, {signal: controller.signal, credentials: 'same-origin'});
        if (!response.ok) throw new Error('Data unavailable');
        const data = await response.json();
        if (!Array.isArray(data.competitions)) throw new Error('Invalid data');
        const ids = new Set();
        const items = data.competitions.filter(item => item && typeof item.id === 'string' && /^[a-z0-9_-]{1,100}$/.test(item.id) && typeof item.title === 'string' && typeof item.category === 'string' && safeURL(item.sourceURL)).filter(item => {if (ids.has(item.id)) return false;ids.add(item.id);return true;}).map(item => ({...item, sourceURL: safeURL(item.sourceURL), filterCategory: categoryGroup(item.category)}));
        if (id !== requestId) return;
        state.items = items;state.loaded = true;nodes.clear();
        $('comp-cards').replaceChildren(...items.map(card));
        const categories = [...new Set(items.map(item => item.filterCategory))].sort((a, b) => a.localeCompare(b, 'tr'));
        const categorySelect = $('comp-category');categorySelect.replaceChildren(make('option', '', 'Tüm alanlar'));categorySelect.firstElementChild.value = 'all';
        categories.forEach(value => {const option = make('option', '', value);option.value = value;categorySelect.append(option);});
        if (state.category !== 'all' && !categories.includes(state.category)) state.category = 'all';
        categorySelect.value = state.category;
        const verified = parseDate(data.verifiedAt);
        $('comp-verified').textContent = `${verified ? 'Son kontrol: ' + formatDate(verified) + ' · ' : ''}Başvurmadan önce resmî duyuruyu kontrol et.`;
        $('comp-source-note').textContent = 'Bu rehber kontrol tarihi itibarıyla hazırlanmıştır; otomatik güncellenmez. Tarihler ve katılım koşulları değişebilir. Başvuru için resmî duyuruyu esas al.';
        render();
      } catch {
        if (id !== requestId) return;
        $('comp-load-error').hidden = false;$('comp-cards').hidden = true;$('comp-result-count').textContent = '';
        $('comp-verified').textContent = 'Takvim bilgileri şu anda alınamıyor.';
      } finally {
        window.clearTimeout(timeout);
        if (id === requestId) {state.loading = false;$('comp-loading').hidden = true;}
      }
    }

    $('comp-search').addEventListener('input', event => {state.query = event.target.value;render();});
    $('comp-category').addEventListener('change', event => {state.category = event.target.value;render();});
    $('comp-status').addEventListener('change', event => {state.status = event.target.value;render();});
    const tabs = [...document.querySelectorAll('[data-comp-tab]')];
    tabs.forEach((button, index) => {button.addEventListener('click', () => setTab(button.dataset.compTab));button.addEventListener('keydown', event => {if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;event.preventDefault();const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;setTab(tabs[next].dataset.compTab, true);});});
    $('comp-reset').addEventListener('click', () => {state.query = '';state.category = 'all';state.status = 'all';$('comp-search').value = '';$('comp-category').value = 'all';$('comp-status').value = 'all';setTab('all', true);});
    $('comp-retry').addEventListener('click', load);
    window.addEventListener('storage', event => {if (event.key !== storageKey) return;try {const values = JSON.parse(event.newValue || '[]');if (Array.isArray(values)) {state.followed = new Set(values.filter(value => typeof value === 'string' && /^[a-z0-9_-]{1,100}$/.test(value)));render();}} catch {}});
    document.addEventListener('visibilitychange', () => {if (!document.hidden) render();});
    window.setInterval(() => {if (!document.hidden) render();}, 60000);
    load();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once: true});else init();
})();
