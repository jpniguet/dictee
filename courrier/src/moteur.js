/*
 * Moteur de pseudonymisation : fonctions pures, sans accès à la page ni au réseau.
 * Repère les données identifiantes, les remplace par des balises stables, puis fait l'inverse.
 */

/* ---------- Outils de texte ---------- */
const SANS_ACCENT = /[\u0300-\u036f]/g;
/** Forme comparable d'un mot : minuscules, sans accents, ligatures développées. */
export const norme = (s) => s.replace(/œ/gi, 'oe').replace(/æ/gi, 'ae').normalize('NFD').replace(SANS_ACCENT, '').replace(/[’‘ʼ]/g, "'").toLowerCase();
/** Même longueur que l'original, pour que les positions trouvées restent valables. */
export function plier(s) {
  let r = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '’' || c === '‘' || c === 'ʼ') { r += "'"; continue; }
    if (c === '\u00a0' || c === '\u202f' || c === '\u2009' || c === '\t') { r += ' '; continue; }
    const b = c.normalize('NFD').replace(SANS_ACCENT, '').toLowerCase();
    r += b.length === 1 ? b : c;
  }
  return r;
}
const echap = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const ens = (s) => new Set(s.trim().split(/\s+/));

/** Décode les listes fabriquées par construire-lexiques.py. */
export function decoderLexiques(o) {
  const lire = (s) => {
    const mots = new Set(), re = /([0-9a-z])([A-Z]*)/g;
    let p = '', m;
    while ((m = re.exec(s))) { p = p.slice(0, parseInt(m[1], 36)) + m[2].toLowerCase(); mots.add(p); }
    return mots;
  };
  return { mots: lire(o.mots), prenoms: lire(o.prenoms), noms: lire(o.noms), patronymes: lire(o.patronymes), clinique: lire(o.clinique), medicaments: lire(o.medicaments), villes: new Set(o.villes.split('|')) };
}

/* ---------- Vocabulaire médical à ne pas confondre avec des identités ---------- */
const EPONYMES = ens(`adams addison adie alport alzheimer anton argyll arnold aschoff asperger avellis babinski baker balint bannwarth barre barr barthel
 basedow bassen becker beck behcet bell bence bernard berger betz bickerstaff bielschowsky bignami binet binswanger biermer biot blumberg borrelia bouchard bourneville braden bravais
 brissaud broca brodmann brown brudzinski brugada budd buerger burkitt cadasil capgras castleman charcot chester cheyne chiari child churg claude cockcroft cogan
 coombs cooper crohn creutzfeldt cushing dandy danlos dejerine dercum devic dix dixon doppler douglas down dravet duchenne dupuytren durkan eaton ehlers elsberg epley
 epstein erb erdheim evans fabry fahr fazekas fisher fleischer folstein foville foster fredrickson freiberg friedreich froment galant gallavardin gasser gastaut gaucher gault
 gayet gerstmann geschwind gilbert glasgow golgi gougerot gowers gradenigo gram gunn graves griggs grocott guillain guyon hallervorden hallpike hashimoto harada heberden heidenhain helicobacter
 hirayama hippel hodgkin hoehn hoffmann hoffman holmes holter homans hopkins horner horton hounsfield hughes hunt hunter huntington ilizarov isaacs jackson jacksonienne jakob jarisch jendrassik
 jones kahler karnofsky katz kaposi kawasaki kayser kearns kennedy kernig kleine klippel klumpke korsakoff korsakov koyanagi krabbe kugelberg kurtzke kussmaul lambert landau landouzy langerhans lasegue
 leber leigh lennox leri levin lewis lewy lhermitte lindau lisfranc little louis luschka lyell lyme lynch magendie mallampati mallory malassez marchiafava marcus marfan marie mattis mcardle mcburney mcdonald
 meige meniere menkes merritt meynert miller millard mingazzini minkowski modic moebius mobius mollaret monro morton moro morvan murphy myerson nageotte naffziger niemann norris nylander
 ommaya oppenheim osler pacchioni paget pancoast papez parinaud parkinson parsonage pautrier payr penfield perls phalen pick pickwick poser pompe pott prader prinzmetal purkinje queckenstedt quincke
 raeder ramsay rankin ranvier rasmussen raynaud recklinghausen refsum reiter rendu osler rett reye riche richardson rinne robin robertson rolandi rolando romberg rorschach rosenthal rossolimo roth
 roussy sandhoff scarpa schaumburg scheuermann schilder schirmer schmorl schober schwabach schwann sequard shulman shy drager sjogren sneddon sottas spielmeyer spurling steele steinert steinbrocker stevens still
 stokes strauss strohl strumpell sturge sumner susac swan sydenham sylvius takayasu tanner tay tensilon thevenard thomsen tietze tinel todd tolosa tooth tourette troisier tromner trousseau
 turner uhthoff unverricht usher valleix valsalva vaquez virchow vogt volkmann wada waldenstrom wallenberg waller weber wechsler wegener welander werdnig wernicke west westphal whipple widal willebrand williams willis wilson
 wolff parkinson yahr zellweger ziehl neelsen zung moya moyamoya elispot quantiferon grober buschke rey stroop snellen ishihara goldmann humphrey lanthony monoyer lund ashworth tardieu berg tinetti hachinski fagerstrom
 dubois scheltens frisen koedam humphrey epworth beck hamilton morisky norton waterlow apgar bishop kellgren lawrence salter harris wells revised hunt hess fisher raymond cestan benedikt`);
/** Mots qui introduisent un éponyme ou un nom de classification, et non une personne ou un lieu. */
const AVANT_EPONYME = /(?:syndrome|maladie|signe|signes|test|tests|score|echelle|manoeuvre|index|indice|critere|criteres|classification|atrophie|paralysie|phenomene|reflexe|triade|crise|crises|epreuve|aire|nevralgie|nevrome|encephalopathie|malformation|coma|tumeur|granulomatose|thyroidite|neuropathie|angle|anevrisme|corps|canal|vallee|scissure|ataxie|choree|dystrophie|myopathie|ophtalmoplegie|polygone|cellules|nerf|zona|loi|stade|grade|rapport|formule|clairance|virus|bacille|coloration|consensus|batterie|questionnaire|inventaire|figure|type|lymphome|sarcome|ulcere|valve|sonde|aiguille|drain|reservoir|equation|facteur|facies|demarche|cage|kyste|hernie|fracture|osteochondrose|nodule|nodules|anneau|tache|taches|corpuscules|horloge|ergotherapie)s?(?: (?:type|dite?s?|positif|negatif|modifiee?|simplifiee?))? (?:de |d'|du |des |a |selon )?(?:la |le |l')?(?:[a-z]+[- ])?$/;
const ACRONYMES = ens(`tici mtici aspect aspects bdae toast ich gos alsfrs fvc snif sniff gco gol hdj hds hdt sau smur uhcd usinv unv usc rea ergo ortho psychomot dietet dpar baavl bavl rnfl norb nohb noia oacr ovcr dmla gpao cldt paec sahos cidp pidc mogad nmosd nmo adem lemp psp dcb amsp amsc dcl dclm dft appnp sla sep srp seppp seprr ladis hint hints aicl
  cnep mav cadasil hsv ebv cmv vzv htlv enap enag cpk ggt pal asat alat bnp tsh ferritine hba1c inr tca tpha vdrl elisa pcr gfap nfl potb mfp sras vni oaf cpap ppc sng gpe pegt iot rcp ide idel idec asd ash mpr apa gir aggir
  stir swan dwi adc tof arm irmf tep tepscan fdg datscan pes pem pea pess pev vcm vcs lmd copd bzd isrs irsna imao aed ivig igiv ep iec crp vs nfs bes bhc tp ddimeres epp idr bpco fevg vems cvf bmi hsa hed hsd avci aomi acfa fibrillo tvp aap avk aod ains ipp iec ara2 accueil adams adem ades aeeh aesh ains aldh alat alsfrs ammi anca ango angio ange apoe arat arnm asat asia atcd atcds audit avks bacs bamo barthel bhre bicams bnp brca bref brvo caarms cadasil cadre canal
 cart casat catt ccam cccm cerad cgvh champ chads vasc cidp ciss cisp clcc clic cmro cnaa cniel comt cons copd covid crao crmr cren crcm crcsep cresl crld cryo cslv cues cvlt dcfs dclg demo dems diag dmla dmla dnid dras drass
 dreadd dres dress dmsa ecbu ecmo ects edss edta eeg eegs efrs ehpad emdr emea emg eng epad epes epu ercp ergo esat esbl esus etco etoh etox eva exam faux fibro fibt fina fish flair fnap fods fogd ftld gaba gcsf gfap ggt giec glasgow glut gnrh
 hads haart hbpm hbsag hdlc hemoc hippa hnpcc hnpp htap htic hvgr ides idem idsa ifsi igas ikdc imao imax imrt indic insee ipss irbm irma irsn isrs isrsna jamais kine ldlc lemp lemps lcs leds lesl lets loge maca madrs mahaq maia mama mavc mcad mdph medoc melas merrf mfis mibi mici midas misa
 mmse moca mogad mogs mpoc mrsa mtev mtht musk nacl nash nbsp neda nfs nihss nmda nmos nmosd nnti noac nord norb norma nspt nstemi oatp oedeme omim opht orbi ordo orl oscar paced paco padua pafi palu pansements panss para pasat pasi peep pesa petscan phmetrie phq pics pins pirads plex plgf pnds pnns poems poids pomc pops
 posology pres prsm ptsd qsofa quid racgp raist rapd rcri rdht recist reco retd rhum rmsb rosc rqth sadam samu sarm saos sasm scan sclc sdmt sdra sems sepp sfmu siadh sida sirs smur snri sofa spdc spect spms sras srage ssri stemi strap swan swi tabac taco taps tbil tdah tdmc tens tesl tgab tims tipi tnfa toce tomm tpha tpmt trab trali trust tsat
 tshu tspo ttpa uhcd unité urgences usic usinv vads vemp veps vhit vegf visa voie vrdl west wfns whim wisc wais yag zeta mbp mmhg ldlc cpts nmosd oct pev pes pem pess pea ssep usinv unv rcvs tacs ascod toast trodat datscan fdg pet tep dat dsa arm cism hiv vih vhb vhc vzv hsv cmv ebv jcv htlv sars vdrl
 rrms spms ppms sep slam lemp cidp pidc sgb nmo snc snp imid igiv ivig edx enmg eog erg pcr crp vs tsh tgo tgp cpk ldh inr tp tca ada anti dna ena ssa ssb c3g mdrd ckd dfg hba hbac spep adn arn adc dwi epi gre stir tse mprage tof cepi gado fov mra`);
const DIVERS_SURS = ens(`lundi mardi mercredi jeudi vendredi samedi dimanche janvier fevrier mars avril mai juin juillet aout septembre octobre novembre decembre
 france espagne italie portugal allemagne belgique suisse angleterre royaume uni irlande pologne roumanie turquie grece maroc algerie tunisie senegal mali niger cameroun congo gabon cote ivoire togo benin guinee mauritanie madagascar comores
 egypte liban syrie iran irak israel armenie russie ukraine chine japon vietnam cambodge laos thailande inde pakistan afghanistan bresil argentine chili perou colombie mexique canada quebec etats unis amerique europe afrique asie maghreb oceanie australie
 guadeloupe martinique guyane reunion mayotte polynesie corse bretagne normandie alsace dieu noel paques toussaint internet word excel doctolib biogen roche novartis merck sanofi teva pfizer moderna astrazeneca janssen
 patient patiente patients monsieur madame mademoiselle docteur professeur mme mlle cher chere confrere consoeur anglais francais arabe turc portugais allemand espagnol italien neurologue neurologie service hopital urgence urgences
 siemens philips general electric lumbar gadolinium gado covid vaccin pneumovax prevenar gardasil shingrix repevax boostrix evusheld epicrisis hdm mdv ttt atcd rdv rad retour domicile cat ras
 clinicaltrials nihss edss lcr elisa western blot luminex biofire biomerieux`);
/** Terminaisons de termes médicaux souvent absents des dictionnaires généraux. */
const SUFFIXE_MEDICAL = /(?:.{3}emies?|uries?|rachies?|algies?|pathies?|(?:ni|ti|ri|xi|phi|di|li|ci|gi|vi)tes|.{4}oses?|.{4}omes?|ectomies?|graphies?|scopies?|esthesies?|plegies?|paresies?|phasies?|praxies?|gnosies?|metries?|kinesies?|trophies?|plasties?|tomies?|logies?|logiques?|logues?|cytes?|cytaires?|cytose|globulines?|proteines?|mabs?|nibs?|cillines?|mycines?|floxacines?|prazoles?|sartans?|statines?|zepams?|triptans?|gabalines?|racetams?|gepants?|ectasies?|sclerose|geniques?|.{6}iques?|therapies?|cephalies?|cephales?|medullaires?|ventriculaires?|oculaires?)$/;

const CIVILITES = "mme|mmes|mr|mle|mlle|monsieur|madame|mademoiselle";
const TYPES_SOIN = "ide|infirmier|infirmiere|interne|externe|kine|kinesitherapeute|orthophoniste|neuropsychologue|psychologue|psychiatre|ergotherapeute|dieteticienne?|aide[- ]soignante?|assistante? sociale|cadre(?: de sante)?|medecin traitant|medecin|chef de clinique|cca|senior|neurologue|cardiologue|radiologue|rhumatologue|ophtalmologue|generaliste|secretaire|signature|redige par|valide par|vu par|vue par|dicte par|saisi par|realise par|prescrit par|adressee? par";
const PARTICULES = ens("de du des le la les d' l' van von der den del della di da dos el al ben bin ait ould abou mc st saint sainte");
const NON_NOMS = ens(`as ash patient patiente mme mmes mlle mr monsieur madame dr drs pr docteur professeur interne externe ide neurologue neurologie et ou a au aux en un une le la les il elle on ne pas est sont ce cette son sa ses avec pour par sur sous dans
 responsable traitant referent coordonnateur service hopital chu ch clinique ehpad mdph samu smur irm tdm eeg emg lcs hdj hds urgences bilan examen consultation tel fax mail poste bip secteur unite lit chambre`);
