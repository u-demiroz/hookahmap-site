// Tiny shared helpers for the public web pages. No frameworks, no trackers. All data rendered as text.
(function () {
  const C = window.HM_CONFIG;
  const lang = (navigator.language || 'en').slice(0, 2);
  const L = ['tr', 'ru', 'ar'].includes(lang) ? lang : 'en';
  const T = {
    en: { open: 'Open in the app', get: 'Get HookahMap', verified: 'Verified', likely: 'Likely', unverified: 'Unverified', votes: 'votes', vote: 'Vote', yourVote: 'Your vote', closed: 'Voting has ended', name: 'Your name (optional)', notFound: 'Not found', error: 'Something went wrong. Try again.', checkin: 'Open HookahMap to check in here.', ownVenue: 'Is this your venue? Claim it for free and keep its hours, contact details, photos and events up to date.', ownCity: 'Own a venue in {city}? Add it or claim it for free.', ownBtn: 'Venue panel' },
    tr: { open: 'Uygulamada aç', get: 'HookahMap’i indir', verified: 'Doğrulanmış', likely: 'Muhtemel', unverified: 'Doğrulanmamış', votes: 'oy', vote: 'Oy ver', yourVote: 'Senin oyun', closed: 'Oylama bitti', name: 'Adın (isteğe bağlı)', notFound: 'Bulunamadı', error: 'Bir sorun oluştu. Tekrar dene.', checkin: 'Burada check-in yapmak için HookahMap’i aç.', ownVenue: 'Bu mekân senin mi? Ücretsiz sahiplen; saatlerini, iletişim bilgilerini, fotoğraflarını ve etkinliklerini güncel tut.', ownCity: 'Mekân sahibi misin? Mekânını {city} listesine ücretsiz ekle ya da sahiplen.', ownBtn: 'Mekân paneli' },
    ru: { open: 'Открыть в приложении', get: 'Скачать HookahMap', verified: 'Проверено', likely: 'Вероятно', unverified: 'Не проверено', votes: 'голосов', vote: 'Голосовать', yourVote: 'Ваш голос', closed: 'Голосование завершено', name: 'Ваше имя (необязательно)', notFound: 'Не найдено', error: 'Ошибка. Попробуйте ещё раз.', checkin: 'Откройте HookahMap, чтобы отметиться.', ownVenue: 'Это ваше заведение? Подтвердите его бесплатно и обновляйте часы работы, контакты, фото и события.', ownCity: 'У вас заведение в городе {city}? Добавьте или подтвердите его бесплатно.', ownBtn: 'Панель заведения' },
    ar: { open: 'افتح في التطبيق', get: 'حمّل HookahMap', verified: 'موثّق', likely: 'مرجّح', unverified: 'غير موثّق', votes: 'أصوات', vote: 'صوّت', yourVote: 'صوتك', closed: 'انتهى التصويت', name: 'اسمك (اختياري)', notFound: 'غير موجود', error: 'حدث خطأ. حاول مجددًا.', checkin: 'افتح HookahMap لتسجيل الحضور هنا.', ownVenue: 'هل هذا مكانك؟ أثبت ملكيته مجانًا وحدّث ساعات العمل وبيانات التواصل والصور والفعاليات.', ownCity: 'هل تملك مكانًا في {city}؟ أضفه أو أثبت ملكيته مجانًا.', ownBtn: 'لوحة المكان' },
  }[L];
  if (L === 'ar') document.documentElement.dir = 'rtl';
  document.documentElement.lang = L;

  async function rpc(fn, args) {
    const r = await fetch(`${C.supabaseUrl}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: { apikey: C.publishableKey, authorization: `Bearer ${C.publishableKey}`, 'content-type': 'application/json' },
      body: JSON.stringify(args),
    });
    if (!r.ok) throw new Error(String(r.status));
    return r.json();
  }
  function el(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === 'class') e.className = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v);
    }
    for (const k of kids) if (k != null) e.append(k instanceof Node ? k : document.createTextNode(String(k)));
    return e;
  }
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const lastSegment = () => decodeURIComponent(location.pathname.split('/').filter(Boolean).pop() || '');
  const badge = (v) => ({ VERIFIED_HOOKAH: T.verified, LIKELY_HOOKAH: T.likely }[v] || T.unverified);
  function storeLinks() {
    const ua = navigator.userAgent;
    const ios = /iPhone|iPad|iPod/.test(ua);
    const android = /Android/.test(ua);
    return el('div', { class: 'stores' },
      ios || !android ? el('a', { class: 'btn', href: C.appStore, rel: 'noopener' }, 'App Store') : null,
      android || !ios ? el('a', { class: 'btn', href: C.playStore, rel: 'noopener' }, 'Google Play') : null);
  }
  // Link for venue owners to the web panel (venue.hookahmap.app). Plain link, no tracking parameters.
  function ownerCard(text) {
    return el('div', { class: 'card owner' }, el('p', { class: 'muted' }, text),
      el('a', { class: 'btn sec', href: C.venuePanel, rel: 'noopener' }, T.ownBtn));
  }
  function voterKey() {
    try {
      let k = localStorage.getItem('hm_voter');
      if (!k) {
        const a = new Uint8Array(24); crypto.getRandomValues(a);
        k = Array.from(a, (b) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'[b % 62]).join('');
        localStorage.setItem('hm_voter', k);
      }
      return k;
    } catch { return 'web' + Math.random().toString(36).slice(2).padEnd(20, 'x'); }
  }
  window.HM = { T, L, rpc, el, UUID, lastSegment, badge, storeLinks, ownerCard, voterKey };
})();
