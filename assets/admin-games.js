(() => {
  'use strict';
  const $ = s => document.querySelector(s), core = window.TEDKOD;
  const names = {pattern: 'Örüntü Avcısı', maze: 'Robot Rotası', matrix: 'Mantık Matrisi'};
  const state = {items: [], epoch: 0, userId: null, loggingOut: false};
  let observedClient = null, observedUserId = null, authSubscription = null;
  const current = epoch => epoch === state.epoch;
  const show = (el, yes) => { el.hidden = !yes; };
  const message = (target, msg) => { target.textContent = msg; show(target, Boolean(msg)); };
  const textCell = (tr, content) => { const td = document.createElement('td'); td.textContent = String(content ?? ''); tr.append(td); return td; };
  const formatDate = value => new Date(value).toLocaleString('tr-TR', {timeZone: 'Europe/Istanbul', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'});

  function clearSensitive() {
    state.epoch++; state.items = []; state.userId = null;
    $('#game-rows').replaceChildren();
    ['game-total', 'game-pending', 'game-approved'].forEach(id => { $('#' + id).textContent = '0'; });
    $('#game-search').value = ''; $('#game-filter').value = 'all';
    $('#game-password').value = ''; $('#game-email').value = '';
    message($('#game-error'), ''); show($('#game-empty'), false);
  }
  function screen(authorized) {
    if (!authorized) clearSensitive();
    show($('#game-login'), !authorized); show($('#game-dashboard'), authorized); show($('#game-logout'), authorized);
  }
  function client() {
    const db = core.client();
    if (db !== observedClient) {
      authSubscription?.unsubscribe(); observedClient = db; observedUserId = null;
      const subscription = db.auth.onAuthStateChange((event, session) => {
        if (observedClient !== db) return;
        const userId = session?.user?.id || null, previousId = observedUserId;
        if (userId || event === 'SIGNED_OUT' || event === 'TOKEN_REFRESHED') observedUserId = userId;
        if (event === 'SIGNED_OUT' || (event === 'TOKEN_REFRESHED' && !session) || (previousId && userId && previousId !== userId) || (state.userId && userId && state.userId !== userId)) screen(false);
      });
      authSubscription = subscription.data.subscription;
    }
    return db;
  }
  async function checkTeacher(db = client(), epoch = state.epoch) {
    const {data: {user}, error} = await db.auth.getUser();
    if (!current(epoch)) throw new Error('SESSION_CHANGED');
    if (error || !user || (observedUserId && observedUserId !== user.id)) throw new Error('AUTH_REQUIRED');
    const role = await db.from('teacher_accounts').select('user_id').eq('user_id', user.id).maybeSingle();
    if (!current(epoch)) throw new Error('SESSION_CHANGED');
    if (role.error || !role.data || (observedUserId && observedUserId !== user.id) || (state.userId && state.userId !== user.id)) throw new Error('AUTH_REQUIRED');
    return user;
  }
  function render() {
    const all = state.items;
    $('#game-total').textContent = all.length;
    $('#game-pending').textContent = all.filter(x => !x.approved).length;
    $('#game-approved').textContent = all.filter(x => x.approved).length;
    const term = $('#game-search').value.trim().toLocaleLowerCase('tr-TR'), filter = $('#game-filter').value;
    const rows = all.filter(x => (filter === 'all' || (filter === 'approved' ? x.approved : !x.approved)) && (!term || `${x.full_name} ${x.grade}/${x.section}`.toLocaleLowerCase('tr-TR').includes(term)));
    const tbody = $('#game-rows'); tbody.replaceChildren(); show($('#game-empty'), !rows.length);
    rows.forEach(item => {
      const tr = document.createElement('tr');
      textCell(tr, item.full_name); textCell(tr, `${item.grade}/${item.section}`); textCell(tr, Object.hasOwn(names, item.game_id) ? names[item.game_id] : item.game_id);
      textCell(tr, item.score); textCell(tr, item.play_name); textCell(tr, formatDate(item.created_at));
      const actions = textCell(tr, '');
      const approve = document.createElement('button'); approve.type = 'button'; approve.textContent = item.approved ? 'Onayı kaldır' : 'Onayla ✓';
      if (item.approved) approve.className = 'remove';
      approve.addEventListener('click', () => updateApproval(item.id, !item.approved)); actions.append(approve);
      const del = document.createElement('button'); del.type = 'button'; del.className = 'remove'; del.textContent = 'Kaydı sil';
      del.addEventListener('click', () => deleteEntry(item)); actions.append(del); tbody.append(tr);
    });
  }
  async function load(epoch = state.epoch) {
    const db = client(), user = await checkTeacher(db, epoch);
    state.userId = user.id;
    const response = await db.from('arena_winners').select('id,created_at,game_id,play_name,full_name,grade,section,score,approved').order('created_at', {ascending: false}).limit(3000);
    if (!current(epoch)) return false;
    if (response.error) throw response.error;
    state.items = response.data || []; message($('#game-error'), ''); render(); return true;
  }
  function operationError(error, epoch) {
    if (!current(epoch)) return;
    if (/AUTH_REQUIRED/.test(error.message)) screen(false);
    else message($('#game-error'), core.message(error));
  }
  async function updateApproval(id, approved) {
    if (!state.userId || state.loggingOut) return;
    const epoch = state.epoch;
    try {
      const db = client(); await checkTeacher(db, epoch);
      const res = await db.from('arena_winners').update({approved}).eq('id', id).select('id');
      if (!current(epoch)) return;
      if (res.error) throw res.error;
      if (!res.data?.length) throw new Error('AUTH_REQUIRED');
      await load(epoch);
    } catch (error) { operationError(error, epoch); }
  }
  async function deleteEntry(item) {
    if (!state.userId || state.loggingOut || !confirm(`${item.full_name} öğrencisinin ${names[item.game_id] || 'oyun'} kaydını kalıcı olarak silmek istiyor musun?`)) return;
    const epoch = state.epoch;
    try {
      const db = client(); await checkTeacher(db, epoch);
      const res = await db.from('arena_winners').delete().eq('id', item.id).select('id');
      if (!current(epoch)) return;
      if (res.error) throw res.error;
      if (!res.data?.length) throw new Error('AUTH_REQUIRED');
      await load(epoch);
    } catch (error) { operationError(error, epoch); }
  }
  async function logOut() {
    if (state.loggingOut) return;
    state.loggingOut = true; screen(false); observedClient = null; observedUserId = null; authSubscription?.unsubscribe(); authSubscription = null;
    const button = $('#game-login-form button'); button.disabled = true;
    const result = await core.signOut();
    if (result.error || !result.localCleared) message($('#game-login-error'), result.localCleared ? 'Bu cihazdaki oturum temizlendi. Bağlantı nedeniyle sunucudaki oturum kapatma işlemi doğrulanamadı.' : 'Öğrenci bilgileri ekrandan temizlendi. Tarayıcı oturum verilerini silmeye izin vermedi; bu sekmeyi kapatın.');
    state.loggingOut = false; button.disabled = false;
  }

  $('#game-search').addEventListener('input', render);
  $('#game-filter').addEventListener('change', render);
  $('#game-refresh').addEventListener('click', async () => { if (!state.userId || state.loggingOut) return; const epoch = state.epoch; try { await load(epoch); } catch (error) { operationError(error, epoch); } });
  $('#game-login-form').addEventListener('submit', async event => {
    event.preventDefault(); if (state.loggingOut) return;
    message($('#game-login-error'), '');
    const button = event.target.querySelector('button'); button.disabled = true;
    const epoch = ++state.epoch;
    try {
      const db = client();
      const response = await db.auth.signInWithPassword({email: $('#game-email').value.trim(), password: $('#game-password').value});
      if (!current(epoch)) return;
      if (response.error) throw response.error;
      if (await load(epoch)) { $('#game-password').value = ''; screen(true); }
    } catch (error) {
      if (!current(epoch)) return;
      const text = core.message(error); await logOut(); message($('#game-login-error'), text);
    } finally { $('#game-password').value = ''; button.disabled = false; }
  });
  $('#game-logout').addEventListener('click', logOut);
  if (!core?.configured || !window.supabase) {
    message($('#game-login-error'), 'Çevrimiçi bağlantı yüklenemedi. config.js ve internet bağlantısını kontrol edin.');
    $('#game-login-form button').disabled = true; return;
  }
  (async () => { const epoch = state.epoch; try { if (await load(epoch)) screen(true); } catch { if (current(epoch)) screen(false); } })();
})();
