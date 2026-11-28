/* =====================================================================
   Pages d'information (confidentialité, conditions), bandeau de
   consentement au stockage facultatif, titres de page, liens délégués
   ===================================================================== */
const LEGAL_PAGES = { confidentialite: 'Politique de confidentialité', conditions: 'Conditions générales d’utilisation' };
/* Seul stockage facultatif : la dernière préfecture et la dernière situation consultées */
const PREF_KEYS = ['level', 'sit'];
const consentState = () => lsGet('consent', null);
function prefSet(k, v) {
  if (consentState()?.prefs) lsSet(k, v);
  else { try { localStorage.removeItem('astraluz:' + k); } catch (e) { } }
}
function setConsent(prefs, audience = prefs) {
  lsSet('consent', { v: 2, prefs: !!prefs, audience: !!audience, at: new Date().toISOString() });
  if (!prefs) PREF_KEYS.forEach(k => { try { localStorage.removeItem('astraluz:' + k); } catch (e) { } });
  else { if (S.ui.level) lsSet('level', S.ui.level); if (S.ui.sit) lsSet('sit', S.ui.sit); }
  $('.consent')?.remove(); document.documentElement.classList.remove('has-consent');
}
function showConsentBanner() {
  if ((+consentState()?.v || 0) >= 2 || $('.consent')) return; /* nouvel usage (mesure d'audience) : accord redemandé */
  const b = document.createElement('section'); b.className = 'consent'; b.setAttribute('role', 'region'); b.setAttribute('aria-label', 'Cookies et stockage');
  b.innerHTML = `<div class="consent-in"><p><b>Cookies et stockage.</b> Cette application ne dépose aucun cookie et n’affiche aucune publicité. Elle garde dans votre navigateur ce qui est nécessaire à son fonctionnement (session, base locale, sécurité). Avec votre accord, elle retient aussi la dernière préfecture et la dernière situation consultées, et compte de façon anonyme les écrans consultés. <a href="confidentialite.html#cookies" data-legal="confidentialite">En savoir plus</a></p>
    <div class="row"><button class="btn sm" data-cs="0">Refuser le facultatif</button><button class="btn sm primary" data-cs="1">Accepter</button></div></div>`;
  document.body.appendChild(b);
  /* Réserve la hauteur du bandeau sous la page : les liens du bas restent accessibles */
  const pad = () => { if (document.body.contains(b)) { document.documentElement.style.setProperty('--consent-h', (b.offsetHeight + 12) + 'px'); document.documentElement.classList.add('has-consent'); } };
  pad(); window.addEventListener('resize', pad);
  $$('[data-cs]', b).forEach(x => x.onclick = () => { setConsent(x.dataset.cs === '1'); toast(x.dataset.cs === '1' ? 'Préférences mémorisées sur ce poste.' : 'Seul le stockage nécessaire est utilisé.', 'ok'); });
}
function consentDialog() {
  const c = consentState();
  openModal({ title: 'Cookies et stockage', body: `<p class="small">Aucun cookie, aucune publicité. La mesure d’audience est facultative et anonyme.</p>
    <div class="copy-card" style="grid-template-columns:1fr"><div><span>Nécessaire (toujours actif)</span><b style="font-family:inherit;font-size:13.5px;font-weight:500">Session de l’onglet, base locale et démonstration, compteur d’essais de connexion, configuration de la base en ligne, choix fait dans ce bandeau ; en base en ligne, jeton de connexion Firebase.</b></div></div>
    <label class="check"><input type="checkbox" id="cs-prefs" ${c?.prefs ? 'checked' : ''}> Mémoriser la dernière préfecture et la dernière situation consultées (facultatif)</label>
    <label class="check"><input type="checkbox" id="cs-aud" ${c?.audience ? 'checked' : ''}> Mesure d’audience anonyme : compter les écrans consultés, sans nom ni identifiant (facultatif)</label>
    <p class="tiny muted">${c ? `Choix enregistré le ${esc(fmtDT(Date.parse(c.at)))}.` : 'Aucun choix enregistré.'} Détail dans la <a href="confidentialite.html#cookies" data-legal="confidentialite">politique de confidentialité</a>.</p>`,
    actions: [{ label: 'Annuler' }, { label: 'Enregistrer', cls: 'primary', onClick: (close, m) => { setConsent($('#cs-prefs', m).checked, $('#cs-aud', m).checked); close(); toast('Choix enregistré.', 'ok'); } }] });
}
/* Sur le site hébergé, les pages légales sont de vraies pages ; ailleurs (claude.ai, hors ligne), elles s'ouvrent dans une fenêtre */
const legalAsPages = () => !!window.ASTRA_WEB && /^https?:$/.test(location.protocol);
function openLegal(key, anchor) {
  if (legalAsPages()) { window.open(key + '.html' + (anchor ? '#' + anchor : ''), '_blank', 'noopener'); return; }
  const html = (typeof LEGAL !== 'undefined' && LEGAL[key]) || '<p>Page indisponible dans cette version.</p>';
  const md = openModal({ title: LEGAL_PAGES[key] || 'Information', wide: true, body: `<div class="legal-body">${html}</div>`, actions: [{ label: 'Fermer' }] });
  if (anchor) setTimeout(() => md.el.querySelector('#' + anchor)?.scrollIntoView({ block: 'start' }), 60);
}
const legalLinks = () => `<a href="confidentialite.html" data-legal="confidentialite">Confidentialité</a> · <a href="conditions.html" data-legal="conditions">Conditions d’utilisation</a> · <a href="#" data-consent>Cookies et stockage</a>`;
const brandLine = () => `Une application de AI721 : <i>Per ardua, ad astra.</i>`;
document.addEventListener('click', ev => {
  const g = ev.target.closest('[data-go]'); if (g) { ev.preventDefault(); go(g.dataset.go); return; }
  const c = ev.target.closest('[data-consent]'); if (c) { ev.preventDefault(); consentDialog(); return; }
  const l = ev.target.closest('a[data-legal]');
  if (l && !legalAsPages()) { ev.preventDefault(); const a = (l.getAttribute('href') || '').split('#')[1]; openLegal(l.dataset.legal, a); }
  else if (l) { ev.preventDefault(); openLegal(l.dataset.legal, (l.getAttribute('href') || '').split('#')[1]); }
});

/* Titre de l'onglet selon l'écran */
function setTitle() {
  const base = 'AI721 ASTRA LUZ 2.0';
  if (!AUTH.acct && !isDemo()) { document.title = `Connexion · ${base}`; return; }
  const item = NAV.flatMap(g => g.items).find(i => i[0] === S.ui.view);
  const where = S.ui.view === 'accueil' ? 'Accueil' : (item ? item[1] : 'Tableau de bord');
  document.title = `${where}${S.ui.view !== 'accueil' && scopeLabel() ? ' · ' + scopeLabel() : ''} · ${base}`;
}
