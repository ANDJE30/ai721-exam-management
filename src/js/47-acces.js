/* =====================================================================
   Comptes, connexion et droits d'accès
   Super administrateur (coordination du second cycle) et préfets adjoints
   ===================================================================== */
const PW_ITER = 150000;
const IDLE_MS = 30 * 60 * 1000;
/* Compte initial du super administrateur. Seule l'empreinte PBKDF2 du mot de passe provisoire figure ici ;
   ce mot de passe doit être remplacé à la première connexion. */
const BOOT_ADMIN = {
  id: 'superadmin', login: 'superadmin', name: 'Super administrateur', fonction: 'Coordination du second cycle',
  role: 'coordination', levels: [], canLift: true, active: true, mustChange: true, builtin: true,
  salt: 'b43d3d44fa66dbab9b8590912954d926', hash: 'f90f78c431a55e190b8b1fb5325a5408ede2b9a89d0f62b48b3249a76bc40b2a', iter: PW_ITER
};
const AUTH = { acct: null, demo: false, store: null, mode: 'local', accounts: [] };

/* ---------- Empreintes et secrets ---------- */
const toHex = b => [...b].map(x => x.toString(16).padStart(2, '0')).join('');
const fromHex = h => new Uint8Array((String(h).match(/../g) || []).map(x => parseInt(x, 16)));
const randHex = n => toHex(crypto.getRandomValues(new Uint8Array(n)));
async function pbkdf2(pw, salt, iter = PW_ITER) {
  if (!(window.crypto && crypto.subtle)) throw new Error('Ce navigateur ne sait pas protéger les mots de passe. Utilisez Chrome, Edge ou Firefox à jour, sur une adresse https.');
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(pw).normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(salt), iterations: iter }, key, 256);
  return toHex(new Uint8Array(bits));
}
function genPassword() {
  const all = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  for (;;) { const s = [...crypto.getRandomValues(new Uint32Array(12))].map(x => all[x % all.length]).join(''); if (/[A-Z]/.test(s) && /[a-z]/.test(s) && /\d/.test(s)) return `${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8)}`; }
}
function genRecovery() { const all = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; return [...crypto.getRandomValues(new Uint32Array(16))].map(x => all[x % all.length]).join('').match(/..../g).join('-'); }
function pwProblem(pw, login) {
  if (String(pw).length < 10) return 'Dix caractères au moins.';
  if (!/[A-Za-zÀ-ÿ]/.test(pw) || !/\d/.test(pw)) return 'Mélangez des lettres et des chiffres.';
  if (login && norm(pw).includes(norm(login).split('@')[0])) return 'Le mot de passe ne doit pas contenir l’identifiant.';
  return '';
}

/* ---------- Droits ---------- */
const isDemo = () => AUTH.demo || S.mode === 'demo';
const isAdmin = () => isDemo() || AUTH.acct?.role === 'coordination';
function allowedLevels() { if (isAdmin()) return LEVELS.map(l => l.id); return (AUTH.acct?.levels || []).filter(l => levelById(l)); }
const canSeeLevel = lv => allowedLevels().includes(lv);
const canWrite = () => isAdmin() || ['prefet', 'secretariat'].includes(AUTH.acct?.role);
const canLiftLevel = lv => isAdmin() || (AUTH.acct?.role === 'prefet' && !!AUTH.acct.canLift && (!lv || canSeeLevel(lv)));
const canManageLevel = lv => isAdmin() || (AUTH.acct?.role === 'prefet' && (!lv || canSeeLevel(lv)));
const ADMIN_VIEWS = ['journal', 'utilisateurs', 'audience', 'parametres'];
const viewAllowed = v => !ADMIN_VIEWS.includes(v) || isAdmin();
const acctLevelsLabel = a => (a.role === 'coordination' ? 'Tout le second cycle' : (a.levels || []).map(l => levelById(l)?.nom).filter(Boolean).join(', ') || 'aucune');

/* Écritures filtrées selon le compte : lecture seule, préfecture attribuée, paramètres réservés */
class GuardStore {
  constructor(inner) { this.inner = inner; this.kind = inner.kind; this.volatile = inner.volatile; }
  _deny(msg) { toast(msg, 'bad'); return false; }
  _ok(path, data) {
    if (isAdmin()) return true;
    if (path.startsWith('logs/') || path.startsWith('stats/')) return true;
    const a = AUTH.acct || {};
    if (!['prefet', 'secretariat'].includes(a.role)) return this._deny('Compte en lecture seule : aucune modification possible.');
    if (['cfg/settings', 'cfg/security', 'cfg/accounts', 'cfg/owner', 'cfg/subjects'].includes(path)) return this._deny('Modification réservée au super administrateur.');
    const [col, id] = path.split('/');
    if (col === 'classes' || col === 'evals') {
      const cur = (col === 'classes' ? S.classes : S.evals)[id];
      const lvs = [data && data.level, cur && cur.level].filter(Boolean);
      if (lvs.some(l => !canSeeLevel(l))) return this._deny('Cette donnée appartient à une autre préfecture.');
    }
    return true;
  }
  get(p) { return this.inner.get(p); }
  list(c) { return this.inner.list(c); }
  subscribe(c, cb) { return this.inner.subscribe(c, cb); }
  set(p, d) { return this._ok(p, d) ? this.inner.set(p, d) : Promise.resolve(false); }
  update(p, d) { return this._ok(p, d) ? this.inner.update(p, d) : Promise.resolve(false); }
  delete(p) { return this._ok(p) ? this.inner.delete(p) : Promise.resolve(false); }
  setMany(entries) { const ok = entries.filter(([p, d]) => this._ok(p, d)); return this.inner.setMany(ok); }
  wipe() { return isDemo() && this.inner.wipe ? this.inner.wipe() : Promise.resolve(false); }
}

/* ---------- Comptes en base locale ou partagée ---------- */
async function accLoad() { try { const d = await AUTH.store.get('cfg/accounts'); AUTH.accounts = sanitizeDeep((d && d.list) || []).filter(a => a && typeof a.id === 'string' && typeof a.login === 'string'); } catch (e) { AUTH.accounts = AUTH.accounts || []; } return AUTH.accounts; }
function accAll() {
  const l = clone(AUTH.accounts || []);
  if (!l.some(a => a.role === 'coordination' && a.active !== false)) l.unshift(isDemo() ? { ...clone(BOOT_ADMIN), name: 'Super administrateur (démonstration)', salt: '', hash: '' } : clone(BOOT_ADMIN));
  return l;
}
function accPut(a) { const c = clone(a); delete c.builtin; const i = AUTH.accounts.findIndex(x => x.id === c.id); if (i < 0) AUTH.accounts.push(c); else AUTH.accounts[i] = c; }
const accSave = () => AUTH.store.set('cfg/accounts', { list: AUTH.accounts, at: Date.now() });
async function setPassword(a, pw) { a.salt = randHex(16); a.iter = PW_ITER; a.hash = await pbkdf2(pw, a.salt); a.pwAt = Date.now(); }

