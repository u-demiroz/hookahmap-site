// HookahMap site: language (TR/EN/RU/AR, Arabic right-to-left), shared strings, counters. No trackers.
(function () {
  const LANGS = ['tr', 'en', 'ru', 'ar'];
  const T = {
    tr: {
      navCities: 'Şehirler', navOwners: 'Mekân sahipleri', navBlog: 'Blog', getApp: 'Uygulamayı indir',
      heroLabel: 'Nargile mekânı rehberi', heroTitle: 'Nerede olursan ol, doğru mekânı bul.',
      heroLead: 'HookahMap, dünyanın dört bir yanındaki nargile mekânlarını kanıtla doğrular. Şu an açık olanı gör, ortamını önceden bil, seyahatini planla.',
      counter: 'mekân, 145 ülkede', appStoreSmall: 'App Store’dan', playSmall: 'Google Play’den',
      whyLabel: 'Neden HookahMap', whyTitle: 'Gitmeden önce bilmen gereken her şey.',
      f1t: 'Doğrulanmış mekânlar', f1d: 'Her mekânın yanında kanıt düzeyi yazar: doğrulanmış, muhtemel ya da doğrulanmamış.',
      f2t: 'Şu an açık mı?', f2d: 'Çalışma saatleri mekânın kendi saat diliminde. Gece yarısını geçen saatler de doğru.',
      f3t: 'Ortamı önceden bil', f3d: 'Teras, maç yayını, canlı müzik, okey/101, tavla: ziyaretçilerin işaretledikleri.',
      f4t: 'Birlikte karar ver', f4d: 'Birkaç mekân seç, linki paylaş; arkadaşların uygulama olmadan oy versin.',
      howLabel: 'Doğrulama', howTitle: 'Rozetler neye dayanıyor?',
      howLead: 'Para ödeyerek “Doğrulanmış” olunmaz. Rozet, bağımsız kaynakların ve gerçek ziyaretlerin toplamıdır.',
      s1t: 'Kamuya açık kaynaklar', s1d: 'Mekânın kendi sitesi ve kayıtları; aynı kaynak iki kez sayılmaz.',
      s2t: 'Yerinde check-in', s2d: 'Ziyaretçi mekândayken konumla ya da masadaki QR ile onaylar.',
      s3t: 'Mekânın beyanı', s3d: 'Sahibi doğrulanan mekân saatlerini ve olanaklarını kendisi günceller.',
      bV: 'Doğrulanmış', bL: 'Muhtemel', bU: 'Doğrulanmamış',
      citiesLabel: 'Şehirler', citiesTitle: 'En çok mekân olan şehirler', allCities: 'Tüm şehirler',
      ownLabel: 'Mekân sahipleri için', ownTitle: 'Mekânını sahiplen, ücretsiz yönet.',
      own1: 'Çalışma saatlerini ve olanaklarını güncelle', own2: 'Masa QR koduyla müşterilerin check-in yapsın', own3: 'Ziyaret, kaydetme ve puan istatistiklerini gör', own4: 'Etkinlik ve duyuru paylaş',
      ownCta: 'venue.hookahmap.app’e uygulamadaki hesabınla gir, mekânını bul ve sahiplen. Uygulamada da olur: “Bu mekânın sahibi misin?”', ownPanel: 'Mekân panelini aç', ownContact: 'Sorun mu var? Bize yaz',
      footTerms: 'Kullanım koşulları', footPrivacy: 'Gizlilik', footDelete: 'Hesap silme', footVenue: 'Mekân paneli', footContact: 'İletişim', age: '18 yaş ve üzeri içindir. Nargile ve tütün ürünleri sağlığa zararlıdır.',
      citiesPageTitle: 'Şehirler', citiesPageLead: 'HookahMap’teki mekânların şehirlere göre dağılımı.', searchCity: 'Şehir ara',
      venues: 'mekân',
    },
    en: {
      navCities: 'Cities', navOwners: 'For venues', navBlog: 'Blog', getApp: 'Get the app',
      heroLabel: 'The hookah venue guide', heroTitle: 'Find the right place, wherever you are.',
      heroLead: 'HookahMap verifies hookah venues around the world with evidence. See what’s open now, know the vibe before you go, and plan your trip.',
      counter: 'venues in 145 countries', appStoreSmall: 'Download on the', playSmall: 'Get it on',
      whyLabel: 'Why HookahMap', whyTitle: 'Everything to know before you go.',
      f1t: 'Verified venues', f1d: 'Every venue shows its level of evidence: verified, likely or unverified.',
      f2t: 'Open right now?', f2d: 'Opening hours in the venue’s own time zone — late nights past midnight included.',
      f3t: 'Know the vibe', f3d: 'Terrace, sports on TV, live music, backgammon, board games — as visitors marked them.',
      f4t: 'Decide together', f4d: 'Pick a few places, share a link, and friends vote — no app needed.',
      howLabel: 'Verification', howTitle: 'What are the badges based on?',
      howLead: 'Nobody pays to be “Verified”. A badge is the sum of independent sources and real visits.',
      s1t: 'Public sources', s1d: 'The venue’s own website and listings; one source never counts twice.',
      s2t: 'On-site check-ins', s2d: 'Visitors confirm while they are there — by location or the table QR code.',
      s3t: 'The venue’s own word', s3d: 'Verified owners keep their hours and amenities up to date.',
      bV: 'Verified', bL: 'Likely', bU: 'Unverified',
      citiesLabel: 'Cities', citiesTitle: 'Cities with the most venues', allCities: 'All cities',
      ownLabel: 'For venue owners', ownTitle: 'Claim your venue. Manage it for free.',
      own1: 'Update your opening hours and amenities', own2: 'Let guests check in with a table QR code', own3: 'See visits, saves and ratings', own4: 'Share events and news',
      ownCta: 'Sign in on venue.hookahmap.app with your HookahMap account, find your venue and claim it. Or in the app: “Is this your venue?”', ownPanel: 'Open the venue panel', ownContact: 'Questions? Write to us',
      footTerms: 'Terms', footPrivacy: 'Privacy', footDelete: 'Delete account', footVenue: 'Venue panel', footContact: 'Contact', age: 'For adults 18+. Hookah and tobacco products are harmful to health.',
      citiesPageTitle: 'Cities', citiesPageLead: 'How HookahMap’s venues spread across cities.', searchCity: 'Search a city',
      venues: 'venues',
    },
    ru: {
      navCities: 'Города', navOwners: 'Заведениям', navBlog: 'Блог', getApp: 'Скачать',
      heroLabel: 'Путеводитель по кальянным', heroTitle: 'Найдите подходящее место, где бы вы ни были.',
      heroLead: 'HookahMap проверяет кальянные по всему миру на основе данных. Смотрите, что открыто сейчас, узнайте атмосферу заранее и планируйте поездку.',
      counter: 'заведений в 145 странах', appStoreSmall: 'Загрузите в', playSmall: 'Доступно в',
      whyLabel: 'Почему HookahMap', whyTitle: 'Всё, что нужно знать заранее.',
      f1t: 'Проверенные места', f1d: 'У каждого места указан уровень подтверждения: проверено, вероятно или не проверено.',
      f2t: 'Открыто сейчас?', f2d: 'Часы работы — в часовом поясе заведения, включая работу после полуночи.',
      f3t: 'Атмосфера заранее', f3d: 'Терраса, трансляции, живая музыка, нарды, настольные игры — по отметкам гостей.',
      f4t: 'Решайте вместе', f4d: 'Выберите несколько мест, отправьте ссылку — друзья проголосуют без приложения.',
      howLabel: 'Проверка', howTitle: 'На чём основаны значки?',
      howLead: 'Статус «Проверено» нельзя купить. Значок — это сумма независимых источников и реальных визитов.',
      s1t: 'Открытые источники', s1d: 'Сайт и страницы самого заведения; один источник не учитывается дважды.',
      s2t: 'Отметки на месте', s2d: 'Гости подтверждают, находясь в заведении — по геолокации или QR-коду на столе.',
      s3t: 'Слово заведения', s3d: 'Подтверждённые владельцы сами обновляют часы работы и удобства.',
      bV: 'Проверено', bL: 'Вероятно', bU: 'Не проверено',
      citiesLabel: 'Города', citiesTitle: 'Города с наибольшим числом мест', allCities: 'Все города',
      ownLabel: 'Владельцам заведений', ownTitle: 'Подтвердите заведение. Управляйте бесплатно.',
      own1: 'Обновляйте часы работы и удобства', own2: 'Гости отмечаются по QR-коду на столе', own3: 'Смотрите визиты, сохранения и оценки', own4: 'Публикуйте события и новости',
      ownCta: 'Войдите на venue.hookahmap.app с аккаунтом HookahMap, найдите своё заведение и подтвердите его. Или в приложении: «Это ваше заведение?»', ownPanel: 'Открыть панель заведения', ownContact: 'Вопросы? Напишите нам',
      footTerms: 'Условия', footPrivacy: 'Конфиденциальность', footDelete: 'Удаление аккаунта', footVenue: 'Панель заведения', footContact: 'Контакты', age: 'Только для лиц 18+. Кальян и табачные изделия вредят здоровью.',
      citiesPageTitle: 'Города', citiesPageLead: 'Распределение заведений HookahMap по городам.', searchCity: 'Найти город',
      venues: 'мест',
    },
    ar: {
      navCities: 'المدن', navOwners: 'لأصحاب الأماكن', navBlog: 'المدونة', getApp: 'حمّل التطبيق',
      heroLabel: 'دليل أماكن الشيشة', heroTitle: 'اعثر على المكان المناسب أينما كنت.',
      heroLead: 'يتحقق HookahMap من أماكن الشيشة حول العالم بالأدلة. اعرف ما هو مفتوح الآن، وتعرّف على الأجواء قبل الذهاب، وخطط لرحلتك.',
      counter: 'مكان في 145 دولة', appStoreSmall: 'حمّل من', playSmall: 'احصل عليه من',
      whyLabel: 'لماذا HookahMap', whyTitle: 'كل ما تحتاج معرفته قبل الذهاب.',
      f1t: 'أماكن موثّقة', f1d: 'يظهر بجانب كل مكان مستوى الإثبات: موثّق أو مرجّح أو غير موثّق.',
      f2t: 'مفتوح الآن؟', f2d: 'ساعات العمل بتوقيت المكان نفسه، بما في ذلك ما بعد منتصف الليل.',
      f3t: 'اعرف الأجواء', f3d: 'تراس، بث المباريات، موسيقى حية، طاولة الزهر، ألعاب — كما حددها الزوار.',
      f4t: 'قرروا معًا', f4d: 'اختر بضعة أماكن وشارك الرابط، ويصوّت أصدقاؤك دون الحاجة إلى التطبيق.',
      howLabel: 'التحقق', howTitle: 'على ماذا تعتمد الشارات؟',
      howLead: 'لا أحد يدفع ليصبح «موثّقًا». الشارة حصيلة مصادر مستقلة وزيارات حقيقية.',
      s1t: 'مصادر عامة', s1d: 'موقع المكان وصفحاته الخاصة؛ ولا يُحتسب المصدر نفسه مرتين.',
      s2t: 'تسجيل حضور في المكان', s2d: 'يؤكد الزوار أثناء وجودهم — بالموقع أو برمز QR على الطاولة.',
      s3t: 'كلمة المكان', s3d: 'يحدّث المالكون الموثّقون ساعات العمل والمرافق بأنفسهم.',
      bV: 'موثّق', bL: 'مرجّح', bU: 'غير موثّق',
      citiesLabel: 'المدن', citiesTitle: 'المدن الأكثر أماكن', allCities: 'كل المدن',
      ownLabel: 'لأصحاب الأماكن', ownTitle: 'أثبت ملكية مكانك وأدِره مجانًا.',
      own1: 'حدّث ساعات العمل والمرافق', own2: 'دع الضيوف يسجّلون الحضور برمز QR على الطاولة', own3: 'شاهد الزيارات والحفظ والتقييمات', own4: 'شارك الفعاليات والأخبار',
      ownCta: 'سجّل الدخول إلى venue.hookahmap.app بحساب HookahMap، وابحث عن مكانك وأثبت ملكيته. أو في التطبيق: «هل هذا مكانك؟»', ownPanel: 'افتح لوحة المكان', ownContact: 'أسئلة؟ راسلنا',
      footTerms: 'الشروط', footPrivacy: 'الخصوصية', footDelete: 'حذف الحساب', footVenue: 'لوحة المكان', footContact: 'تواصل معنا', age: 'للبالغين 18+ فقط. الشيشة ومنتجات التبغ ضارة بالصحة.',
      citiesPageTitle: 'المدن', citiesPageLead: 'توزيع أماكن HookahMap حسب المدن.', searchCity: 'ابحث عن مدينة',
      venues: 'مكان',
    },
  };

  function pick() {
    const q = new URLSearchParams(location.search).get('lang');
    if (LANGS.includes(q)) return q;
    try { const s = localStorage.getItem('hm_lang'); if (LANGS.includes(s)) return s; } catch {}
    for (const l of navigator.languages || [navigator.language || 'en']) { const c = String(l).slice(0, 2).toLowerCase(); if (LANGS.includes(c)) return c; }
    return 'en';
  }

  function apply(lang) {
    const t = T[lang];
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-i18n]').forEach((el) => { const v = t[el.dataset.i18n]; if (v) el.textContent = v; });
    document.querySelectorAll('[data-i18n-ph]').forEach((el) => { const v = t[el.dataset.i18nPh]; if (v) el.placeholder = v; });
    document.querySelectorAll('.langs button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    try { localStorage.setItem('hm_lang', lang); } catch {}
    window.HM_LANG = lang;
    document.dispatchEvent(new CustomEvent('hm:lang', { detail: lang }));
  }

  window.HM_T = (k) => (T[window.HM_LANG] || T.en)[k] || T.en[k] || k;
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.langs button').forEach((b) => b.addEventListener('click', () => apply(b.dataset.lang)));
    apply(pick());
  });
})();
