/*
 * Mesure les oublis sur des phrases fictives : chaque nom, date, lieu inséré est
 * masqué, signalé « à vérifier » ou oublié. Usage : node tests/evaluation.mjs [--details]
 */
import { analyse } from './commun.mjs';
const NOMS = `Martin Petit Leroy Vandenbroucke Benkhelifa Ferreira Kowalczyk Nguyen Boulanger Tonnelier Lemaître Le\u00a0Goff Da\u00a0Silva El\u00a0Amrani Ostrowski Charbonnier Marchand Roux Haddad Diallo
 Traoré Papadopoulos Yildirim Delacourt Quéméneur Etcheverry Wojcik Barbier Rossignol Langlois Dubosc Carlier Hernandez Popescu Schneider Tran Sauvage Loiseau Deschamps Verhaeghe Mbappé Cissokho Renard Lamy Joly
 Blanchard Poirier Kaczmarek Zidane Oliveira Guérin Masson Fleury Picard Dewaele Sánchez Abadie Goncalves Rahmani Colin Bodin Prigent`.split(/[ \n]+/).map((x) => x.replace('\u00a0', ' ')).filter(Boolean);
const PRENOMS = `Marie Pierre Rose Claire Mohamed Fatoumata Jean-Luc Anne-Laure Xavier Bérengère Soraya Killian Maxence Odile Yvon Ghislain Tiphaine Oumar Weronika Joaquim Violette Aimé Clément France
 Marguerite Ursula Thibault Régine Noémie Hippolyte Constance Eliott Faustine Hakim Ludivine Marcelline Gontran Armelle Desislava Prudence`.split(/\s+/);
const VILLES = 'Arras Lens Béthune Paris Nice Tours Armentières Saint-Quentin Boulogne-sur-Mer Hénin-Beaumont Bailleul Wattignies Cassel Le Touquet-Paris-Plage'.replace('Le Touquet', 'Le_Touquet').split(' ').map((x) => x.replace('_', ' '));
const PHRASES = [
  ['Vu ce jour par le Dr {N}, pas de modification thérapeutique.', 1], ['Avis cardiologique (Dr {P} {N}) : pas de contre-indication.', 1],
  ['dr {n} prévenu, passera demain matin.', 1], ['Appel de Mme {N} qui souhaite des nouvelles de sa mère.', 1], ['Courrier adressé au Pr {P} {NM} au CHU de {V}.', 2],
  ['Son compagnon {P} est joignable le soir.', 1], ['Personne de confiance : {P} {N}, sa fille.', 1], ['Personne à prévenir : {NM} {P} (fils)', 1],
  ['Transmissions de {P} : nuit calme, dort bien.', 1], ['Kiné : {P} a fait marcher la patiente 50 mètres.', 1], ['Toilette faite par {P}, aide-soignante.', 1],
  ['Vit à {V} avec son époux.', 1], ['Originaire de {V}, retraitée.', 1], ['Transfert vers le CH de {V} envisagé.', 1], ['Rendez-vous avec M. {N}, neuropsychologue, le {J}.', 2],
  ['Hospitalisée du {J} au {J2} pour bilan.', 2], ['IRM du {J} : sans particularité.', 1], ['Dernière poussée en {M}.', 1], ['Diagnostic posé en {A} devant une névrite optique.', 1],
  ['{JC} : pas de plainte, constantes bonnes.', 1], ['Prochain contrôle prévu le {JL}.', 1], ['La voisine, {N}, nourrit le chat.', 1], ['Discuté en RCP avec {N} et {P}.', 2],
  ['Interne : {P} {N}', 1], ['Validé par {NM} {P} le {J}', 2], ['Prescripteur : Dr {NM}', 1], ['MT : Dr {N} à {V}', 2], ['Biologiste : {P} {NM}', 1], ['Accompagnée de {P}, sa petite-fille.', 1],
  ['Suivie par {P} {N} en ville.', 1], ['Le mari ({P}) signale une aggravation.', 1], ['Mlle {N} est revenue en consultation.', 1], ['appel de {p} ce matin, inquiète', 1], ['Réside au foyer {N} depuis peu.', 1],
];
const sansAcc = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
let g = 7; const alea = (n) => (g = (g * 48271) % 2147483647) % n, tirer = (t) => t[alea(t.length)];
const identite = { civilite: 'Mme', nom: 'Wasilewski', prenoms: 'Irène', ddn: '05/06/1957', entree: '14/04/2026', sortie: '21/04/2026' };
const bilan = {}, oublis = [], doutes = new Map(); let total = 0;
const MOIS = 'janvier février mars avril mai juin juillet août septembre octobre novembre décembre'.split(' ');
for (let tour = 0; tour < 40; tour++) for (const [phrase] of PHRASES) {
  const val = [], met = (type, v) => { val.push([type, v]); return v; }, j = 1 + alea(27), m = 1 + alea(12), d2 = (n) => String(n).padStart(2, '0');
  const texte = phrase.replace(/\{(\w+)\}/g, (_, c) => ({
    N: () => met('nom', tirer(NOMS)), NM: () => met('nom', tirer(NOMS).toUpperCase()), n: () => met('nom en minuscules', sansAcc(tirer(NOMS)).toLowerCase()), P: () => met('prénom', tirer(PRENOMS)), p: () => met('prénom en minuscules', sansAcc(tirer(PRENOMS)).toLowerCase()),
    V: () => met('lieu', tirer(VILLES)), J: () => met('date', tirer([`${d2(j)}/04/2026`, `${j}/4/26`, `${j} avril 2026`, `${d2(j)}.04.2026`])), J2: () => met('date', `${d2(j + 1)}/04/2026`), JC: () => met('date', `${d2(j)}/04`), JL: () => met('date', tirer([`mardi ${j} mai`, `${d2(j)}/05`, `${j} mai`])),
    M: () => met('date', `${MOIS[m - 1]} ${2010 + alea(14)}`), A: () => met('date', String(1990 + alea(34))),
  }[c]()));
  const r = analyse(texte, identite), d = r.docs[0];
  for (const x of r.douteux) if (!val.some(([, v]) => v.includes(x.texte) || x.texte.includes(v))) doutes.set(x.texte, x.nombre);
  let pos = 0;
  for (const [type, v] of val) {
    const a = d.texte.indexOf(v, pos), b = a + v.length; pos = a + 1; total++;
    const couvre = (dt) => { let n = 0; for (let i = a; i < b; i++) if (/[\p{L}\d]/u.test(d.texte[i]) && !d.marques.some((k) => (dt || !k.douteux) && i >= k.debut && i < k.fin)) n++; return n === 0; };
    const etat = couvre(false) ? 'masque' : couvre(true) ? 'signale' : 'oubli', q = (bilan[type] ||= { masque: 0, signale: 0, oubli: 0 }); q[etat]++;
    if (etat === 'oubli') oublis.push(`${type} « ${v} » dans : ${texte}  =>  ${r.corps.trim()}`);
  }
}
console.table(bilan); console.log(`${total} données insérées, ${oublis.length} oublis (${(100 * oublis.length / total).toFixed(1)} %). Fausses alertes : ${doutes.size} ${[...doutes.keys()].slice(0, 12).join(', ')}`);
if (process.argv.includes('--details')) console.log([...new Set(oublis)].join('\n'));
export { oublis, total };