/* Liste unifiée (base locale, partagée ou Firebase) pour l'écran des comptes */
async function accListAll() {
  if (S.mode === 'cloud') {
    const q = await CLOUD.db.collection('users').get();
    return q.docs.map(d => { const x = d.data(); return { id: d.id, login: x.email, email: x.email, name: x.name || x.email, fonction: x.fonction || '', role: x.role, levels: x.levels || [], canLift: !!x.canLift, active: !['desactive', 'attente'].includes(x.role), pending: x.role === 'attente', mustChange: !!x.mustChange, lastLogin: x.lastSeen, createdAt: x.createdAt }; });
  }
  await accLoad(); return accAll();
}
async function accCreate(o) {
  const pw = genPassword();
  if (S.mode === 'cloud') {
    const fb = window.firebase;
    const app2 = fb.apps.find(a => a.name === 'astra-admin') || fb.initializeApp(CLOUD.cfg, 'astra-admin');
    const a2 = app2.auth();
    if (window.ASTRA_EMULATOR && !a2.__emu) { a2.useEmulator('http://127.0.0.1:9099', { disableWarnings: true }); a2.__emu = true; }
    try { await a2.setPersistence(fb.auth.Auth.Persistence.NONE); } catch (e) { }
    let r; try { r = await a2.createUserWithEmailAndPassword(o.login, pw); } catch (e) { throw new Error(fbErr(e)); }
    try { await r.user.updateProfile({ displayName: o.name }); } catch (e) { }
    await CLOUD.db.doc('users/' + r.user.uid).set({ name: o.name, email: o.login, fonction: o.fonction || '', role: o.role, levels: o.levels, canLift: !!o.canLift, mustChange: true, createdAt: Date.now(), createdBy: CLOUD.user.uid });
    try { await a2.signOut(); } catch (e) { }
    return { id: r.user.uid, pw };
  }
  await accLoad();
  if (accAll().some(a => norm(a.login) === norm(o.login))) throw new Error('Cet identifiant est déjà utilisé.');
  const a = { id: uid('u'), login: o.login.trim(), name: o.name.trim(), fonction: o.fonction || '', role: o.role, levels: o.levels, canLift: !!o.canLift, active: true, mustChange: true, createdAt: Date.now(), createdBy: AUTH.acct?.name || '' };
  await setPassword(a, pw); accPut(a); await accSave();
  return { id: a.id, pw };
}
async function accUpdate(id, patch) {
  if (S.mode === 'cloud') { const p = { ...patch }; if ('active' in p) { if (!p.active) p.role = 'desactive'; delete p.active; } await CLOUD.db.doc('users/' + id).set(p, { merge: true }); return; }
  await accLoad(); const a = accAll().find(x => x.id === id); if (!a) throw new Error('Compte introuvable.');
  Object.assign(a, patch); accPut(a); await accSave();
}
async function accResetPw(id) {
  if (S.mode === 'cloud') { const a = (await accListAll()).find(x => x.id === id); await CLOUD.auth.sendPasswordResetEmail(a.email); return null; }
  await accLoad(); const a = accAll().find(x => x.id === id); if (!a) throw new Error('Compte introuvable.');
  const pw = genPassword(); await setPassword(a, pw); a.mustChange = true; accPut(a); await accSave(); return pw;
}

