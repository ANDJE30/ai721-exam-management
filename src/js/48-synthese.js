/* =====================================================================
   Synthèse des notes par classe, en fin de processus d'évaluation
   Moyenne de classe (coefficients), taux de réussite de la classe,
   taux de réussite par matière, matières à problème (taux < 50 %)
   ===================================================================== */
const r2 = v => (v === null || v === undefined || isNaN(v)) ? null : Math.round(v * 100) / 100;
const fmtPct = v => (v === null || v === undefined) ? '—' : fmtNote(v) + ' %';
const subjRank = m => { const i = S.subjects.findIndex(s => s.code === m); return i < 0 ? 999 : i; };
function synthPeriod() { const p = S.ui.sel.synth; if (p && ['sit', 'trim', 'an'].includes(p.k)) return p; return { k: 'sit', v: curSit() }; }
const periodLabel = p => p.k === 'sit' ? `Trimestre ${trimOfSit(p.v)} · Situation ${p.v}` : p.k === 'trim' ? `Trimestre ${p.v} (situations ${p.v * 2 - 1} et ${p.v * 2})` : `Année scolaire ${S.settings.annee} (situations 1 à 6)`;
const periodTag = p => p.k === 'sit' ? 'situation-' + p.v : p.k === 'trim' ? 'trimestre-' + p.v : 'annee';
const periodMatch = (e, p) => p.k === 'an' || (p.k === 'sit' ? e.sit === p.v : e.trim === p.v);
function periodOpts(p) {
  const o = [];
  for (let s = 1; s <= 6; s++) o.push([`sit:${s}`, `Situation ${s} (trimestre ${trimOfSit(s)})`]);
  for (let t = 1; t <= 3; t++) o.push([`trim:${t}`, `Trimestre ${t} (situations ${t * 2 - 1} et ${t * 2})`]);
  o.push(['an:0', 'Année entière']);
  return optList(o, `${p.k}:${p.k === 'an' ? 0 : p.v}`);
}

/* Calcul pour une préfecture et une période */
function synthLevel(lv, per) {
  const seuil = +S.settings.seuilReussite || 10, pb = +S.settings.seuilProbleme || 50;
  const all = Object.values(S.evals).filter(e => e.level === lv && periodMatch(e, per));
  const lifted = all.filter(e => e.anon?.lifted), pending = all.filter(e => !e.anon?.lifted);
  const classes = classesOf(lv).map(c => {
    const evs = lifted.filter(e => e.classes.includes(c.id));
    const codes = [...new Set(evs.map(e => e.subj))];
    const subjList = c.subjects.filter(s => codes.includes(s.m)).concat(codes.filter(m => !c.subjects.some(s => s.m === m)).map(m => ({ m, coef: 1, prof: '' })))
      .sort((a, b) => subjRank(a.m) - subjRank(b.m));
    const marks = {};
    evs.forEach(e => (resultsByClass(e)[c.id] || []).forEach(r => { if (r.note === null) return; const o = (marks[r.sid] = marks[r.sid] || {}); (o[e.subj] = o[e.subj] || []).push(r.note); }));
    const rows = studentsOf(c).map(s => {
      const ms = {}; let sc = 0, sw = 0;
      subjList.forEach(sj => { const v = marks[s.id]?.[sj.m]; if (v && v.length) { const mean = v.reduce((a, b) => a + b, 0) / v.length; ms[sj.m] = mean; const w = +sj.coef || 1; sc += mean * w; sw += w; } });
      return { sid: s.id, mat: s.mat || '', name: fullName(s), sexe: s.sexe || '', ms, mg: sw ? sc / sw : null };
    });
    const ranked = rows.filter(r => r.mg !== null).sort((a, b) => b.mg - a.mg);
    ranked.forEach((r, i) => { r.rang = i > 0 && r2(ranked[i - 1].mg) === r2(r.mg) ? ranked[i - 1].rang : i + 1; });
    const subjects = subjList.map(sj => { const st = statsOf(rows.map(r => r.ms[sj.m] ?? null)); return { m: sj.m, coef: +sj.coef || 1, prof: sj.prof, ...st, problem: st.rate !== null && st.rate < pb }; });
    return {
      cls: c, eff: rows.length, rows, ranked, mg: statsOf(rows.map(r => r.mg)), subjects,
      problems: subjects.filter(x => x.problem).sort((a, b) => a.rate - b.rate),
      missing: c.subjects.filter(s => !codes.includes(s.m) && !pending.some(e => e.subj === s.m && e.classes.includes(c.id))).map(s => s.m),
      pend: [...new Set(pending.filter(e => e.classes.includes(c.id)).map(e => e.subj))]
    };
  });
  const allRows = classes.flatMap(x => x.rows);
  const subjCodes = [...new Set(classes.flatMap(x => x.subjects.map(s => s.m)))].sort((a, b) => subjRank(a) - subjRank(b));
  const lvSubj = subjCodes.map(m => { const st = statsOf(classes.flatMap(x => x.rows.map(r => r.ms[m] ?? null))); return { m, ...st, problem: st.rate !== null && st.rate < pb }; });
  const nProb = classes.reduce((a, x) => a + x.problems.length, 0);
  return { lv, per, classes, stats: statsOf(allRows.map(r => r.mg)), eff: allRows.length, subjCodes, lvSubj, nAll: all.length, nLifted: lifted.length, pending, seuil, pb, nProb };
}

