// HookahMap admin panel. No libraries: Supabase Auth (email + password, owner decision 23 Dec 2026) + RPC over fetch.
// Every action is a SECURITY DEFINER function that checks the admin role server-side; this page only renders.
(() => {
  'use strict';
  const C = window.HM_CONFIG;
  const $ = (id) => document.getElementById(id);
  const SKEY = 'hm_admin_session';
  let session = null;

  // ── helpers ──────────────────────────────────────────────────────────────────────────────
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtDate = (s) => (s ? new Date(s).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' }) : '—');
  const fmtDay = (s) => (s ? new Date(s).toLocaleDateString('tr-TR', { dateStyle: 'medium' }) : '—');
  const safeUrl = (u) => (/^https?:\/\//i.test(u || '') ? u : null);
  const mapLink = (lat, lng) => (lat != null && lng != null ? `https://www.openstreetmap.org/?mlat=${+lat}&mlon=${+lng}#map=18/${+lat}/${+lng}` : null);
  const photoUrl = (path) => `${C.supabaseUrl}/storage/v1/object/public/venue-photos/${path.split('/').map(encodeURIComponent).join('/')}`;
  function toast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toast.t);
    toast.t = setTimeout(() => (t.hidden = true), 3000);
  }
  const ERR = {
    admin_only: 'Bu hesap yönetici değil.',
    claim_not_open: 'Bu başvuru zaten karara bağlanmış.',
    photo_not_pending: 'Bu fotoğraf zaten karara bağlanmış.',
    report_not_open: 'Bu bildirim zaten kapatılmış.',
    change_not_pending: 'Bu düzenleme zaten karara bağlanmış.',
    venue_not_found: 'Mekân bulunamadı.',
    invalid_days: 'Gün sayısı 1–366 arasında olmalı.',
    bad_reason: 'Geçersiz gerekçe.',
    venue_already_hidden: 'Bu mekân zaten haritadan kaldırılmış.',
    post_not_found: 'Duyuru bulunamadı.',
    not_found: 'Kayıt bulunamadı.',
  };

  // ── auth (Supabase GoTrue REST) ──────────────────────────────────────────────────────────
  async function auth(path, body) {
    const r = await fetch(`${C.supabaseUrl}/auth/v1/${path}`, {
      method: 'POST',
      headers: { apikey: C.publishableKey, 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.msg || j.error_description || j.message || `auth ${r.status}`);
    return j;
  }
  function save(s) {
    session = s ? { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + (s.expires_in || 3600) * 1000, email: s.user?.email ?? session?.email } : null;
    // localStorage: the owner stays signed in on this browser (refresh token) until Çıkış; owner asked not to log in every time.
    try { s ? localStorage.setItem(SKEY, JSON.stringify(session)) : localStorage.removeItem(SKEY); sessionStorage.removeItem(SKEY); } catch { /* private mode */ }
  }
  async function token() {
    if (!session) throw new Error('signed_out');
    if (Date.now() > session.expires_at - 60_000) save(await auth('token?grant_type=refresh_token', { refresh_token: session.refresh_token }));
    return session.access_token;
  }
  function isAdminToken(t) {
    try {
      const p = JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      return p?.app_metadata?.role === 'admin';
    } catch { return false; }
  }

  // ── RPC ──────────────────────────────────────────────────────────────────────────────────
  async function rpc(fn, args = {}) {
    const r = await fetch(`${C.supabaseUrl}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: { apikey: C.publishableKey, authorization: `Bearer ${await token()}`, 'content-type': 'application/json' },
      body: JSON.stringify(args),
    });
    const text = await r.text();
    const j = text ? JSON.parse(text) : null;
    if (!r.ok) {
      const code = j?.message || '';
      throw new Error(ERR[code] || code || `Hata ${r.status}`);
    }
    return j;
  }
  async function act(btn, fn, args, okMsg) {
    btn.disabled = true;
    try {
      await rpc(fn, args);
      toast(okMsg);
      await refresh();
    } catch (e) {
      toast(e.message);
      btn.disabled = false;
    }
  }

  // ── tabs ─────────────────────────────────────────────────────────────────────────────────
  const TABS = [
    ['overview', 'Özet'], ['suggestions', 'Mekân önerileri'], ['claims', 'Sahiplenme'], ['photos', 'Fotoğraflar'],
    ['reports', 'Bildirimler'], ['changes', 'Düzenlemeler'], ['memberships', 'Üyelikler'], ['posts', 'Duyurular'], ['contacts', 'İletişim'], ['review', 'Gözden geçir'], ['history', 'Geçmiş'],
  ];
  let current = 'overview';
  let reviewMin = 40;
  let reviewSignal = ''; // 0052: list only venues carrying this signal (all scores)
  let counts = {};
  function renderTabs() {
    $('tabs').innerHTML = TABS.map(([k, label]) => {
      const n = counts[k];
      return `<button class="tab${k === current ? ' on' : ''}" data-tab="${k}">${esc(label)}${n ? `<b>${n}</b>` : ''}</button>`;
    }).join('');
  }
  $('tabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]');
    if (!b) return;
    current = b.dataset.tab;
    refresh();
  });

  async function refresh() {
    const o = await rpc('admin_overview');
    counts = { suggestions: o.suggestions, claims: o.claims, photos: o.photos, reports: o.reports, changes: o.changes };
    renderTabs();
    const v = $('view');
    if (current === 'overview') return void (v.innerHTML = overview(o));
    if (current === 'history') return void (v.innerHTML = history(await rpc('admin_history', { p_limit: 100 })));
    if (current === 'review') {
      v.innerHTML = empty('Yükleniyor…');
      try {
        // Without a filter the call stays as before 0052 (works on a database without that migration too).
        const args = reviewSignal
          ? { p_limit: 100, p_min_score: 1, p_signal: reviewSignal }
          : { p_limit: 100, p_min_score: reviewMin };
        v.innerHTML = review(await rpc('admin_suspicious', args));
      } catch (e) {
        v.innerHTML = review(null, e.message);
      }
      return;
    }
    if (current === 'posts') {
      v.innerHTML = empty('Yükleniyor…');
      try {
        v.innerHTML = posts(await rpc('admin_posts', { p_limit: 100, p_include_hidden: true }));
      } catch (e) {
        v.innerHTML = posts(null, e.message);
      }
      return;
    }
    if (current === 'contacts') {
      v.innerHTML = empty('Yükleniyor…');
      try {
        v.innerHTML = contacts(await rpc('admin_venue_contact_changes', { p_limit: 100 }));
      } catch (e) {
        v.innerHTML = contacts(null, e.message);
      }
      return;
    }
    const items = await rpc('admin_queue', { p_kind: current, p_limit: 100 });
    v.innerHTML = (RENDER[current])(items);
  }

  // ── views ────────────────────────────────────────────────────────────────────────────────
  function overview(o) {
    const s = (n, l, alert) => `<div class="stat${alert && n ? ' alert' : ''}"><div class="n">${esc(Number(n).toLocaleString('tr-TR'))}</div><div class="l">${esc(l)}</div></div>`;
    return `<h2>Onay bekleyenler</h2><div class="grid">
      ${s(o.suggestions, 'Mekân önerisi', 1)}${s(o.claims, 'Sahiplenme başvurusu', 1)}${s(o.photos, 'Fotoğraf', 1)}${s(o.reports, 'Kullanıcı bildirimi', 1)}${s(o.changes, 'Düzenleme önerisi', 1)}
      </div><h2 class="mt24">Genel</h2><div class="grid">
      ${s(o.visible, 'Haritadaki mekân')}${s(o.verified, 'Doğrulanmış mekân')}${s(o.users, 'Kullanıcı')}${s(o.users_7d, 'Yeni kullanıcı (7 gün)')}
      ${s(o.checkins_7d, 'Check-in (7 gün)')}${s(o.members_active, 'Aktif mekân üyeliği')}${s(o.members_ending, 'Üyeliği 7 günde bitecek', 1)}
      </div>`;
  }
  const empty = (t) => `<div class="empty">${esc(t)}</div>`;
  const note = (id) => `<textarea data-note="${esc(id)}" placeholder="Not (isteğe bağlı)"></textarea>`;
  const links = (x) => {
    const out = [];
    const m = mapLink(x.lat, x.lng);
    if (m) out.push(`<a href="${esc(m)}" target="_blank" rel="noopener noreferrer">Haritada gör</a>`);
    if (safeUrl(x.website)) out.push(`<a href="${esc(x.website)}" target="_blank" rel="noopener noreferrer">Web sitesi</a>`);
    if (x.instagram) out.push(`<a href="https://www.instagram.com/${encodeURIComponent(x.instagram)}/" target="_blank" rel="noopener noreferrer">@${esc(x.instagram)}</a>`);
    return out.length ? `<div class="meta mt6">${out.join(' · ')}</div>` : '';
  };

  const RENDER = {
    suggestions: (xs) => (xs.length ? `<div class="list">${xs.map((x) => `
      <div class="item"><div>
        <h3>${esc(x.name)} <span class="pill${x.outcome === 'VERIFIED_HOOKAH' ? ' v' : ''}">${esc(x.outcome)}</span></h3>
        <div class="meta">${esc([x.city, x.country].filter(Boolean).join(', '))} · ${esc(fmtDate(x.created_at))} · öneren: ${esc(x.by || '—')}</div>
        <dl class="kv"><dt>Adres</dt><dd>${esc(x.address || '—')}</dd><dt>Telefon</dt><dd>${esc(x.phone || '—')}</dd></dl>
        ${links(x)}
      </div><div class="actions">${note(x.id)}
        <button class="btn ok sm" data-do="sug" data-id="${esc(x.id)}" data-ok="1">Onayla, haritaya ekle</button>
        <button class="btn no sm" data-do="sug" data-id="${esc(x.id)}" data-ok="0">Reddet</button>
      </div></div>`).join('')}</div>` : empty('Bekleyen mekân önerisi yok.')),

    claims: (xs) => (xs.length ? `<div class="list">${xs.map((x) => `
      <div class="item"><div>
        <h3>${esc(x.venue)}${x.already_managed ? ' <span class="pill">zaten bir yöneticisi var</span>' : ''}</h3>
        <div class="meta">${esc(x.city || '')} · ${esc(fmtDate(x.created_at))}</div>
        <dl class="kv">
          <dt>Rol</dt><dd>${esc({ owner: 'Sahibi', manager: 'Müdür', staff_authorized: 'Yetkili çalışan' }[x.role] || x.role || '—')}</dd>
          <dt>İletişim e-posta</dt><dd>${esc(x.email || '—')}</dd>
          <dt>Telefon</dt><dd>${esc(x.phone || '—')}</dd>
          <dt>Hesap e-postası</dt><dd>${esc(x.account_email || '—')}</dd>
          <dt>Kanıt</dt><dd>${esc(typeof x.proof === 'object' ? (x.proof.text || x.proof.note || JSON.stringify(x.proof)) : x.proof)}</dd>
        </dl>
        <p class="meta">Onaylamadan önce mekânı arayıp başvuranın gerçekten yetkili olduğunu doğrula.</p>
      </div><div class="actions">${note(x.id)}
        <button class="btn ok sm" data-do="claim" data-id="${esc(x.id)}" data-ok="1">Onayla</button>
        <button class="btn no sm" data-do="claim" data-id="${esc(x.id)}" data-ok="0">Reddet</button>
      </div></div>`).join('')}</div>` : empty('Bekleyen sahiplenme başvurusu yok.')),

    photos: (xs) => (xs.length ? `<div class="list">${xs.map((x) => `
      <div class="item"><div>
        <h3>${esc(x.venue)}</h3><div class="meta">${esc(x.city || '')} · ${esc(fmtDate(x.created_at))}</div>
        <img class="photo" loading="lazy" src="${esc(photoUrl(x.path))}" alt="">
      </div><div class="actions">
        <button class="btn ok sm" data-do="photo" data-id="${esc(x.id)}" data-ok="1">Yayınla</button>
        <button class="btn no sm" data-do="photo" data-id="${esc(x.id)}" data-ok="0">Reddet</button>
      </div></div>`).join('')}</div>` : empty('Bekleyen fotoğraf yok.')),

    reports: (xs) => (xs.length ? `<div class="list">${xs.map((x) => `
      <div class="item"><div>
        <h3>${esc(x.venue)} <span class="pill">${esc({ closed: 'Kapanmış', no_hookah: 'Nargile yok', wrong_location: 'Konum yanlış', duplicate: 'Mükerrer', other: 'Diğer' }[x.kind] || x.kind)}</span></h3>
        <div class="meta">${esc(x.city || '')} · ${esc(fmtDate(x.created_at))}${x.same_venue_open > 1 ? ` · bu mekân için ${esc(x.same_venue_open)} açık bildirim` : ''}</div>
        <p>${esc(x.detail || '')}</p>${links(x)}
      </div><div class="actions">${note(x.id)}
        <button class="btn no sm" data-do="report" data-id="${esc(x.id)}" data-a="hide_venue">Mekânı haritadan kaldır</button>
        <button class="btn ghost sm" data-do="report" data-id="${esc(x.id)}" data-a="resolve">Düzeltildi, kapat</button>
        <button class="btn ghost sm" data-do="report" data-id="${esc(x.id)}" data-a="dismiss">Bildirim yanlış</button>
      </div></div>`).join('')}</div>` : empty('Açık bildirim yok.')),

    changes: (xs) => (xs.length ? `<div class="list">${xs.map((x) => {
      const rows = Object.entries(x.changes || {}).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(x.current?.[k] ?? '—')}</td><td>${esc(v)}</td></tr>`).join('');
      return `<div class="item"><div>
        <h3>${esc(x.venue)}</h3><div class="meta">${esc(x.city || '')} · ${esc(fmtDate(x.created_at))}</div>
        <table><tr><th>Alan</th><th>Şu an</th><th>Önerilen</th></tr>${rows}</table>
      </div><div class="actions">${note(x.id)}
        <button class="btn ok sm" data-do="change" data-id="${esc(x.id)}" data-ok="1">Uygula</button>
        <button class="btn no sm" data-do="change" data-id="${esc(x.id)}" data-ok="0">Reddet</button>
      </div></div>`;
    }).join('')}</div>` : empty('Bekleyen düzenleme önerisi yok.')),

    memberships: (xs) => `
      <div class="card"><h2>Ödeme kaydet (havale / elden)</h2>
        <p class="mute">Ödemeyi kaydedince mekânın üyeliği 30 gün uzar. Süre bitmeden yapılan ödeme kalan sürenin üstüne eklenir. Aynı dekont numarası iki kez sayılmaz.</p>
        <div class="row"><label>Mekân ara<input id="vq" placeholder="Mekân adı"></label><button class="btn ghost" id="vqBtn" type="button">Ara</button></div>
        <div id="vres"></div>
        <div class="row mt12">
          <label>Seçilen mekân<input id="payVenue" readonly placeholder="Önce mekân seç"></label>
          <label>Tutar<input id="payAmount" type="number" min="1" step="0.01"></label>
          <label>Para birimi<select id="payCur"><option>TRY</option><option>USD</option><option>EUR</option><option>GBP</option></select></label>
          <label>Gün<input id="payDays" type="number" min="1" max="366" value="30"></label>
          <label>Dekont / açıklama no<input id="payRef" placeholder="ör. havale-2026-12-04-1"></label>
        </div>
        <button class="btn" id="payBtn" type="button" disabled>Ödemeyi kaydet</button>
      </div>
      <h2 class="mt24">Üyelikler</h2>
      ${xs.length ? `<table><tr><th>Mekân</th><th>Şehir</th><th>Durum</th><th>Bitiş</th><th>Son ödeme</th></tr>${xs.map((x) => `<tr>
        <td>${esc(x.venue)}</td><td>${esc(x.city || '')}</td>
        <td>${new Date(x.current_period_end) > new Date() ? '<span class="pill v">aktif</span>' : '<span class="pill">bitti</span>'}</td>
        <td>${esc(fmtDay(x.current_period_end))}</td>
        <td>${x.last_payment ? esc(`${x.last_payment.amount} ${x.last_payment.currency} · ${fmtDay(x.last_payment.at)}`) : '—'}</td></tr>`).join('')}</table>` : empty('Henüz üyelik yok.')}`,
  };

  // Suspicion score (migration 0033/0037): read-only list, nothing is hidden by the score (8 Dec decision).
  const SIGNAL = {
    chain: 'zincir', tobacco_or_vape_shop: 'tekel / vape', other_business: 'başka iş türü', hookah_word: 'isimde nargile',
    refuting_evidence: 'aleyhte web kanıtı', user_report: 'açık bildirim', website_unreachable: 'web sitesi açılmıyor',
    disputed: 'tartışmalı', quarantined: 'karantinada',
  };
  // Signals the review list can be filtered by (same list as the server's check in 0052; hookah_word lowers the score).
  const REVIEW_FILTERS = ['website_unreachable', 'user_report', 'refuting_evidence', 'other_business', 'chain', 'tobacco_or_vape_shop', 'disputed', 'quarantined'];
  function review(xs, error) {
    const opts = [40, 60, 80].map((n) => `<option value="${n}"${n === reviewMin ? ' selected' : ''}>${n}+</option>`).join('');
    const sigOpts = [['', 'Hepsi (puana göre)'], ...REVIEW_FILTERS.map((k) => [k, SIGNAL[k]])]
      .map(([k, l]) => `<option value="${esc(k)}"${k === reviewSignal ? ' selected' : ''}>${esc(l)}</option>`).join('');
    const head = `<div class="card"><h2>Gözden geçir: şüpheli mekânlar</h2>
      <p class="mute">Adı veya kanıtı nargile mekânı olmadığını düşündüren, doğrulanmamış mekânlar (en şüpheli üstte, en fazla 100). Puan hiçbir mekânı gizlemez; listede ve aramada bunlar zaten en altta. Harita ve arama bağlantısından kontrol et; yanlış olduğundan eminsen satırdaki düğmeyle haritadan kaldır (gerekçe kaydedilir, Geçmiş sekmesinden geri açılabilir).</p>
      <div class="row"><label>Sinyal<select id="reviewSignal">${sigOpts}</select></label>
        ${reviewSignal ? '' : `<label>En düşük puan<select id="reviewMin">${opts}</select></label>`}</div>
      ${reviewSignal ? `<p class="mute">Yalnız "${esc(SIGNAL[reviewSignal] || reviewSignal)}" sinyali olan mekânlar, puan sınırı olmadan (en şüpheli üstte).${reviewSignal === 'website_unreachable' ? ' Web sitesi açılmıyor tek başına kapandı demek değildir (bot engeli, alan adı değişikliği); üstteki satırlarda başka sinyal de var. Haritadan ve aramadan kontrol et.' : ''}</p>` : ''}</div>`;
    if (error) return head + empty(`Liste alınamadı: ${error}${reviewSignal ? ' (sinyal filtresi için migration 0052 gerekli)' : ''}`);
    if (!xs || !xs.length) return head + empty(reviewSignal ? 'Bu sinyali taşıyan mekân yok.' : 'Bu puanın üstünde mekân yok.');
    return head + `<table><tr><th>Puan</th><th>Mekân</th><th>Yer</th><th>Sinyaller</th><th></th><th>Haritadan kaldır</th></tr>${xs.map((x) => {
      const m = mapLink(x.lat, x.lng);
      const q = `https://www.google.com/search?q=${encodeURIComponent([x.name, x.city].filter(Boolean).join(' '))}`;
      return `<tr><td><b>${esc(x.score)}</b></td><td>${esc(x.name)} <span class="pill">${esc(x.outcome)}</span></td>
        <td class="dim">${esc([x.city, x.country].filter(Boolean).join(', '))}</td>
        <td>${(x.signals || []).map((g) => `<span class="pill">${esc(SIGNAL[g] || g)}</span>`).join(' ')}</td>
        <td class="dim">${m ? `<a href="${esc(m)}" target="_blank" rel="noopener noreferrer">Harita</a> · ` : ''}<a href="${esc(q)}" target="_blank" rel="noopener noreferrer">Ara</a></td>
        <td class="actions">${Object.entries(MARK).map(([k, l]) => `<button class="btn no sm" data-do="mark" data-id="${esc(x.id)}" data-a="${k}" data-name="${esc(x.name)}">${esc(l)}</button>`).join(' ')}</td></tr>`;
    }).join('')}</table>`;
  }
  // admin_mark_venue reasons (migration 0040)
  const MARK = { no_hookah: 'Nargile yok', closed: 'Kapanmış', not_a_venue: 'Mekân değil' };

  // Owner posts (events / announcements), migration 0040. Hidden posts stay listed so they can be restored.
  function posts(xs, error) {
    const head = `<div class="card"><h2>Mekân duyuruları</h2>
      <p class="mute">Mekân sahiplerinin yayınladığı etkinlik ve duyurular (en yeni üstte, en fazla 100). Kural: tütün markası, aroma, fiyat veya indirim yok. Kural dışı olanı gizle; gizlenen duyuruyu mekân sahibi geri açamaz.</p></div>`;
    if (error) return head + empty(`Liste alınamadı: ${error}`);
    if (!xs || !xs.length) return head + empty('Henüz duyuru yok.');
    return head + `<div class="list">${xs.map((x) => `
      <div class="item"><div>
        <h3>${esc(x.title)} <span class="pill">${x.kind === 'event' ? 'Etkinlik' : 'Duyuru'}</span>${x.hidden ? ' <span class="pill">gizli</span>' : ''}</h3>
        <div class="meta">${esc(x.venue)}${x.city ? ` · ${esc(x.city)}` : ''} · ${esc(fmtDate(x.created_at))}${x.starts_at ? ` · başlangıç ${esc(fmtDate(x.starts_at))}` : ''}</div>
        <p>${esc(x.body || '')}</p>
      </div><div class="actions">${note(x.id)}
        ${x.hidden
          ? `<button class="btn ghost sm" data-do="post" data-id="${esc(x.id)}" data-ok="0">Geri aç</button>`
          : `<button class="btn no sm" data-do="post" data-id="${esc(x.id)}" data-ok="1">Gizle</button>`}
      </div></div>`).join('')}</div>`;
  }

  // Contact details (phone / website / Instagram) that venue managers changed directly (0046, no approval step).
  // Each row can be undone: the server puts back the values from before that row (none = research values again).
  const CONTACT_KEYS = [['phone', 'Telefon'], ['website', 'Web'], ['instagram', 'Instagram']];
  function contactCell(vals, other) {
    if (vals == null) return '<span class="dim">araştırma bilgisi</span>';
    return CONTACT_KEYS.map(([k, l]) => {
      const val = vals[k] || '—';
      const changed = other !== undefined && (other == null || (other[k] || null) !== (vals[k] || null));
      return `<div${changed ? '' : ' class="dim"'}>${esc(l)}: ${changed ? `<b>${esc(val)}</b>` : esc(val)}</div>`;
    }).join('');
  }
  function contacts(xs, err) {
    const head = `<p class="mute">Onaylı mekân yöneticileri telefon, web sitesi ve Instagram'ı onaysız değiştirir (karar 24 Ara). Yanlış ya da kötü niyetli bir değişikliği <b>Geri al</b> ile o değişiklikten önceki hâline döndür; önceden yöneticinin girdiği bilgi yoksa mekân araştırmadan gelen bilgiye döner. Geri alma da listeye yazılır.</p>`;
    if (err) return head + empty(`Liste açılamadı: ${err} (migration 0046 uygulanmış mı?)`);
    if (!xs.length) return head + empty('Henüz iletişim değişikliği yok.');
    return head + `<table><tr><th>Zaman</th><th>Mekân</th><th>Kim</th><th>Önce</th><th>Sonra</th><th></th></tr>${xs.map((x) => `<tr>
      <td>${esc(fmtDate(x.created_at))}</td>
      <td>${esc(x.venue_name || '—')}</td>
      <td>${x.action === 'revert' ? '<span class="pill">geri alma</span>' : x.by_admin ? '<span class="pill">admin / eski yönetici</span>' : '<span class="pill v">mekân yöneticisi</span>'}</td>
      <td>${contactCell(x.old_values)}</td>
      <td>${contactCell(x.new_values, x.old_values)}</td>
      <td><button class="btn ghost sm" data-do="contact" data-id="${esc(x.id)}" data-name="${esc(x.venue_name || '')}">Geri al</button></td></tr>`).join('')}</table>`;
  }

  function history(xs) {
    const label = {
      'suggestion.approve': 'Öneri onaylandı', 'suggestion.reject': 'Öneri reddedildi', 'claim.approve': 'Sahiplenme onaylandı',
      'claim.reject': 'Sahiplenme reddedildi', 'photo.approve': 'Fotoğraf yayınlandı', 'photo.reject': 'Fotoğraf reddedildi',
      'report.hide_venue': 'Mekân kaldırıldı', 'report.resolve': 'Bildirim kapatıldı', 'report.dismiss': 'Bildirim yanlış bulundu',
      'change.approve': 'Düzenleme uygulandı', 'change.reject': 'Düzenleme reddedildi', 'venue.unhide': 'Mekân geri açıldı',
      'venue.mark': 'Mekân kaldırıldı (gözden geçir)', 'post.hide': 'Duyuru gizlendi', 'post.unhide': 'Duyuru geri açıldı',
    };
    // venue.mark targets the venue; report.hide_venue targets the report and carries venue_id in detail
    const venueOf = (x) => (x.action === 'venue.mark' ? x.target : x.action === 'report.hide_venue' ? x.detail?.venue_id : null);
    return xs.length ? `<table><tr><th>Zaman</th><th>İşlem</th><th>Not</th><th></th></tr>${xs.map((x) => {
      const vid = venueOf(x);
      const what = x.action === 'venue.mark' ? [x.detail?.name, MARK[x.detail?.reason]].filter(Boolean).join(' · ') : '';
      return `<tr><td>${esc(fmtDate(x.at))}</td><td>${esc(label[x.action] || x.action)}${what ? ` <span class="dim">${esc(what)}</span>` : ''}</td><td>${esc(x.detail?.note || '')}</td>
        <td>${vid ? `<button class="btn ghost sm" data-do="unhide" data-id="${esc(vid)}">Geri aç</button>` : ''}</td></tr>`;
    }).join('')}</table>` : empty('Henüz işlem yok.');
  }

  // ── actions ──────────────────────────────────────────────────────────────────────────────
  let payVenueId = null;
  $('view').addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const id = b.dataset.id;
    const noteEl = id ? document.querySelector(`[data-note="${CSS.escape(id)}"]`) : null;
    const n = noteEl?.value.trim() || null;
    const ok = b.dataset.ok === '1';
    switch (b.dataset.do) {
      case 'sug': return act(b, 'admin_decide_suggestion', { p_venue: id, p_approve: ok, p_note: n }, ok ? 'Mekân haritaya eklendi.' : 'Öneri reddedildi.');
      case 'claim':
        if (ok && !confirm('Bu kişi mekânın yöneticisi olacak. Onaylıyor musun?')) return;
        return act(b, 'admin_decide_claim', { p_claim: id, p_approve: ok, p_note: n }, ok ? 'Sahiplenme onaylandı.' : 'Başvuru reddedildi.');
      case 'photo': return act(b, 'admin_decide_photo', { p_photo: id, p_approve: ok }, ok ? 'Fotoğraf yayında.' : 'Fotoğraf reddedildi.');
      case 'report':
        if (b.dataset.a === 'hide_venue' && !confirm('Mekân haritadan kaldırılacak. Emin misin?')) return;
        return act(b, 'admin_resolve_report', { p_report: id, p_action: b.dataset.a, p_note: n }, 'Bildirim kapatıldı.');
      case 'mark':
        if (!confirm(`"${b.dataset.name}" haritadan kaldırılacak (${MARK[b.dataset.a] || b.dataset.a}). Emin misin?`)) return;
        return act(b, 'admin_mark_venue', { p_venue: id, p_reason: b.dataset.a, p_note: null }, 'Mekân haritadan kaldırıldı.');
      case 'contact':
        if (!confirm(`"${b.dataset.name}" iletişim bilgisi bu değişiklikten önceki hâline dönecek. Emin misin?`)) return;
        return act(b, 'admin_revert_venue_contact', { p_id: Number(id) }, 'İletişim bilgisi geri alındı.');
      case 'unhide':
        if (!confirm('Mekân haritaya geri dönecek. Emin misin?')) return;
        return act(b, 'admin_unhide_venue', { p_venue: id }, 'Mekân haritaya geri döndü.');
      case 'post': return act(b, 'admin_hide_post', { p_post: id, p_hidden: ok, p_note: n }, ok ? 'Duyuru gizlendi.' : 'Duyuru geri açıldı.');
      case 'change': return act(b, 'admin_decide_change', { p_change: id, p_approve: ok, p_note: n }, ok ? 'Düzenleme uygulandı.' : 'Düzenleme reddedildi.');
      case 'pick':
        payVenueId = id;
        $('payVenue').value = b.dataset.name;
        $('payBtn').disabled = false;
        return;
    }
    if (b.id === 'vqBtn') {
      const xs = await rpc('admin_find_venues', { p_q: $('vq').value });
      $('vres').innerHTML = xs.length
        ? `<table>${xs.map((x) => `<tr><td>${esc(x.name)}</td><td class="dim">${esc([x.city, x.country].filter(Boolean).join(', '))}</td><td class="dim">${x.featured_until && new Date(x.featured_until) > new Date() ? `üye · ${esc(fmtDay(x.featured_until))}` : ''}</td><td><button class="btn ghost sm" data-do="pick" data-id="${esc(x.id)}" data-name="${esc(x.name)}">Seç</button></td></tr>`).join('')}</table>`
        : empty('Mekân bulunamadı.');
    }
    if (b.id === 'payBtn') {
      const amount = Number($('payAmount').value);
      const days = Number($('payDays').value);
      const ref = $('payRef').value.trim();
      if (!payVenueId || !(amount > 0) || !ref) return toast('Mekân, tutar ve dekont no gerekli.');
      if (!confirm(`${$('payVenue').value} için ${amount} ${$('payCur').value} ödeme kaydedilecek, üyelik ${days} gün uzayacak. Onaylıyor musun?`)) return;
      b.disabled = true;
      try {
        const end = await rpc('record_venue_payment', { p_venue: payVenueId, p_amount: amount, p_currency: $('payCur').value, p_provider: 'manual', p_ref: ref, p_days: days });
        toast(`Kaydedildi. Üyelik bitişi: ${fmtDay(end)}`);
        payVenueId = null;
        await refresh();
      } catch (err) {
        toast(err.message);
        b.disabled = false;
      }
    }
  });
  $('view').addEventListener('change', (e) => {
    if (e.target.id === 'reviewMin') { reviewMin = Number(e.target.value) || 40; refresh(); }
    if (e.target.id === 'reviewSignal') { reviewSignal = e.target.value || ''; refresh(); }
  });
  $('view').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.id === 'vq') { e.preventDefault(); $('vqBtn').click(); }
  });

  // ── login flow ───────────────────────────────────────────────────────────────────────────
  function show(which) {
    for (const id of ['login', 'denied', 'app']) $(id).hidden = id !== which;
    $('who').hidden = which === 'login';
    $('whoEmail').textContent = session?.email || '';
  }
  $('emailForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('loginMsg').textContent = '';
    try {
      save(await auth('token?grant_type=password', { email: $('email').value.trim(), password: $('password').value }));
      $('password').value = '';
      await start();
    } catch (err) {
      $('loginMsg').textContent = /invalid login credentials|invalid_grant|400/i.test(err.message)
        ? 'E-posta ya da şifre hatalı. Şifreyi unuttuysan uygulamadan sıfırla.'
        : err.message;
    }
  });
  $('logout').addEventListener('click', async () => {
    try { await fetch(`${C.supabaseUrl}/auth/v1/logout`, { method: 'POST', headers: { apikey: C.publishableKey, authorization: `Bearer ${session.access_token}` } }); } catch { /* ignore */ }
    save(null);
    show('login');
  });

  async function start() {
    try {
      const t = await token();
      if (!isAdminToken(t)) return show('denied');
      show('app');
      await refresh();
    } catch {
      save(null);
      show('login');
    }
  }
  try { session = JSON.parse(localStorage.getItem(SKEY) || sessionStorage.getItem(SKEY) || 'null'); } catch { session = null; }
  session ? start() : show('login');
})();
