(() => {
  'use strict';
  const c = window.TEDKOD_CONFIG || {};
  const questions = [
    {id:'q1',skill:'Problem keşfi',text:'Okul koridorunda teneffüslerde yoğunluk yaşandığını fark ettin. Projeye en doğru nasıl başlarsın?',options:['Önce pahalı sensörler satın alırım.','Yoğunluğun nerede ve ne zaman oluştuğunu gözlemlerim.','Arkadaşlarımın hepsine aynı çözümü söylerim.','Bir uygulama tasarlayıp sorunu daha sonra araştırırım.']},
    {id:'q2',skill:'Kanıt ve veri',text:'Kantindeki bekleme süresini azaltmak istiyorsun. En yararlı kanıt hangisidir?',options:["Bir öğrencinin 'çok bekledim' demesi",'Rastgele bir internet videosu','Farklı günlerde ölçülmüş bekleme süreleri','Kantin hakkında tahmin yürütmek']},
    {id:'q3',skill:'Yapay zekânın rolü',text:'Geri dönüşüm kutularına yanlış atılan nesneleri tanıyan bir sistem tasarlanıyor. Yapay zekâya en uygun görev hangisi?',options:['Fotoğraftaki nesnenin türünü tahmin etmek','Kutuyu her sabah elle boşaltmak','Geri dönüşüm kurallarını duvara asmak','Öğrencilere nöbet çizelgesi dağıtmak']},
    {id:'q4',skill:'Veri güvenliği',text:'Bir proje için sınıftaki öğrencilerin davranışlarını incelemek istiyorsun. En güvenli yaklaşım nedir?',options:['Herkesi gizlice videoya çekmek','Öğrencilerin şifrelerini toplamak','İsim ve görüntü toplamadan, gerekli izinlerle anonim gözlem yapmak','Kişisel verileri herkese açık dosyaya yüklemek']},
    {id:'q5',skill:'Test ve iyileştirme',text:'Yaptığınız prototip ilk denemede doğru çalıştı. Sonraki adım ne olmalı?',options:['Başka denemeye gerek olmadığını söylemek','Farklı koşullarda test edip hataları not almak','Sonucu değiştirmeden internete yüklemek','Sadece logoyu geliştirmek']},
    {id:'q6',skill:'Takım çalışması',text:'Takımdaki iki arkadaşın farklı çözüm öneriyor. En verimli yol hangisidir?',options:['Birini konuşmadan elemek','En yüksek sesle konuşanın fikrini seçmek','Karar vermeyi tamamen öğretmene bırakmak','Fikirleri ölçütlerle karşılaştırıp küçük denemeler yapmak']}
  ];
  const themes = ['Eğitim ve Öğrenmenin Geleceği','Sağlıklı Gelecek ve Erişilebilirlik','Çevre ve Sürdürülebilir Yaşam','Henüz karar vermedim'];
  const strengths = ['Araştırma ve gözlem','Tasarım ve yaratıcılık','Kodlama ve teknoloji','Sunum ve iletişim','Takım organizasyonu','Henüz keşfediyorum'];
  const statuses = ['Yeni başvuru','Görüşmeye davet','Değerlendiriliyor','Takıma seçildi','Yedek','Bu dönem seçilmedi'];
  const configured = Boolean(/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test((c.supabaseUrl||'').trim()) && c.supabaseAnonKey && !c.supabaseAnonKey.includes('BURAYA_'));
  const teacherPage = Boolean(document.body?.classList.contains('admin-body'));
  const project = configured ? new URL(c.supabaseUrl).hostname.split('.')[0] : 'unconfigured';
  const teacherStorageKey = `tedkod:${project}:teacher-session:v1`;
  const publicStorageKey = `tedkod:${project}:public:v1`;
  let db = null, sessionStore = null;

  // Teacher credentials belong to this tab, never persistent localStorage.
  // Existing teachers sign in again once after this storage migration.
  if (teacherPage && configured) {
    try { window.localStorage.removeItem(`sb-${project}-auth-token`); } catch (_) { /* Storage may be blocked. */ }
  }

  function createSessionStore() {
    const memory = new Map();
    const keys = new Set([teacherStorageKey, `${teacherStorageKey}-code-verifier`, `${teacherStorageKey}-user`]);
    let retired = false;
    const store = {
      getItem(key) {
        keys.add(key);
        if (retired) return memory.get(key) ?? null;
        try {
          const value = window.sessionStorage.getItem(key);
          if (value !== null) { memory.set(key, value); return value; }
        } catch (_) { /* Use memory only when tab storage is unavailable. */ }
        return memory.get(key) ?? null;
      },
      setItem(key, value) {
        if (retired) return; // A late refresh must not recreate a logged-out session.
        keys.add(key); memory.set(key, value);
        try { window.sessionStorage.setItem(key, value); } catch (_) { /* In-memory session still works. */ }
      },
      removeItem(key) {
        keys.add(key); memory.delete(key);
        try { window.sessionStorage.removeItem(key); } catch (_) { /* Never copy credentials to localStorage. */ }
      },
      retire() {
        // Keep a temporary in-memory snapshot only for the remote sign-out call.
        // Persistent tab storage is cleared immediately, before waiting for the network.
        keys.forEach(key => store.getItem(key));
        retired = true;
        let cleared = true;
        keys.forEach(key => {
          try { window.sessionStorage.removeItem(key); } catch (_) { cleared = false; }
        });
        return cleared;
      },
      purge() { retired = true; memory.clear(); }
    };
    return store;
  }

  function client(){
    if(!configured) throw new Error('Supabase bağlantısı henüz yapılandırılmamış. Yönetici README dosyasındaki kurulum adımlarını tamamlamalı.');
    if(!window.supabase || typeof window.supabase.createClient !== 'function') throw new Error('Supabase kitaplığı yüklenemedi. İnternet bağlantınızı kontrol edin.');
    if(!db) {
      sessionStore = teacherPage ? createSessionStore() : null;
      const auth = {
        persistSession: teacherPage,
        autoRefreshToken: teacherPage,
        detectSessionInUrl: false,
        storageKey: teacherPage ? teacherStorageKey : publicStorageKey
      };
      if (sessionStore) auth.storage = sessionStore;
      db = window.supabase.createClient(c.supabaseUrl.replace(/\/$/,''),c.supabaseAnonKey,{auth});
    }
    return db;
  }

  async function signOut() {
    const previous = db, previousStore = sessionStore;
    db = null; sessionStore = null;
    const localCleared = previousStore ? previousStore.retire() : true;
    let timer;
    try {
      if (!previous) return {error: null, localCleared};
      Promise.resolve(previous.auth.stopAutoRefresh()).catch(() => {});
      const result = await Promise.race([
        previous.auth.signOut({scope: 'local'}),
        new Promise(resolve => { timer = window.setTimeout(() => resolve({error: new Error('REMOTE_SIGNOUT_UNCONFIRMED')}), 8000); })
      ]);
      return {error: result?.error || null, localCleared};
    } catch (error) {
      return {error, localCleared};
    } finally {
      window.clearTimeout(timer);
      previousStore?.purge();
    }
  }
  function message(err){
    if(!err) return 'Beklenmeyen bir hata oldu.';
    const s=String(err.message||err);
    if(/duplicate key|unique constraint|23505/i.test(s)) return 'Bu ad, sınıf ve şube ile daha önce başvuru yapılmış olabilir. Danışman öğretmenine başvur.';
    if(/DEADLINE_CLOSED/i.test(s)) return 'Başvuru süresi sona erdi.';
    if(/VALIDATION_ERROR/i.test(s)) return 'Bazı bilgiler doğrulanamadı. Lütfen alanları kontrol et.';
    if(/permission denied|42501|not authorized|AUTH_REQUIRED/i.test(s)) return 'Bu işlem için yetkiniz bulunmuyor.';
    if(/Failed to fetch|NetworkError|fetch failed/i.test(s)) return 'Bağlantı kurulamadı. Ağ bağlantısını kontrol edin.';
    if(/Invalid login credentials/i.test(s)) return 'E-posta adresi veya parola hatalı.';
    if(/Could not find the function|PGRST202/i.test(s)) return 'Sunucu fonksiyonu bulunamadı. Veritabanı kurulumunu öğretmeninizle kontrol edin.';
    return 'İşlem tamamlanamadı. Lütfen tekrar dene veya danışman öğretmene haber ver.';
  }
  window.TEDKOD = Object.freeze({configured,client,signOut,questions,themes,strengths,statuses,message,config:c});
})();