/* ---------- Écran ---------- */
V.synthese = el => {
  const per = synthPeriod(); const pb = +S.settings.seuilProbleme || 50;
  const data = levelsInScope().map(lv => synthLevel(lv, per));
  el.innerHTML = pageHead('Synthèse des notes par classe', `À la fin d’un processus d’évaluation : moyenne de chaque classe (avec coefficients), taux de réussite de la classe et de chaque matière, matières à problème (taux de réussite inférieur à ${pb} %). Seules les épreuves désanonymisées comptent.`,
    `<label class="f" style="flex-direction:row;align-items:center;gap:6px">Période<select class="in" id="sy-per" style="width:auto">${periodOpts(per)}</select></label><button class="btn" data-sy="xlsx">${ic('download')}Excel</button><button class="btn primary" data-sy="pdf">${ic('print')}PDF</button>`) +
    data.map(synthHTML).join('');
  $('#sy-per', el).onchange = ev => { const [k, v] = ev.target.value.split(':'); S.ui.sel.synth = { k, v: +v }; render(); };
  $('[data-sy=pdf]', el).onclick = () => synthPdfDialog(data);
  $('[data-sy=xlsx]', el).onclick = () => exportSynthXlsx(data);
};
function synthHTML(d) {
  const L = levelById(d.lv);
  if (!d.nLifted) return `<div class="panel"><header><h3>${L.pref} · ${esc(periodLabel(d.per))}</h3>${d.pending.length ? `<span class="pill warn">${d.pending.length} épreuve(s) en attente de levée</span>` : ''}</header><div class="empty small">Aucune épreuve désanonymisée pour cette période. La synthèse se remplit au fur et à mesure des levées d’anonymat.</div></div>`;
  const bad = v => v !== null && v < d.pb;
  const cls = d.classes.filter(x => x.subjects.length);
  return `<div class="panel stack"><header><h3>${L.pref} · ${esc(periodLabel(d.per))}</h3><div class="row" style="gap:6px"><span class="pill info">${d.nLifted} épreuve(s) sur ${d.nAll} prise(s) en compte</span>${d.pending.length ? `<span class="pill warn">${d.pending.length} en attente de levée</span>` : '<span class="pill ok">processus complet</span>'}</div></header>
    <div class="grid g5">${kpi(cls.length, 'Classes évaluées', `${d.classes.length} classes au total`)}${kpi(d.stats.n, 'Élèves classés', `sur ${d.eff} inscrits`)}${kpi(fmtNote(d.stats.mean) || '—', 'Moyenne du niveau', 'moyenne des moyennes d’élèves')}${kpi(fmtPct(d.stats.rate), 'Taux de réussite du niveau', `moyenne ≥ ${String(d.seuil).replace('.', ',')}`)}${kpi(d.nProb, 'Matières à problème', `couples classe × matière sous ${d.pb} %`)}</div>
    <div class="tw"><table class="t"><thead><tr><th>Classe</th><th class="c">Effectif</th><th class="c">Classés</th><th class="c">Moyenne</th><th>Taux de réussite</th><th class="c">Mini / maxi</th><th>Matières à problème (taux &lt; ${d.pb} %)</th></tr></thead><tbody>
      ${d.classes.map(x => `<tr><td><b class="mono">${esc(x.cls.nom)}</b></td><td class="c num">${x.eff}</td><td class="c num">${x.mg.n}</td><td class="c num" style="${x.mg.mean !== null && x.mg.mean < d.seuil ? 'color:var(--bad);font-weight:700' : 'font-weight:700'}">${fmtNote(x.mg.mean) || '—'}</td><td style="min-width:150px">${x.mg.rate === null ? '<span class="muted small">—</span>' : `<div class="row" style="gap:8px;flex-wrap:nowrap">${progressBar(x.mg.rate, bad(x.mg.rate) ? 'bad' : '')}<span class="num small" style="${bad(x.mg.rate) ? 'color:var(--bad);font-weight:700' : ''}">${fmtPct(x.mg.rate)}</span></div>`}</td><td class="c num small">${x.mg.n ? `${fmtNote(x.mg.min)} / ${fmtNote(x.mg.max)}` : '—'}</td><td>${x.problems.length ? x.problems.map(p => `<span class="pill bad plain" title="${esc(subjByCode(p.m).nom)}">${esc(subjByCode(p.m).abbr)} ${fmtPct(p.rate)}</span>`).join(' ') : (x.subjects.length ? '<span class="small" style="color:var(--ok)">aucune</span>' : '<span class="small muted">pas de note</span>')}${x.pend.length ? `<div class="tiny muted">en attente : ${x.pend.map(m => esc(subjByCode(m).abbr)).join(', ')}</div>` : ''}</td></tr>`).join('')}
      <tr><td><b>Niveau</b></td><td class="c num"><b>${d.eff}</b></td><td class="c num"><b>${d.stats.n}</b></td><td class="c num"><b>${fmtNote(d.stats.mean) || '—'}</b></td><td><b class="num">${fmtPct(d.stats.rate)}</b></td><td class="c num small">${d.stats.n ? `${fmtNote(d.stats.min)} / ${fmtNote(d.stats.max)}` : ''}</td><td>${d.lvSubj.filter(s => s.problem).map(s => `<span class="pill bad plain">${esc(subjByCode(s.m).abbr)} ${fmtPct(s.rate)}</span>`).join(' ') || '<span class="small" style="color:var(--ok)">aucune au niveau</span>'}</td></tr>
    </tbody></table></div>
    <div><h4 style="margin-bottom:8px">Taux de réussite par matière et par classe</h4><div class="legend small"><span><i style="background:var(--bad-soft)"></i>matière à problème (&lt; ${d.pb} %)</span><span><i style="background:var(--ok-soft)"></i>≥ 75 %</span><span>— : pas de note pour la période</span></div>
    <div class="tw"><table class="t"><thead><tr><th>Matière</th>${d.classes.map(x => `<th class="c mono">${esc(x.cls.nom)}</th>`).join('')}<th class="c">Niveau</th></tr></thead><tbody>
      ${d.subjCodes.map(m => `<tr><td><b>${esc(subjByCode(m).abbr)}</b> <span class="small muted">${esc(subjByCode(m).nom)}</span></td>${d.classes.map(x => { const s = x.subjects.find(z => z.m === m); const v = s ? s.rate : null; return `<td class="c num" style="${v === null ? '' : v < d.pb ? 'background:var(--bad-soft);color:var(--bad);font-weight:700' : v >= 75 ? 'background:var(--ok-soft);color:var(--ok)' : ''}" title="${s ? `moyenne ${fmtNote(s.mean)} · ${s.pass} / ${s.n} élèves` : ''}">${v === null ? '<span class="muted">—</span>' : fmtNote(v)}</td>`; }).join('')}<td class="c num"><b>${fmtNote(d.lvSubj.find(z => z.m === m)?.rate) || '—'}</b></td></tr>`).join('')}
      <tr><td><b>Moyenne de la classe</b></td>${d.classes.map(x => `<td class="c num"><b>${fmtNote(x.mg.mean) || '—'}</b></td>`).join('')}<td class="c num"><b>${fmtNote(d.stats.mean) || '—'}</b></td></tr>
    </tbody></table></div></div>
    <div><h4 style="margin-bottom:4px">Taux de réussite des classes (%)</h4>${barChartSvg(cls.map(x => ({ l: x.cls.nom, v: r2(x.mg.rate) })), { max: 100, ref: d.pb, h: 190, unit: ' %' })}</div>
    ${d.pending.length ? `<div class="callout warn small">Épreuves de la période pas encore désanonymisées (planifiées, composées ou en saisie), non comptées : ${d.pending.map(e => `${esc(subjByCode(e.subj).abbr)} (${esc(evalClassNames(e))})`).join(' ; ')}.</div>` : ''}
  </div>`;
}
function synthPdfDialog(data) {
  if (!data.some(d => d.nLifted)) return toast('Aucune épreuve désanonymisée pour cette période.', 'bad');
  openModal({ title: 'Synthèse des notes en PDF', body: `<p class="small muted">${esc(data.map(d => levelById(d.lv).pref).join(', '))} · ${esc(periodLabel(data[0].per))}. Tout sort dans un seul fichier.</p>
    <label class="check"><input type="checkbox" checked disabled> Synthèse par classe et matières à problème du niveau</label>
    <label class="check"><input type="checkbox" checked disabled> Tableau des taux de réussite par matière et par classe (paysage)</label>
    <label class="check"><input type="checkbox" id="sy-det" checked> Une page détaillée par classe (moyenne, taux par matière, enseignant)</label>
    <label class="check"><input type="checkbox" id="sy-el"> Classement des élèves de chaque classe (moyenne générale et rang)</label>`,
    actions: [{ label: 'Annuler' }, { label: `${ic('print')}Générer`, cls: 'primary', onClick: (close, m) => { const o = { detail: $('#sy-det', m).checked, eleves: $('#sy-el', m).checked }; close(); const p = data[0].per; runPdf(`synthese-notes-${periodTag(p)}-${fileSafe(scopeLabel())}.pdf`, 'Synthèse des notes par classe', doc => addSynthese(doc, data, o)); } }] });
}