/* ---------- Session (onglet courant) et verrouillage automatique ---------- */
const SESS_KEY = 'astraluz:sess';
/* Session signée : l'empreinte du compte entre dans la signature, une session forgée à la main est rejetée */
async function sessSig(id, k, t, n) { const a = (AUTH.accounts || []).find(x => x.id === id) || (id === BOOT_ADMIN.id ? BOOT_ADMIN : null); return sha256(['astraluz-sess', id, k, t, n, a ? a.hash : ''].join('|')); }
async function sessSave() { try { const id = AUTH.acct.id, k = AUTH.mode, t = Date.now(), n = randHex(12); sessionStorage.setItem(SESS_KEY, JSON.stringify({ id, k, t, n, sig: await sessSig(id, k, t, n) })); } catch (e) { } }
async function sessValid(ss) { try { return !!ss && !!ss.sig && ctEq(ss.sig, await sessSig(ss.id, ss.k, ss.t, ss.n)); } catch (e) { return false; } }
function sessGet() { try { return JSON.parse(sessionStorage.getItem(SESS_KEY) || 'null'); } catch (e) { return null; } }
function sessClear() { try { sessionStorage.removeItem(SESS_KEY); } catch (e) { } }
let lastAct = Date.now();
['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(ev => document.addEventListener(ev, () => { lastAct = Date.now(); }, { passive: true, capture: true }));
setInterval(() => {
  if (!AUTH.acct || isDemo()) return;
  if (Date.now() - lastAct > IDLE_MS) logout('Session verrouillée après 30 minutes d’inactivité. Reconnectez-vous.');
  else if (S.mode !== 'cloud') sessSave();
}, 30000);
function logout(msg) {
  sessClear(); if (msg) lsSet('gatemsg', msg);
  if (AUTH.acct && !isDemo()) audit('Déconnexion', AUTH.acct.name || '');
  flushAudience(); AUTH.acct = null;
  setTimeout(async () => { if (S.mode === 'cloud' && CLOUD.auth) { try { await CLOUD.auth.signOut(); } catch (e) { } } location.hash = ''; location.reload(); }, 150);
}
/* Limitation des essais : 5 échecs puis attente croissante */
function lgWait() { const f = lsGet('lgfail', { n: 0, until: 0 }); return f.until > Date.now() ? Math.ceil((f.until - Date.now()) / 1000) : 0; }
function lgFail() { const f = lsGet('lgfail', { n: 0, until: 0 }); f.n++; if (f.n >= 5) f.until = Date.now() + Math.min(15, 2 ** (f.n - 5)) * 60000; lsSet('lgfail', f); }
const lgOk = () => lsSet('lgfail', { n: 0, until: 0 });

/* ---------- Page d'accès : connexion ou démonstration ---------- */
function gateHero(sub) {
  const st = S.settings;
  return `<section class="hero gate-hero"><canvas id="sky" aria-hidden="true"></canvas><div class="in-hero">
    <div class="bar-top"><div class="inst">${logoHTML()}<div><b>${esc(st.etab)}</b><span>${esc(st.tutelle)} · ${esc(st.ville)}</span></div></div><span class="modechip">${ic('lock')} Accès sécurisé</span></div>
    <div class="ttl"><div class="eyebrow">Secrétariat des évaluations · second cycle · année scolaire ${esc(st.annee)}</div><h1>AI721 <em>ASTRA LUZ</em> 2.0</h1><p>${sub}</p></div>
  </div></section>`;
}
const gateFoot = () => `<p class="gate-foot tiny muted">${legalLinks()}<br>${esc(S.settings.coordo)}, ${esc(S.settings.coordoTitre)} · ${APP.name} v${APP.version} · ${esc(S.settings.sigle)}<br>${brandLine()}</p>`;
function renderGate(msg) {
  const cloud = S.mode === 'cloud';
  $('#app').innerHTML = `<div class="home gate">${gateHero('Les interfaces des préfectures sont réservées aux comptes attribués par le super administrateur. La démonstration reste ouverte à tous, avec des données fictives.')}
    <div class="gate-grid">
      <form class="panel stack gate-card" id="lg-form" autocomplete="on">
        <div><div class="eyebrow">Espace réservé</div><h2>Connexion</h2></div>
        ${msg ? `<div class="callout warn small">${esc(msg)}</div>` : ''}
        <label class="f">${cloud ? 'Adresse e-mail' : 'Identifiant'}<input class="in" id="lg-id" ${cloud ? 'type="email"' : ''} autocomplete="username" autocapitalize="none" spellcheck="false" required placeholder="${cloud ? 'prenom.nom@exemple.cm' : 'superadmin, prefet.2nde…'}"></label>
        <label class="f">Mot de passe<span class="pw-wrap"><input class="in" id="lg-pw" type="password" autocomplete="current-password" required><button type="button" class="btn ghost sm" id="lg-eye" aria-label="Afficher le mot de passe">${ic('eye')}</button></span></label>
        <div class="hp" aria-hidden="true"><label>Site web<input id="lg-web" name="website" tabindex="-1" autocomplete="off"></label></div>
        <p class="small" id="lg-err" role="alert" style="color:var(--bad);min-height:1.2em"></p>
        <button class="btn primary" id="lg-go" type="submit" style="justify-content:center">${ic('unlock')}Se connecter</button>
        <div class="row between small"><button type="button" class="btn ghost sm" id="lg-forgot">Mot de passe oublié</button>${cloud ? '<button type="button" class="btn ghost sm" id="lg-first" hidden>Première mise en service</button>' : ''}</div>
        <p class="tiny muted">${cloud ? 'Les comptes sont créés par le super administrateur dans l’écran « Comptes et accès ».' : 'Identifiant et mot de passe provisoire figurent sur la fiche d’accès remise par le super administrateur. Le mot de passe provisoire est changé à la première connexion.'} Après 30 minutes d’inactivité, la session se verrouille.</p>
      </form>
      <div class="panel stack gate-card">
        <div><div class="eyebrow">Accès libre</div><h2>Démonstration</h2></div>
        <p class="small">Environ 1 500 élèves fictifs répartis dans les 29 classes, des épreuves planifiées, composées et désanonymisées. Rien n’est écrit dans la base réelle.</p>
        <button class="btn" type="button" id="lg-demo" style="justify-content:center">${ic('star')}Explorer avec des données fictives</button>
        <div class="gate-locks">${LEVELS.map(l => `<button type="button" class="gate-lock" data-lk="${l.id}">${ic('lock')}<span><b>${l.pref}</b><small>${esc(classesOfDefault(l.id))}</small></span></button>`).join('')}<button type="button" class="gate-lock" data-lk="all">${ic('lock')}<span><b>Coordination du second cycle</b><small>Super administrateur</small></span></button></div>
      </div>
    </div>${gateFoot()}</div>`;
  drawSky(); setTitle(); trackView('acces');
  const err = m => { $('#lg-err').textContent = m || ''; };
  $('#lg-eye').onclick = () => { const i = $('#lg-pw'); i.type = i.type === 'password' ? 'text' : 'password'; };
  $$('[data-lk]').forEach(b => b.onclick = () => { err(b.dataset.lk === 'all' ? 'Connectez-vous avec le compte du super administrateur.' : `Connectez-vous avec le compte du préfet adjoint de ${levelById(b.dataset.lk).nom}.`); $('#lg-id').focus(); });
  $('#lg-demo').onclick = () => switchMode('demo');
  $('#lg-forgot').onclick = () => forgotDialog();
  const shownAt = Date.now();
  $('#lg-form').onsubmit = async ev => {
    ev.preventDefault(); err('');
    /* Anti-robot : champ piège invisible et envoi trop rapide */
    if ($('#lg-web').value || Date.now() - shownAt < 700) { lgFail(); await sleep(900); return err('Identifiant ou mot de passe incorrect.'); }
    const w = lgWait(); if (w) return err(`Trop d’essais. Patientez ${Math.ceil(w / 60)} minute(s).`);
    const login = $('#lg-id').value.trim(), pw = $('#lg-pw').value; const btn = $('#lg-go'); btn.disabled = true;
    try {
      if (cloud) { await CLOUD.auth.signInWithEmailAndPassword(login, pw); lgOk(); return; }
      await accLoad();
      const a = accAll().find(x => norm(x.login) === norm(login));
      const h = await pbkdf2(pw, a?.salt || '00000000000000000000000000000000', a?.iter || PW_ITER);
      if (!a || !a.hash || !ctEq(h, a.hash)) { lgFail(); btn.disabled = false; return err('Identifiant ou mot de passe incorrect.'); }
      if (a.active === false) { btn.disabled = false; return err('Ce compte est désactivé. Adressez-vous au super administrateur.'); }
      lgOk(); await enterSession(a);
    } catch (e) { lgFail(); err(S.mode === 'cloud' ? fbErr(e) : (e.message || String(e))); btn.disabled = false; }
  };
  if (cloud) { const f = $('#lg-first'); CLOUD.db.doc('cfg/owner').get().then(s => { if (!s.exists && f) { f.hidden = false; f.onclick = firstAdminDialog; } }).catch(() => { }); }
}
const classesOfDefault = lv => (DEFAULT_CLASSES.filter(d => d[0] === lv).flatMap(d => d[2]).length) + ' classes · accès par compte';

function forgotDialog() {
  if (S.mode === 'cloud') {
    openModal({ title: 'Mot de passe oublié', body: `<p class="small">Saisissez l’adresse e-mail de votre compte : un lien de réinitialisation vous sera envoyé.</p><label class="f">Adresse e-mail<input class="in" id="fg-mail" type="email"></label>`,
      actions: [{ label: 'Annuler' }, { label: 'Envoyer le lien', cls: 'primary', onClick: async () => { const last = lsGet('resetAt', 0); if (Date.now() - last < 60000) { toast('Un lien vient d’être demandé : patientez une minute.', 'bad'); return false; } if (!/^\S+@\S+\.\S+$/.test($('#fg-mail').value.trim())) { toast('Adresse e-mail invalide.', 'bad'); return false; } lsSet('resetAt', Date.now()); try { await CLOUD.auth.sendPasswordResetEmail($('#fg-mail').value.trim()); toast('Lien envoyé. Pensez aux courriers indésirables.', 'ok'); } catch (e) { toast(fbErr(e), 'bad'); return false; } } }] });
    return;
  }
  openModal({ title: 'Mot de passe oublié', body: `<div class="callout info small">Préfet adjoint ou secrétariat : demandez au super administrateur de réinitialiser votre mot de passe. Il vous remettra une nouvelle fiche d’accès.</div>
    <p class="small"><b>Super administrateur</b> : utilisez le code de secours imprimé lors de votre première connexion.</p>
    <label class="f">Identifiant<input class="in" id="fg-id" value="superadmin" autocapitalize="none"></label><label class="f">Code de secours<input class="in mono" id="fg-code" placeholder="XXXX-XXXX-XXXX-XXXX" autocapitalize="characters"></label>
    <div class="fgrid"><label class="f">Nouveau mot de passe<input class="in" id="fg-p1" type="password" autocomplete="new-password"></label><label class="f">Confirmation<input class="in" id="fg-p2" type="password" autocomplete="new-password"></label></div><p class="small" id="fg-err" style="color:var(--bad)"></p>`,
    actions: [{ label: 'Annuler' }, { label: 'Réinitialiser', cls: 'primary', onClick: async (close, m) => {
      const e = t => { $('#fg-err', m).textContent = t; return false; };
      if (lgWait()) return e('Trop d’essais. Patientez quelques minutes.');
      await accLoad(); const a = accAll().find(x => norm(x.login) === norm($('#fg-id', m).value));
      const code = $('#fg-code', m).value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/(.{4})(?=.)/g, '$1-');
      if (!a || a.role !== 'coordination' || !a.rhash || !ctEq(await pbkdf2(code, a.rsalt, 50000), a.rhash)) { lgFail(); return e('Identifiant ou code de secours incorrect.'); }
      const p1 = $('#fg-p1', m).value; if (p1 !== $('#fg-p2', m).value) return e('Les deux mots de passe diffèrent.');
      const pb = pwProblem(p1, a.login); if (pb) return e(pb);
      await setPassword(a, p1); a.mustChange = false; const rc = genRecovery(); a.rsalt = randHex(16); a.rhash = await pbkdf2(rc, a.rsalt, 50000);
      accPut(a); await accSave(); lgOk(); close();
      AUTH.acct = a; await showRecovery(rc, a); await enterSession(a);
    } }] });
}