const HOPITAL = ens(`accueil acte aide allergies allergie alcool antecedents appareil appel appels arrivee ambulance ambulatoire atteinte autonomie avis bandelette biologie bilan bon bonne brancard cadre cardio cardiologie cardiovasculaire centre chambre chirurgie chirurgical clinique code compte conclusion
 conduite constantes consultation consultations contact contexte contention coronarographie cs cutane cure date demande demain depart dermato dermatologie derniere dernier diagnostic diagnostics dietetique digestif domicile dossier douleur duree echo echographie education elimination endocrino endocrinologie entree
 equipe ergotherapie escarre etat evaluation evolution examen examens externe facteurs famille fauteuil fiche fils fille femme mari fin fonction gastro general generale geriatrie groupe gynecologie habitudes hematologie histoire hopital hospitalisation hygiene identite imagerie indication infirmier infirmiere information
 interne intervention introduction irm jour journee juridique kine kinesitherapie laboratoire lettre lit liste liquide locomoteur marche matin medecin medecine medecins medical medicale memoire mesure midi mobilite mode motif motricite neuro neurologie neurologique neurologiques neurochirurgie neuropsychologie neuroradiologie nephrologie normal normale note nuit nutrition objectif observation
 ophtalmo ophtalmologie ordonnance orientation orthopedie orthophonie paires pansement paracetamol parametres patient patiente patients perfusion periode pharmacie plan pneumo pneumologie poids ponction position pouls poursuite prelevement prescription presence prevention prise probleme professionnel programme projet pronostic protocole psychiatrie psychologue psychologique pulmonaire
 radio radiographie radiologie reeducation reference referent reflexes regime regulation reponse reprise respiratoire resultat resultats retour reunion reveil risque risques rythme sang sante scanner secretariat sensibilite service signe signes social sociale soins soin sommeil sonde sortie sous suite suivi surveillance symptomes synthese tabac telephone temperature tension test tests
 tour traitement traitements transfert transfusion transmission transmissions transport type unite urgence urgences urinaire urologie vaccination ventilation veille visite visites voie voies vue vaccins cerebral medullaire droit droite gauche nord sud est ouest etage batiment secteur poste ministere mairie etat assurance maladie securite sociale mutuelle caisse tutelle curatelle
 internet conseil national hauteur autorite comite institut agence regionale republique union europeenne loi article decret code penal gmail`);
const CLINIQUE_PLUS = ens(`bolus corticobolus corticotherapie bandes synthese intrathecale oligoclonales oligoclonale chimie cytologie glycorachie proteinorachie lactates leucocytes lymphocytes hematies polynucleaires plaquettes hemoglobine hematocrite creatinine clairance ionogramme natremie kaliemie calcemie
 bilirubine transaminases ferritine procalcitonine troponine fibrinogene electrophorese immunofixation serologies serologie hepatite treponema borrelia lyme quantiferon vitamine folates homocysteine cuivre ceruloplasmine complement cryoglobulines anticorps antinucleaires antiphospholipides anticardiolipines
 angioscanner angioirm bodyscan panendoscopie polysomnographie potentiels evoques electromyogramme electroencephalogramme sequences sequence hypersignal hypersignaux hyposignal prise contraste gadolinium periventriculaire juxtacortical corticale infratentoriel infratentorielle medullaire cervicale dorsale lombaire
 nerfs craniens oculomotricite nystagmus pupilles paire voies longues tonus trophicite reflexes cutane plantaire rot roti sensibilite proprioception pallesthesie coordination marche equilibre fonctions superieures langage praxies vigilance orientation meninge raideur
 auscultation abdomen mollets souffle murmure oedemes conjonctives aires ganglionnaires saturation afebrile apyretique normotendu eupneique cephalees cephalee vertiges diplopie nevrite nevralgie paresthesies hypoesthesie dysesthesies deficit moteur sensitif aphasie dysarthrie dysphagie hemianopsie scotome phosphenes acouphenes phonophobie photophobie nausees vomissements
 abeta tau ptau phospho rnfl gcl oct diffu ophtalmo stentee stente pontage angioplastie coronarien decubitus
 neurofilaments neurofilament pneumocoque ergotherapeute orthophoniste kinesitherapeute bladder dextro bristol norton braden diurese selles urines ozempic wegovy mounjaro trulicity victoza kesimpta ocrevus tysabri aimovig ajovy emgality vyepti briumvi mavenclad zeposia ponvory gilenya aubagio tecfidera vumerity avonex rebif plegridy copaxone betaferon
 enspryng soliris ultomiris uplizna vyvgart nplate leqembi kisunla rystiggo spinraza evrysdi radicava rilutek
 antalgiques antibiotiques anticoagulation anticoagulant antiagregant aspirine statine biotherapie immunosuppresseur immunoglobulines echanges plasmatiques plasmapherese rituximab ocrelizumab natalizumab ofatumumab fingolimod teriflunomide dimethylfumarate interferon methylprednisolone prednisone prednisolone cortancyl solumedrol acetazolamide diamox topiramate
 autonome autonomie deambulation deambulateur fauteuil aidant aidants conjoint conjointe epoux epouse retraite retraitee invalidite activite professionnelle droitier droitiere gaucher gauchere celibataire marie mariee divorce divorcee veuf veuve tabagisme sevrage paquets
 conclusion synthese discussion devenir prevoir programmer controle rendez cordialement confraternellement amicalement merci signature copie destinataire destinataires objet concerne courrier compte rendu hospitalisation lettre liaison`);
const ETABLISSEMENTS = "chru|chu|chr|chi|ch|centre hospitalier(?: universitaire| regional| intercommunal)?|hopital|hopitaux|clinique|polyclinique|ehpad|maison de retraite|residence|foyer|institut|cabinet|pharmacie|laboratoire|centre de reeducation|centre|had|ssr|smr|msp|maison de sante|ecole|college|lycee|entreprise|societe|mas|fam|esat";

/* ---------- Dates ---------- */
const MOIS = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'];
const MOIS_AFF = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const RE_MOIS = "janvier|janv\\.?|jan\\.|fevrier|fevr\\.?|fev\\.?|mars|avril|avr\\.?|mai|juin|juillet|juil\\.?|aout|septembre|sept\\.?|octobre|oct\\.|novembre|nov\\.?|decembre|dec\\.";
const numMois = (s) => { const t = s.replace('.', ''); if (t.startsWith('juil')) return 7; return MOIS.findIndex((m) => m.startsWith(t.slice(0, 3)) && (t.length <= 4 || m === t)) + 1; };
const p2 = (n) => String(n).padStart(2, '0');
const dateOk = (a, m, j) => { const d = new Date(Date.UTC(a, m - 1, j)); return d.getUTCMonth() === m - 1 && d.getUTCDate() === j; };
const jours = (a, m, j) => Date.UTC(a, m - 1, j) / 864e5;

/** Lit une date saisie librement (12/03/2024, 12 mars 2024, 2024-03-12). Renvoie {a, m, j} ou null. */
export function lireDate(s) {
  const t = plier((s || '').trim());
  let r = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t), a, m, j;
  if (r) [a, m, j] = [+r[1], +r[2], +r[3]];
  else if ((r = /^(\d{1,2})[/.\- ](\d{1,2})[/.\- ](\d{4}|\d{2})$/.exec(t))) [j, m, a] = [+r[1], +r[2], annee(r[3], new Date().getFullYear())];
  else if ((r = new RegExp(`^(\\d{1,2})(?:er)? (${RE_MOIS}) (\\d{4})$`).exec(t))) [j, m, a] = [+r[1], numMois(r[2]), +r[3]];
  else return null;
  return m >= 1 && m <= 12 && dateOk(a, m, j) ? { a, m, j } : null;
}
function annee(s, ref) { const n = +s; if (s.length === 4) return n; return 2000 + n <= ref + 1 ? 2000 + n : 1900 + n; }
export const ageA = (n, d) => d.a - n.a - (d.m < n.m || (d.m === n.m && d.j < n.j) ? 1 : 0);
const tranche = (n) => (n >= 90 ? '90 ans ou plus' : n < 10 ? (n < 5 ? '0-4 ans' : '5-9 ans') : `${Math.floor(n / 10) * 10}-${Math.floor(n / 10) * 10 + 9} ans`);

function ecart(d, ref) {
  if (!ref || !d.a) return '';
  const n = Math.round(jours(d.a, d.m || 6, d.j || 15) - jours(ref.a, ref.m, ref.j));
  const sens = n < 0 ? "avant l'entrée" : "après l'entrée", v = Math.abs(n);
  if (d.j && v <= 90) return n === 0 ? 'J0' : n > 0 ? 'J+' + n : 'J-' + v;
  if (!d.m) { const k = Math.abs(d.a - ref.a); return k === 0 ? "année de l'entrée" : `≈ ${k} an${k > 1 ? 's' : ''} ${sens}`; }
  if (v < 45 && !d.j) return "≈ mois de l'entrée";
  if (v < 700) return `≈ ${Math.max(1, Math.round(v / 30.4))} mois ${sens}`;
  return `≈ ${Math.round(v / 365.25)} ans ${sens}`;
}
export function ecrireDate(d, format, entree) {
  if (!d.m) return String(d.a);
  if (!d.j) return MOIS_AFF[d.m - 1] + (d.a ? ' ' + d.a : '');
  // Année non écrite dans les notes : rétablie seulement si la date est proche de l'entrée.
  const an = d.a && (!d.sansAnnee || (entree && Math.abs(jours(d.a, d.m, d.j) - jours(entree.a, entree.m, entree.j)) <= 120));
  if (format === 'lettres') return `${d.j === 1 ? '1er' : d.j} ${MOIS_AFF[d.m - 1]}${an ? ' ' + d.a : ''}`;
  return `${p2(d.j)}/${p2(d.m)}${an ? '/' + d.a : ''}`;
}

/* ---------- Registre : correspondance balise / valeur réelle ---------- */
export const PREFIXES = { PATIENT: 'PATIENT', DATE: 'DATE', AGE: 'AGE', SOIGNANT: 'SOIGNANT', PERSONNE: 'PERSONNE', LIEU: 'LIEU', CONTACT: 'CONTACT', NUMERO: 'NUMERO', AUTRE: 'AUTRE' };
export const nouveauRegistre = () => ({ entrees: {}, compteurs: {}, fige: false });

function attribuer(reg, cle, type, creer) {
  let e = reg.entrees[cle];
  if (!e) {
    const x = creer();
    if (!x.jeton) { reg.compteurs[type] = (reg.compteurs[type] || 0) + 1; x.jeton = `${PREFIXES[type]}_${reg.compteurs[type]}`; }
    e = reg.entrees[cle] = { cle, type, jeton: x.jeton, valeur: x.valeur, note: x.note || '', date: x.date || null, vus: 0 };
  }
  return e;
}

/* ---------- Analyse ---------- */
/**
 * docs      : [{ id, titre, texte }]
 * identite  : { civilite, nom, nomNaissance, prenoms, ddn, entree, sortie, numeros, autres }
 * decisions : { ignorer: Set, masquer: [{ texte, type }] }
 *   ignorer contient « doute:<clé> » (question écartée), « texte:<texte plié> » (ne plus masquer ce texte)
 *   ou « oui:<clé> » (occurrence ambiguë du nom du patient, confirmée).
 * Renvoie { docs: [{ id, titre, texte, marques }], douteux: [...], entrees: [...] }
 */
export function analyser(docs, identite, decisions, registre, lex, options = {}) {
  const id = preparerIdentite(identite);
  const reg = registre.fige ? registre : Object.assign(registre, nouveauRegistre());
  for (const e of Object.values(reg.entrees)) e.vus = 0;
  const format = options.formatDate || 'numerique';
  const toujours = options.toujoursIgnorer || new Set();
  const personnes = new Map();

  const etats = docs.map((d) => {
    const texte = (d.texte || '').normalize('NFC').replace(/\r\n?/g, '\n');
    const e = { ...d, texte, plat: plier(texte), marques: [], exclus: [] };
    for (const x of decisions.ignorer) if (x.startsWith('texte:')) chaque(borne(echap(x.slice(6))), e.plat, (m) => e.exclus.push([m.index, m.index + m[0].length]));
    return e;
  });
  for (const e of etats) reperer(e, id, decisions, lex, personnes);
  for (const e of etats) { propager(e, personnes, decisions, lex); motsIsoles(e, id, decisions, lex, toujours); voisins(e, decisions, lex, toujours); e.marques.sort((a, b) => a.debut - b.debut); fusionner(e); }

  // Balises fixes du patient, toujours disponibles pour l'en-tête du dossier.
  if (id.nom) attribuer(reg, 'patient:nom', 'PATIENT', () => ({ jeton: 'PATIENT_NOM', valeur: id.nom }));
  if (id.prenom) attribuer(reg, 'patient:prenom', 'PATIENT', () => ({ jeton: 'PATIENT_PRENOM', valeur: id.prenom }));
  if (id.age != null) attribuer(reg, 'patient:age', 'PATIENT', () => ({ jeton: 'PATIENT_AGE', valeur: id.age + (id.age > 1 ? ' ans' : ' an'), note: tranche(id.age) }));
  const fixe = (nom, d) => d && attribuer(reg, cleDate(d), 'DATE', () => ({ jeton: nom, date: d, note: nom === 'DATE_NAISSANCE' ? '' : ecart(d, id.entree) }));
  fixe('DATE_ENTREE', id.entree); fixe('DATE_SORTIE', id.sortie); fixe('DATE_NAISSANCE', id.ddn);

  for (const e of etats) for (const m of e.marques) {
    if (m.douteux) continue;
    const en = attribuer(reg, m.cle, m.type, () => creerEntree(m, id));
    if (m.date && en.date && en.date.sansAnnee && !m.date.sansAnnee) en.date = { ...en.date, sansAnnee: false };
    if (m.valeurLongue && m.valeurLongue.length > (en.valeur || '').length && !en.modifiee) en.valeur = m.valeurLongue;
    en.vus++; m.jeton = en.jeton;
  }
  for (const e of Object.values(reg.entrees)) if (e.date && !e.modifiee) e.valeur = ecrireDate(e.date, format, id.entree);

  const douteux = new Map();
  for (const e of etats) for (const m of e.marques) if (m.douteux) {
    const k = m.cleDoute, x = douteux.get(k) || { cle: k, cles: m.cles, texte: e.texte.slice(m.debut, m.fin), type: m.type, raison: m.raison, nombre: 0, extrait: '' };
    if (!x.nombre) x.extrait = extrait(e.texte, m.debut, m.fin);
    x.nombre++; douteux.set(k, x);
  }
  return { docs: etats.map(({ plat, exclus, ...r }) => r), douteux: [...douteux.values()], entrees: Object.values(reg.entrees), identite: id };
}