/* ---------- PDF ---------- */
function addSynthese(doc, data, o = {}) {
  const RED = [179, 38, 30], RED_BG = [251, 228, 225], OK_BG = [226, 243, 232];
  const ok = data.filter(d => d.nLifted);
  if (!ok.length) throw new Error('Aucune épreuve désanonymisée pour cette période.');
  for (const d of ok) {
    const L = levelById(d.lv), lab = periodLabel(d.per);
    newSection(doc, 'p'); doc.__ctx.level = L.pref;
    let y = pdfHeader(doc, 'SYNTHÈSE DES NOTES PAR CLASSE', `${L.pref} · ${lab}`);
    y = metaGrid(doc, y, [['Classes évaluées', `${d.classes.filter(x => x.subjects.length).length} sur ${d.classes.length}`], ['Élèves classés', `${d.stats.n} sur ${d.eff}`], ['Moyenne du niveau', fmtNote(d.stats.mean)], ['Taux de réussite du niveau', fmtPct(d.stats.rate)], ['Épreuves prises en compte', `${d.nLifted} sur ${d.nAll}`], ['Matières à problème', `${d.nProb} (classe × matière)`]]);
    autoT(doc, { startY: y, head: [['Classe', 'Effectif', 'Classés', 'Moyenne', 'Taux de réussite', 'Mini', 'Maxi', `Matières à problème (taux < ${d.pb} %)`]],
      body: [...d.classes.map(x => [x.cls.nom, x.eff, x.mg.n, fmtNote(x.mg.mean) || '—', fmtPct(x.mg.rate), fmtNote(x.mg.min), fmtNote(x.mg.max), x.problems.length ? x.problems.map(p => `${subjByCode(p.m).abbr} (${fmtPct(p.rate)})`).join(', ') : (x.subjects.length ? 'aucune' : 'pas de note')]),
        ['NIVEAU', d.eff, d.stats.n, fmtNote(d.stats.mean) || '—', fmtPct(d.stats.rate), fmtNote(d.stats.min), fmtNote(d.stats.max), d.lvSubj.filter(s => s.problem).map(s => `${subjByCode(s.m).abbr} (${fmtPct(s.rate)})`).join(', ') || 'aucune']],
      columnStyles: { 0: { fontStyle: 'bold', cellWidth: 17 }, 1: { halign: 'center', cellWidth: 15 }, 2: { halign: 'center', cellWidth: 15 }, 3: { halign: 'center', fontStyle: 'bold', cellWidth: 17 }, 4: { halign: 'center', fontStyle: 'bold', cellWidth: 22 }, 5: { halign: 'center', cellWidth: 13 }, 6: { halign: 'center', cellWidth: 13 } },
      didParseCell: c => { if (c.section !== 'body') return; const x = d.classes[c.row.index]; const isLv = c.row.index === d.classes.length; const rate = isLv ? d.stats.rate : x?.mg.rate; const mean = isLv ? d.stats.mean : x?.mg.mean;
        if (isLv) { c.cell.styles.fillColor = C_SOFT; c.cell.styles.fontStyle = 'bold'; }
        if (c.column.index === 4 && rate !== null && rate !== undefined && rate < d.pb) { c.cell.styles.textColor = RED; c.cell.styles.fillColor = RED_BG; }
        if (c.column.index === 3 && mean !== null && mean !== undefined && mean < d.seuil) c.cell.styles.textColor = RED;
        if (c.column.index === 7 && ((isLv && d.lvSubj.some(s => s.problem)) || x?.problems.length)) c.cell.styles.textColor = RED; } }, `Synthèse ${L.nom}`);
    let y2 = doc.lastAutoTable.finalY + 6;
    const probs = d.subjCodes.map(m => ({ m, lv: d.lvSubj.find(s => s.m === m), cls: d.classes.map(x => ({ x, s: x.subjects.find(z => z.m === m) })).filter(z => z.s && z.s.problem) })).filter(p => p.cls.length || p.lv?.problem);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(...C_ACCENT); if (y2 > ph(doc) - 40) { doc.addPage(); runningHeader(doc, `Matières à problème ${L.nom}`); y2 = 22; }
    doc.text(pt(`Matières à problème du niveau (taux de réussite inférieur à ${d.pb} %)`), 12, y2); doc.setTextColor(...C_INK); y2 += 2;
    if (probs.length) {
      autoT(doc, { startY: y2, head: [['Matière', 'Classes concernées (taux de réussite)', 'Nombre de classes', 'Taux du niveau']], body: probs.map(p => [subjByCode(p.m).nom, p.cls.map(z => `${z.x.cls.nom} (${fmtPct(z.s.rate)})`).join(', ') || '—', `${p.cls.length} sur ${d.classes.filter(x => x.subjects.some(s => s.m === p.m)).length}`, fmtPct(p.lv?.rate)]),
        columnStyles: { 0: { fontStyle: 'bold', cellWidth: 44 }, 2: { halign: 'center', cellWidth: 24 }, 3: { halign: 'center', cellWidth: 22 } }, headStyles: { fillColor: RED, textColor: 255, fontSize: 8, halign: 'center' },
        didParseCell: c => { if (c.section === 'body' && c.column.index === 3 && probs[c.row.index]?.lv?.problem) { c.cell.styles.textColor = RED; c.cell.styles.fontStyle = 'bold'; } } }, `Matières à problème ${L.nom}`);
      y2 = doc.lastAutoTable.finalY + 5;
    } else { doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.text(pt(`Aucune : chaque matière dépasse ${d.pb} % de réussite dans chaque classe.`), 12, y2 + 4); y2 += 9; }
    doc.setFont('helvetica', 'italic'); doc.setFontSize(7.5); doc.setTextColor(...C_MUTED);
    const note = `Moyenne de classe : moyenne des moyennes générales des élèves, chaque matière pesée par son coefficient. Taux de réussite : part des élèves dont la moyenne atteint ${String(d.seuil).replace('.', ',')}/20. Matière à problème : taux de réussite de la matière inférieur à ${d.pb} %. Calcul sur ${d.nLifted} épreuve(s) désanonymisée(s)${d.pending.length ? ` ; ${d.pending.length} épreuve(s) pas encore désanonymisée(s) non comptée(s)` : ''}.`;
    const nl = doc.splitTextToSize(pt(note), pw(doc) - 24); if (y2 + nl.length * 3.4 > ph(doc) - 50) { doc.addPage(); runningHeader(doc, `Synthèse ${L.nom}`); y2 = 22; } doc.text(nl, 12, y2); y2 += nl.length * 3.4 + 4; doc.setTextColor(...C_INK);
    const chartCls = d.classes.filter(x => x.mg.n);
    if (chartCls.length && y2 < ph(doc) - 95) y2 = pdfBarChart(doc, 12, y2 + 2, pw(doc) - 24, 46, chartCls.map(x => ({ l: x.cls.nom, v: r2(x.mg.rate) })), 'Taux de réussite des classes (%)', 100, d.pb) + 4;
    signatures(doc, y2 + 4, ['Le Préfet adjoint', 'Le Coordonnateur du second cycle']);

    /* Matrice paysage */
    newSection(doc, 'l');
    let ym = pdfHeader(doc, 'TAUX DE RÉUSSITE PAR MATIÈRE ET PAR CLASSE (%)', `${L.pref} · ${lab}`);
    const cellOf = (x, m) => x.subjects.find(z => z.m === m);
    const body = d.subjCodes.map(m => [subjByCode(m).nom, ...d.classes.map(x => { const s = cellOf(x, m); return s && s.rate !== null ? fmtNote(s.rate) : '—'; }), fmtNote(d.lvSubj.find(z => z.m === m)?.rate) || '—']);
    body.push(['Moyenne de la classe /20', ...d.classes.map(x => fmtNote(x.mg.mean) || '—'), fmtNote(d.stats.mean) || '—']);
    body.push(['Taux de réussite de la classe', ...d.classes.map(x => x.mg.rate === null ? '—' : fmtNote(x.mg.rate)), d.stats.rate === null ? '—' : fmtNote(d.stats.rate)]);
    body.push(['Nombre de matières à problème', ...d.classes.map(x => String(x.problems.length)), String(d.lvSubj.filter(s => s.problem).length)]);
    const nS = d.subjCodes.length;
    autoT(doc, { startY: ym, head: [['Matière', ...d.classes.map(x => x.cls.nom), 'Niveau']], body, styles: { ...tableBase(doc).styles, fontSize: 7.8, halign: 'center' },
      columnStyles: { 0: { halign: 'left', fontStyle: 'bold', cellWidth: 52 }, [d.classes.length + 1]: { fontStyle: 'bold', fillColor: C_SOFT } },
      didParseCell: c => { if (c.section !== 'body') return; const ri = c.row.index;
        if (ri >= nS) { c.cell.styles.fontStyle = 'bold'; c.cell.styles.fillColor = C_SOFT; if (ri === nS + 1 && c.column.index > 0) { const x = d.classes[c.column.index - 1]; const v = x ? x.mg.rate : d.stats.rate; if (v !== null && v !== undefined && v < d.pb) { c.cell.styles.textColor = RED; c.cell.styles.fillColor = RED_BG; } } return; }
        if (c.column.index === 0) return; const m = d.subjCodes[ri]; const x = d.classes[c.column.index - 1]; const s = x ? cellOf(x, m) : d.lvSubj.find(z => z.m === m);
        if (s && s.rate !== null && s.rate < d.pb) { c.cell.styles.textColor = RED; c.cell.styles.fillColor = RED_BG; c.cell.styles.fontStyle = 'bold'; } else if (s && s.rate !== null && s.rate >= 75 && x) c.cell.styles.fillColor = OK_BG; } }, `Taux de réussite ${L.nom}`);
    let yl = doc.lastAutoTable.finalY + 5; if (yl > ph(doc) - 14) { doc.addPage(); yl = 20; }
    doc.setFillColor(...RED_BG); doc.rect(12, yl - 3, 5, 4, 'F'); doc.setFillColor(...OK_BG); doc.rect(96, yl - 3, 5, 4, 'F');
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(...C_MUTED);
    doc.text(pt(`matière à problème : taux de réussite inférieur à ${d.pb} %`), 19, yl); doc.text(pt('taux de réussite d’au moins 75 %'), 103, yl); doc.text(pt('— : matière sans note pour la période'), 160, yl); doc.setTextColor(...C_INK);

    /* Pages par classe */
    if (o.detail || o.eleves) for (const x of d.classes) {
      if (!x.subjects.length) continue;
      newSection(doc, 'p');
      let yc = pdfHeader(doc, `SYNTHÈSE DE CLASSE · ${x.cls.nom}`, `${L.pref} · ${lab}`);
      yc = metaGrid(doc, yc, [['Effectif', String(x.eff)], ['Élèves classés', String(x.mg.n)], ['Moyenne de la classe', fmtNote(x.mg.mean)], ['Taux de réussite', fmtPct(x.mg.rate)], ['Meilleure moyenne', fmtNote(x.mg.max)], ['Plus faible moyenne', fmtNote(x.mg.min)]]);
      if (o.detail) {
        autoT(doc, { startY: yc, head: [['Matière', 'Coef.', 'Enseignant', 'Notés', 'Moyenne', 'Mini', 'Maxi', 'Taux de réussite', 'Observation']],
          body: x.subjects.map(s => [subjByCode(s.m).nom, s.coef, teacherName(s.prof) || '—', s.n, fmtNote(s.mean), fmtNote(s.min), fmtNote(s.max), fmtPct(s.rate), s.problem ? 'Matière à problème' : (s.rate >= 75 ? 'Très satisfaisant' : 'Satisfaisant')]),
          columnStyles: { 0: { fontStyle: 'bold', cellWidth: 38 }, 1: { halign: 'center', cellWidth: 11 }, 2: { cellWidth: 36 }, 3: { halign: 'center', cellWidth: 12 }, 4: { halign: 'center', fontStyle: 'bold', cellWidth: 16 }, 5: { halign: 'center', cellWidth: 12 }, 6: { halign: 'center', cellWidth: 12 }, 7: { halign: 'center', fontStyle: 'bold', cellWidth: 20 } },
          didParseCell: c => { if (c.section === 'body' && x.subjects[c.row.index]?.problem && [7, 8].includes(c.column.index)) { c.cell.styles.textColor = RED; c.cell.styles.fillColor = RED_BG; c.cell.styles.fontStyle = 'bold'; } } }, `Synthèse ${x.cls.nom}`);
        yc = doc.lastAutoTable.finalY + 5;
        doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(...(x.problems.length ? RED : C_INK));
        const pl = doc.splitTextToSize(pt(`Matières à problème : ${x.problems.length ? x.problems.map(p => `${subjByCode(p.m).nom} (${fmtPct(p.rate)})`).join(', ') : 'aucune'}.`), pw(doc) - 24);
        doc.text(pl, 12, yc); yc += pl.length * 4.2 + 1; doc.setTextColor(...C_INK);
        const rest = [x.pend.length ? `pas encore désanonymisées : ${x.pend.map(m => subjByCode(m).abbr).join(', ')}` : '', x.missing.length ? `sans épreuve pour la période : ${x.missing.map(m => subjByCode(m).abbr).join(', ')}` : ''].filter(Boolean);
        if (rest.length) { doc.setFont('helvetica', 'italic'); doc.setFontSize(8); doc.setTextColor(...C_MUTED); const rl = doc.splitTextToSize(pt('Matières non comptées : ' + rest.join(' ; ') + '.'), pw(doc) - 24); doc.text(rl, 12, yc + 1); yc += rl.length * 3.6 + 2; doc.setTextColor(...C_INK); }
      }
      if (o.eleves && x.ranked.length) {
        autoT(doc, { startY: yc + 2, head: [['Rang', 'Matricule', 'Noms et prénoms', 'S', 'Moyenne / 20', 'Appréciation']], body: x.ranked.map(r => [r.rang === 1 ? '1er' : r.rang + 'e', r.mat, r.name, r.sexe, fmtNote(r.mg), appreciation(r.mg)]),
          columnStyles: { 0: { halign: 'center', cellWidth: 12 }, 1: { cellWidth: 22 }, 3: { halign: 'center', cellWidth: 7 }, 4: { halign: 'center', fontStyle: 'bold', cellWidth: 22 }, 5: { cellWidth: 32 } },
          didParseCell: c => { if (c.section === 'body' && c.column.index === 4 && x.ranked[c.row.index]?.mg < d.seuil) c.cell.styles.textColor = RED; } }, `Classement ${x.cls.nom}`);
        yc = doc.lastAutoTable.finalY + 4;
      }
      signatures(doc, yc + 4, ['Le Professeur principal', 'Le Préfet adjoint', 'Le Coordonnateur']);
    }
  }
}

