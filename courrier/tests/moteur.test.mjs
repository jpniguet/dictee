// node --test courrier/tests/moteur.test.mjs   (tous les patients sont fictifs)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { analyse, lex, moteur } from './commun.mjs';
import { IDENTITES } from './identites.mjs';
const { restituer, texteDe, nouveauRegistre } = moteur;
const ID = { civilite: 'Mme', nom: 'PETIT', nomNaissance: 'Leroy', prenoms: 'Claire', ddn: '12/03/1980', entree: '04/02/2026', sortie: '09/02/2026', numeros: '8001234567' };

test('identité, proches, soignants, lieux et numéros sont masqués', () => {
  const r = analyse('Mme PETIT Claire née LEROY le 12/03/1980, IPP 8001234567. Mari Paul. Vit à Arras. Adressée par le Dr BOULANGER. Tél 06 12 34 56 78.', ID);
  assert.doesNotMatch(r.corps, /PETIT|Claire|LEROY|1980|8001234567|Paul|Arras|BOULANGER|06 12/);
  assert.equal(r.douteux.length, 0);
});
test('scores, tensions, éponymes et critères restent lisibles', () => {
  const t = 'TA 12/08, EVA 6/10, MMSE 28/30, force 4/5. Babinski droit, Parkinson, McDonald 2017. Lymphocytes 1950 /mm3.';
  assert.ok(analyse(t, ID).corps.includes(t));
});
test('un texte clinique sans nom ne déclenche rien', () => {
  const r = analyse(readFileSync(new URL('./sans-identite.txt', import.meta.url), 'utf8'), ID);
  assert.deepEqual(r.docs[0].marques, []);
});
test('le nom du patient, homonyme d’un mot courant, est soumis au médecin', () => {
  const r = analyse('Petit flou visuel. Mme Petit a bien dormi.', ID);
  assert.deepEqual(r.douteux.map((x) => x.cle), ['patient:petit']);
  assert.match(r.corps, /Mme \[PATIENT_NOM\] a bien dormi/);
});
test('le nom du patient ne peut pas être démasqué', () => {
  const r = analyse('Mme Petit a bien dormi.', ID, { ignorer: new Set(['texte:petit']), masquer: [] });
  assert.doesNotMatch(r.corps, /Petit/);
});
test('les balises ne changent plus après la première copie', () => {
  const reg = nouveauRegistre(); analyse('Vu par le Dr Durand.', ID, undefined, reg); reg.fige = true;
  const r = analyse('Vu par le Dr Lemaire puis le Dr Durand.', ID, undefined, reg);
  assert.match(r.corps, /Dr \[SOIGNANT_2\] puis le Dr \[SOIGNANT_1\]/);
});
test('aller et retour : le texte masqué redonne les données d’origine', () => {
  const t = 'Mme PETIT vue le 05/02/2026 par le Dr Durand à Lille avec son mari Paul.';
  const r = analyse(t, ID);
  assert.ok(texteDe(restituer(r.corps, r.reg, [t]).segments).includes(t));
});
test('retour : balises abîmées, inconnues, doses fausses et réserves', () => {
  const t = 'Solumédrol 1 g/j le 05/02/2026. Protéinorachie 0,45 g/L.', r = analyse(t, ID);
  const s = restituer('Le \\[DATE\\_1\\] puis le [DATE_9]. Mme PATIENT_NOM, [PATIENT_AGE] ans. Solumédrol 2 g/j, 0,45 g/L. [À COMPLÉTER : suivi]\n\n## POINTS À VÉRIFIER\n- Date du [DATE_1]', r.reg, [t]);
  assert.equal(texteDe(s.segments), 'Le 05/02/2026 puis le [DATE_9]. Mme PETIT, 45 ans. Solumédrol 2 g/j, 0,45 g/L. [À COMPLÉTER : suivi]');
  assert.deepEqual([s.alertes.inconnues, s.alertes.nombres, s.alertes.aCompleter], [['DATE_9'], ['2 g'], ['suivi']]);
  assert.match(texteDe(s.reserve), /05\/02\/2026/);
});
for (const c of IDENTITES) test('repérage du patient : ' + c.nom, () => {
  const r = moteur.detecterIdentite(c.docs.map((texte) => ({ texte })), lex, new Date(2026, 2, 15));
  for (const [k, v] of Object.entries(c.attendu)) assert.equal(r[k], v, k);
  assert.equal(r.entreeEstimee, !!c.estimee);
});
test('une période ancienne garde son année', () => {
  const r = analyse('Hospitalisée en 2019 du 3 au 8 mars pour AIT.', ID);
  assert.deepEqual(r.entrees.filter((e) => /^DATE_\d/.test(e.jeton)).map((e) => e.valeur), ['2019', '03/03/2019', '08/03/2019']);
});
