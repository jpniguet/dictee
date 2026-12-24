/* ---------- Interface ---------- */
const $ = (id) => document.getElementById(id);
const CLE = 'pseudonymiseur.dossier', CLE_MOTS = 'pseudonymiseur.motsVisibles';
const TYPES = { PERSONNE: 'Personne', SOIGNANT: 'Soignant', LIEU: 'Lieu', DATE: 'Date', NUMERO: 'Numéro', AUTRE: 'Autre' };
const NOMS_TYPES = { ...TYPES, PATIENT: 'Patient', AGE: 'Âge', CONTACT: 'Coordonnées' };
const TITRES = ['Observation médicale', 'Transmissions paramédicales', 'Biologie', "Comptes rendus d'examens", 'Autre document'];

/** Crée un élément ; les textes passent toujours par textContent, jamais par du HTML. */
function el(nom, props = {}, ...enfants) {
  const e = document.createElement(nom);
  for (const [k, v] of Object.entries(props)) { if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'classe') e.className = v; else if (k in e) e[k] = v; else e.setAttribute(k, v); }
  e.append(...enfants.filter((x) => x != null)); return e;
}
let tInfo; function info(t) { $('info').textContent = t; $('info').hidden = false; clearTimeout(tInfo); tInfo = setTimeout(() => { $('info').hidden = true; }, 3800); }

// identite : ce que le médecin a corrigé ; auto : ce qui est repéré dans les notes.
const vierge = () => ({ identite: {}, auto: {}, docs: [{ id: 1, titre: TITRES[0], texte: '' }], ignorer: [], masquer: [], valeurs: {}, registre: nouveauRegistre(), lettre: '', formatDate: 'numerique', etape: 1 });
let D = vierge(), lex = null, R = null, vue = 'origine';
// Le stockage peut être refusé (fichier ouvert depuis un téléphone) : tout accès passe par ces deux fonctions.
const stock = (o, k, d) => { try { return JSON.parse(window[o].getItem(k)) ?? d; } catch { return d; } };
const ranger = (o, k, v) => { try { window[o].setItem(k, JSON.stringify(v)); } catch { /* le dossier reste en mémoire */ } };
const garder = () => ranger('sessionStorage', CLE, D);
const motsVisibles = () => new Set(stock('localStorage', CLE_MOTS, []));