function extrait(t, a, b) {
  const g = Math.max(t.lastIndexOf('\n', a - 1) + 1, a - 38), n = t.indexOf('\n', b), d = Math.min(n < 0 ? t.length : n, b + 38);
  return (g > 0 && t[g - 1] !== '\n' ? '…' : '') + t.slice(g, d).trim() + (d < t.length && t[d] !== '\n' ? '…' : '');
}
const cleDate = (d) => `date:${d.a || '?'}-${d.m || ''}-${d.j || ''}`;

function creerEntree(m, id) {
  if (m.date) return { date: m.date, note: m.sansNote ? '' : ecart(m.date, id.entree) };
  if (m.type === 'AGE') return { valeur: m.valeur, note: tranche(m.age) };
  return { jeton: m.jetonFixe, valeur: m.valeurLongue || m.valeur };
}

function preparerIdentite(i) {
  const propre = (s) => (s || '').normalize('NFC').trim().replace(/\s+/g, ' ');
  const o = { civilite: i.civilite || '', nom: propre(i.nom), nomNaissance: propre(i.nomNaissance), prenom: propre(i.prenoms), ddn: lireDate(i.ddn), entree: lireDate(i.entree), sortie: lireDate(i.sortie) };
  o.numeros = propre(i.numeros).split(/[ ,;]+/).filter((x) => x.length >= 4);
  o.autres = (i.autres || '').normalize('NFC').split('\n').map((x) => x.trim()).filter(Boolean);
  o.age = o.ddn && o.entree ? ageA(o.ddn, o.entree) : i.age ?? null;
  if (o.age != null && (o.age < 0 || o.age > 125)) o.age = null;
  return o;
}

/** Ajoute une marque si la place est libre et si l'utilisateur ne l'a pas écartée. */
function poser(e, m, decisions) {
  if (m.fin <= m.debut) return false;
  if (m.douteux) { if (decisions.ignorer.has('doute:' + m.cleDoute)) return false; m.cles = [m.cleDoute]; }
  // Le nom du patient reste masqué quoi qu'il arrive.
  if (!m.force && (m.type !== 'PATIENT' || m.cle === 'patient:age') && e.exclus.some(([a, b]) => m.debut >= a && m.fin <= b)) return false;
  for (const x of e.marques) if (m.debut < x.fin && m.fin > x.debut) return false;
  e.marques.push(m);
  return true;
}
const chaque = (re, s, f) => { re.lastIndex = 0; let m; while ((m = re.exec(s))) { if (!m[0]) { re.lastIndex++; continue; } f(m); } };
const LET = "a-z0-9àâäéèêëîïôöùûüçñßœæ";
const borne = (motif) => new RegExp(`(?<![${LET}])(?:${motif})(?![${LET}])`, 'g');