/* Première mise en service de la base Firebase : création du compte super administrateur */
function firstAdminDialog() {
  openModal({ title: 'Première mise en service', body: `<p class="small">La base en ligne ne contient encore aucun compte. Le compte créé ici devient le super administrateur : lui seul crée ensuite les comptes des préfets adjoints.</p>
    <label class="f">Nom et prénom<input class="in" id="fa-name" value="${esc(S.settings.coordo)}"></label><label class="f">Adresse e-mail<input class="in" id="fa-mail" type="email"></label>
    <div class="fgrid"><label class="f">Mot de passe<input class="in" id="fa-p1" type="password" autocomplete="new-password"></label><label class="f">Confirmation<input class="in" id="fa-p2" type="password" autocomplete="new-password"></label></div><p class="small" id="fa-err" style="color:var(--bad)"></p>`,
    actions: [{ label: 'Annuler' }, { label: 'Créer le compte', cls: 'primary', onClick: async (close, m) => {
      const e = t => { $('#fa-err', m).textContent = t; return false; };
      const name = $('#fa-name', m).value.trim(), mail = $('#fa-mail', m).value.trim(), p1 = $('#fa-p1', m).value;
      if (name.length < 3) return e('Indiquez le nom.'); if (p1 !== $('#fa-p2', m).value) return e('Les deux mots de passe diffèrent.');
      const pb = pwProblem(p1, mail); if (pb) return e(pb);
      try { lsSet('pendingName', name); lsSet('firstAdmin', true); const r = await CLOUD.auth.createUserWithEmailAndPassword(mail, p1); try { await r.user.updateProfile({ displayName: name }); } catch (x) { } close(); }
      catch (x) { return e(fbErr(x)); }
    } }] });
}

/* ---------- Ouverture de session ---------- */
async function enterSession(a) {
  AUTH.acct = a;
  if (a.mustChange) { const ok = await forcePwChange(a); if (!ok) return logout(); }
  if (S.mode !== 'cloud') sessSave();
  await openRealData();
}
async function openRealData() {
  $('#app').innerHTML = splashHTML('Ouverture de votre espace…');
  S.store = new GuardStore(AUTH.store); S.mode = AUTH.mode;
  await loadAll();
  if (S.mode === 'shared' || S.mode === 'cloud') subscribeShared();
  const a = AUTH.acct; S.ui.role = a.role; S.ui.unlocked = isAdmin();
  S.caps.userName = a.name || a.login; if (S.mode === 'cloud') S.caps.userId = a.id;
  const lv = allowedLevels();
  if (!lv.length) return renderNoLevel();
  if (!isAdmin()) { if (!lv.includes(S.ui.level)) S.ui.level = lv[0]; }
  else if (S.ui.level && S.ui.level !== 'all' && !levelById(S.ui.level)) S.ui.level = null;
  if (!S.ui.sit) S.ui.sit = S.settings.sitCourante || 1;
  if (isAdmin() && S.migrated && canWrite()) { await saveSettings(); audit('Mise à jour 2.2', `${S.settings.coordoTitre} : ${S.settings.coordo}`); S.migrated = false; }
  if (S.mode !== 'cloud') { await accLoad(); const st = AUTH.accounts.find(x => x.id === a.id); if (st) { st.lastLogin = Date.now(); accSave().catch(() => { }); } }
  audit('Connexion', `${a.name || a.login} (${ROLES[a.role] || a.role})`); trackSession();
  const h = (location.hash || '').replace('#', '');
  if (!h || h === 'accueil') { S.ui.view = isAdmin() ? 'accueil' : 'tableau'; if (!isAdmin()) location.hash = 'tableau'; }
  route();
}
function renderNoLevel() {
  $('#app').innerHTML = `<div class="home gate">${gateHero('Votre compte est actif, mais aucune préfecture ne lui est attribuée.')}<div class="gate-grid one"><div class="panel stack gate-card"><h2>Aucune préfecture attribuée</h2><p>Demandez au super administrateur de rattacher votre compte à la préfecture de Seconde, de Première ou de Terminale.</p><div class="row"><button class="btn" id="nl-out">${ic('x')}Se déconnecter</button></div></div></div></div>`;
  $('#nl-out').onclick = () => logout();
}
function forcePwChange(a) {
  return new Promise(res => {
    $('#app').innerHTML = `<div class="home gate">${gateHero('Première connexion : remplacez le mot de passe provisoire par un mot de passe personnel que vous seul connaissez.')}
      <div class="gate-grid one"><form class="panel stack gate-card" id="pc-form">
        <div><div class="eyebrow">${esc(a.name || a.login)}</div><h2>Nouveau mot de passe</h2></div>
        <label class="f">Nouveau mot de passe<input class="in" id="pc-1" type="password" autocomplete="new-password" required></label>
        <label class="f">Confirmation<input class="in" id="pc-2" type="password" autocomplete="new-password" required></label>
        <ul class="small muted" style="margin:0;padding-left:18px"><li>dix caractères au moins, lettres et chiffres mélangés ;</li><li>sans l’identifiant ni le mot de passe provisoire ;</li><li>à ne communiquer à personne.</li></ul>
        <p class="small" id="pc-err" role="alert" style="color:var(--bad);min-height:1.2em"></p>
        <div class="row"><button class="btn primary" type="submit">${ic('check')}Enregistrer et continuer</button><button class="btn ghost" type="button" id="pc-out">Annuler</button></div>
      </form></div>${gateFoot()}</div>`;
    const e = t => { $('#pc-err').textContent = t || ''; };
    $('#pc-out').onclick = () => res(false);
    $('#pc-form').onsubmit = async ev => {
      ev.preventDefault(); e('');
      const p1 = $('#pc-1').value; if (p1 !== $('#pc-2').value) return e('Les deux mots de passe diffèrent.');
      const pb = pwProblem(p1, a.login); if (pb) return e(pb);
      try {
        if (S.mode === 'cloud') {
          await CLOUD.user.updatePassword(p1); await CLOUD.db.doc('users/' + CLOUD.user.uid).set({ mustChange: false, pwAt: Date.now() }, { merge: true });
          a.mustChange = false; if (CLOUD.profile) CLOUD.profile.mustChange = false; res(true); return;
        }
        if (ctEq(await pbkdf2(p1, a.salt, a.iter || PW_ITER), a.hash)) return e('Choisissez un mot de passe différent du mot de passe provisoire.');
        await accLoad(); const cur = accAll().find(x => x.id === a.id) || a;
        await setPassword(cur, p1); cur.mustChange = false;
        let rc = null; if (cur.role === 'coordination' && !cur.rhash) { rc = genRecovery(); cur.rsalt = randHex(16); cur.rhash = await pbkdf2(rc, cur.rsalt, 50000); }
        accPut(cur); await accSave(); AUTH.acct = cur;
        audit('Sécurité', `${cur.name} : mot de passe personnel défini`);
        if (rc) await showRecovery(rc, cur);
        res(true);
      } catch (x) { e(S.mode === 'cloud' ? fbErr(x) : (x.message || String(x))); }
    };
  });
}
function showRecovery(code, a) {
  return new Promise(res => {
    $('#app').innerHTML = `<div class="home gate">${gateHero('Conservez ce code de secours hors de l’ordinateur. Il permet au super administrateur de redéfinir son mot de passe en cas d’oubli.')}
      <div class="gate-grid one"><div class="panel stack gate-card">
        <div><div class="eyebrow">Super administrateur</div><h2>Code de secours</h2></div>
        <div class="recovery mono">${esc(code)}</div>
        <p class="small">Ce code ne sera plus jamais affiché. Imprimez la fiche ou recopiez-le, puis rangez-le sous clé. Un nouveau code est produit à chaque utilisation.</p>
        <label class="check small"><input type="checkbox" id="rc-ok"> J’ai imprimé ou recopié le code de secours.</label>
        <div class="row"><button class="btn" id="rc-pdf">${ic('print')}Imprimer la fiche (PDF)</button><button class="btn primary" id="rc-go" disabled>${ic('check')}Continuer</button></div>
      </div></div></div>`;
    $('#rc-ok').onchange = ev => { $('#rc-go').disabled = !ev.target.checked; };
    $('#rc-pdf').onclick = () => runPdf('code-de-secours-super-administrateur.pdf', 'Code de secours', doc => addFicheSecours(doc, a, code));
    $('#rc-go').onclick = () => res(true);
  });
}

