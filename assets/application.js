/* TEDKOD student application. Existing Supabase RPC and question order preserved. */
(() => {
  'use strict';
  const init = () => {
    const form = document.getElementById('apply-form');
    if (!form) return;
    const $ = id => document.getElementById(id);
    const core = window.TEDKOD;
    const panels = [...form.querySelectorAll('[data-step]')];
    const state = {step: 0, sending: false, submitted: false, expired: false};
    const titles = ['Önce tanışalım.', 'Nasıl düşünüyorsun?', 'Fikrini anlat.'];
    const progressLabels = ['Kendini tanıt', 'Düşünce soruları', 'Fikrini anlat'];
    let deadline;
    let countdownTimer;
    let pendingTimer;
    let cancelPendingRequest = null;
    const motion = () => 'auto';
    const clean = value => String(value || '').trim().replace(/\s+/g, ' ');

    function clearError() {
      $('validation').textContent = '';
      $('validation').hidden = true;
      form.querySelectorAll('[aria-invalid="true"]').forEach(el => el.removeAttribute('aria-invalid'));
    }

    function showError(message, field) {
      $('validation').textContent = message;
      $('validation').hidden = false;
      if (field) {
        field.setAttribute('aria-invalid', 'true');
        field.focus({preventScroll: true});
        field.scrollIntoView({behavior: motion(), block: 'center'});
      } else {
        $('validation').scrollIntoView({behavior: motion(), block: 'center'});
      }
    }

    function setStep(next, focus = true) {
      state.step = Math.max(0, Math.min(2, next));
      panels.forEach((panel, i) => {panel.hidden = i !== state.step;});
      $('form-title').textContent = titles[state.step];
      $('step-indicator').textContent = `${state.step + 1} / 3`;
      $('progress-bar').style.width = `${(state.step + 1) / 3 * 100}%`;
      $('apply-progress').setAttribute('aria-valuenow', String(state.step + 1));
      $('apply-progress').setAttribute('aria-valuetext', `${state.step + 1}. adım: ${progressLabels[state.step]}`);
      document.querySelectorAll('[data-apply-progress]').forEach((item, i) => {
        item.classList.toggle('is-complete', i < state.step);
        if (i === state.step) item.setAttribute('aria-current', 'step');
        else item.removeAttribute('aria-current');
      });
      $('back').hidden = state.step === 0;
      $('next').hidden = state.step === 2;
      $('submit').hidden = state.step !== 2;
      clearError();
      if (focus) {
        $('form-title').focus({preventScroll: true});
        $('form-shell').scrollIntoView({behavior: motion(), block: 'start'});
      }
    }

    function validateStep(step) {
      const f = form.elements;
      if (step === 0) {
        const name = clean(f.full_name.value);
        if (name.length < 3 || name.length > 90 || name.split(' ').length < 2 || /[<>\u0000-\u001f\u007f]/.test(name))
          return {message: 'Adını ve soyadını birlikte yaz.', field: f.full_name};
        if (![5, 6, 7, 8, 9, 10].includes(Number(f.grade.value)))
          return {message: 'Sınıf düzeyini seç.', field: f.grade};
        const section = f.section.value.trim().toLocaleUpperCase('tr-TR');
        if (!/^[A-Z0-9]{1,4}$/.test(section))
          return {message: 'Şubeni 1–4 harf veya rakamla yaz. Örneğin A veya B.', field: f.section};
        if (!core.themes.includes(f.theme.value))
          return {message: 'İlgini çeken temayı seç.', field: f.theme};
        if (!core.strengths.includes(f.strength.value))
          return {message: 'Takıma katkı sağlamak istediğin alanı seç.', field: f.strength};
        if (!f.acknowledge.checked)
          return {message: 'Başvuru ve veri bilgilendirmesini okuyup kutuyu işaretle.', field: f.acknowledge};
        if (!f.original_work.checked)
          return {message: 'Yanıtlarını kendin hazırlayacağını onayla.', field: f.original_work};
      }
      if (step === 1) {
        for (const q of core.questions) {
          const selected = form.querySelector(`input[name="${q.id}"]:checked`);
          if (!selected || !Number.isInteger(Number(selected.value)) || Number(selected.value) < 0 || Number(selected.value) >= q.options.length)
            return {message: 'Her soruda bir seçenek işaretle. Eksik soruya döndük.', field: form.querySelector(`input[name="${q.id}"]`)};
        }
      }
      if (step === 2) {
        for (const [name, label] of [['idea', 'Problem ve kanıt'], ['solution', 'Çözüm ve test']]) {
          const value = f[name].value.trim();
          if (value.length < 30 || value.length > 1500)
            return {message: `${label} yanıtını 30–1500 karakter arasında yaz.`, field: f[name]};
        }
      }
      return null;
    }

    function goNext() {
      if (state.sending || state.submitted || state.expired) return;
      clearError();
      const invalid = validateStep(state.step);
      if (invalid) {showError(invalid.message, invalid.field); return;}
      if (state.step < 2) setStep(state.step + 1);
    }

    function setSending(sending) {
      state.sending = sending;
      form.setAttribute('aria-busy', String(sending));
      [...form.elements].forEach(control => {control.disabled = sending;});
      $('submit').textContent = sending ? 'Başvurun kaydediliyor…' : 'Başvurumu gönder';
      if (!sending) {
        window.clearTimeout(pendingTimer);
        $('apply-pending').hidden = true;
      }
    }

    function closeApplications() {
      state.expired = true;
      $('countdown').textContent = 'Başvuru süresi sona erdi';
      if (state.submitted || state.sending) return;
      form.hidden = true;
      $('closed-message').hidden = false;
      $('form-title').textContent = 'Bu dönem tamamlandı.';
      window.clearInterval(countdownTimer);
    }

    function updateCountdown() {
      const difference = deadline.getTime() - Date.now();
      if (difference <= 0) {closeApplications(); return;}
      const days = Math.floor(difference / 86400000);
      const hours = Math.floor((difference % 86400000) / 3600000);
      const minutes = Math.floor((difference % 3600000) / 60000);
      $('countdown').textContent = days > 0 ? `${days} gün ${hours} saat kaldı` : hours > 0 ? `${hours} saat ${minutes} dakika kaldı` : minutes > 0 ? `${minutes} dakika kaldı` : 'Son bir dakika';
    }

    function buildQuestions() {
      const root = $('questions');
      root.replaceChildren();
      core.questions.forEach((q, index) => {
        const fieldset = document.createElement('fieldset');
        fieldset.className = 'apply-question';
        const legend = document.createElement('legend');
        legend.textContent = `SORU ${index + 1} · ${q.skill.toLocaleUpperCase('tr-TR')}`;
        const title = document.createElement('h3');
        title.id = `apply-${q.id}-title`;
        title.textContent = q.text;
        fieldset.setAttribute('aria-describedby', title.id);
        const options = document.createElement('div');
        options.className = 'apply-options';
        q.options.forEach((option, optionIndex) => {
          const label = document.createElement('label');
          label.className = 'apply-option';
          const input = document.createElement('input');
          input.type = 'radio';
          input.name = q.id;
          input.value = String(optionIndex);
          input.required = true;
          const text = document.createElement('span');
          text.textContent = option;
          label.append(input, text);
          options.append(label);
        });
        fieldset.append(legend, title, options);
        root.append(fieldset);
      });
    }

    async function sendApplication(payload) {
      const controller = new AbortController();
      let timer;
      let interrupt;
      const interrupted = new Promise((_, reject) => {
        interrupt = reason => {
          reject(new Error(reason));
          controller.abort();
        };
        timer = window.setTimeout(() => interrupt('REQUEST_TIMEOUT'), 25000);
      });
      const cancel = () => interrupt('REQUEST_INTERRUPTED');
      cancelPendingRequest = cancel;
      try {
        // Bound the whole SDK operation, including authentication and response parsing.
        // Aborting a request cannot roll back a record already accepted by the server.
        return await Promise.race([
          Promise.resolve().then(() => core.client().rpc('submit_application', {p_payload: payload}).abortSignal(controller.signal)),
          interrupted
        ]);
      } finally {
        window.clearTimeout(timer);
        if (cancelPendingRequest === cancel) cancelPendingRequest = null;
      }
    }

    async function submitApplication(event) {
      event.preventDefault();
      if (state.sending || state.submitted) return;
      if (state.step < 2) {goNext(); return;}
      clearError();
      for (let i = 0; i < panels.length; i++) {
        const invalid = validateStep(i);
        if (invalid) {setStep(i, false); showError(invalid.message, invalid.field); return;}
      }
      if (deadline.getTime() <= Date.now()) {closeApplications(); return;}
      const f = form.elements;
      const answers = {};
      core.questions.forEach(q => {answers[q.id] = Number(form.querySelector(`input[name="${q.id}"]:checked`).value);});
      const payload = {
        full_name: clean(f.full_name.value),
        grade: Number(f.grade.value),
        section: f.section.value.trim().toLocaleUpperCase('tr-TR'),
        theme: f.theme.value,
        strength: f.strength.value,
        answers,
        idea: f.idea.value.trim(),
        solution: f.solution.value.trim(),
        acknowledge: f.acknowledge.checked,
        original_work: f.original_work.checked,
        website: f.website.value
      };
      setSending(true);
      pendingTimer = window.setTimeout(() => {$('apply-pending').hidden = false;}, 12000);
      try {
        const {data, error} = await sendApplication(payload);
        if (error) throw error;
        if (!data || typeof data.reference !== 'string' || !data.reference.trim())
          throw new Error('REFERENCE_MISSING');
        state.submitted = true;
        form.hidden = true;
        $('closed-message').hidden = true;
        $('reference').textContent = data.reference;
        $('success').hidden = false;
        $('form-title').textContent = 'Başvurun alındı.';
        $('step-indicator').textContent = '✓';
        $('progress-bar').style.width = '100%';
        $('apply-progress').setAttribute('aria-valuenow', '3');
        $('apply-progress').setAttribute('aria-valuetext', 'Başvuru tamamlandı');
        document.querySelectorAll('[data-apply-progress]').forEach(el => {el.classList.add('is-complete');el.removeAttribute('aria-current');});
        $('apply-success-title').focus({preventScroll: true});
        $('form-shell').scrollIntoView({behavior: motion(), block: 'start'});
      } catch (error) {
        const message = String(error?.message || error || '');
        if (/DEADLINE_CLOSED/i.test(message)) {
          closeApplications();
        } else if (/REFERENCE_MISSING/.test(message)) {
          showError('Sunucudan başvuru kodu alınamadı. Kaydın durumunu danışman öğretmeninle kontrol et.');
        } else if (/REQUEST_TIMEOUT|REQUEST_INTERRUPTED|AbortError/i.test(message)) {
          showError('Sunucudan kayıt sonucu alınamadı. Yanıtların bu sayfada duruyor. Tekrar göndermeden önce başvurunun ulaşıp ulaşmadığını danışman öğretmeninle kontrol et.');
        } else if (/Failed to fetch|NetworkError|fetch failed|Load failed|timeout/i.test(message) || !navigator.onLine) {
          showError('Bağlantı kesildi. Yanıtların bu sayfada duruyor. İnternet bağlantını kontrol edip tekrar deneyebilirsin. Başvuru kodu almadıysan kayıt durumunu öğretmenine de sorabilirsin.');
        } else {
          showError(core.message(error));
        }
      } finally {
        setSending(false);
        if (state.expired && !state.submitted) closeApplications();
      }
    }

    try {
      if (!core || !Array.isArray(core.questions) || !core.configured)
        throw new Error('Başvuru hizmeti şu anda hazır değil. Danışman öğretmenine haber verebilirsin.');
      deadline = new Date(core.config.deadline);
      if (Number.isNaN(deadline.getTime())) throw new Error('Başvuru takvimi yüklenemedi. Danışman öğretmenine haber verebilirsin.');
      for (const [id, values] of [['theme-select', core.themes], ['strength-select', core.strengths]]) {
        values.forEach(value => {
          const option = document.createElement('option');
          option.value = value;
          option.textContent = value;
          $(id).append(option);
        });
      }
      buildQuestions();
      $('deadline-label').textContent = new Intl.DateTimeFormat('tr-TR', {timeZone: 'Europe/Istanbul', day: 'numeric', month: 'long', year: 'numeric', weekday: 'long'}).format(deadline);
      $('next').addEventListener('click', goNext);
      $('back').addEventListener('click', () => {if (!state.sending) setStep(state.step - 1);});
      form.addEventListener('submit', submitApplication);
      // Enter in a name/section input advances one step instead of submitting hidden fields.
      form.addEventListener('keydown', event => {
        if (event.key === 'Enter' && !event.isComposing && state.step < 2 && event.target.tagName === 'INPUT' && !['checkbox', 'radio'].includes(event.target.type)) {
          event.preventDefault();
          goNext();
        }
      });
      form.addEventListener('input', event => {
        event.target.removeAttribute('aria-invalid');
        if (event.target.name === 'idea' || event.target.name === 'solution') $(event.target.name + '-count').textContent = String(event.target.value.length);
      });
      form.addEventListener('change', event => event.target.removeAttribute('aria-invalid'));
      document.addEventListener('visibilitychange', () => {if (!document.hidden) updateCountdown();});
      window.addEventListener('pagehide', () => cancelPendingRequest?.());
      window.addEventListener('pageshow', event => {
        if (event.persisted) {
          cancelPendingRequest?.();
          updateCountdown();
        }
      });
      setStep(0, false);
      form.hidden = false;
      updateCountdown();
      if (!state.expired) countdownTimer = window.setInterval(updateCountdown, 15000);
    } catch (error) {
      $('site-error').textContent = error.message || 'Başvuru formu yüklenemedi. Sayfayı yenileyip tekrar dene.';
      $('site-error').hidden = false;
      form.hidden = true;
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once: true});
  else init();
})();
