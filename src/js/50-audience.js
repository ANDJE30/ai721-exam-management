/* =====================================================================
   Mesure d'audience, avec accord : compteurs internes agrégés par jour
   (aucun identifiant de personne) et, si le collège l'active,
   GoatCounter (service sans cookie) appelé par notre propre code.
   ===================================================================== */
const AUD = { views: {}, levels: {}, roles: {}, sessions: 0, dirty: false, last: '', timer: null };
const audienceOn = () => !!consentState()?.audience;
const goatCode = () => { const c = window.ASTRA_ANALYTICS && window.ASTRA_ANALYTICS.goatcounter; return typeof c === 'string' && /^[a-z0-9-]{2,40}$/.test(c) ? c : null; };
/* Page vue : appelée à chaque changement d'écran et à l'affichage de la page d'accès */
function trackView(view) {
  if (!audienceOn() || view === AUD.last) return; AUD.last = view;
  const gc = goatCode();
  if (gc && window.ASTRA_WEB) {
    const p = '/' + (view || 'accueil');
    try { fetch(`https://${gc}.goatcounter.com/count?p=${encodeURIComponent(p)}&t=${encodeURIComponent(document.title.slice(0, 120))}&rnd=${Math.random().toString(36).slice(2)}`, { mode: 'no-cors', credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true }).catch(() => { }); } catch (e) { }
  }
  if (!AUTH.acct || isDemo() || view === 'acces') return;
  AUD.views[view] = (AUD.views[view] || 0) + 1;
  if (S.ui.level) AUD.levels[S.ui.level] = (AUD.levels[S.ui.level] || 0) + 1;
  AUD.dirty = true; if (!AUD.timer) AUD.timer = setTimeout(flushAudience, 120000);
}
function trackSession() {
  if (!audienceOn() || !AUTH.acct || isDemo()) return;
  AUD.sessions++; AUD.roles[AUTH.acct.role] = (AUD.roles[AUTH.acct.role] || 0) + 1; AUD.dirty = true;
  if (!AUD.timer) AUD.timer = setTimeout(flushAudience, 120000);
}
/* Écriture groupée : un document par jour, compteurs additionnés (au plus une écriture toutes les deux minutes) */
async function flushAudience() {
  clearTimeout(AUD.timer); AUD.timer = null;
  if (!AUD.dirty || !S.store || isDemo()) return;
  const day = todayISO().replace(/-/g, ''); const add = (a, b) => { const o = { ...(a || {}) }; for (const [k, v] of Object.entries(b)) o[k] = (+o[k] || 0) + v; return o; };
  const snap = { views: AUD.views, levels: AUD.levels, roles: AUD.roles, sessions: AUD.sessions };
  AUD.views = {}; AUD.levels = {}; AUD.roles = {}; AUD.sessions = 0; AUD.dirty = false;
  try {
    const cur = (await S.store.get('stats/' + day)) || {};
    await S.store.set('stats/' + day, { day: todayISO(), views: add(cur.views, snap.views), levels: add(cur.levels, snap.levels), roles: add(cur.roles, snap.roles), sessions: (+cur.sessions || 0) + snap.sessions, at: Date.now() });
  } catch (e) { }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushAudience(); });

/* ---------- Écran : mesure d'audience (super administrateur) ---------- */
V.audience = el => {
  const gc = goatCode();
  el.innerHTML = pageHead('Mesure d’audience', 'Comptage anonyme des écrans consultés et des sessions, avec l’accord de chaque utilisateur donné dans le bandeau « Cookies et stockage ». Aucun nom, aucun identifiant de personne n’est enregistré.') +
    `<div id="au-body"><div class="panel"><span class="spin"></span></div></div>`;
  (async () => {
    await flushAudience();
    const days = []; for (let i = 29; i >= 0; i--) days.push(addDays(todayISO(), -i));
    let docs = []; try { docs = (await S.store.list('stats')).map(d => d.data).filter(d => d && d.day >= days[0]); } catch (e) { }
    const by = Object.fromEntries(docs.map(d => [d.day, d]));
    const sum = k => { const o = {}; docs.forEach(d => Object.entries(d[k] || {}).forEach(([x, v]) => o[x] = (o[x] || 0) + (+v || 0))); return o; };
    const views = sum('views'), levels = sum('levels'), roles = sum('roles');
    const totViews = Object.values(views).reduce((a, b) => a + b, 0), totSess = docs.reduce((a, d) => a + (+d.sessions || 0), 0);
    const label = id => (NAV.flatMap(g => g.items).find(i => i[0] === id) || [id, id === 'accueil' ? 'Accueil' : id])[1];
    const top = Object.entries(views).sort((a, b) => b[1] - a[1]);
    const box = $('#au-body', el); if (!box) return;
    box.innerHTML = `<div class="grid g4">${kpi(totSess, 'Sessions', '30 derniers jours')}${kpi(totViews, 'Écrans consultés', '30 derniers jours')}${kpi(top[0] ? esc(label(top[0][0])) : '—', 'Écran le plus consulté', top[0] ? top[0][1] + ' fois' : '')}${kpi(audienceOn() ? 'oui' : 'non', 'Comptage sur ce poste', audienceOn() ? 'accord donné' : 'accord non donné')}</div>
      <div class="panel"><header><h3>Sessions par jour</h3></header>${barChartSvg(days.slice(-14).map(d => ({ l: fmtDate(d, 'short').slice(0, 5), v: +(by[d]?.sessions || 0) })), { h: 170, fmt: v => String(v) })}</div>
      <div class="grid g2"><div class="tw"><table class="t"><thead><tr><th>Écran</th><th class="r">Consultations</th></tr></thead><tbody>${top.map(([k, v]) => `<tr><td>${esc(label(k))}</td><td class="r num">${v}</td></tr>`).join('') || '<tr><td colspan="2" class="muted">Aucune donnée pour l’instant.</td></tr>'}</tbody></table></div>
      <div class="tw"><table class="t"><thead><tr><th>Préfecture ou rôle</th><th class="r">Volume</th></tr></thead><tbody>${LEVELS.map(l => `<tr><td>${l.pref}</td><td class="r num">${levels[l.id] || 0}</td></tr>`).join('')}${Object.entries(roles).map(([r, v]) => `<tr><td>Sessions · ${esc(ROLES[r] || r)}</td><td class="r num">${v}</td></tr>`).join('')}</tbody></table></div></div>
      <div class="panel"><header><h3>Mesure du site public (GoatCounter)</h3><span class="pill ${gc ? 'ok' : 'neutral'}">${gc ? 'activée : ' + esc(gc) : 'non activée'}</span></header>
        <p class="small">GoatCounter compte les visites sans cookie et sans identifiant personnel. Seul le nom de l’écran consulté lui est transmis, et seulement avec l’accord du visiteur. Pour l’activer : créer un compte gratuit sur goatcounter.com (code du site, par exemple <span class="mono">cfxvogt</span>), puis inscrire ce code dans le fichier <span class="mono">config.js</span> du site : <span class="mono">window.ASTRA_ANALYTICS = { goatcounter: "cfxvogt" };</span></p></div>`;
  })();
};