/* ---------- Vérification d'identité avant une action sensible ---------- */
function confirmIdentity(reason) {
  if (isDemo()) return Promise.resolve(true);
  return new Promise(res => { let done = false; const fin = v => { if (!done) { done = true; res(v); } };
    const md = openModal({ title: 'Confirmez votre identité', body: `<p class="small muted">${esc(reason)}</p><label class="f">Mot de passe de ${esc(AUTH.acct?.name || '')}<input class="in" id="ci-pw" type="password" autocomplete="current-password"></label><p class="small" id="ci-err" style="color:var(--bad)"></p>`,
      actions: [{ label: 'Annuler', onClick: c => { fin(false); c(); } }, { label: 'Confirmer', cls: 'primary', onClick: async (c, m) => {
        const pw = $('#ci-pw', m).value; let ok = false;
        try {
          if (S.mode === 'cloud') { const cred = window.firebase.auth.EmailAuthProvider.credential(CLOUD.user.email, pw); await CLOUD.user.reauthenticateWithCredential(cred); ok = true; }
          else { await accLoad(); const a = accAll().find(x => x.id === AUTH.acct.id); ok = !!a && ctEq(await pbkdf2(pw, a.salt, a.iter || PW_ITER), a.hash); }
        } catch (e) { ok = false; }
        if (!ok) { $('#ci-err', m).textContent = 'Mot de passe incorrect.'; return false; }
        fin(true); c();
      } }],
      onOpen: m => $('#ci-pw', m).addEventListener('keydown', ev => { if (ev.key === 'Enter') $('footer .primary', m).click(); }) });
    const obs = new MutationObserver(() => { if (!document.body.contains(md.el)) { fin(false); obs.disconnect(); } }); obs.observe(document.body, { childList: true });
  });
}

/* ---------- Mon compte ---------- */
function accountMenu() {
  const a = AUTH.acct || {};
  if (isDemo()) { openModal({ title: 'Démonstration', body: '<p class="small">Mode démonstration : données fictives, aucun compte n’est requis et rien n’est écrit dans la base réelle.</p>', actions: [{ label: `${ic('x')}Quitter la démonstration`, cls: 'danger', onClick: () => switchMode('real') }, { label: 'Fermer' }] }); return; }
  openModal({ title: a.name || 'Mon compte', body: `<div class="copy-card"><div><span>${S.mode === 'cloud' ? 'Adresse' : 'Identifiant'}</span><b style="font-size:13px">${esc(a.login || '')}</b></div><div><span>Rôle</span><b style="font-size:13px">${esc(ROLES[a.role] || a.role)}</b></div><div><span>Préfecture</span><b style="font-size:13px">${esc(acctLevelsLabel(a))}</b></div><div><span>Levée d’anonymat</span><b style="font-size:13px">${canLiftLevel() ? 'autorisée' : 'non autorisée'}</b></div></div><p class="small muted">${esc(modeLabel())}. La session se verrouille après 30 minutes d’inactivité.</p>`,
    actions: [{ label: `${ic('lock')}Changer mon mot de passe`, onClick: c => { c(); changePwDialog(); } }, { label: `${ic('x')}Se déconnecter`, cls: 'danger', onClick: c => { c(); logout(); } }] });
}
function changePwDialog() {
  const a = AUTH.acct;
  openModal({ title: 'Changer mon mot de passe', body: `<label class="f">Mot de passe actuel<input class="in" id="cp-0" type="password" autocomplete="current-password"></label><div class="fgrid"><label class="f">Nouveau mot de passe<input class="in" id="cp-1" type="password" autocomplete="new-password"></label><label class="f">Confirmation<input class="in" id="cp-2" type="password" autocomplete="new-password"></label></div><p class="small muted">Dix caractères au moins, lettres et chiffres mélangés.</p><p class="small" id="cp-err" style="color:var(--bad)"></p>`,
    actions: [{ label: 'Annuler' }, { label: 'Enregistrer', cls: 'primary', onClick: async (close, m) => {
      const e = t => { $('#cp-err', m).textContent = t; return false; };
      const p0 = $('#cp-0', m).value, p1 = $('#cp-1', m).value; if (p1 !== $('#cp-2', m).value) return e('Les deux mots de passe diffèrent.');
      const pb = pwProblem(p1, a.login); if (pb) return e(pb);
      try {
        if (S.mode === 'cloud') { await CLOUD.user.reauthenticateWithCredential(window.firebase.auth.EmailAuthProvider.credential(CLOUD.user.email, p0)); await CLOUD.user.updatePassword(p1); }
        else { await accLoad(); const cur = accAll().find(x => x.id === a.id); if (!cur || !ctEq(await pbkdf2(p0, cur.salt, cur.iter || PW_ITER), cur.hash)) return e('Mot de passe actuel incorrect.'); await setPassword(cur, p1); cur.mustChange = false; accPut(cur); await accSave(); AUTH.acct = cur; }
        audit('Sécurité', `${a.name} : mot de passe modifié`); toast('Mot de passe modifié.', 'ok'); close();
      } catch (x) { return e(S.mode === 'cloud' ? fbErr(x) : x.message); }
    } }] });
}

