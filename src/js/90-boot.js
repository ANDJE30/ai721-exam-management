/* =====================================================================
   Démarrage : choix du stockage, page d'accès, synchronisation
   ===================================================================== */
const withTimeout = (p, ms) => Promise.race([p, sleep(ms).then(() => null)]);
function onHash() { if (!boot.hash) { boot.hash = true; window.addEventListener('hashchange', route); } }
async function boot() {
  S.ui.sit = lsGet('sit', null);
  setTimeout(showConsentBanner, 700);
  $('#app').innerHTML = `<div class="home"><section class="hero" style="padding-bottom:60px"><div class="in-hero"><div class="ttl"><div class="eyebrow">Secrétariat des évaluations</div><h1>AI721 <em>ASTRA LUZ</em> 2.0</h1><p>Ouverture de la base de données…</p></div></div></section></div>`;
  let db = null;
  if (window.claude && typeof window.claude.use === 'function') {
    const [d, dl, u] = await Promise.all([withTimeout(window.claude.use('db').catch(() => null), 9000), withTimeout(window.claude.use('downloads').catch(() => null), 9000), withTimeout(window.claude.use('user').catch(() => null), 9000)]);
    db = d; S.caps.downloads = dl; S.caps.user = u;
  }
  onHash(); registerSW();
  /* La démonstration s'ouvre sans compte et sans jamais charger la base réelle */
  if (lsGet('demo', false)) { await enterDemo(); return; }
  const fcfg = !db && typeof cloudConfig === 'function' ? cloudConfig() : null;
  if (fcfg) {
    try { await cloudBoot(fcfg); return; }
    catch (e) { console.error(e); setTimeout(() => toast('Base en ligne indisponible (' + (e.message || e) + ') : ouverture en base locale.', 'bad'), 400); }
  }
  if (db) {
    AUTH.store = new SharedStore(db); AUTH.mode = 'shared';
    const ok = await Promise.race([AUTH.store.get('cfg/settings').then(() => true, () => false), sleep(15000).then(() => false)]);
    if (!ok) { AUTH.store = await new LocalStore('reel').open(); AUTH.mode = 'local'; setTimeout(() => toast('Base partagée injoignable : travail en base locale. Pensez à sauvegarder.', 'bad'), 400); }
  } else { AUTH.store = await new LocalStore('reel').open(); AUTH.mode = 'local'; }
  S.mode = AUTH.mode;
  if (AUTH.store.volatile) setTimeout(() => toast('Ce navigateur bloque le stockage local : les données seront perdues à la fermeture. Sauvegardez régulièrement.', 'bad'), 600);
  /* Seule l'identité de l'établissement (en-tête de la page d'accès) est lue avant la connexion */
  try { const st = await AUTH.store.get('cfg/settings'); if (st) { S.settings = deepMerge(clone(DEFAULT_SETTINGS), st); migrateSettings(S.settings); if (!S.settings.logo) S.settings.logo = DEFAULT_LOGO; } } catch (e) { }
  await accLoad();
  const ss = sessGet();
  if (ss && ss.k === AUTH.mode && Date.now() - ss.t < IDLE_MS && await sessValid(ss)) { const a = accAll().find(x => x.id === ss.id && x.active !== false && !x.mustChange && x.hash); if (a) { AUTH.acct = a; await openRealData(); return; } }
  const msg = lsGet('gatemsg', ''); lsSet('gatemsg', '');
  renderGate(msg);
}
async function enterDemo() {
  const st = await new LocalStore('demo').open();
  AUTH.demo = true; AUTH.store = st; AUTH.mode = 'demo';
  AUTH.acct = { id: 'demo', login: 'demo', name: 'Démonstration', role: 'coordination', levels: [], canLift: true, demo: true };
  S.store = st; S.mode = 'demo';
  await loadAll(); if (!S.initialized || !Object.keys(S.evals).length) { await buildDemo(); await loadAll(); }
  await accLoad(); lsSet('demo', true);
  if (!S.ui.sit) S.ui.sit = S.settings.sitCourante || 1;
  if (S.ui.level && S.ui.level !== 'all' && !levelById(S.ui.level)) S.ui.level = null;
  S.ui.view = 'accueil'; if (location.hash && location.hash !== '#accueil') location.hash = 'accueil'; route();
}
/* Application installable (PWA) : uniquement sur le site hébergé */
function registerSW() {
  try { if (!window.ASTRA_WEB || !('serviceWorker' in navigator) || location.protocol !== 'https:' || registerSW.done) return; registerSW.done = true; navigator.serviceWorker.register('sw.js').catch(() => { }); } catch (e) { }
}
function subscribeShared() {
  const st = S.store;
  st.subscribe('classes', docs => { if (S.store !== st) return; S.classes = {}; docs.forEach(d => { if (!UNSAFE_KEYS.has(d.id)) S.classes[d.id] = sanitizeDeep(d.data); }); rerender(); });
  st.subscribe('evals', docs => { if (S.store !== st) return; const next = {}; docs.forEach(d => { if (!UNSAFE_KEYS.has(d.id)) next[d.id] = sanitizeDeep(d.data); }); S.evals = next; rerender(); });
  st.subscribe('cfg', docs => { if (S.store !== st) return; docs.forEach(d => { const v = sanitizeDeep(d.data); if (d.id === 'settings') { S.settings = deepMerge(clone(DEFAULT_SETTINGS), v); migrateSettings(S.settings); if (!S.settings.logo) S.settings.logo = DEFAULT_LOGO; } if (d.id === 'subjects') S.subjects = v.list || []; if (d.id === 'teachers') S.teachers = v.list || []; if (d.id === 'rooms') S.rooms = v.list || []; if (d.id === 'security') S.security = v; if (d.id === 'accounts' && S.mode !== 'cloud') { AUTH.accounts = v.list || []; const me = AUTH.accounts.find(x => x.id === AUTH.acct?.id); if (AUTH.acct && !isDemo() && me && me.active === false) logout('Votre compte a été désactivé par le super administrateur.'); } }); if (docs.some(d => d.id === 'settings')) S.initialized = true; rerender(); });
}
/* Ne pas redessiner sous les doigts de l'utilisateur pendant une saisie */
document.addEventListener('focusin', ev => { S.ui.busyForm = !!ev.target.closest('.scan-zone, .modal, #sv-body, form, #mt-body'); });
document.addEventListener('focusout', () => { setTimeout(() => { if (!document.activeElement || document.activeElement === document.body) S.ui.busyForm = false; }, 50); });
boot().catch(e => { console.error(e); $('#app').innerHTML = `<div style="padding:24px"><h2>Démarrage impossible</h2><p>${esc(e.message)}</p></div>`; });