function reperer(e, id, dec, lex, personnes) {
  const { texte, plat } = e;
  const pose = (m) => poser(e, m, dec);

  // 1. Demandes explicites : sélection à la main, puis liste « autres mots à masquer ».
  const duPatient = new Set([id.nom, id.nomNaissance, ...id.prenom.split(/[ ,]+/)].filter(Boolean).map(plier));
  const forcer = (t, type) => {
    const n = plier(t).trim(); if (!n || duPatient.has(n)) return;
    const commun = /^[a-z]+$/.test(n) && lex.mots.has(n) && /^\p{Lu}/u.test(t);
    chaque(borne(echap(n).replace(/ +/g, '\\s+')), plat, (m) => {
      if (commun && !/^\p{Lu}/u.test(texte.slice(m.index))) return;
      pose({ debut: m.index, fin: m.index + m[0].length, type, cle: `${type}:${n}`, valeur: t.trim(), force: true });
    });
  };
  for (const x of dec.masquer) forcer(x.texte, x.type);

  // 2. Numéros et coordonnées.
  const num = (re, type, g = 0) => chaque(re, plat, (m) => {
    const v = m[g]; if (v == null) return;
    const debut = m.index + m[0].lastIndexOf(v);
    pose({ debut, fin: debut + v.length, type, cle: `${type}:${v.replace(/\s/g, '')}`, valeur: texte.slice(debut, debut + v.length) });
  });
  num(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/g, 'CONTACT');
  num(/(?:https?:\/\/|www\.)[^\s<>")]+/g, 'CONTACT');
  num(/(?<!\d)[12] ?\d{2} ?(?:0[1-9]|1[0-2]|[2-9]\d) ?(?:\d{2}|2[ab]) ?\d{3} ?\d{3}(?: ?\d{2})?(?!\d)/g, 'NUMERO');
  num(/(?<![\d+])(?:\+|00)33 ?(?:\(0\) ?)?[1-9](?:[ .-]?\d{2}){4}(?!\d)/g, 'CONTACT');
  num(/(?<!\d)0[1-9](?:[ .\-/]?\d{2}){4}(?!\d)/g, 'CONTACT');
  for (const n of id.numeros) num(borne(echap(plier(n))), 'NUMERO');
  num(/\b(?:ipp|nip|nda|iep|ins|nir|rpps|adeli|finess|n° ?(?:de )?(?:dossier|sejour|patient|venue|secu|securite sociale|examen|demande|identification)|numero (?:de )?(?:dossier|sejour|patient|secu|securite sociale)|dossier(?: n°)?|identifiant|matricule|accession)\s*(?:n°)?\s*[:=]?\s*([a-z]{0,3}\d[\d ]{2,18}\d)(?!\d)/g, 'NUMERO', 1);
  num(/(?:poste|bip|dect|fax|tel\.?)\s*:?\s*(\d{4,6})(?!\d)/g, 'CONTACT', 1);
  num(/(?<![\d.,])\d{7,}(?![\d.,]*\d| *(?:\/|ui|copies|elements))/g, 'NUMERO');

  reperDates(e, id, pose);
  reperAges(e, id, pose);

  // 3. Adresses, établissements, communes.
  const lieu = (debut, fin, valeur) => pose({ debut, fin, type: 'LIEU', cle: 'LIEU:' + norme(valeur || texte.slice(debut, fin)).replace(/[\s-]+/g, ' '), valeur: valeur || texte.slice(debut, fin) });
  chaque(/(?<!\d)\d{1,4}(?: ?(?:bis|ter|quater|[a-d]))?,? +(?:rue|avenue|av\.|bd|bld|bvd|boulevard|allees?|chemin|impasse|square|faubourg|fg|sentier|ruelle|lotissement|hameau|residence|quai|route|place|cours|passage|voie|esplanade|promenade|rond[- ]point|mail) +[^\n,;.()]{2,60}/g, plat, (m) => {
    const mot = /(quai|route|place|cours|passage|voie|mail|residence) +(.+)$/.exec(m[0]);
    if (mot) { const suite = texte.slice(m.index + m[0].length - mot[2].length); if (!/^(?:(?:de|du|des|la|le|les|l['’]|d['’])\s*)*\p{Lu}/u.test(suite)) return; }
    let fin = m.index + m[0].length;
    const coupe = / (?:tel|telephone|a \d|\d{5}|depuis|avec|ou |ne le|nee le|- )/.exec(m[0]); if (coupe && coupe.index > 6) fin = m.index + coupe.index;
    lieu(m.index, fin);
  });
  chaque(/(?<!\d)\d{5} +(?=[a-z])/g, plat, (m) => {
    const v = lireVille(texte, plat, m.index + m[0].length, lex, true);
    if (v) lieu(m.index, v);
  });
  chaque(new RegExp(`(?<![a-z])(${ETABLISSEMENTS}) +((?:(?:de|du|des|la|le|les|saint|sainte) +|d'|l')*)`, 'g'), plat, (m) => {
    const deb = m.index + m[0].length, brut = texte.slice(m.index, deb);
    const lien = m[2].trim(), sec = /^(ch|had|ssr|smr|mas|fam|msp|esat)$/.test(m[1]);
    if (sec && !/^\p{Lu}{2}/u.test(brut)) return;
    const r = /^(?:(?:Saint|Sainte|St|Ste|SAINT|ST)[- ])?[\p{Lu}][\p{L}'’-]*(?: +(?:(?:de|du|des|la|le|les|en|sur|sous|et|aux?)(?: +|-)|d['’]|l['’])*[\p{Lu}][\p{L}'’-]*)*/u.exec(texte.slice(deb));
    if (!r) return;
    let mots = r[0], n1 = norme(mots.split(/[\s-]/)[0]);
    const premierOk = !(NON_NOMS.has(n1) || HOPITAL.has(n1) || DIVERS_SURS.has(n1) || ACRONYMES.has(n1)) || /^(saint|sainte)$/.test(n1);
    if (!premierOk) return;
    if (!lien && !/^(saint|sainte|st|ste)$/.test(n1) && lex.mots.has(n1) && !lex.noms.has(n1) && !lex.villes.has(n1) && !/^\p{Lu}{2}/u.test(mots)) return;
    // S'arrête avant un mot courant écrit avec une majuscule (« CHU de Lille Service de neurologie »).
    const parts = [...mots.matchAll(/[\p{L}'’-]+/gu)]; let fin = mots.length;
    for (let k = 1; k < parts.length; k++) {
      const w = norme(parts[k][0]);
      if (/^\p{Lu}/u.test(parts[k][0]) && (HOPITAL.has(w) || NON_NOMS.has(w) || ACRONYMES.has(w))) { fin = parts[k].index; break; }
    }
    mots = mots.slice(0, fin).replace(/(?:\s+(?:de|du|des|la|le|les|en|sur|sous|et|aux?|d['’]|l['’]))*\s*$/u, '');
    const avantSaint = /(?:saint|sainte) +$/.exec(m[0]) || (/(?:Le|La|Les) +$/.test(brut) && !/^[A-ZÉ ]+$/.test(brut) ? /(?:le|la|les) +$/.exec(m[0]) : null);
    const d0 = avantSaint ? deb - avantSaint[0].length : deb;
    lieu(d0, deb + mots.length);
  });

  // « travaille chez Untel » : employeur, ou domicile d'un proche si c'est un prénom.
  chaque(/(?<![a-z])chez +/g, plat, (m) => {
    const deb = m.index + m[0].length, x = /^\p{Lu}[\p{L}'’&-]*(?: +\p{Lu}[\p{L}'’&-]*)*/u.exec(texte.slice(deb)); if (!x) return;
    const n = norme(x[0].split(/[ -]/)[0]);
    if (/^(?:dr|pr|m|mr|mme|mlle|monsieur|madame|docteur|professeur)$/.test(n) || NON_NOMS.has(n) || ACRONYMES.has(n) || lex.prenoms.has(n)) return;
    lieu(deb, deb + x[0].length);
  });

  // 4. Soignants (avant le patient : « Dr DUPONT » reste un soignant même si le patient s'appelle Dupont).
  const nomApres = (deb, type, strict) => {
    const r = lireNom(texte, plat, deb, lex, strict);
    if (r) enregistrer(e, r, type, personnes, dec, id);
    return r;
  };
  chaque(/(?<![a-z0-9])(?:(dr|docteur|dre|pr|prof|professeur)s?)\b\.? *(?:(?:mme|m)\b\.? *)?/g, plat, (m) => {
    const brut = texte.slice(m.index, m.index + m[1].length), deb = m.index + m[0].length;
    if (brut === 'PR' || brut === 'pr') { const s = /^[\p{L}]+/u.exec(texte.slice(deb)); if (!s || !/^\p{Lu}/u.test(s[0]) || (lex.mots.has(norme(s[0])) && !lex.noms.has(norme(s[0])))) return; }
    let r = nomApres(deb, 'SOIGNANT', false);
    while (r) { const s = /^(?: *, *| +et +| *\/ *)(?:(?:dr|pr)\.? +)?/.exec(plat.slice(r.fin)); if (!s) break; r = nomApres(r.fin + s[0].length, 'SOIGNANT', true); }
  });

  // 5. Identité du patient, toutes variantes.
  const patient = (motif, cle, jeton, valeur, nomCommun) => chaque(borne(motif), plat, (m) => {
    const t = texte.slice(m.index, m.index + m[0].length);
    if (nomCommun && !/^\p{Lu}/u.test(t) && !(cle.includes('prenom') && debutPhrase(texte, m.index))) return;
    // Un nom qui est aussi un mot courant (« Petit », « Rose ») en début de phrase est ambigu.
    if (nomCommun && !/^\p{Lu}{2}/u.test(t) && debutPhrase(texte, m.index) && !new RegExp(`(?:${CIVILITES}|m\\.?|patiente?|noms?[^:\\n]{0,20}:|${id.prenom ? echap(plier(id.prenom)) : 'zz'}) *$`).test(plat.slice(0, m.index))) {
      const k = 'patient:' + norme(t);
      if (!dec.ignorer.has('oui:' + k)) return pose({ debut: m.index, fin: m.index + m[0].length, type: 'PATIENT', douteux: true, cleDoute: k, raison: 'Nom du patient ou mot courant ?' });
    }
    pose({ debut: m.index, fin: m.index + m[0].length, type: 'PATIENT', cle, jetonFixe: jeton, valeur });
  });
  const souple = (s) => plier(s).split(/[\s'-]+/).filter(Boolean).map(echap).join("[\\s'-]*");
  const commun = (s) => { const n = norme(s); return /^[a-z]+$/.test(n) && (lex.mots.has(n) || lex.clinique.has(n) || EPONYMES.has(n)); };
  const idents = [];
  if (id.nom) idents.push([id.nom, 'patient:nom', 'PATIENT_NOM', id.nom]);
  if (id.nomNaissance && norme(id.nomNaissance) !== norme(id.nom)) idents.push([id.nomNaissance, 'patient:naissance', 'PATIENT_NOM_NAISSANCE', id.nomNaissance]);
  if (id.prenom) {
    idents.push([id.prenom, 'patient:prenom', 'PATIENT_PRENOM', id.prenom]);
    const seuls = id.prenom.split(/[ ,]+/).filter((x) => x.length > 1);
    if (seuls.length > 1) seuls.forEach((p, k) => idents.push([p, k ? `patient:prenom${k + 1}` : 'patient:prenom', k ? `PATIENT_PRENOM_${k + 1}` : 'PATIENT_PRENOM', k ? p : id.prenom]));
  }
  idents.sort((a, b) => b[0].length - a[0].length);
  for (const [t, cle, jeton, val] of idents) patient(souple(t), cle, jeton, val, commun(t));
  // Parties d'un nom composé (« Leroy » pour « Dupont-Leroy ») et initiales après une civilité (« Mme D. »).
  for (const [t, cle, jeton, val] of idents.filter((x) => /nom|naissance/.test(x[1]))) {
    const parts = t.split(/[\s-]+/).filter((x) => x.length > 2 && !PARTICULES.has(norme(x)));
    if (parts.length > 1) for (const p of parts) patient(echap(plier(p)), cle, jeton, val, commun(p));
    const ini = plier(t)[0];
    chaque(new RegExp(`(?<![a-z])(?:${CIVILITES}|m\\.) *(${ini})(?:\\.|(?= [a-z])|(?=[,;\\n]))`, 'g'), plat, (m) => {
      const pos = m.index + m[0].lastIndexOf(m[1]); if (!/\p{Lu}/u.test(texte[pos])) return;
      pose({ debut: pos, fin: m.index + m[0].length, type: 'PATIENT', cle, jetonFixe: jeton, valeur: val });
    });
  }
  // Fautes de frappe proches du nom ou du prénom.
  const cibles = idents.filter(([t]) => /^[\p{L}]{5,}$/u.test(t));
  if (cibles.length) chaque(/(?<![a-z0-9])[a-z]{4,}(?![a-z0-9])/g, plat, (m) => {
    const w = m[0]; if (lex.mots.has(w) || lex.clinique.has(w) || lex.medicaments.has(w) || EPONYMES.has(w) || DIVERS_SURS.has(w)) return;
    for (const [t, cle, jeton, val] of cibles) {
      const n = plier(t); if (w === n || Math.abs(w.length - n.length) > 1 || w[0] !== n[0]) continue;
      if (distance1(w, n)) {
        if (lex.prenoms.has(w) && cle.includes('prenom')) pose({ debut: m.index, fin: m.index + w.length, type: 'PERSONNE', douteux: true, cleDoute: 'mot:' + w, raison: 'Proche du prénom du patient' });
        else pose({ debut: m.index, fin: m.index + w.length, type: 'PATIENT', cle, jetonFixe: jeton, valeur: val, proche: true });
        return;
      }
    }
  });

  // 6. Autres soignants cités par leur fonction, puis personnes précédées d'une civilité.
  chaque(new RegExp(`(?<![a-z])(?:${TYPES_SOIN})(?: de garde| referente?| du service)? *:? *(?:(?:mme|m\\.|mr|melle|mlle) *)?`, 'g'), plat, (m) => { nomApres(m.index + m[0].length, 'SOIGNANT', true); });
  chaque(/(?<!\p{L})(?:[Ss]igné|SIGNÉ)e?(?: par)? *:? */gu, texte, (m) => { nomApres(m.index + m[0].length, 'SOIGNANT', true); });
  chaque(new RegExp(`(?<![a-z])(?:(?:${CIVILITES})\\b\\.? *|m\\. *)`, 'g'), plat, (m) => { nomApres(m.index + m[0].length, 'PERSONNE', false); });
  chaque(/(?<![\p{L}\d])M +(?=\p{Lu}{3})/gu, texte, (m) => { nomApres(m.index + m[0].length, 'PERSONNE', true); });

  // 7. Communes introduites par une préposition.
  chaque(/(?<![a-z])(?:a|de|vers|sur|pres de|region de|originaire de|ville de|habite|vit a|domicilie[e]? a|nee? a|transferee? (?:a|de|vers)|rapatriee? de|hospitalisee? a|suivie? a) +|(?<![a-z])d'/g, plat, (m) => {
    const deb = m.index + m[0].length; if (!/^\p{Lu}/u.test(texte[deb] || '')) return;
    if (/(?:criteres?|classification|score|echelle|consensus|batterie|declaration|convention|protocole|statement|gradation|virus|syndrome|maladie|signe|fievre) *$/.test(plat.slice(Math.max(0, m.index - 22), m.index))) return;
    const f = lireVille(texte, plat, deb, lex, false); if (!f) return;
    const n = norme(texte.slice(deb, f));
    if (HOPITAL.has(n) || (EPONYMES.has(n) && AVANT_EPONYME.test(plat.slice(Math.max(0, m.index - 60), deb)))) return;
    lieu(deb, f);
  });

  chaque(/(?<![a-z])(au|du|aux) +(?=[a-z])/g, plat, (m) => {
    const deb = m.index + m[0].length, mot = /^\p{Lu}[\p{L}'’-]+(?: \p{Lu}[\p{L}'’-]+)*/u.exec(texte.slice(deb)); if (!mot) return;
    const n = norme(mot[0]).replace(/[^a-z]+/g, ' ').trim(); if (lex.villes.has((m[1] === 'aux' ? 'les ' : 'le ') + n)) lieu(deb, deb + mot[0].length);
  });

  // 8. Suites « Prénom Nom » ou « NOM Prénom » sans civilité.
  chaque(/\p{Lu}[\p{L}'’-]+(?: +(?:(?:de|du|des|la|le|van|von|el|ben|da|dos|di) +|d['’])*\p{Lu}[\p{L}'’-]+)+/gu, texte, (m) => {
    const mots = [...m[0].matchAll(/[\p{L}'’-]+/gu)].map((x) => ({ t: x[0], n: norme(x[0]), i: m.index + x.index, f: m.index + x.index + x[0].length }));
    const candidat = (x) => !motSur(x.n, lex, true) || lex.noms.has(x.n);
    for (let k = 0; k < mots.length; k++) {
      const w = mots[k], parts = w.n.split('-');
      if (!parts.every((p) => lex.prenoms.has(p))) continue;
      if (EPONYMES.has(w.n) && (AVANT_EPONYME.test(plat.slice(Math.max(0, w.i - 60), w.i)) || (mots[k + 1] && EPONYMES.has(mots[k + 1].n)) || (mots[k - 1] && EPONYMES.has(mots[k - 1].n)))) continue;
      let a = k, b = k;
      while (mots[b + 1] && (PARTICULES.has(mots[b + 1].n) || candidat(mots[b + 1]) || (/^\p{Lu}{3,}$/u.test(mots[b + 1].t) && !/^\p{Lu}+$/u.test(w.t) && !motReserve(mots[b + 1].n))) && b - k < 4) b++;
      while (b > k && PARTICULES.has(mots[b].n)) b--;
      if (b === k) while (a > 0 && a > k - 3 && /^\p{Lu}[\p{Lu}'’-]+$/u.test(mots[a - 1].t) && candidat(mots[a - 1]) && !motReserve(mots[a - 1].n)) a--;
      if (a === b) continue;
      const tranche = mots.slice(a, b + 1);
      enregistrer(e, { debut: tranche[0].i, fin: tranche[tranche.length - 1].f, texte: texte.slice(tranche[0].i, tranche[tranche.length - 1].f) }, 'PERSONNE', personnes, dec, id, lex);
      k = b;
    }
  });
}

/** Vrai si le mot est du vocabulaire courant ou médical, donc sans doute pas une identité. */
function motSur(n, lex, avecDico) {
  if (n.length < 2 || /\d/.test(n)) return true;
  if (DIVERS_SURS.has(n) || HOPITAL.has(n) || NON_NOMS.has(n) || CLINIQUE_PLUS.has(n) || ACRONYMES.has(n) || lex.clinique.has(n) || lex.medicaments.has(n)) return true;
  if (avecDico && lex.mots.has(n)) return true;
  return n.length >= 6 && SUFFIXE_MEDICAL.test(n) && !lex.prenoms.has(n) && !lex.noms.has(n);
}
/** Contextes où même un mot en minuscules est probablement un prénom ou un nom. */
const AVANT_PROCHE = /(?:appel (?:de|a)|telephone (?:de|a)|visite de|son (?:mari|fils|frere|pere|conjoint|compagnon|epoux|neveu|ami|voisin)|sa (?:femme|fille|soeur|mere|conjointe|compagne|niece|voisine|petite[- ]fille)|son (?:epouse|amie)|vue? par|\bide|\bas|\bkine|prenomm?ee?|s'appelle) +$/;
const motReserve = (n) => ACRONYMES.has(n) || NON_NOMS.has(n) || HOPITAL.has(n) || CLINIQUE_PLUS.has(n) || DIVERS_SURS.has(n);
function debutPhrase(t, i) {
  let k = i - 1;
  while (k >= 0 && /[ \t\u00a0"«“(\[*_#>]/.test(t[k])) k--;
  return k < 0 || /[.:;!?\n•·\-–—=/|+→]/.test(t[k]);
}
function distance1(a, b) {
  if (a.length === b.length) {
    let d = []; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d.push(i);
    return d.length === 1 || (d.length === 2 && d[1] === d[0] + 1 && a[d[0]] === b[d[1]] && a[d[1]] === b[d[0]]);
  }
  const [c, l] = a.length < b.length ? [a, b] : [b, a]; let i = 0; while (i < c.length && c[i] === l[i]) i++;
  return c.slice(i) === l.slice(i + 1);
}

/** Lit une suite de mots ayant l'allure d'un nom à partir de `deb`, sans changer de ligne. */
function lireNom(texte, plat, deb, lex, strict) {
  let i = deb, fin = -1, n = 0, majTout = false; const re = /([\p{L}][\p{L}'’-]*)/uy;
  while (n < 5) {
    re.lastIndex = i; const m = re.exec(texte); if (!m) break;
    let w = m[1].replace(/['’-]+$/, ''), nw = norme(w); const maj = /^\p{Lu}/u.test(w), toutMaj = /^\p{Lu}[\p{Lu}'’-]+$/u.test(w);
    let f = i + w.length;
    const suivant = /^ +(?=[\p{L}])/u.exec(texte.slice(f));
    if (w.length === 1 || /^\p{Lu}[.-]/u.test(texte.slice(i, i + 2)) && w.length === 1) {
      // Initiale : « J. MARTIN », « J.-P. Durand », « Mme D. »
      const ini = /^\p{Lu}(?:\.?-? ?\p{Lu}(?=\.))*\.?(?= |$|\n|,|\))/u.exec(texte.slice(i)); if (!ini || (n && !/^\p{Lu}\.? +\p{Lu}/u.test(texte.slice(i)))) break;
      f = i + ini[0].length; fin = f; n++;
    } else if (PARTICULES.has(nw) || /^(d|l)['’]\p{Lu}/u.test(w)) {
      if (/^(d|l)['’]/i.test(w)) { if (!/^.['’]\p{Lu}/u.test(w)) break; fin = f; n++; }
      else {
        const s = /^[ -]+(?:(?:de|du|des|la|le|DE|DU|DES|LA|LE)[ -]+)?(\p{Lu}[\p{L}]+)/u.exec(texte.slice(f));
        if (!s || (n === 0 && !maj && strict) || (NON_NOMS.has(norme(s[1])) || HOPITAL.has(norme(s[1])))) break;
        if (n === 0 && /^(le|la|les|du|des)$/.test(nw) && lex.mots.has(norme(s[1])) && !lex.noms.has(norme(s[1]))) break;
        fin = -2;
      }
    } else {
      const identite = lex.prenoms.has(nw) || lex.noms.has(nw) || lex.patronymes.has(nw), parts = nw.split('-');
      if (NON_NOMS.has(nw) || (ACRONYMES.has(nw) && !identite)) break;
      if (!maj) {
        // Nom saisi en minuscules : accepté seulement juste après un titre et s'il n'est pas un mot courant.
        if (n || strict || nw.length < 3 || ((lex.mots.has(nw) || lex.clinique.has(nw)) && !identite)) { if (!(n === 1 && !strict && /^\p{Ll}/u.test(texte[deb]) && nw.length > 2 && !lex.mots.has(nw) && !motSur(nw, lex, true))) break; }
      } else if (n === 0) {
        if (strict && !identite && parts.every((p) => motSur(p, lex, true))) break;
        if (!strict && !identite && !toutMaj && HOPITAL.has(nw)) break;
      } else {
        const sur = parts.every((p) => motSur(p, lex, true));
        if (!(identite || !sur || (toutMaj && !majTout && w.length > 2 && !lex.clinique.has(nw)))) break;
      }
      majTout = toutMaj; fin = f; n++;
    }
    const s = suivant || /^ +/.exec(texte.slice(f)); if (!s) break; i = f + s[0].length;
  }
  if (fin === -2) return null;
  return fin > deb ? { debut: deb, fin, texte: texte.slice(deb, fin) } : null;
}

/** Associe une personne à sa clé (nom de famille) et pose la marque. */
function enregistrer(e, r, type, personnes, dec, id, lex) {
  const mots = r.texte.split(/\s+/), n = mots.map(norme);
  // Une suite qui contient le nom du patient est découpée par les règles du patient : on ne la reprend pas.
  const estPatient = type !== 'SOIGNANT' && [id.nom, id.nomNaissance].filter(Boolean).some((x) => n.join(' ').includes(norme(x)));
  if (estPatient) return;
  const majs = mots.filter((m) => /^\p{Lu}[\p{Lu}'’-]+$/u.test(m));
  let nom = majs.length && majs.length < mots.length ? majs.join(' ') : mots.filter((m) => !/^\p{Lu}\.?(?:-?\p{Lu}\.)?$/u.test(m)).slice(mots.length > 1 ? -1 : 0).join(' ');
  if (!nom) nom = r.texte;
  if (lex && mots.length > 1 && !majs.length) nom = mots.slice(1).join(' ');
  const cn = norme(nom).replace(/[\s'-]+/g, ' ');
  const deja = [...personnes.values()].find((p) => p.nom === cn && (p.type === type || type === 'PERSONNE'));
  const p = deja || { nom: cn, type, cle: `${type}:${cn}`, valeur: r.texte };
  if (r.texte.length > p.valeur.length) p.valeur = r.texte;
  personnes.set(p.cle, p);
  if (poser(e, { debut: r.debut, fin: r.fin, type: p.type, cle: p.cle, valeur: r.texte, get valeurLongue() { return p.valeur; } }, dec)) p.prises = 1;
}

/** Retrouve ailleurs, sans titre ni civilité, les personnes déjà identifiées. */
function propager(e, personnes, dec, lex) {
  for (const p of personnes.values()) {
    if (!p.prises || p.nom.length < 3) continue;
    const c = lex.mots.has(p.nom) || EPONYMES.has(p.nom) || lex.clinique.has(p.nom);
    chaque(borne(p.nom.split(' ').map(echap).join("[\\s'-]+")), e.plat, (m) => {
      const t = e.texte.slice(m.index, m.index + m[0].length);
      if (c && (!/^\p{Lu}/u.test(t) || AVANT_EPONYME.test(e.plat.slice(Math.max(0, m.index - 60), m.index)))) return;
      if (c && !EPONYMES.has(p.nom) && debutPhrase(e.texte, m.index) && !/^\p{Lu}{2}/u.test(t)) return;
      poser(e, { debut: m.index, fin: m.index + m[0].length, type: p.type, cle: p.cle, valeur: t, get valeurLongue() { return p.valeur; } }, dec);
    });
  }
}

/** Dernier filet : prénoms, communes et mots à majuscule inconnus. */
function motsIsoles(e, id, dec, lex, toujours) {
  const { texte, plat } = e; let debutL = 0;
  for (const ligne of texte.split('\n')) {
    const lettres = ligne.replace(/[^\p{L}]/gu, ''), majs = ligne.replace(/[^\p{Lu}]/gu, '');
    const liste = (ligne.match(/[,;(] ?\p{Lu}/gu) || []).length >= 3; // énumération de termes à majuscule
    const ligneMaj = lettres.length > 3 && majs.length / lettres.length > 0.7;
    for (const m of ligne.matchAll(/(?<![\p{L}\d])[\p{L}][\p{L}\d]*(?:[-'’][\p{L}\d]+)*/gu)) {
      const t = m[0].replace(/^(?:[dljnmst]|qu)['’]/i, ''), i = debutL + m.index + (m[0].length - t.length), n = norme(t);
      if (n.length < 2 || toujours.has(n)) continue;
      const maj = /^\p{Lu}/u.test(t), toutMaj = /^[\p{Lu}\d'’-]{2,}$/u.test(t), debut = debutPhrase(texte, i);
      const poseM = (x) => poser(e, { debut: i, fin: i + t.length, valeur: t, ...x }, dec);
      const doute = (raison, type = 'PERSONNE') => poseM({ type, douteux: true, cleDoute: 'mot:' + n, raison });
      const avant = plat.slice(Math.max(0, i - 60), i);
      if (!maj) {
        const bouts = n.split('-'), connu = lex.mots.has(n) || lex.medicaments.has(n) || lex.clinique.has(n) || motReserve(n);
        if (n.length >= 4 && bouts.every((b) => lex.prenoms.has(b)) && (bouts.length > 1 || (!connu && !EPONYMES.has(n)))) doute('Prénom possible, écrit en minuscules');
        else if (n.length >= 3 && AVANT_PROCHE.test(avant) && (!connu || (lex.prenoms.has(n) && !motReserve(n)))) doute('Personne possible, écrite en minuscules');
        continue;
      }
      const parts = n.split(/[-']/).filter((x) => x.length > 1); if (!parts.length) continue;
      const voisinEponyme = /(?:^|[^a-z])([a-z]+)[- ]+$/.exec(avant), suiteEponyme = /^[- ]+([a-z]+)/.exec(plat.slice(i + t.length, i + t.length + 20));
      const contexteEp = AVANT_EPONYME.test(avant) || (parts.length > 1 && parts.every((x) => EPONYMES.has(x))) || (voisinEponyme && EPONYMES.has(voisinEponyme[1])) || (suiteEponyme && EPONYMES.has(suiteEponyme[1]));
      let avis = '';
      for (const p of parts) {
        if (/\d/.test(p)) continue;
        const prenom = lex.prenoms.has(p), courant = lex.mots.has(p) || lex.clinique.has(p) || DIVERS_SURS.has(p) || HOPITAL.has(p) || NON_NOMS.has(p) || CLINIQUE_PLUS.has(p);
        if (EPONYMES.has(p)) { if (/^ *:? *\d/.test(plat.slice(i + t.length, i + t.length + 5))) continue; if (!contexteEp && (prenom || lex.noms.has(p)) && !(debut && courant)) avis = avis || 'Éponyme ou personne ?'; continue; }
        if (p === 'eva' && toutMaj && /^\s*[:=àa<>]?\s*\d/.test(plat.slice(i + t.length, i + t.length + 6))) continue;
        if (contexteEp && !prenom) continue;
        if (p === 'france') { if (!debut && !/(?:\b(?:en|de|la|a|toute|hors|vers|sur|et|ile)|[-']) *$/.test(avant)) avis = avis || 'Prénom ou pays ?'; continue; }
        if (prenom && !courant && !lex.medicaments.has(p) && !(toutMaj && ACRONYMES.has(p))) { avis = 'prenom'; break; }
        if (lex.patronymes.has(p) && !courant && !(toutMaj && ACRONYMES.has(p)) && !(p.length >= 7 && SUFFIXE_MEDICAL.test(p))) { avis = 'prenom'; break; }
        if (prenom && courant && !DIVERS_SURS.has(p) && !HOPITAL.has(p) && !NON_NOMS.has(p)) { if (!debut || toutMaj) avis = avis || 'Prénom ou mot courant ?'; continue; }
        if (lex.noms.has(p) && !HOPITAL.has(p) && !DIVERS_SURS.has(p) && !NON_NOMS.has(p)) { if ((toutMaj && !ligneMaj) || (!toutMaj && !debut)) avis = avis || 'Nom de famille ou mot courant ?'; continue; }
        if (p.length <= 3 && !lex.prenoms.has(p)) continue;
        if (/^\p{Lu}+\p{Ll}+\p{Lu}/u.test(t) && !/^(?:Mc|Mac|De|Le|La|Du|Van|Ben|El|O)\p{Lu}/u.test(t)) continue;
        if (motSur(p, lex, false) && !(toutMaj && !ligneMaj && !ACRONYMES.has(p) && !courant && !lex.medicaments.has(p))) continue;
        if (lex.mots.has(p)) { if (!toutMaj && !debut && !ligneMaj && isole(texte, i, t.length, liste)) avis = avis || 'Majuscule inattendue'; continue; }
        avis = avis || 'Mot inconnu avec une majuscule';
      }
      if (!avis) continue;
      const ville = lex.villes.has(n.replace(/[-']/g, ' ')) && !lex.prenoms.has(n);
      if (ville && !lex.mots.has(n) && (debut || /\($/.test(avant)) && !/^ +\p{Lu}/u.test(texte.slice(i + t.length))) poseM({ type: 'LIEU', cle: 'LIEU:' + n.replace(/-/g, ' '), valeur: t });
      else if (ville) doute('Commune, personne ou mot courant ?', 'LIEU');
      else if (avis === 'prenom') poseM({ type: 'PERSONNE', cle: 'PERSONNE:' + n, valeur: t });
      else doute(avis);
    }
    debutL += ligne.length + 1;
  }
}
/** Un mot à majuscule collé à un nom repéré en fait sans doute partie (« Prudence ETCHEVERRY », « Le Goff »). */
function voisins(e, dec, lex, toujours) {
  const t = e.texte;
  for (const m of e.marques.filter((x) => /^(PERSONNE|SOIGNANT)$/.test(x.type))) {
    const libre = (n) => !(motReserve(n) || lex.clinique.has(n) || lex.medicaments.has(n) || toujours.has(n) || EPONYMES.has(n)) || lex.prenoms.has(n) || n === 'france';
    const av = /(\p{Lu}[\p{L}'’-]+) $/u.exec(t.slice(Math.max(0, m.debut - 30), m.debut));
    if (av) {
      const n = norme(av[1]), d = m.debut - av[0].length, civ = new RegExp(`^(?:${CIVILITES}|dr|pr|docteur|professeur|m)$`).test(n);
      const tete = d === 0 || /\n[ \t]*$|[.!?] *$/.test(t.slice(Math.max(0, d - 6), d));
      if (PARTICULES.has(n) && m.douteux) m.debut = d;
      else if (!civ && !PARTICULES.has(n) && libre(n) && (!tete || lex.prenoms.has(n))) poser(e, { debut: d, fin: d + av[1].length, valeur: av[1], type: 'PERSONNE', douteux: true, cleDoute: 'mot:' + n, raison: 'À côté d’un nom' }, dec);
    }
    const ap = /^ (\p{Lu}[\p{L}'’-]+)/u.exec(t.slice(m.fin, m.fin + 40));
    if (ap && libre(norme(ap[1]))) poser(e, { debut: m.fin + 1, fin: m.fin + 1 + ap[1].length, valeur: ap[1], type: 'PERSONNE', douteux: true, cleDoute: 'mot:' + norme(ap[1]), raison: 'À côté d’un nom' }, dec);
  }
}
/** Deux mots douteux qui se suivent (« Bertille Vandenbroucke ») forment une seule question. */
function fusionner(e) {
  const r = [];
  for (const m of e.marques) {
    const p = r[r.length - 1];
    if (p && p.douteux && m.douteux && /^(PERSONNE|LIEU)$/.test(m.type) && /^(PERSONNE|LIEU)$/.test(p.type) && /^ +$/.test(e.texte.slice(p.fin, m.debut))) {
      p.fin = m.fin; p.valeur = e.texte.slice(p.debut, p.fin); p.cles = [...p.cles, ...m.cles]; p.cleDoute = 'mot:' + norme(p.valeur); p.raison = 'Nom complet possible';
    } else r.push(m);
  }
  e.marques = r;
}
/** Mot capitalisé entouré de minuscules : inhabituel en français pour un nom commun. */
const isole = (t, i, l, liste) => (liste ? /\p{Ll}\s$/u : /(?:[\p{Ll},]\s|\()$/u).test(t.slice(Math.max(0, i - 2), i)) && /^(?:[.,;)\n]|\s+[\p{Ll}\d(]|$)/u.test(t.slice(i + l, i + l + 4));

/** Fin de la commune qui commence en `deb`, ou 0. `apresCP` : un code postal précède, on est plus tolérant. */
function lireVille(texte, plat, deb, lex, apresCP) {
  const r = /^\p{Lu}[\p{L}]*(?:(?:[-' ’]|['’])(?:[\p{L}]+))*/u.exec(texte.slice(deb, deb + 60).split('\n')[0]); if (!r) return 0;
  let s = r[0]; const coupes = [s.length]; for (const m of s.matchAll(/[-' ’]/g)) coupes.push(m.index);
  coupes.sort((a, b) => b - a);
  for (const c of coupes) {
    const n = norme(s.slice(0, c)).replace(/[^a-z]+/g, ' ').trim().replace(/^st /, 'saint ').replace(/^ste /, 'sainte ');
    if (lex.villes.has(n)) return deb + c;
  }
  if (apresCP) { const m = /^\p{Lu}[\p{L}'’-]+(?: \p{Lu}[\p{L}'’-]+)*/u.exec(s); if (m && !motSur(norme(m[0].split(' ')[0]), lex, true)) return deb + m[0].length; }
  return 0;
}

/* ---------- Repérage des dates et des âges ---------- */
const AVANT_SCORE = /(?:\bta|\bpa|tension|\bpas|\beva|\ben|mms|mmse|bref|score|glasgow|\bgcs|av[gd]?|\bod|\bog|\bodg|vision|acuite|force|cote[es]?|moca|nihss|edss|stade|grade|testing|mrc|ratio|rapport|dose|\d|parinaud|poussee|seance|cure|cycle)s?\s*(?:a|:|=|de|est a|droite?|gauche|bras (?:droit|gauche))*\s*$/;
function reperDates(e, id, pose) {
  const { plat } = e, ref = id.entree || id.sortie, anRef = ref ? ref.a : new Date().getFullYear();
  const JS = "(?:(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)s?,? +)?";
  const met = (m, d, plus = {}) => pose({ debut: m.index, fin: m.index + m[0].length, type: 'DATE', cle: cleDate(d), date: d, valeur: m[0], ...plus });
  const naiss = (m) => /(?:\bnee?\)?(?:\(e\))? *(?:le)?|naissance|\bddn) *:? *(?:le *)?$/.test(plat.slice(Math.max(0, m.index - 24), m.index)) ? { sansNote: true } : {};
  chaque(/(?<!\d)(\d{4})-(\d{2})-(\d{2})(?!\d)/g, plat, (m) => { const [a, mo, j] = [+m[1], +m[2], +m[3]]; if (mo >= 1 && mo <= 12 && a > 1880 && a < 2100 && dateOk(a, mo, j)) met(m, { a, m: mo, j }, naiss(m)); });
  chaque(new RegExp(`(?<![\\d/.])${JS}(\\d{1,2})([/.-])(\\d{1,2})\\2(\\d{4}|\\d{2})(?![\\d/]|[.,]\\d)`, 'g'), plat, (m) => {
    const n = naiss(m), [j, mo] = [+m[1], +m[3]]; let a = annee(m[4], anRef); if (n.sansNote && m[4].length === 2 && a > anRef - 1) a -= 100;
    if (mo >= 1 && mo <= 12 && a > 1880 && a < 2100 && dateOk(a, mo, j)) met(m, { a, m: mo, j }, n);
  });
  const ecriteAvant = (i) => { const x = /\b((?:19|20)\d{2})(?: *(?:,|du|le|au|et|-|\d{1,2}(?:er)?(?!\d)))* *$/.exec(plat.slice(Math.max(0, i - 40), i)); return x ? +x[1] : 0; };
  // « du 12 au 15 mars 2024 » : le premier jour hérite du mois.
  chaque(new RegExp(`(?<!\\d)(\\d{1,2})(?:er)?(?= *(?:au|et|ou|-|a) *(\\d{1,2})(?:er)? +(${RE_MOIS})(?: +(\\d{4}))?(?![a-z]))`, 'g'), plat, (m) => {
    const j = +m[1], mo = numMois(m[3]), av = ecriteAvant(m.index), a = m[4] ? +m[4] : av || devinerAnnee(mo, j, ref); if (mo && j >= 1 && j < +m[2] && (!a || dateOk(a, mo, j))) met(m, { a, m: mo, j, sansAnnee: !m[4] && !av });
  });
  chaque(new RegExp(`(?<!\\d)${JS}(\\d{1,2})(?:er)? *(${RE_MOIS})(?:,? +(\\d{4})|,? +(\\d{2})(?! *(?:h|:|ans?|mois|jours?|mg|%|\\d)))?(?![a-z\\d])`, 'g'), plat, (m) => {
    const j = +m[1], mo = numMois(m[2]), an = m[3] || m[4], av = an ? 0 : ecriteAvant(m.index), a = an ? annee(an, anRef) : av || devinerAnnee(mo, j, ref);
    if (mo && j >= 1 && j <= 31 && (!a || dateOk(a, mo, j))) met(m, { a, m: mo, j, sansAnnee: !an && !av }, naiss(m));
  });
  chaque(new RegExp(`(?<![a-z])(${RE_MOIS}) *(\\d{4})(?!\\d)`, 'g'), plat, (m) => { const mo = numMois(m[1]), a = +m[2]; if (mo && a > 1880 && a < 2100) met(m, { a, m: mo }); });
  chaque(/(?<![\d/.,])(0?[1-9]|1[0-2])\/((?:19|20)\d{2})(?![\d/])/g, plat, (m) => met(m, { a: +m[2], m: +m[1] }));
  // Jour/mois sans année : ambigu avec une tension (12/08) ou un score (8/10).
  chaque(new RegExp(`(?<![\\d/.,])${JS}(\\d{1,2})/(\\d{1,2})(?![\\d/]|[.,]\\d| *(?:mmhg|cmhg|mg|%))`, 'g'), plat, (m) => {
    const j = +m[1], mo = +m[2]; if (mo < 1 || mo > 12 || j < 1 || j > 31) return;
    const debL = plat.lastIndexOf('\n', m.index - 1) + 1, av = plat.slice(Math.max(debL, m.index - 34), m.index), fort = /^[a-z]/.test(m[0]) || /(?:^|[^a-z])(?:le|du|au|depuis|des le|jusqu'au|avant le|apres le|vers le|date|prevue? le|irm|tdm|scanner|pl|eeg|cs|rdv|ce jour) *:? *(?:le *)?$/.test(av);
    if (AVANT_SCORE.test(av) && !fort) return;
    const suite = /^ *(?::|- [a-z]|(?:a )?\d{1,2} ?h)/.test(plat.slice(m.index + m[0].length, m.index + m[0].length + 7));
    const zero = /^\D*\d{2}\/\d{2}$/.test(m[0]), ligne = /^[ •*-]*$/.test(plat.slice(debL, m.index));
    if (!fort && !zero && !(ligne && /^ *[:\-–(]/.test(plat.slice(m.index + m[0].length)))) return;
    const an = ecriteAvant(m.index), a = an || devinerAnnee(mo, j, ref), d = { a, m: mo, j, sansAnnee: !an }; if (a && !dateOk(a, mo, j)) return;
    if (fort || ligne || (zero && suite)) met(m, d);
    else pose({ debut: m.index, fin: m.index + m[0].length, type: 'DATE', douteux: true, cleDoute: 'date:' + m[0], raison: 'Date ou score ?' });
  });
  chaque(new RegExp(`(?<![a-z])(?:en|depuis|debut|fin|mi|courant|vers|des|avant|apres|de|a|du mois de|mois de|entre|et|jusqu'en|fin) +(${RE_MOIS.replace('mai|', '')}|mai(?! *(?:s|gr)))(?![a-z.]|\\s*\\d)`, 'g'), plat, (m) => {
    const mo = numMois(m[1]); if (!mo) return; const deb = m.index + m[0].lastIndexOf(m[1]);
    const a = devinerAnnee(mo, 15, ref); pose({ debut: deb, fin: deb + m[1].length, type: 'DATE', cle: cleDate({ a, m: mo }), date: { a, m: mo }, valeur: m[1] });
  });
  // Année seule, seulement dans un contexte de date.
  const unite = "(?![\\d/.,]*\\d| *(?:mg|g|ml|cc|ui|kcal|µg|ug|pas|m\\b|elements|leuco|/|%|copies|pg|ng))";
  chaque(new RegExp(`(?<![a-z\\d])(?:en|depuis|debut|fin|mi|courant|vers|avant|apres|de|annee|annees|printemps|ete|hiver|automne|jusqu'en|entre|et|ou|puis|des|a partir de|\\() *((?:19[2-9]|20[0-4])\\d)${unite}`, 'g'), plat, (m) => poseAn(m));
  chaque(new RegExp(`(?:^|\\n)[ \\t•*-]*((?:19[2-9]|20[0-4])\\d)(?= *[:\\-–,)])`, 'g'), plat, (m) => poseAn(m));
  chaque(new RegExp(`(?<=[a-z)] )((?:19[2-9]|20[0-4])\\d)(?= *(?:[,;.()\\n]|$))${unite}`, 'g'), plat, (m) => poseAn(m));
  function poseAn(m) { const deb = m.index + m[0].lastIndexOf(m[1]), a = +m[1]; if (a > anRef + 5) return;
    const mot = /([a-z]+)[ (]*$/.exec(plat.slice(Math.max(0, deb - 30), deb)); if ((mot && EPONYMES.has(mot[1])) || /(?:criteres?|classification|recommandations?|version|consensus|loi)[^.;\n]{0,24}$/.test(plat.slice(Math.max(0, deb - 44), deb))) return; pose({ debut: deb, fin: deb + 4, type: 'DATE', cle: cleDate({ a }), date: { a }, valeur: m[1] }); }
}
/** Année la plus vraisemblable d'une date sans année : au plus 10 mois avant et 2 mois après l'entrée. */
function devinerAnnee(m, j, ref) {
  if (!ref) return 0;
  const r = jours(ref.a, ref.m, ref.j);
  for (const a of [ref.a, ref.a - 1, ref.a + 1]) { const d = jours(a, m, j) - r; if (d >= -305 && d <= 62) return a; }
  return ref.a;
}
function reperAges(e, id, pose) {
  const { plat, texte } = e;
  chaque(/(?<![\d.,/+-])(\d{1,3}) *ans?(?![a-z])/g, plat, (m) => {
    const n = +m[1]; if (n > 120) return;
    const av = plat.slice(Math.max(0, m.index - 48), m.index), ap = plat.slice(m.index + m[0].length, m.index + m[0].length + 22);
    if (/^ *(?:d'(?:evolution|anciennete|exposition|intervalle|abstinence|arret|activite|existence|insuline)|de recul|plus tard|auparavant|apres|avant|de traitement|de suivi|de tabac|environ d)/.test(ap)) return;
    if (/(?:depuis|il y a|pendant|durant|tous les|toutes les|dans|dure[er]?|plus de|moins de|>|<|d'ici|pour|sur|en|evoluant sur|sevre[e]? (?:depuis|il y a)|x|\*) *(?:environ|plus de|pres de|au moins)? *$/.test(av)) return;
    const age = /(?:age[e]?s?(?: de| d'environ|:| :)?|a l'age de|patiente?|homme|femme|garcon|fille|fils|monsieur|madame|mere|pere|frere|soeur|enfants?|conjointe?|mari|epoux|epouse|jumeau|jumelle|oncle|tante|cousine?|grand[- ](?:mere|pere)|nourrisson|sujet|\)|,|m\.|mme|\]) *(?:agee?s?)? *(?:de|d'environ)? *(?:environ)? *$/.test(av);
    const fratrie = /(?:enfants?|fils|filles?|freres?|soeurs?)[^.;\n]{0,34}(?:\(|,|et|:) *$/.test(av);
    const a = /(?:^|[^a-z])(?:a|vers) *$/.test(av) && n >= 15, tete = /(?:^|\n)[ \t•*-]*$/.test(av) && n >= 10, memes = id.age != null && n === id.age && !/\d *(?:-|a|et|ou) *$/.test(av);
    if (!age && !fratrie && !a && !tete && !memes) return;
    const x = { debut: m.index, fin: m.index + m[0].length, valeur: texte.slice(m.index, m.index + m[0].length) };
    if (id.age != null && n === id.age) pose({ ...x, type: 'PATIENT', cle: 'patient:age', jetonFixe: 'PATIENT_AGE' });
    else pose({ ...x, type: 'AGE', cle: 'AGE:' + n, age: n });
  });
  if (id.age != null) chaque(new RegExp(`(?<![\\d.,/+-])${id.age}a(?![a-z\\d])`, 'g'), plat, (m) => pose({ debut: m.index, fin: m.index + m[0].length, type: 'PATIENT', cle: 'patient:age', jetonFixe: 'PATIENT_AGE', valeur: m[0] }));
}

/* ---------- Repérage de l'identité dans les notes ---------- */
const PROCHES = "mari|epoux|(?<=\\bson |\\bl'|: |^)epouse|femme(?= +[a-z])|conjointe?|compagnon|compagne|concubine?|fils|filles?|mere|pere|parents?|freres?|soeurs?|enfants?|neveu|niece|cousine?|oncle|tante|grand-?(?:mere|pere)|belle-?(?:mere|soeur|fille)|beau-?(?:pere|frere|fils)|voisine?|amie?|collegue|tuteur|tutrice|curateur|curatrice|aidante?|bebe|nouveau-?ne";
const DATE_LIBRE = `(?:\\d{4}-\\d{1,2}-\\d{1,2}|\\d{1,2}[/.-]\\d{1,2}(?:[/.-](?:\\d{4}|\\d{2}))?(?![\\d/])|\\d{1,2}(?:er)? (?:${RE_MOIS})(?: \\d{4})?)`;
const JOUR_SEM = '(?:(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche) *)?';
const ecrite = (d) => `${p2(d.j)}/${p2(d.m)}/${d.a}`;
const casse = (s) => (/\p{Lu}/u.test(s) ? s : s.replace(/(^|[\s'’-])(\p{Ll})/gu, (_, a, b) => a + b.toUpperCase()));

/**
 * Cherche dans les notes l'identité du patient et les dates du séjour.
 * Renvoie { civilite, nom, nomNaissance, prenoms, ddn, entree, sortie, numeros, age, entreeEstimee } ; '' si rien n'est trouvé.
 */
export function detecterIdentite(docs, lex, aujourdhui = new Date()) {
  const T = docs.map((d) => (d.texte || '').normalize('NFC').replace(/\r\n?/g, '\n')).filter((t) => t.trim()).map((texte) => ({ texte, plat: plier(texte) }));
  const r = { civilite: '', nom: '', nomNaissance: '', prenoms: '', ddn: '', entree: '', sortie: '', numeros: '', age: null, entreeEstimee: false };
  if (!T.length) return r;

  // Nom : chaque mention apporte des points selon son contexte.
  const mentions = [];
  const avantDe = (t, i, n = 34) => t.plat.slice(Math.max(t.plat.lastIndexOf('\n', i - 1) + 1, i - n), i);
  const noter = (t, k, deb, base, civ) => {
    const x = lireNom(t.texte, t.plat, deb, lex, false); if (!x) return null;
    const jetons = x.texte.split(/\s+/).filter((w) => !/^\p{Lu}\.?$|^\p{Lu}\.?-?\p{Lu}\.$/u.test(w)); if (!jetons.length || jetons.every((w) => PARTICULES.has(norme(w)))) return null;
    if (base < 4 && jetons.length === 1 && motSur(norme(jetons[0]), lex, false) && !lex.noms.has(norme(jetons[0])) && !lex.patronymes.has(norme(jetons[0]))) return null;
    const av = avantDe(t, civ ? civ.index : deb), ap = t.plat.slice(x.fin, x.fin + 60).split('\n')[0]; let s = base;
    if (/^[ ,(]*(?:[a-z'-]+ +){0,3}(?:nee?\b|ne\(e\)|ddn)/.test(ap)) s += 6;
    if (/^[ ,(]*(?:agee? de )?\d{1,3} ?a(?:ns)?\b/.test(ap)) s += 5;
    if (/^[ ,(:-]*(?:ipp|nip|\(?[fm]\)?[ ,-]+\d)/.test(ap)) s += 4;
    if (/^[ ,(]*(?:l'|la |le |son |sa |une? )?(?:assistante?|infirmi|ide\b|ibode|as\b|ash\b|kine|ergo|ortho|psy|neuropsy|diet|secretaire|cadre|sage|interne|externe|medecin|pharmac|notaire|avocat|mandataire|tutrice|tuteur|curat|(?:${PROCHES})\b)/.test(ap)) s -= 9;
    if (new RegExp(`(?:\\b(?:${PROCHES}|dr|pr|docteur|professeur|assistante?(?: sociale)?|aide(?: menagere| a domicile|-soignante)?|as|ide|kine|ergo|ortho|psychologue|cadre|interne|contact|prevenir|confiance|signe)\\b[^.;\\n]{0,10}|\\b(?:rdv|rencontrer|(?:appel|visite|courrier) (?:de|a)|vue? (?:avec|par)|avec|par|contactee?|appelee?)(?: +le| +la)? *:? *)$`).test(av)) s -= 9;
    if (k === 0 && deb < 260) s += 2;
    mentions.push({ jetons, s, civ: civ ? civ[1] : '', fin: x.fin, t }); return x;
  };
  T.forEach((t, k) => {
    chaque(new RegExp(`(?<![a-z])(?:(${CIVILITES})\\b\\.? *|(m)\\. *)`, 'g'), t.plat, (m) => { m[1] = m[1] || m[2]; noter(t, k, m.index + m[0].length, 1, m); });
    chaque(/(?<![\p{L}\d])(M) +(?=\p{Lu}{3})/gu, t.texte, (m) => noter(t, k, m.index + m[0].length, 1, m));
    chaque(/(?<![a-z])(?:patiente?|identite|nom(?: *(?:,|\/|-|et)? *prenoms?)(?: du patient)?) *: *(?:(?:mme|mlle|mr|m\.|monsieur|madame) *)?/g, t.plat, (m) => noter(t, k, m.index + m[0].length, 7, null));
    // « PETIT Claire, 45 ans », « Claire PETIT née le », sans civilité.
    chaque(/(?<![\p{L}\d.'’-])\p{Lu}[\p{L}'’-]+(?: +\p{Lu}[\p{L}'’-]+){1,3}(?=[ ,(]*(?:\([FMH]\)[ ,]*)?(?:n[ée]e?\b|N[ÉE]E?\b|né\(e\)|DDN|ddn|IPP|(?:âgée? de )?\d{1,3} ?ans|(?:le )?\d{1,2}\/\d{1,2}\/(?:19|20)\d\d))/gu, t.texte, (m) => {
      const mots = m[0].split(/\s+/).map(norme); if (!mots.some((w) => w.split('-').every((p) => lex.prenoms.has(p)))) return;
      if (new RegExp(`(?:(?:${CIVILITES}|m|dr|pr)\\.?) *$`).test(avantDe(t, m.index))) return;
      noter(t, k, m.index, 3, null);
    });
  });
  const seuls = new Map(); for (const m of mentions) if (m.jetons.length === 1) seuls.set(norme(m.jetons[0]), (seuls.get(norme(m.jetons[0])) || 0) + 1);
  const estPrenom = (w) => norme(w).split('-').every((p) => lex.prenoms.has(p)), estNom = (w) => lex.noms.has(norme(w)) || lex.patronymes.has(norme(w));
  const couper = (j) => {
    if (j.length === 1) return [j[0], ''];
    const maj = j.filter((w) => /^\p{Lu}[\p{Lu}'’-]+$/u.test(w)); if (maj.length && maj.length < j.length) return [maj.join(' '), j.filter((w) => !maj.includes(w)).join(' ')];
    for (const n of [1, 2]) { if (j.length <= n) break; if (seuls.has(norme(j.slice(-n).join(' ')))) return [j.slice(-n).join(' '), j.slice(0, -n).join(' ')]; if (seuls.has(norme(j.slice(0, n).join(' ')))) return [j.slice(0, n).join(' '), j.slice(n).join(' ')]; }
    const p = j.map(estPrenom);
    if (p[0] && !p[j.length - 1]) { let k = 1; while (k < j.length - 1 && p[k] && !PARTICULES.has(norme(j[k]))) k++; return [j.slice(k).join(' '), j.slice(0, k).join(' ')]; }
    if (!p[0] && p[j.length - 1]) { let k = j.length - 1; while (k > 1 && p[k - 1] && !PARTICULES.has(norme(j[k - 1]))) k--; return [j.slice(0, k).join(' '), j.slice(k).join(' ')]; }
    // Deux prénoms possibles : en capitales, le nom vient d'abord (étiquettes) ; sinon le prénom.
    if (maj.length === j.length || (estNom(j[0]) && !estNom(j[j.length - 1]))) return [j[0], j.slice(1).join(' ')];
    return [j[j.length - 1], j.slice(0, -1).join(' ')];
  };
  const groupes = new Map();
  for (const m of mentions) {
    const [nom, prenom] = couper(m.jetons), c = norme(nom).replace(/[\s'-]+/g, ' ');
    const g = groupes.get(c) || { s: 0, noms: [], prenoms: new Map(), civ: {}, m: [], pour: 0, contre: 0, haut: 0 }; groupes.set(c, g);
    // Une mention forte (« Mme X, 82 ans ») l'emporte sur dix mentions simples ; un proche homonyme ne pénalise pas.
    if (m.s > 0) { g.pour++; g.haut = Math.max(g.haut, m.s); } else g.contre -= m.s;
    g.s = g.haut * 2 + Math.min(g.pour, 4) - (g.haut < 4 ? g.contre / 2 : 0); g.m.push(m); if (m.s < 0) continue;
    g.noms.push(nom); if (prenom) g.prenoms.set(prenom, (g.prenoms.get(prenom) || 0) + m.s);
    if (m.civ) { const v = /^m(me|lle|le|adame|ademoiselle)/i.test(m.civ) ? 'Mme' : 'M.'; g.civ[v] = (g.civ[v] || 0) + Math.max(1, m.s); }
  }
  const etiquette = (re) => { for (const t of T) { re.lastIndex = 0; const m = re.exec(t.plat); if (m) { const x = lireNom(t.texte, t.plat, m.index + m[0].length, lex, false); if (x) return x.texte; } } return ''; };
  const eNom = etiquette(/(?<![a-z])nom(?: (?:d'usage|usuel|marital|d'epouse|de famille|du patient))? *: */g), ePrenom = etiquette(/(?<![a-z])prenoms?(?: du patient)? *: */g);
  const [meilleur] = [...groupes.values()].filter((g) => g.noms.length && g.s > 0).sort((a, b) => b.s - a.s);
  const plusFort = (m) => [...m.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || '';
  if (eNom && !/ /.test(eNom)) { r.nom = eNom; r.prenoms = ePrenom; } else if (eNom && ePrenom) { r.nom = eNom.replace(new RegExp(`\\s*${echap(ePrenom)}$`), ''); r.prenoms = ePrenom; }
  const g = r.nom ? groupes.get(norme(r.nom).replace(/[\s'-]+/g, ' ')) : meilleur;
  if (!r.nom && g) r.nom = g.noms.find((x) => /^\p{Lu}[\p{Lu}\s'’-]+$/u.test(x)) || g.noms.find((x) => /^\p{Lu}/u.test(x)) || g.noms[0];
  if (g && !r.prenoms) r.prenoms = plusFort(g.prenoms) || ePrenom;
  if (g) r.civilite = plusFort(new Map(Object.entries(g.civ)));
  if (r.nom && !r.prenoms) for (const t of T) {
    // « Kowalczyk Stanislas » ou « Stanislas Kowalczyk » ailleurs dans le dossier, hors proches.
    const n = echap(plier(r.nom)); chaque(new RegExp(`(?<![a-z'-])(?:([a-z][a-z'-]+) +${n}|${n} +([a-z][a-z'-]+))(?![a-z'-])`, 'g'), t.plat, (m) => {
      const w = m[1] || m[2], i = m.index + m[0].lastIndexOf(w); if (r.prenoms || !/^\p{Lu}/u.test(t.texte[i]) || /^(?:mme|mlle|mle|mr|dr|pr)$/.test(w) || !estPrenom(w) || new RegExp(`\\b(?:${PROCHES}|dr|pr)\\b[^.;\\n]{0,8}$`).test(avantDe(t, m.index))) return;
      r.prenoms = t.texte.slice(i, i + w.length);
    });
  }

  // Nom de naissance : « née LEROY », « LEROY épouse PETIT ».
  for (const t of T) if (!r.nomNaissance) {
    const e = /(?<![a-z])nom (?:de naissance|de jeune fille|patronymique) *: */.exec(t.plat); if (e) { const x = lireNom(t.texte, t.plat, e.index + e[0].length, lex, false); if (x) r.nomNaissance = x.texte.split(/\s+/)[0]; }
    chaque(/(?<![a-z])nee +(?!le\b|en\b|a\b|vers\b|au\b|prematur|\d)/g, t.plat, (m) => {
      if (r.nomNaissance || new RegExp(`\\b(?:${PROCHES})\\b[^.;\\n]{0,24}$`).test(avantDe(t, m.index))) return;
      const x = lireNom(t.texte, t.plat, m.index + m[0].length, lex, false); if (x) r.nomNaissance = x.texte;
    });
    chaque(/(?<=[a-z]) +(?:epouse|ep\.?|veuve|vve) +(?=[a-z])/g, t.plat, (m) => {
      if (r.nomNaissance) return; const gn = g && g.m.find((x) => x.t === t && x.fin === m.index), x = gn && lireNom(t.texte, t.plat, m.index + m[0].length, lex, false); if (!x) return;
      const [nom, prenom] = couper(x.texte.split(/\s+/)); r.nomNaissance = r.nom; r.nom = nom; if (prenom) r.prenoms = prenom;
    });
  }
  if (norme(r.nomNaissance) === norme(r.nom)) r.nomNaissance = '';
  for (const c of ['nom', 'nomNaissance', 'prenoms']) r[c] = casse(r[c]);
  const accord = g && g.m.map((m) => /^[ ,(]*(nee?)\b/.exec(m.t.plat.slice(m.fin, m.fin + 12))).find(Boolean);
  if (!r.civilite && accord) r.civilite = accord[1] === 'nee' ? 'Mme' : 'M.';
  if (!r.civilite || r.nomNaissance) {
    const tout = T.map((t) => t.plat).join('\n'), n = (re) => (tout.match(re) || []).length;
    const f = n(/\b(?:patiente|nee|hospitalisee|adressee|admise|droitiere|gauchere)\b/g), h = n(/\b(?:patient|ne le|hospitalise|adresse par|admis|droitier|gaucher)\b/g);
    if (r.nomNaissance || f > h) r.civilite = 'Mme'; else if (h > f) r.civilite = 'M.';
  }

  // Âge écrit dans les notes.
  const nomPlat = r.nom ? echap(plier(r.nom)) : 'zzzz';
  for (const t of T) if (r.age == null) chaque(new RegExp(`(?:${nomPlat}[^.;\\n\\d]{0,40}|\\b(?:patiente?|homme|femme|monsieur|madame|jeune fille|garcon)(?: agee?)?(?: de)? +|(?:^|\\n) *(?:agee? de )?)(\\d{1,3}) ?a(?:ns)?\\b`, 'g'), t.plat, (m) => {
    if (r.age == null && +m[1] <= 115 && !new RegExp(`\\b(?:${PROCHES})\\b`).test(m[0]) && !new RegExp(`\\b(?:${PROCHES})\\b[^.;\\n]{0,12}$`).test(avantDe(t, m.index))) r.age = +m[1];
  });

  // Dates. L'année manquante vient de la date complète la plus proche dans les notes.
  const completes = []; for (const t of T) chaque(new RegExp(`(?<![\\d/.,])${DATE_LIBRE}`, 'g'), t.plat, (m) => { const d = lireDate(m[0].replace('1er', '1')); if (d && d.a >= 1900) completes.push(jours(d.a, d.m, d.j)); });
  const auj = jours(aujourdhui.getFullYear(), aujourdhui.getMonth() + 1, aujourdhui.getDate()), haut = completes.filter((x) => x <= auj + 400).sort((a, b) => b - a)[0], recentes = completes.filter((x) => haut != null && haut - x <= 200);
  const dater = (s) => {
    let d = lireDate(s.replace('1er', '1')); if (d) return d;
    const m = /^(\d{1,2})[/.-](\d{1,2})$/.exec(s), l = !m && new RegExp(`^(\\d{1,2})(?:er)? (${RE_MOIS})$`).exec(s); if (!m && !l) return null;
    const j = +(m || l)[1], mo = m ? +m[2] : numMois(l[2]), an = aujourdhui.getFullYear(); if (mo < 1 || mo > 12) return null;
    const ans = new Set([an, an - 1, ...recentes.flatMap((x) => { const a = new Date(x * 864e5).getUTCFullYear(); return [a - 1, a, a + 1]; })]);
    const loin = (a) => { const x = jours(a, mo, j); return recentes.length ? Math.min(...recentes.map((y) => Math.abs(x - y))) : x > auj + 15 ? 9999 : auj - x; };
    const [a] = [...ans].filter((x) => dateOk(x, mo, j)).sort((x, y) => loin(x) - loin(y)); return a ? { a, m: mo, j } : null;
  };
  const num = (d) => jours(d.a, d.m, d.j);
  let ddn = null;
  for (const t of T) chaque(new RegExp(`(?<![a-z])(?:nee?\\b|ne\\(e\\)|naissance|ddn)([^\\n\\d]{0,45})(${DATE_LIBRE})`, 'g'), t.plat, (m) => {
    if (ddn || new RegExp(`\\b(?:${PROCHES})\\b[^.;\\n]{0,30}$`).test(avantDe(t, m.index, 44)) || /[.;]/.test(m[1])) return;
    const d = lireDate(m[2].replace('1er', '1')); if (d && num(d) <= auj) ddn = d;
  });
  if (ddn && r.age > 60 && aujourdhui.getFullYear() - ddn.a < 27) ddn.a -= 100;
  if (ddn) r.ddn = ecrite(ddn);

  const LIEN = `(?:[ :=]|\\b(?:le|du|au|en|dans|via|depuis|service|neurologie|urgences?|sau|hospitalisation|hospitalier|programmee?|prevue?|notre|unite|date|ce|jour)\\b)*`;
  const entrees = [], sorties = [], tetes = [];
  const voir = (liste, motif, s, refus) => { for (const t of T) chaque(new RegExp(`(?<![a-z])(?:${motif})${LIEN}${JOUR_SEM}(${DATE_LIBRE})(?: *(?:au|-|jusqu'au) *${JOUR_SEM}(${DATE_LIBRE}))?`, 'g'), t.plat, (m) => {
    if (refus && refus.test(avantDe(t, m.index))) return; const d = dater(m[1]); if (!d || (ddn && num(d) === num(ddn))) return;
    liste.push({ d, s }); if (m[2]) { const f = dater(m[2]); if (f) sorties.push({ d: f, s: s - 1, de: num(d) }); }
  }); };
  const passe = /(?:examen|bilan|traitement|ttt|ordonnance|biologie|precedente|derniere|antecedents?|atcd)[^.;\n]{0,24}$/;
  voir(entrees, "date d'entree|date d'admission|date d'hospitalisation", 9); voir(entrees, 'entree?e?', 7, /(?:examen|bilan|traitement|ttt|ordonnance|biologie|sortie|date)[^.;\n]{0,14}$/);
  voir(entrees, 'hospitalisee?|admise?|admission|prise? en charge|sejour|hospitalisation', 5, passe); voir(entrees, 'transferee?|arrivee?|accueillie?|mutee?', 4, passe);
  voir(sorties, 'date de sortie', 9); voir(sorties, 'sort(?:ie?)?|sortante?|rad|retour a domicile|fin de sejour', 7, /(?:date|traitement|ttt|ordonnance|entree)[^.;\n]{0,10}$/);
  for (const t of T) chaque(new RegExp(`(?:^|\\n|transmissions? *(?:ide|as)? *:|[.;] )[ •*-]*${JOUR_SEM}(${DATE_LIBRE})(?= *(?:[:,(–-]|\\d{1,2} ?h|a \\d|[a-z]))([^\\n]{0,60})`, 'g'), t.plat, (m) => {
    const d = dater(m[1]); if (!d || (ddn && num(d) === num(ddn))) return; tetes.push(d);
    if (/^[ :–-]*(?:\d{1,2} ?h ?\d{0,2}[ :–-]*)?(?:accueil|entree|arrivee|admission|admise?|accueillie?)\b/.test(m[2])) entrees.push({ d, s: 6 });
    if (/^[ :–-]*(?:\d{1,2} ?h ?\d{0,2}[ :–-]*)?(?:sortie|sort\b|sortante?|transfert|transferee?|rad\b|retour a domicile|depart)/.test(m[2])) sorties.push({ d, s: 5 });
  });
  const dernier = Math.max(...tetes.map(num), -1e9);
  for (const x of entrees) if (dernier > -1e9 && dernier - num(x.d) > 150) x.s -= 5;
  let entree = entrees.sort((a, b) => b.s - a.s || num(b.d) - num(a.d))[0]?.d;
  if (!entree && tetes.length) {
    // À défaut, première date de la série la plus récente en tête de ligne.
    const s = tetes.map((d) => ({ d, n: num(d) })).filter((x) => x.n <= auj + 15).sort((a, b) => b.n - a.n); let k = 0; while (s[k + 1] && s[k].n - s[k + 1].n <= 10) k++;
    if (s[k]) { entree = s[k].d; r.entreeEstimee = true; }
  }
  if (entree) {
    r.entree = ecrite(entree); const n = num(entree);
    const s = sorties.filter((x) => num(x.d) >= n && num(x.d) - n <= 250 && (x.de == null || x.de === n)).sort((a, b) => b.s - a.s || num(b.d) - num(a.d))[0]; if (s) r.sortie = ecrite(s.d);
  }
  else if (sorties.length) r.sortie = ecrite(sorties.sort((a, b) => b.s - a.s || num(b.d) - num(a.d))[0].d);
  const nums = new Set(); for (const t of T) chaque(/\b(?:ipp|nip|nda|iep|n° ?(?:de )?(?:dossier|sejour|patient|venue)|numero (?:de )?(?:dossier|sejour|patient)) *(?:n°)? *[:=]? *([a-z]{0,3}\d{4,18})(?!\d)/g, t.plat, (m) => nums.add(t.texte.slice(m.index + m[0].length - m[1].length, m.index + m[0].length)));
  r.numeros = [...nums].join(', ');
  return r;
}

/* ---------- Texte à transmettre ---------- */
export const afficherJeton = (e) => `[${e.jeton}${e.note ? ' : ' + e.note : ''}]`;

export function pseudonymiser(resultat) {
  const par = new Map(resultat.entrees.map((e) => [e.jeton, e])), id = resultat.identite;
  const j = (n) => (par.has(n) ? afficherJeton(par.get(n)) : '');
  const tete = ['DOSSIER PSEUDONYMISÉ'];
  const qui = [id.civilite, j('PATIENT_PRENOM'), j('PATIENT_NOM')].filter(Boolean).join(' ');
  if (qui) tete.push('Patient : ' + [qui, j('PATIENT_AGE')].filter(Boolean).join(', '));
  const sejour = [['Entrée', id.entree], ['Sortie', id.sortie]].filter((x) => x[1]).map(([t, d]) => { const e = resultat.entrees.find((x) => x.cle === cleDate(d)); return `${t} : ${afficherJeton(e)}`; });
  if (sejour.length) tete.push(sejour.join(' ; '));
  const corps = resultat.docs.filter((d) => d.texte.trim()).map((d) => `=== ${d.titre || 'Document'} ===\n${remplacer(d, par).trim()}`);
  return tete.join('\n') + '\n\n' + corps.join('\n\n') + '\n';
}
function remplacer(d, par) {
  let s = '', i = 0;
  for (const m of d.marques) { if (m.douteux) continue; s += d.texte.slice(i, m.debut) + afficherJeton(par.get(m.jeton)); i = m.fin; }
  return s + d.texte.slice(i);
}

/* ---------- Retour : réattribution et contrôles ---------- */
const UNITES = "mg|g|µg|ug|mcg|kg|ml|l|ui|%|mmol|µmol|umol|mmhg|cmh2o|mm|cm|gtt|gouttes?|cp|comprimes?|gelules?|ampoules?";
const nombre = (s) => { const t = s.replace(/[\s\u00a0\u202f]/g, '').replace(',', '.'); return t.includes('.') ? t.replace(/0+$/, '').replace(/\.$/, '') : t.replace(/^0+(?=\d)/, ''); };
const RE_NOMBRE = /(?<![\d.,])(\d{1,3}(?:[ \u00a0\u202f]\d{3})+|\d+)([.,]\d+)?/g;
function nombresDe(textes) {
  const seuls = new Set(), unites = new Set();
  for (const t of textes) {
    const p = plier(t), lire = (m, v) => { const n = nombre(v); seuls.add(n); const u = new RegExp(`^ ?(${UNITES})(?![a-z])`).exec(p.slice(m.index + m[0].length)); if (u) unites.add(n + ' ' + u[1]); };
    chaque(RE_NOMBRE, p, (m) => { lire(m, m[0]); if (/ /.test(m[1])) for (const x of m[0].split(' ')) seuls.add(nombre(x)); });
  }
  return { seuls, unites };
}
/**
 * Remplace les balises de la lettre par les vraies valeurs.
 * Renvoie { segments, reserve, alertes } ; segment : { t, s, info } avec t parmi texte, valeur, inconnue, completer, nombre, date.
 */
export function restituer(lettre, registre, sources) {
  const par = new Map(Object.values(registre.entrees).map((e) => [e.jeton, e]));
  let corps = (lettre || '').normalize('NFC').replace(/\r\n?/g, '\n'), reserve = '';
  const sep = /^[ \t*#=_-]*points? [àa] v[ée]rifier[ \t*#=_:-]*$/im.exec(corps);
  if (sep) { reserve = corps.slice(sep.index + sep[0].length).trim(); corps = corps.slice(0, sep.index).trimEnd(); }
  const prefixes = Object.values(PREFIXES).join('|');
  const re = new RegExp(`\\\\?\\[([^\\[\\]\\n]{2,140}?)\\\\?\\]|(?<![\\p{L}\\d_])((?:${prefixes})(?:\\\\?_(?:[A-Z]+|\\d+))+)(?![\\p{L}\\d_])`, 'gu');
  const utilises = new Set(), inconnues = new Set(), aCompleter = [], segs = []; let i = 0;
  const interpreter = (s) => {
    const segments = []; let k = 0;
    chaque(re, s, (m) => {
      const brut = (m[1] || m[2]).replace(/\\/g, '').trim(), n = brut.normalize('NFD').replace(SANS_ACCENT, '').toUpperCase();
      const c = /^([A-Z]+(?:[_ ][A-Z]+)*(?:[_ ]\d+)?)\s*(?:$|[:|,;(·≈=-]|J[+-]?\d|\d)/.exec(n), nom = c && c[1].trim().replace(/ /g, '_');
      let seg = null;
      if (nom && par.has(nom)) { utilises.add(nom); seg = { t: 'valeur', s: par.get(nom).valeur, info: nom }; }
      else if (new RegExp(`^(?:${prefixes})(?:_|$)`).test(nom || '')) { inconnues.add(nom); seg = { t: 'inconnue', s: `[${brut}]`, info: nom }; }
      else if (/^A (?:COMPLETER|VERIFIER|PRECISER|CONFIRMER)|^NON (?:RENSEIGNE|PRECISE)/.test(n)) { aCompleter.push(brut.replace(/^[^:]*: */, '')); seg = { t: 'completer', s: `[${brut}]`, info: brut }; }
      if (!seg) return;
      if (m.index > k) segments.push({ t: 'texte', s: s.slice(k, m.index) });
      segments.push(seg); k = m.index + m[0].length;
      // « [AGE_1] ans » : l'unité est déjà dans la valeur.
      if (seg.t === 'valeur' && /AGE(?:_\d+)?$/.test(nom)) { const u = /^ ?ans?(?![\p{L}])/u.exec(s.slice(k)); if (u && / ans?$/.test(seg.s)) k += u[0].length; }
    });
    if (k < s.length) segments.push({ t: 'texte', s: s.slice(k) });
    return segments;
  };
  const { seuls, unites } = nombresDe(sources), nombres = [], dates = [];
  const base = interpreter(corps);
  for (const g of base) {
    if (g.t !== 'texte') { segs.push(g); continue; }
    const p = plier(g.s), trous = [];
    chaque(new RegExp(`(?<![\\d/])(?:\\d{1,2}[/.-]\\d{1,2}[/.-]\\d{2,4}|\\d{1,2}(?:er)? (?:${RE_MOIS})(?: \\d{4})?|(?:${RE_MOIS}) \\d{4})(?![\\d/])`, 'g'), p, (m) => trous.push([m.index, m.index + m[0].length, 'date']));
    chaque(RE_NOMBRE, p, (m) => {
      if (trous.some(([a, b]) => m.index < b && m.index + m[0].length > a)) return;
      if (/(?:^|\n)[ \t#>*-]*$/.test(p.slice(0, m.index)) && /^[.)] /.test(p.slice(m.index + m[0].length))) return;
      if (/j ?[+-] ?$/.test(p.slice(0, m.index))) return;
      const n = nombre(m[0]), u = new RegExp(`^ ?(${UNITES})(?![a-z])`).exec(p.slice(m.index + m[0].length));
      const absent = !seuls.has(n) || (u && !unites.has(n + ' ' + u[1]) && [...unites].some((x) => x.endsWith(' ' + u[1])));
      if (absent) trous.push([m.index, m.index + m[0].length + (u ? u[0].length : 0), 'nombre']);
    });
    trous.sort((a, b) => a[0] - b[0]); i = 0;
    for (const [a, b, t] of trous) { if (a < i) continue; if (a > i) segs.push({ t: 'texte', s: g.s.slice(i, a) }); const s = g.s.slice(a, b); (t === 'date' ? dates : nombres).push(s); segs.push({ t, s, info: '' }); i = b; }
    if (i < g.s.length) segs.push({ t: 'texte', s: g.s.slice(i) });
  }
  const absentes = [...par.values()].filter((e) => e.vus > 0 && !utilises.has(e.jeton)).map((e) => ({ jeton: e.jeton, valeur: e.valeur, type: e.type }));
  return { segments: segs, reserve: interpreter(reserve), alertes: { inconnues: [...inconnues], aCompleter, nombres: [...new Set(nombres)], dates: [...new Set(dates)], absentes } };
}
export const texteDe = (segments) => segments.map((s) => s.s).join('');