/* ---------- Écran : comptes et accès (super administrateur) ---------- */
const PREFET_LOGIN = { '2nde': 'prefet.2nde', '1ere': 'prefet.1ere', 'tle': 'prefet.tle' };
V.utilisateurs = el => {
  if (!isAdmin()) { el.innerHTML = pageHead('Comptes et accès') + '<div class="panel empty"><h3>Écran réservé au super administrateur</h3></div>'; return; }
  const cloud = S.mode === 'cloud';
  el.innerHTML = pageHead('Comptes et accès', `Le super administrateur attribue les paramètres de connexion des préfets adjoints. Chaque compte ne voit que sa préfecture ; ${cloud ? 'les droits sont vérifiés par le serveur Firebase' : 'les mots de passe sont conservés sous forme d’empreinte PBKDF2, jamais en clair'}.`,
    `<button class="btn" data-ac="add">${ic('plus')}Autre compte</button><button class="btn primary" data-ac="all">${ic('users')}Créer les comptes manquants des préfets adjoints</button>`) +
    `${isDemo() ? '<div class="callout warn small">Démonstration : les comptes créés ici restent dans la base fictive de ce navigateur.</div>' : ''}
    <div class="grid g3" id="ac-pref"><div class="panel"><span class="spin"></span></div></div>
    <div class="panel"><header><h3>Tous les comptes</h3><span class="small muted" id="ac-n"></span></header><div class="tw"><table class="t"><thead><tr><th>Titulaire</th><th>${cloud ? 'Adresse e-mail' : 'Identifiant'}</th><th>Rôle</th><th>Préfecture</th><th>Levée d’anonymat</th><th>Dernière connexion</th><th>État</th><th></th></tr></thead><tbody id="ac-body"></tbody></table></div></div>
    <div class="panel"><header><h3>Ce que permet chaque rôle</h3></header><div class="tw"><table class="t"><thead><tr><th>Rôle</th><th>Droits</th></tr></thead><tbody>
      <tr><td><b>Super administrateur</b></td><td>Les trois préfectures et la coordination ; création des comptes et des fiches d’accès, paramètres, journal d’audit, sauvegarde et restauration, levée d’anonymat.</td></tr>
      <tr><td><b>Préfet adjoint</b></td><td>Sa préfecture uniquement : planning, élèves, répartition, codes-barres, saisie, éditions, statistiques et synthèse des notes. Levée d’anonymat et corrections après levée si le super administrateur l’autorise.</td></tr>
      <tr><td><b>Secrétariat des évaluations</b></td><td>Préfecture attribuée : imports, répartition, éditions, saisie des notes sous code.</td></tr>
      <tr><td><b>Lecture seule</b></td><td>Consultation et éditions PDF de la préfecture attribuée, sans aucune modification.</td></tr>
      <tr><td><b>Compte désactivé</b></td><td>Plus aucun accès ; l’historique du journal est conservé.</td></tr></tbody></table></div></div>`;
  const bodyRows = list => list.map(a => `<tr data-id="${esc(a.id)}"><td><b>${esc(a.name)}</b>${a.id === AUTH.acct?.id ? ' <span class="pill gold plain">vous</span>' : ''}${a.builtin ? ' <span class="pill warn plain">provisoire</span>' : ''}${a.fonction ? `<br><span class="tiny muted">${esc(a.fonction)}</span>` : ''}</td><td class="mono small">${esc(a.login)}</td><td>${esc(ROLES[a.role] || a.role)}</td><td class="small">${esc(acctLevelsLabel(a))}</td><td class="small">${a.role === 'coordination' ? 'oui' : a.role === 'prefet' ? (a.canLift ? 'autorisée' : 'non') : '—'}</td><td class="small">${a.lastLogin ? fmtDT(a.lastLogin) : 'jamais'}</td><td>${a.active === false ? '<span class="pill bad">désactivé</span>' : a.mustChange ? '<span class="pill warn">1re connexion</span>' : '<span class="pill ok">actif</span>'}</td><td class="r">${a.id === AUTH.acct?.id || a.builtin ? '' : `<button class="btn sm" data-ed="${esc(a.id)}">${ic('edit')}Gérer</button>`}</td></tr>`).join('');
  const load = async () => {
    let list = []; try { list = await accListAll(); } catch (e) { toast(S.mode === 'cloud' ? fbErr(e) : e.message, 'bad'); }
    list.sort((a, b) => (a.role === 'coordination' ? -1 : 0) - (b.role === 'coordination' ? -1 : 0) || String(a.name).localeCompare(String(b.name), 'fr'));
    const box = $('#ac-pref', el); if (!box) return;
    box.innerHTML = LEVELS.map(l => { const a = list.find(x => x.role === 'prefet' && x.active !== false && (x.levels || []).includes(l.id));
      return `<div class="panel acc-card"><div class="row between"><span class="num-l">${l.roman}</span>${a ? (a.mustChange ? '<span class="pill warn">fiche remise, 1re connexion attendue</span>' : '<span class="pill ok">compte actif</span>') : '<span class="pill neutral">aucun compte</span>'}</div>
        <h3>Préfet adjoint · ${l.nom}</h3>
        ${a ? `<div class="copy-card"><div><span>Titulaire</span><b>${esc(a.name)}</b></div><div><span>${cloud ? 'Adresse' : 'Identifiant'}</span><b class="mono" style="font-size:13px">${esc(a.login)}</b></div><div><span>Levée d’anonymat</span><b>${a.canLift ? 'autorisée' : 'non autorisée'}</b></div><div><span>Dernière connexion</span><b style="font-size:12.5px">${a.lastLogin ? fmtDT(a.lastLogin) : 'jamais'}</b></div></div>
          <div class="row"><button class="btn sm" data-rs="${esc(a.id)}">${ic('refresh')}${cloud ? 'Envoyer un lien de mot de passe' : 'Nouveau mot de passe et fiche'}</button><button class="btn sm ghost" data-ed="${esc(a.id)}">${ic('edit')}Gérer</button></div>`
        : `<p class="small muted">Accès à la seule préfecture de ${l.nom}. Le compte reçoit un mot de passe provisoire imprimé sur une fiche d’accès.</p><div><button class="btn sm primary" data-cr="${l.id}">${ic('plus')}Créer le compte</button></div>`}</div>`; }).join('');
    $('#ac-body', el).innerHTML = bodyRows(list) || '<tr><td colspan="8" class="muted">Aucun compte.</td></tr>';
    $('#ac-n', el).textContent = `${list.length} compte(s)`;
    $$('[data-cr]', el).forEach(b => b.onclick = () => accDialog({ role: 'prefet', levels: [b.dataset.cr] }, load));
    $$('[data-ed]', el).forEach(b => b.onclick = () => accDialog(list.find(x => x.id === b.dataset.ed), load));
    $$('[data-rs]', el).forEach(b => b.onclick = async () => { const a = list.find(x => x.id === b.dataset.rs); if (!(await confirmBox('Réinitialiser le mot de passe', cloud ? `Un lien de réinitialisation sera envoyé à ${esc(a.email)}.` : `Un nouveau mot de passe provisoire sera produit pour ${esc(a.name)}. L’ancien cessera de fonctionner aussitôt.`, 'Réinitialiser'))) return;
      try { const pw = await accResetPw(a.id); audit('Comptes', `${a.name} : mot de passe réinitialisé`); if (pw) { accessSheetDialog([{ ...a, pw }]); } else toast('Lien envoyé à ' + a.email + '.', 'ok'); load(); } catch (e) { toast(cloud ? fbErr(e) : e.message, 'bad'); } });
    el.__list = list;
  };
  $('[data-ac=add]', el).onclick = () => accDialog({ role: 'secretariat', levels: [] }, load);
  $('[data-ac=all]', el).onclick = async () => {
    const list = el.__list || await accListAll();
    const miss = LEVELS.filter(l => !list.some(x => x.role === 'prefet' && x.active !== false && (x.levels || []).includes(l.id)));
    if (!miss.length) return toast('Les trois préfectures ont déjà un compte de préfet adjoint.', 'ok');
    if (cloud) return toast('Base en ligne : créez chaque compte avec l’adresse e-mail du préfet adjoint (bouton « Créer le compte »).', '');
    if (!(await confirmBox('Comptes des préfets adjoints', `Créer ${miss.length} compte(s) : ${miss.map(l => PREFET_LOGIN[l.id]).join(', ')} ? Les fiches d’accès sortiront dans un seul PDF.`, 'Créer les comptes'))) return;
    const out = [];
    await withBusy('Création des comptes…', async () => { for (const l of miss) { const o = { name: S.settings.prefets?.[l.id] || `Préfet adjoint de ${l.nom}`, login: PREFET_LOGIN[l.id], role: 'prefet', levels: [l.id], canLift: false, fonction: `Préfet adjoint de ${l.nom}` }; const r = await accCreate(o); out.push({ ...o, id: r.id, pw: r.pw }); audit('Comptes', `Création du compte ${o.login} (${l.nom})`, l.id); } });
    load(); if (out.length) accessSheetDialog(out);
  };
  load();
};
function accDialog(a, reload) {
  const cloud = S.mode === 'cloud'; const isNew = !a.id; const lv0 = (a.levels || [])[0] || LEVELS[0].id;
  const defName = isNew && a.role === 'prefet' ? (S.settings.prefets?.[lv0] || '') : (a.name || '');
  openModal({ title: isNew ? (a.role === 'prefet' ? `Compte du préfet adjoint de ${levelById(lv0).nom}` : 'Nouveau compte') : `Gérer le compte de ${a.name}`, body: `
    <div class="fgrid"><label class="f">Nom et prénom du titulaire<input class="in" id="ad-name" value="${esc(defName)}" placeholder="M. NOM Prénom"></label>
    <label class="f">${cloud ? 'Adresse e-mail' : 'Identifiant de connexion'}<input class="in mono" id="ad-login" value="${esc(a.login || (a.role === 'prefet' && !cloud ? PREFET_LOGIN[lv0] : ''))}" ${isNew ? '' : 'disabled'} autocapitalize="none" spellcheck="false"></label>
    <label class="f">Rôle<select class="in" id="ad-role">${optList([['prefet', ROLES.prefet], ['secretariat', ROLES.secretariat], ['lecture', ROLES.lecture]], a.role)}</select></label>
    <label class="f">Fonction (imprimée sur la fiche)<input class="in" id="ad-fct" value="${esc(a.fonction || (a.role === 'prefet' ? `Préfet adjoint de ${levelById(lv0).nom}` : ''))}"></label></div>
    <div class="stack" style="gap:6px"><b class="small">Préfecture(s) accessible(s)</b><div class="row">${LEVELS.map(l => `<label class="check"><input type="checkbox" class="ad-lv" value="${l.id}" ${(a.levels || []).includes(l.id) ? 'checked' : ''}> ${l.pref}</label>`).join('')}</div></div>
    <label class="check"><input type="checkbox" id="ad-lift" ${a.canLift ? 'checked' : ''}> Autoriser la levée d’anonymat, les corrections après levée et la clôture (préfet adjoint seulement)</label>
    ${isNew ? `<p class="small muted">${cloud ? 'Le compte est créé dans Firebase avec un mot de passe provisoire, à changer à la première connexion.' : 'Un mot de passe provisoire est produit au hasard ; il apparaît une seule fois, sur la fiche d’accès.'}</p>` : `<label class="check"><input type="checkbox" id="ad-act" ${a.active !== false ? 'checked' : ''}> Compte actif</label>`}
    <p class="small" id="ad-err" style="color:var(--bad)"></p>`,
    actions: [{ label: 'Annuler' }, ...(isNew || cloud ? [] : [{ label: `${ic('refresh')}Nouveau mot de passe`, onClick: async close => { if (!(await confirmBox('Nouveau mot de passe', `L’ancien mot de passe de ${esc(a.name)} cessera de fonctionner.`, 'Produire'))) return false; const pw = await accResetPw(a.id); audit('Comptes', `${a.name} : mot de passe réinitialisé`); close(); reload(); accessSheetDialog([{ ...a, pw }]); } }]),
      { label: `${ic('check')}${isNew ? 'Créer et imprimer la fiche' : 'Enregistrer'}`, cls: 'primary', onClick: async (close, m) => {
        const e = t => { $('#ad-err', m).textContent = t; return false; };
        const o = { name: $('#ad-name', m).value.trim(), login: $('#ad-login', m).value.trim(), role: $('#ad-role', m).value, fonction: $('#ad-fct', m).value.trim(), levels: $$('.ad-lv:checked', m).map(i => i.value), canLift: $('#ad-lift', m).checked };
        if (o.role !== 'prefet') o.canLift = false;
        if (o.name.length < 3) return e('Indiquez le nom du titulaire.');
        if (!o.levels.length) return e('Cochez au moins une préfecture.');
        if (isNew && (cloud ? !/^\S+@\S+\.\S+$/.test(o.login) : !/^[a-z0-9][a-z0-9._-]{2,31}$/i.test(o.login))) return e(cloud ? 'Adresse e-mail invalide.' : 'Identifiant de 3 à 32 caractères : lettres, chiffres, point, tiret.');
        try {
          if (isNew) { const r = await withBusy('Création du compte…', () => accCreate(o)); if (!r) return false; audit('Comptes', `Création du compte ${o.login} : ${ROLES[o.role]} (${o.levels.join(', ')})`, o.levels[0]); if (o.role === 'prefet' && o.levels.length === 1 && !S.settings.prefets?.[o.levels[0]]) { S.settings.prefets = { ...(S.settings.prefets || {}), [o.levels[0]]: o.name }; saveSettings(); } close(); reload(); accessSheetDialog([{ ...o, id: r.id, pw: r.pw }]); }
          else { const patch = { name: o.name, role: o.role, fonction: o.fonction, levels: o.levels, canLift: o.canLift, active: $('#ad-act', m)?.checked !== false }; if (cloud && patch.active && a.active === false) patch.role = o.role; await accUpdate(a.id, patch); audit('Comptes', `${o.name} : ${ROLES[o.role]} (${o.levels.join(', ')})${patch.active ? '' : ', désactivé'}${o.canLift ? ', levée autorisée' : ''}`); toast('Compte mis à jour.', 'ok'); close(); reload(); }
        } catch (x) { return e(cloud ? fbErr(x) : x.message); }
      } }] });
}
function accessSheetDialog(items) {
  const cloud = S.mode === 'cloud';
  openModal({ title: items.length > 1 ? 'Fiches d’accès' : 'Fiche d’accès', wide: true, body: `<div class="callout warn small">Les mots de passe provisoires s’affichent une seule fois. Imprimez les fiches maintenant et remettez-les en main propre.</div>
    <div class="tw"><table class="t"><thead><tr><th>Titulaire</th><th>Préfecture</th><th>${cloud ? 'Adresse e-mail' : 'Identifiant'}</th><th>Mot de passe provisoire</th></tr></thead><tbody>${items.map(i => `<tr><td><b>${esc(i.name)}</b></td><td class="small">${esc(acctLevelsLabel(i))}</td><td class="mono">${esc(i.login)}</td><td class="mono"><b>${esc(i.pw)}</b></td></tr>`).join('')}</tbody></table></div>
    <p class="small muted">Adresse de l’application : <span class="mono">${esc(appUrl())}</span></p>`,
    actions: [{ label: 'Fermer' }, { label: `${ic('print')}Imprimer ${items.length > 1 ? 'les fiches (1 PDF)' : 'la fiche (PDF)'}`, cls: 'primary', onClick: () => { runPdf(`fiches-acces-${todayISO()}.pdf`, 'Fiches d’accès', doc => addFichesAcces(doc, items)); return false; } }] });
}
const appUrl = () => (window.ASTRA_WEB && /^https?:/.test(location.protocol) && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) ? location.origin + location.pathname : APP.site;