async function chargerLexiques() {
  const brut = Uint8Array.from(atob($('lexiques').textContent.trim()), (c) => c.charCodeAt(0));
  const flux = new Blob([brut]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  lex = decoderLexiques(JSON.parse(await new Response(flux).text()));
}

/* ---------- Étape 1 ---------- */
function afficherDossier() {
  $('docs').replaceChildren(...D.docs.map((d) => el('div', { classe: 'doc' },
    el('div', { classe: 'doc-tete' },
      el('input', { value: d.titre, 'aria-label': 'Nature du document', oninput: (e) => { d.titre = e.target.value; garder(); } }),
      D.docs.length > 1 ? el('button', { classe: 'nu', textContent: 'Retirer', onclick: () => { D.docs = D.docs.filter((x) => x !== d); R = null; garder(); afficherDossier(); } }) : null),
    el('textarea', { value: d.texte, spellcheck: false, placeholder: 'Collez le texte ici.', 'aria-label': 'Texte : ' + d.titre, oninput: (e) => { d.texte = e.target.value; R = null; garder(); } }))));
}
$('ajouter').onclick = () => { D.docs.push({ id: Math.max(0, ...D.docs.map((d) => d.id)) + 1, titre: TITRES[Math.min(D.docs.length, TITRES.length - 1)], texte: '' }); garder(); afficherDossier(); $('docs').lastChild.querySelector('textarea').focus(); };
$('lancer').onclick = () => { if (D.docs.some((d) => d.texte.trim())) aller(2); else info('Collez au moins un document.'); };

/* ---------- Analyse ---------- */
function calculer() {
  if (!lex) return false;
  const trouve = detecterIdentite(D.docs, lex), contient = (nom) => D.docs.some((d) => plier(d.texte).includes(plier(nom)));
  if (D.registre.fige) {
    // Les notes d'un autre patient ont remplacé les précédentes : on repart de zéro.
    if (D.auto.nom && D.identite.nom == null && trouve.nom && !contient(D.auto.nom)) { Object.assign(D, { identite: {}, valeurs: {}, ignorer: [], masquer: [], registre: nouveauRegistre(), lettre: '' }); info('Autre patient repéré : la correspondance repart de zéro.'); }
    // Sinon, après une copie, l'identité repérée ne bouge plus ; seuls les blancs se complètent.
    else for (const [k, v] of Object.entries(D.auto)) if (v) trouve[k] = v;
  }
  D.auto = trouve;
  R = analyser(D.docs, { ...D.auto, ...D.identite }, { ignorer: new Set(D.ignorer), masquer: D.masquer }, D.registre, lex, { formatDate: D.formatDate, toujoursIgnorer: motsVisibles() });
  for (const e of R.entrees) if (D.valeurs[e.cle] != null) { e.valeur = D.valeurs[e.cle]; e.modifiee = true; }
  const n = R.douteux.length; $('pastille').hidden = !n; $('pastille').textContent = n;
  garder(); return true;
}

/* ---------- Étape 2 ---------- */
const CHAMPS_DATE = ['ddn', 'entree', 'sortie'];
function afficherIdentite() {
  const id = { ...D.auto, ...D.identite }, champ = (n) => $('identite').querySelector(`[name=${n}]`);
  for (const c of $('identite').querySelectorAll('[name]')) if (c !== document.activeElement) c.value = id[c.name] || '';
  for (const n of CHAMPS_DATE) champ(n).classList.toggle('faux', !!champ(n).value.trim() && !lireDate(champ(n).value));
  const L = [], p = (t, classe = '') => L.push(el('p', { classe, textContent: t })), age = R.identite.age, sexe = id.civilite === 'M.' ? 'né' : id.civilite === 'Mme' ? 'née' : 'né(e)';
  const qui = [id.civilite, id.prenoms, id.nom].filter(Boolean).join(' ');
  if (id.nom) L.push(el('p', {}, el('b', { textContent: qui }), id.nomNaissance ? `, née ${id.nomNaissance}` : ''));
  if (id.ddn || age != null) p([id.ddn && `${sexe[0].toUpperCase() + sexe.slice(1)} le ${id.ddn}`, age != null && `${age} ans`].filter(Boolean).join(', '));
  if (id.entree || id.sortie) p([id.entree && `Entrée le ${id.entree}`, id.sortie && `sortie le ${id.sortie}`].filter(Boolean).join(', ').replace(/^s/, 'S'));
  if (!id.nom) p("Aucun nom de patient repéré. S'il figure dans les notes, indiquez-le ci-dessous.", 'manque');
  if (!id.entree) p("Date d'entrée non trouvée : Claude ne verra pas les délais entre les événements.", 'manque');
  else if (id.entreeEstimee && D.identite.entree == null) p("Date d'entrée déduite de la première date des notes : à confirmer.", 'manque');
  $('resume').replaceChildren(...L); $('reprendre').hidden = !Object.keys(D.identite).some((k) => k !== 'autres');
}
function identiteModifiee() {
  // L'identité commande les balises : après une copie, on repart d'une numérotation neuve.
  if (D.registre.fige) { D.registre = nouveauRegistre(); D.aRecopier = true; }
  refaire();
}
$('identite').addEventListener('change', (e) => {
  D.identite[e.target.name] = e.target.value;
  if (CHAMPS_DATE.includes(e.target.name) && e.target.value.trim() && !lireDate(e.target.value)) info('Date non reconnue. Format attendu : 12/03/2026.');
  identiteModifiee();
});
$('reprendre').onclick = () => { D.identite = D.identite.autres ? { autres: D.identite.autres } : {}; identiteModifiee(); };
function afficherControle() {
  fermerBulle(); if (!calculer()) return;
  const par = new Map(R.entrees.map((e) => [e.jeton, e])), envoi = vue === 'envoi';
  $('vOrigine').setAttribute('aria-pressed', !envoi); $('vEnvoi').setAttribute('aria-pressed', envoi);
  $('vue').replaceChildren(...R.docs.filter((d) => d.texte.trim()).flatMap((d) => {
    const pre = el('pre'); let i = 0;
    for (const m of d.marques) {
      if (m.debut > i) pre.append(d.texte.slice(i, m.debut));
      const t = d.texte.slice(m.debut, m.fin), e = par.get(m.jeton);
      pre.append(el('button', { classe: `m ${m.douteux ? 'doute' : m.type}`, title: m.douteux ? m.raison : `${NOMS_TYPES[m.type]} : ${envoi ? t : afficherJeton(e)}`, textContent: envoi && e ? afficherJeton(e) : t, onclick: (ev) => bulleMarque(ev.currentTarget, m, t, e) }));
      i = m.fin;
    }
    pre.append(d.texte.slice(i));
    return [el('h3', { textContent: d.titre || 'Document' }), pre];
  }));
  afficherIdentite(); afficherDoutes(); afficherCorrespondances();
  const n = R.douteux.length;
  $('copier').classList.toggle('fort', !n); $('copier').textContent = n ? `${n} point${n > 1 ? 's' : ''} à vérifier avant de copier` : 'Copier pour Claude';
}
const refaire = () => { const y = scrollY; afficherControle(); scrollTo(0, y); };
const choixType = (type) => el('select', { 'aria-label': 'Catégorie' }, ...Object.entries(TYPES).map(([v, t]) => el('option', { value: v, textContent: t, selected: v === type })));
function masquerDoute(x, type) {
  if (x.cle.startsWith('patient:')) D.ignorer.push('oui:' + x.cle); else D.masquer.push({ texte: x.texte, type });
}
function laisser(x) {
  D.ignorer.push(...x.cles.map((k) => 'doute:' + k));
  if ($('retenir')?.checked) { const s = motsVisibles(); for (const k of x.cles) if (k.startsWith('mot:')) s.add(k.slice(4)); ranger('localStorage', CLE_MOTS, [...s]); }
}
function afficherDoutes() {
  const retenir = $('retenir')?.checked, L = R.douteux; $('titreDoutes').textContent = L.length ? `À vérifier (${L.length})` : 'À vérifier';
  if (!L.length) { $('doutes').replaceChildren(el('p', { classe: 'aide', textContent: 'Aucun mot en attente. Parcourez tout de même le texte : un prénom écrit comme un mot courant peut échapper au repérage.' })); return; }
  const retenus = motsVisibles().size;
  $('doutes').replaceChildren(...L.map((x) => {
    const patient = x.cle.startsWith('patient:'), sel = patient ? null : choixType(x.type);
    return el('div', { classe: 'question' }, el('b', { textContent: x.texte }), ` ${x.raison}${x.nombre > 1 ? ` (${x.nombre} fois)` : ''}`,
      el('p', { classe: 'extrait', textContent: x.extrait }),
      el('div', { classe: 'choix' }, sel, el('button', { textContent: patient ? 'Masquer (patient)' : 'Masquer', onclick: () => { masquerDoute(x, sel?.value); refaire(); } }), el('button', { textContent: 'Laisser visible', onclick: () => { laisser(x); refaire(); } })));
  }), el('div', { classe: 'question' },
    L.length > 2 ? el('div', { classe: 'choix' }, el('button', { textContent: 'Tout masquer', onclick: () => { L.forEach((x) => masquerDoute(x, x.type)); refaire(); } }), el('button', { textContent: 'Tout laisser visible', onclick: () => { L.forEach(laisser); refaire(); } })) : null,
    el('label', { classe: 'aide', style: 'display:flex;gap:8px;margin-top:10px' }, el('input', { type: 'checkbox', id: 'retenir', checked: !!retenir }), 'Retenir « Laisser visible » pour les prochains dossiers'),
    retenus ? el('button', { classe: 'nu', textContent: `Oublier les ${retenus} mots retenus`, onclick: () => { ranger('localStorage', CLE_MOTS, []); refaire(); } }) : null));
}
function afficherCorrespondances() {
  const vus = R.entrees.filter((e) => e.vus || e.type === 'PATIENT' || /^DATE_[A-Z]/.test(e.jeton));
  $('corr').replaceChildren(...vus.map((e) => el('tr', {}, el('td', {}, e.jeton, e.note ? el('small', { textContent: e.note }) : null),
    el('td', {}, el('input', { value: e.valeur, 'aria-label': 'Valeur de ' + e.jeton, onchange: (ev) => { D.valeurs[e.cle] = ev.target.value; e.valeur = ev.target.value; e.modifiee = true; garder(); } })))));
}
const fermerBulle = () => document.querySelector('.bulle')?.remove();
function bulle(rect, ...contenu) {
  fermerBulle(); const b = el('div', { classe: 'bulle', role: 'dialog' }, ...contenu); document.body.append(b);
  b.style.left = Math.max(12, Math.min(scrollX + rect.left, scrollX + innerWidth - b.offsetWidth - 12)) + 'px';
  const bas = rect.bottom + b.offsetHeight + 14 > innerHeight && rect.top > b.offsetHeight + 14;
  b.style.top = scrollY + (bas ? rect.top - b.offsetHeight - 8 : rect.bottom + 8) + 'px'; return b;
}
function bulleMarque(cible, m, texte, e) {
  if (!getSelection().isCollapsed) return;
  const r = cible.getBoundingClientRect();
  if (m.douteux) {
    const x = R.douteux.find((q) => q.cle === m.cleDoute), sel = x.cle.startsWith('patient:') ? null : choixType(x.type);
    return void bulle(r, el('p', {}, el('b', { textContent: texte }), ' ' + m.raison), sel, el('div', { classe: 'choix' }, el('button', { classe: 'fort', textContent: 'Masquer', onclick: () => { masquerDoute(x, sel?.value); refaire(); } }), el('button', { textContent: 'Laisser visible', onclick: () => { laisser(x); refaire(); } })));
  }
  const verrou = m.type === 'PATIENT' && m.cle !== 'patient:age';
  bulle(r, el('p', {}, el('b', { textContent: texte }), ` devient ${afficherJeton(e)}`), verrou ? el('p', { classe: 'aide', textContent: "L'identité du patient reste toujours masquée." }) : null,
    el('div', { classe: 'choix' }, verrou ? null : el('button', { textContent: 'Ne plus masquer ce texte', onclick: () => {
      const n = plier(texte).trim(); D.masquer = D.masquer.filter((x) => plier(x.texte).trim() !== n); D.ignorer.push('texte:' + n); refaire(); } }), el('button', { classe: 'nu', textContent: 'Fermer', onclick: fermerBulle })));
}
function selection() {
  const s = getSelection(); if (!s.rangeCount || s.isCollapsed || $('e2').hidden || vue === 'envoi') return;
  const g = s.getRangeAt(0); if (!$('vue').contains(g.commonAncestorContainer)) return;
  const t = s.toString().trim(); if (t.length < 2 || t.length > 120 || t.includes('\n')) return;
  const sel = choixType('PERSONNE');
  bulle(g.getBoundingClientRect(), el('p', {}, 'Masquer partout ', el('b', { textContent: t })), sel, el('div', { classe: 'choix' }, el('button', { classe: 'fort', textContent: 'Masquer', onclick: () => {
    const n = plier(t); D.ignorer = D.ignorer.filter((x) => x !== 'texte:' + n); D.masquer.push({ texte: t, type: sel.value }); s.removeAllRanges(); refaire(); } }), el('button', { classe: 'nu', textContent: 'Fermer', onclick: fermerBulle })));
}
document.addEventListener('pointerup', (e) => { if (!e.target.closest?.('.bulle')) setTimeout(selection, 10); });
document.addEventListener('pointerdown', (e) => { if (!e.target.closest?.('.bulle')) fermerBulle(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fermerBulle(); });
$('vOrigine').onclick = () => { vue = 'origine'; refaire(); };
$('vEnvoi').onclick = () => { vue = 'envoi'; refaire(); };
$('formatDate').onchange = (e) => { D.formatDate = e.target.value; refaire(); };
$('copier').onclick = async () => {
  if (R.douteux.length) return $('titreDoutes').scrollIntoView({ block: 'center', behavior: 'smooth' });
  if (await copier(pseudonymiser(R))) { D.registre.fige = true; D.aRecopier = false; garder(); info('Dossier pseudonymisé copié. Collez-le dans votre projet Claude.'); }
};

/* ---------- Étape 3 ---------- */
let S = null;
function afficherCourrier() {
  if (!R && !calculer()) return;
  const lettre = D.lettre; $('lettre').value = lettre; const pret = !!lettre.trim();
  $('copierTexte').disabled = $('copierMise').disabled = !pret;
  S = restituer(lettre, D.registre, D.docs.map((d) => d.texte));
  $('rendu').replaceChildren(...(pret ? miseEnForme(S.segments, true) : [el('p', { classe: 'aide', textContent: 'Le courrier avec les vraies données apparaîtra ici.' })]));
  const A = S.alertes, L = [], li = (c, ...t) => L.push(el('li', { classe: c }, ...t));
  if (pret) {
    if (D.aRecopier) li('erreur', "L'identité a changé depuis la dernière copie : les balises de ce courrier peuvent ne plus correspondre. Recopiez le dossier pour Claude.");
    if (A.inconnues.length) li('erreur', `Balises inconnues de ce dossier : ${A.inconnues.join(', ')}. Vérifiez que le courrier correspond bien à ce patient.`);
    if (A.nombres.length) li('alerte', `Valeurs absentes des notes, à contrôler : ${A.nombres.join(' ; ')}`);
    if (A.dates.length) li('alerte', `Dates écrites par Claude sans balise : ${A.dates.join(' ; ')}`);
    if (A.aCompleter.length) li('alerte', `À compléter : ${A.aCompleter.join(' ; ')}`);
    if (!L.length) li('bon', 'Toutes les balises sont remplacées et tous les nombres figurent dans les notes. Cela ne dispense pas de relire le fond.');
    if (S.reserve.length) li('', el('b', { textContent: 'Points signalés par Claude (non copiés)' }), ...miseEnForme(S.reserve, false));
    if (A.absentes.length) li('', el('details', {}, el('summary', { textContent: `${A.absentes.length} donnée${A.absentes.length > 1 ? 's' : ''} du dossier non reprise${A.absentes.length > 1 ? 's' : ''}` }), A.absentes.map((x) => `${x.valeur} (${x.jeton})`).join(' ; ')));
  }
  $('constats').replaceChildren(...L);
}
$('lettre').addEventListener('input', (e) => { D.lettre = e.target.value; garder(); afficherCourrier(); });

/** Convertit le Markdown courant de Claude en éléments. Les valeurs réelles sont insérées comme texte. */
function miseEnForme(segments, surligner) {
  const pose = [], src = segments.map((s) => (s.t === 'texte' ? s.s.replace(/[\uE000\uE001]/g, '') : `\uE000${pose.push(s) - 1}\uE001`)).join('');
  const ligne = (t) => {
    const f = document.createDocumentFragment(), re = /\uE000(\d+)\uE001|\*\*(.+?)\*\*|__(.+?)__|(?<![\w*])\*([^*\s][^*]*?)\*(?![\w*])|`([^`]+)`|\\([[\]_*#.\-+>])/g; let i = 0, m;
    while ((m = re.exec(t))) {
      if (m.index > i) f.append(t.slice(i, m.index)); i = re.lastIndex;
      if (m[1] != null) { const s = pose[+m[1]]; f.append(surligner ? el('mark', { classe: s.t, textContent: s.s, title: s.info }) : s.s); }
      else if (m[2] != null || m[3] != null) f.append(el('strong', {}, ligne(m[2] ?? m[3]))); else if (m[4] != null) f.append(el('em', {}, ligne(m[4]))); else f.append(m[5] ?? m[6]);
    }
    f.append(t.slice(i)); return f;
  };
  const sortie = []; let para = null, liste = null, table = null;
  const clore = () => { para = liste = table = null; };
  for (const l of src.split('\n')) {
    let m;
    if (!l.trim()) { clore(); continue; }
    if (/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(l)) { clore(); continue; }
    if ((m = /^\s*(#{1,6})\s+(.*)$/.exec(l))) { clore(); sortie.push(el('h' + Math.min(4, m[1].length), {}, ligne(m[2]))); continue; }
    if (/^\s*\|.*\|\s*$/.test(l)) {
      if (/^[\s|:-]+$/.test(l)) continue;
      const tete = !table; if (tete) { clore(); table = el('table', {}, el('tbody')); sortie.push(table); }
      table.firstChild.append(el('tr', {}, ...l.trim().slice(1, -1).split('|').map((c) => el(tete ? 'th' : 'td', {}, ligne(c.trim()))))); continue;
    }
    if ((m = /^\s*(?:([-*•])|(\d+)[.)])\s+(.*)$/.exec(l))) {
      const nom = m[1] ? 'UL' : 'OL'; if (!liste || liste.tagName !== nom) { clore(); liste = el(nom, m[2] ? { start: +m[2] } : {}); sortie.push(liste); }
      liste.append(el('li', {}, ligne(m[3]))); continue;
    }
    if (liste && /^\s{2,}/.test(l)) { liste.lastChild.append(el('br'), ligne(l.trim())); continue; }
    if (para) para.append(el('br'), ligne(l)); else { clore(); para = el('p', {}, ligne(l)); sortie.push(para); }
  }
  return sortie;
}
function enTexte(noeuds) {
  const t = (n) => [...n.childNodes].map((c) => (c.nodeType === 3 ? c.data : c.tagName === 'BR' ? '\n' : t(c))).join('');
  return noeuds.map((n) => (n.tagName === 'UL' ? [...n.children].map((x) => '- ' + t(x)).join('\n') : n.tagName === 'OL' ? [...n.children].map((x, k) => `${(n.start || 1) + k}. ${t(x)}`).join('\n') : n.tagName === 'TABLE' ? [...n.rows].map((r) => [...r.cells].map(t).join('\t')).join('\n') : t(n)) + (/^H/.test(n.tagName) ? '\n' : '\n\n')).join('').trim() + '\n';
}
async function copier(texte, html) {
  try {
    if (html) await navigator.clipboard.write([new ClipboardItem({ 'text/plain': new Blob([texte], { type: 'text/plain' }), 'text/html': new Blob([html], { type: 'text/html' }) })]);
    else await navigator.clipboard.writeText(texte);
    return true;
  } catch {
    const z = html ? el('div', { contentEditable: 'true' }) : el('textarea', { value: texte }); if (html) z.append(...miseEnForme(S.segments, false));
    z.style.cssText = 'position:fixed;left:-9999px;white-space:normal'; document.body.append(z);
    if (html) getSelection().selectAllChildren(z); else z.select();
    const ok = document.execCommand('copy'); z.remove(); if (!ok) info('Le navigateur refuse la copie automatique. Sélectionnez le texte et faites Ctrl+C.'); return ok;
  }
}
$('copierTexte').onclick = async () => { if (await copier(enTexte(miseEnForme(S.segments, false)))) info('Courrier copié en texte simple.'); };
$('copierMise').onclick = async () => { const n = miseEnForme(S.segments, false); if (await copier(enTexte(n), el('div', {}, ...n).innerHTML)) info('Courrier copié avec sa mise en forme.'); };

/* ---------- Navigation et dossiers ---------- */
function aller(n) {
  D.etape = n; fermerBulle(); for (const k of [1, 2, 3]) $('e' + k).hidden = k !== n;
  for (const b of document.querySelectorAll('nav button')) { if (+b.dataset.etape === n) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); }
  if (n === 1) afficherDossier(); if (n === 2) { $('formatDate').value = D.formatDate; afficherControle(); document.querySelector('aside').scrollTop = 0; $('corriger').open = !R?.identite.nom; } if (n === 3) afficherCourrier();
  garder(); scrollTo(0, 0);
}
document.querySelector('nav').onclick = (e) => { const b = e.target.closest('button'); if (b) aller(+b.dataset.etape); };
const rempli = () => D.docs.some((d) => d.texte.trim());
$('nouveau').onclick = () => { if (rempli() && !confirm('Effacer ce dossier et sa table de correspondance ? Un courrier non réidentifié ne pourra plus l’être.')) return; D = vierge(); R = null; $('pastille').hidden = true; aller(1); };
$('enregistrer').onclick = () => {
  const a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify({ format: 'pseudonymiseur-1', dossier: D })], { type: 'application/json' })), download: `dossier-${new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-')}.json` });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); info('Le fichier contient les vraies identités : gardez-le sur ce poste.');
};
$('ouvrir').onclick = () => $('fichier').click();
$('fichier').onchange = async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const o = JSON.parse(await f.text()); if (o.format !== 'pseudonymiseur-1' || !Array.isArray(o.dossier?.docs)) throw 0; D = { ...vierge(), ...o.dossier }; R = null; aller(D.etape || 1); }
  catch { info("Ce fichier n'est pas un dossier enregistré par cet outil."); }
};
$('exemple').onclick = () => {
  if (rempli() && !confirm('Remplacer le dossier en cours par l’exemple ?')) return;
  D = { ...vierge(), docs: EXEMPLE.docs.map((d) => ({ ...d })) }; R = null; aller(1);
};
const EXEMPLE = {
  docs: [
    { id: 1, titre: 'Observation médicale', texte: `Mme PETIT Claire née LEROY le 12/03/1980, IPP 8001234567
45 ans, droitière, professeure des écoles. Vit à Arras avec son mari Paul et ses 2 enfants (12 ans et 9 ans).
MT : Dr Jean-Marc Lefèvre. Adressée par le Dr BOULANGER, ophtalmologue à Lens.

ATCD : migraine sans aura depuis l'âge de 16 ans, appendicectomie en 1995. Mère : maladie de Basedow. Pas d'allergie. Tabac 5 PA, sevré.
TTT : Optimizette 75 µg/j

HDM : début le 28/01 par une douleur rétro-orbitaire droite aux mouvements, puis baisse d'acuité visuelle en 48 h. Petit flou résiduel à gauche signalé, non retrouvé. Épisode de paresthésies des deux pieds pendant 3 semaines en juin 2024, non exploré.

Examen à l'entrée : TA 12/08, FC 72, T 36,8. AV OD 2/10, OG 10/10. DPAR droit. Force 5/5. ROT vifs aux MI, Babinski gauche. Signe de Lhermitte. EDSS 3.0.

Conclusion : névrite optique droite inaugurale, SEP RR selon McDonald 2017. Bolus de Solumédrol 1 g/j du 5 au 7 février. AV OD 5/10 à la sortie.
Sortie le 09/02 : pas de corticothérapie orale. Discussion d'un traitement de fond en RCP. Cs Dr Vandamme le 12/03/2026.` },
    { id: 2, titre: 'Transmissions paramédicales', texte: `04/02 : accueil dans le service, anxieuse. Karine IDE
05/02 : PL faite ce matin par l'interne Lucas, repos 2 h. EVA 2/10. 1er bolus bien toléré.
06/02 : insomnie, céphalée modérée, Doliprane 1 g x2. Visite de sa soeur Sophie. Voisin Marin prévenu pour les enfants.
08/02 : marche dans le couloir, pas de vertige. Mme Petit souhaite rencontrer Mme Dubois, assistante sociale.` },
    { id: 3, titre: 'Biologie', texte: `05/02/2026 : NFS normale, Hb 13,4 g/dL. CRP < 3 mg/L. TSH 1,8 mUI/L. Vitamine D 18 ng/mL.
VIH, VHB, VHC, syphilis, Lyme : négatifs. AAN négatifs. Anti-AQP4 et anti-MOG négatifs.
LCS du 05/02/2026 : 12 éléments/mm3 (98 % lymphocytes), protéinorachie 0,45 g/L, glycorachie 3,3 mmol/L, 7 bandes oligoclonales spécifiques du LCS.` },
    { id: 4, titre: "Comptes rendus d'examens", texte: `IRM cérébrale et médullaire du 06/02/2026 (Pr Durand) : 9 lésions FLAIR périventriculaires et juxtacorticales, 1 lésion rehaussée. Hypersignal T2 en C4. Prise de contraste du nerf optique droit.
PEV le 08/02/2026 : P100 retardée à droite (138 ms), normale à gauche (102 ms).` },
  ],
};

D = { ...vierge(), ...stock('sessionStorage', CLE, {}) };
addEventListener('beforeunload', garder);
chargerLexiques().then(() => aller(D.etape || 1), () => info('Navigateur trop ancien : utilisez une version récente de Chrome, Edge ou Firefox.'));