/* ---------- Excel : un classeur, plusieurs feuilles ---------- */
function exportSynthXlsx(data) {
  const ok = data.filter(d => d.nLifted); if (!ok.length) return toast('Aucune épreuve désanonymisée pour cette période.', 'bad');
  const per = data[0].per; const pb = ok[0].pb;
  const title = [[S.settings.etab + ' · ' + S.settings.annee], ['Synthèse des notes par classe · ' + periodLabel(per)], ['Édité le ' + new Date().toLocaleString('fr-FR') + ' · seuil de réussite ' + ok[0].seuil + '/20 · matière à problème : taux < ' + pb + ' %'], []];
  const syn = [...title, ['Préfecture', 'Classe', 'Effectif', 'Élèves classés', 'Moyenne de la classe', 'Taux de réussite (%)', 'Moyenne mini', 'Moyenne maxi', 'Nombre de matières à problème', 'Matières à problème (taux %)']];
  ok.forEach(d => { d.classes.forEach(x => syn.push([levelById(d.lv).nom, x.cls.nom, x.eff, x.mg.n, r2(x.mg.mean), r2(x.mg.rate), r2(x.mg.min), r2(x.mg.max), x.problems.length, x.problems.map(p => `${subjByCode(p.m).abbr} (${fmtNote(p.rate)})`).join(', ')]));
    syn.push([levelById(d.lv).nom, 'NIVEAU', d.eff, d.stats.n, r2(d.stats.mean), r2(d.stats.rate), r2(d.stats.min), r2(d.stats.max), d.lvSubj.filter(s => s.problem).length, d.lvSubj.filter(s => s.problem).map(s => `${subjByCode(s.m).abbr} (${fmtNote(s.rate)})`).join(', ')]); syn.push([]); });
  const mat = [...title];
  ok.forEach(d => { mat.push([levelById(d.lv).pref + ' · taux de réussite (%)']); mat.push(['Matière', ...d.classes.map(x => x.cls.nom), 'Niveau']);
    d.subjCodes.forEach(m => mat.push([subjByCode(m).nom, ...d.classes.map(x => { const s = x.subjects.find(z => z.m === m); return s && s.rate !== null ? r2(s.rate) : ''; }), r2(d.lvSubj.find(z => z.m === m)?.rate) ?? '']));
    mat.push(['Moyenne de la classe /20', ...d.classes.map(x => r2(x.mg.mean) ?? ''), r2(d.stats.mean) ?? '']);
    mat.push(['Taux de réussite de la classe (%)', ...d.classes.map(x => r2(x.mg.rate) ?? ''), r2(d.stats.rate) ?? '']); mat.push([]); });
  const det = [...title, ['Préfecture', 'Classe', 'Matière', 'Coefficient', 'Enseignant', 'Élèves notés', 'Moyenne', 'Note mini', 'Note maxi', 'Taux de réussite (%)', 'Matière à problème']];
  ok.forEach(d => d.classes.forEach(x => x.subjects.forEach(s => det.push([levelById(d.lv).nom, x.cls.nom, subjByCode(s.m).nom, s.coef, teacherName(s.prof), s.n, r2(s.mean), r2(s.min), r2(s.max), r2(s.rate), s.problem ? 'OUI' : 'non']))));
  const pr = [...title, ['Préfecture', 'Classe', 'Matière', 'Taux de réussite (%)', 'Moyenne', 'Élèves notés', 'Enseignant']];
  ok.forEach(d => d.classes.forEach(x => x.problems.forEach(s => pr.push([levelById(d.lv).nom, x.cls.nom, subjByCode(s.m).nom, r2(s.rate), r2(s.mean), s.n, teacherName(s.prof)]))));
  if (pr.length === title.length + 1) pr.push(['Aucune matière à problème pour cette période.']);
  const el = [...title, ['Préfecture', 'Classe', 'Rang', 'Matricule', 'Noms et prénoms', 'Sexe', 'Moyenne générale', 'Appréciation']];
  ok.forEach(d => d.classes.forEach(x => x.ranked.forEach(r => el.push([levelById(d.lv).nom, x.cls.nom, r.rang, r.mat, r.name, r.sexe, r2(r.mg), appreciation(r.mg)]))));
  xlsxSave(`synthese-notes-${periodTag(per)}-${fileSafe(scopeLabel())}.xlsx`, [
    { name: 'Synthèse par classe', rows: syn, cols: [12, 10, 9, 13, 18, 18, 13, 13, 16, 60] },
    { name: 'Réussite par matière', rows: mat, cols: [34, ...Array(12).fill(9)] },
    { name: 'Détail classe-matière', rows: det, cols: [12, 10, 34, 11, 28, 12, 10, 10, 10, 18, 16] },
    { name: 'Matières à problème', rows: pr, cols: [12, 10, 34, 18, 10, 12, 28] },
    { name: 'Moyennes des élèves', rows: el, cols: [12, 10, 7, 12, 34, 7, 16, 18] }
  ]);
  audit('Export Excel', `Synthèse des notes · ${periodLabel(per)}`);
}
