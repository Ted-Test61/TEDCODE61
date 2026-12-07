(() => {
  'use strict';
  let reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  try { reduced = reduced || localStorage.getItem('tedkod_reduce_motion') === '1'; } catch (_) { /* Optional presentation preference. */ }
  document.documentElement.dataset.motion = reduced ? 'reduced' : 'full';
  const menuButton = document.getElementById('menu-toggle');
  const navigation = document.getElementById('main-navigation');
  function closeMenu(returnFocus = false) {
    if (!menuButton || !navigation) return;
    navigation.classList.remove('is-open');
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Menüyü aç');
    if (returnFocus) menuButton.focus();
  }
  if (menuButton && navigation) {
    menuButton.addEventListener('click', () => {
      const open = menuButton.getAttribute('aria-expanded') !== 'true';
      navigation.classList.toggle('is-open', open);
      menuButton.setAttribute('aria-expanded', String(open));
      menuButton.setAttribute('aria-label', open ? 'Menüyü kapat' : 'Menüyü aç');
    });
    navigation.addEventListener('click', event => { if (event.target.closest('a')) closeMenu(); });
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') closeMenu(true); });
    document.addEventListener('click', event => { if (!event.target.closest('.site-header')) closeMenu(); });
    const large = window.matchMedia('(min-width: 901px)');
    if (large.addEventListener) large.addEventListener('change', event => { if (event.matches) closeMenu(); });
  }

  function updateDeadline() {
    const stamp = Date.parse(window.TEDKOD_CONFIG?.deadline || '');
    if (!Number.isFinite(stamp)) return;
    const remaining = stamp - Date.now();
    const date = new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'long', weekday: 'long' }).format(stamp);
    document.querySelectorAll('[data-deadline-date]').forEach(node => { node.textContent = date; });
    document.querySelectorAll('[data-deadline-short]').forEach(node => {
      node.classList.toggle('is-closed', remaining <= 0);
      node.textContent = remaining <= 0 ? 'Süre tamamlandı' : remaining >= 86400000 ? `${Math.floor(remaining / 86400000)} gün kaldı` : `${Math.max(1, Math.ceil(remaining / 3600000))} saat kaldı`;
    });
    if (remaining <= 0) document.querySelectorAll('[data-apply-cta]').forEach(node => { node.textContent = 'Başvuru bilgileri'; });
  }
  updateDeadline();
  if (document.querySelector('[data-deadline-short]')) window.setInterval(updateDeadline, 60000);

  const projectSteps = [
    { title: 'İyi bir soru, iyi bir başlangıç.', summary: 'Çevrene dikkatle bak. Okulda, evde ya da mahallende kimin hangi işi zorlaşıyor? Önce çözmek istediğin sorunu kendi cümlenle anlat.', task: 'Bir gün boyunca gözlem yap. Tek bir sorun ve bu sorundan etkilenen kişileri not et.', label: 'GÖZLEM DEFTERİ', noteTitle: 'Kantinde sıra uzuyor.', note: 'Ne zaman? Nerede? Kim etkileniyor? Tahmin etmeden gözlemle.' },
    { title: 'Tahminini kanıtla güçlendir.', summary: 'Sorunun ne sıklıkla yaşandığını araştır. Güvenilir kaynakları karşılaştır ve kişisel bilgi toplamadan küçük ölçümler yap.', task: 'Aynı durumu üç farklı zamanda gözlemle. Sonuçlar benziyor mu?', label: 'ARAŞTIRMA NOTU', noteTitle: 'Üç gün, üç gözlem.', note: 'Süreyi ve koşulları kaydet. İsim, fotoğraf ya da özel bilgi toplama.' },
    { title: 'Fikrini görünür hale getir.', summary: 'Birden fazla çözüm düşün. En anlaşılır olanın basit bir çizimini hazırla. Çözümü kimin ve nasıl kullanacağını göster.', task: 'Çözümünün üç ekranını veya üç çalışma adımını bir kâğıda çiz.', label: 'TASARIM MASASI', noteTitle: 'Çiz. Karşılaştır. Seç.', note: 'İlk tasarımın kusursuz olmak zorunda değil; fikrini anlatması yeterli.' },
    { title: 'Küçük bir parçasını çalıştır.', summary: 'Takımınla görevleri paylaş. Çözümün en önemli işlevini kod, maket veya basit bir prototiple dene.', task: 'Bugün tamamlanabilecek tek bir işlev belirle ve bir arkadaşınla geliştir.', label: 'PROTOTİP ATÖLYESİ', noteTitle: 'İlk çalışan sürüm.', note: 'Bir buton, bir sensör veya bir algoritma: küçük başla, üstüne ekle.' },
    { title: 'Dene, öğren, yeniden düzenle.', summary: 'Prototipini farklı koşullarda dene. Neyin çalıştığını ve nerede takıldığını yaz. Bir seferde tek bir değişiklik yap.', task: 'Üç test yap. Her test için beklenen ve gerçekleşen sonucu karşılaştır.', label: 'TEST DEFTERİ', noteTitle: 'Bir hata, yeni bir ipucu.', note: 'Hata bulmak gelişmenin parçası. Ne değiştirdiğini not etmeyi unutma.' },
    { title: 'Hikâyeni takımınla paylaş.', summary: 'Sorunu, bulduğun kanıtları ve geliştirdiğin çözümü kısa bir hikâyeye dönüştür. Takım arkadaşlarının katkısını görünür kıl.', task: 'Projen için bir dakikalık sunum hazırla: sorun, çözüm, kanıt ve sonraki adım.', label: 'SUNUM PROVASI', noteTitle: 'Fikrin artık anlatılabilir.', note: 'Neyi öğrendiniz? Neyi geliştireceksiniz? Kendi sözlerinle anlat.' }
  ];
  const tabs = [...document.querySelectorAll('[data-project-step]')];
  const panel = document.getElementById('project-panel');
  function selectStep(index, focus = false) {
    if (!panel || !tabs[index]) return;
    const step = projectSteps[index];
    tabs.forEach((tab, i) => { tab.setAttribute('aria-selected', String(i === index)); tab.tabIndex = i === index ? 0 : -1; });
    panel.setAttribute('aria-labelledby', tabs[index].id);
    const values = { 'project-title': step.title, 'project-summary': step.summary, 'project-task': step.task, 'project-note-label': step.label, 'project-note-title': step.noteTitle, 'project-note-copy': step.note };
    Object.entries(values).forEach(([id, value]) => { const node = document.getElementById(id); if (node) node.textContent = value; });
    const visualIcon = document.getElementById('project-note-icon');
    if (visualIcon) { visualIcon.replaceChildren(tabs[index].querySelector('svg').cloneNode(true)); }
    if (focus) tabs[index].focus();
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => selectStep(i));
    tab.addEventListener('keydown', event => {
      let next = i;
      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = (i + 1) % tabs.length;
      else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = tabs.length - 1;
      else return;
      event.preventDefault(); selectStep(next, true);
    });
  });

  const ideas = {
    school: [
      ['Sırada beklemek daha kolay olabilir mi?', 'Kantinde bekleme süresini gözlemle. Yoğun saatleri gösteren, kişisel bilgi toplamayan basit bir çözüm tasarla.'],
      ['Kaybolan eşyalar nasıl bulunur?', 'Eşyaları fotoğraf veya öğrenci adı kullanmadan kategorilere ayıran bir okul panosu düşün. Aramayı nasıl kolaylaştırırsın?'],
      ['Öğrenmenin farklı bir yolu var mı?', 'Zor anlaşılan bir konuyu seç. Bir kart oyunu, görsel anlatım veya kısa etkileşimli uygulamayla yeniden anlat.']
    ],
    nature: [
      ['Geri dönüşüm kutusu doğru yerde mi?', 'Okuldaki kutuların konumunu incele. Daha anlaşılır semboller ve yerleşim önerileriyle küçük bir deneme planla.'],
      ['Bitkin ne zaman su istiyor?', 'Bir bitkinin toprağını aynı saatlerde gözlemle. Kayıtlarından yola çıkarak basit bir hatırlatma sistemi tasarla.'],
      ['Boşa yanan ışıkları nasıl azaltırız?', 'Gün ışığı alan ortak alanları gözlemle. Bir uyarı tasarımı veya basit sensör prototipi için fikir geliştir.']
    ],
    life: [
      ['Bir yönlendirme herkes için anlaşılır mı?', 'Okuldaki bir yön tabelasını seç. Renk dışında şekil ve yazı da kullanarak daha erişilebilir bir alternatif çiz.'],
      ['Bir çanta daha kolay hazırlanabilir mi?', 'Ders programına göre değişen, gereksiz kişisel bilgi istemeyen bir kontrol listesi tasarla.'],
      ['Karmaşık bir işi üç adımda anlatabilir misin?', 'Günlük bir işi seç. İlk kez yapan birine yardımcı olacak üç ekranlık bir rehber çiz.']
    ]
  };
  let category = 'school';
  const ideaIndex = { school: 0, nature: 0, life: 0 };
  const chips = [...document.querySelectorAll('[data-idea-category]')];
  function renderIdea() {
    const [title, copy] = ideas[category][ideaIndex[category]];
    const titleNode = document.getElementById('idea-title'), copyNode = document.getElementById('idea-copy');
    if (!titleNode || !copyNode) return;
    titleNode.textContent = title; copyNode.textContent = copy;
    chips.forEach(chip => chip.setAttribute('aria-pressed', String(chip.dataset.ideaCategory === category)));
  }
  chips.forEach(chip => chip.addEventListener('click', () => { if (ideas[chip.dataset.ideaCategory]) { category = chip.dataset.ideaCategory; renderIdea(); } }));
  document.getElementById('idea-next')?.addEventListener('click', () => { ideaIndex[category] = (ideaIndex[category] + 1) % ideas[category].length; renderIdea(); });
  document.querySelectorAll('a[href^="#"]').forEach(link => link.addEventListener('click', () => { if (reduced) closeMenu(); }));
})();