/* ---------- PDF : fiches d'accès et code de secours ---------- */
function addFichesAcces(doc, items) {
  doc.__ctx.confidential = true;
  items.forEach(i => {
    newSection(doc, 'p'); doc.__ctx.level = (i.levels || []).length === 1 ? levelById(i.levels[0]).pref : '';
    let y = pdfHeader(doc, 'FICHE D’ACCÈS PERSONNELLE', `${APP.name} · document confidentiel à remettre en main propre`);
    y = metaGrid(doc, y, [['Titulaire', i.name], ['Fonction', i.fonction || ROLES[i.role]], ['Rôle', ROLES[i.role] || i.role], ['Préfecture(s)', acctLevelsLabel(i)], ['Levée d’anonymat', i.role === 'prefet' ? (i.canLift ? 'autorisée' : 'non autorisée') : '—'], ['Remise le', new Date().toLocaleDateString('fr-FR')]], 3);
    const W = pw(doc);
    doc.setDrawColor(...C_ACCENT); doc.setLineWidth(0.5); doc.roundedRect(12, y, W - 24, 46, 2, 2);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(...C_MUTED);
    doc.text(pt('ADRESSE DE L’APPLICATION'), 18, y + 7); doc.text(pt(S.mode === 'cloud' ? 'ADRESSE E-MAIL DE CONNEXION' : 'IDENTIFIANT'), 18, y + 21); doc.text(pt('MOT DE PASSE PROVISOIRE'), W / 2 + 4, y + 21);
    doc.setTextColor(...C_INK); doc.setFont('courier', 'bold'); doc.setFontSize(10.5); doc.text(pt(appUrl()), 18, y + 13);
    doc.setFontSize(15); doc.text(pt(i.login), 18, y + 29); doc.text(pt(i.pw), W / 2 + 4, y + 29);
    doc.setFont('helvetica', 'italic'); doc.setFontSize(7.5); doc.setTextColor(...C_MUTED); doc.text(pt('Respectez majuscules, minuscules et tirets. Le mot de passe provisoire ne sert qu’une fois.'), 18, y + 40);
    y += 54; doc.setTextColor(...C_INK);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.text('Consignes', 12, y); y += 5;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
    ['Ouvrez l’adresse ci-dessus, saisissez l’identifiant et le mot de passe provisoire, puis choisissez un mot de passe personnel de dix caractères au moins (lettres et chiffres).',
      'Votre compte donne accès à la seule préfecture indiquée. Chaque action est enregistrée sous votre nom au journal d’audit.',
      'Ne communiquez jamais votre mot de passe. En cas d’oubli, le super administrateur vous remet une nouvelle fiche.',
      'Fermez la session (menu de votre compte, « Se déconnecter ») en quittant le poste. Elle se verrouille seule après 30 minutes d’inactivité.',
      'Détruisez cette fiche après la première connexion, ou rangez-la sous clé.']
      .forEach((t, k) => { const ls = doc.splitTextToSize(pt(t), W - 34); doc.text(`${k + 1}.`, 14, y); doc.text(ls, 20, y); y += ls.length * 4.3 + 1.6; });
    signatures(doc, y + 6, ['Le Super administrateur', 'Reçu par le titulaire']);
  });
}
function addFicheSecours(doc, a, code) {
  doc.__ctx.confidential = true; newSection(doc, 'p');
  let y = pdfHeader(doc, 'CODE DE SECOURS DU SUPER ADMINISTRATEUR', `${APP.name} · à conserver sous clé, hors de l’ordinateur`);
  y = metaGrid(doc, y, [['Compte', a.login], ['Titulaire', a.name], ['Produit le', new Date().toLocaleString('fr-FR')]], 3);
  const W = pw(doc); doc.setDrawColor(...C_GOLD); doc.setLineWidth(0.7); doc.roundedRect(12, y, W - 24, 30, 2, 2);
  doc.setFont('courier', 'bold'); doc.setFontSize(22); doc.setTextColor(...C_INK); doc.text(code, W / 2, y + 18, { align: 'center' }); y += 40;
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5);
  doc.text(doc.splitTextToSize(pt('En cas d’oubli du mot de passe : page de connexion, « Mot de passe oublié », identifiant du super administrateur, puis ce code. Un nouveau code est produit après chaque usage ; l’ancien cesse alors de fonctionner.'), W - 24), 12, y);
}
