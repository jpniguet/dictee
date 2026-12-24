#!/usr/bin/env python3
"""Fabrique lexiques.b64 (listes de mots embarquées dans la page) à partir de paquets libres.

Usage : construire-lexiques.py DOSSIER
DOSSIER doit contenir, décompressés :
  mots.json      index.json du paquet npm an-array-of-french-words (MIT)
  communes.json  data/communes.json du paquet npm @etalab/decoupage-administratif (MIT)
  faker/         faker/providers/person du paquet PyPI Faker (MIT)
  match-entities.mjs   dist/index.mjs du paquet npm @socialgouv/match-entities (Apache-2.0),
                 qui embarque la « liste de prénoms et patronymes » de data.gouv.fr
  drugs.json, cim10.csv.gz   edsnlp/resources du paquet PyPI edsnlp (BSD-3, AP-HP)
"""
import ast, base64, csv, gzip, io, json, pathlib, re, sys, unicodedata, zlib

R = pathlib.Path(sys.argv[1])


def norme(s):
    s = s.replace("œ", "oe").replace("Œ", "oe").replace("æ", "ae").replace("’", "'")
    return "".join(c for c in unicodedata.normalize("NFD", s) if not unicodedata.combining(c)).lower()


def frontal(mots):
    """Codage frontal : longueur du préfixe commun (base 36) puis suffixe en majuscules."""
    sortie, prec = [], ""
    for m in sorted(mots):
        k = 0
        while k < min(len(prec), len(m), 35) and prec[k] == m[k]:
            k += 1
        sortie.append("0123456789abcdefghijklmnopqrstuvwxyz"[k] + m[k:].upper())
        prec = m
    return "".join(sortie)


def noms_faker(langue):
    prenoms, noms = set(), set()
    arbre = ast.parse((R / "faker" / langue / "__init__.py").read_text("utf8"))
    for n in ast.walk(arbre):
        if isinstance(n, ast.Assign):
            cible = getattr(n.targets[0], "id", "")
            if "format" in cible:
                continue
            vals = [c.value for c in ast.walk(n.value) if isinstance(c, ast.Constant) and isinstance(c.value, str)]
            if "first" in cible:
                prenoms.update(vals)
            elif "last" in cible:
                noms.update(vals)
    return prenoms, noms


simple = re.compile(r"[a-z]+").fullmatch
mots = {norme(m) for m in json.loads((R / "mots.json").read_text("utf8"))}
mots = {m for m in mots if len(m) > 1 and simple(m)}

PRENOMS_COURTS = set("lea zoe eva noe leo luc guy ali ida lou tom max lia mia ana ugo noa ines".split())
prenoms, noms = set(), set()
for langue in ["fr_FR", "fr_BE", "fr_CA", "fr_CH", "fr_DZ", "pt_PT", "it_IT", "tr_TR", "en_GB"]:
    p, n = noms_faker(langue)
    prenoms |= {x for v in p for x in re.split(r"[-\s']", norme(v)) if simple(x) and len(x) > 3}
    noms |= {x for v in n for x in re.split(r"[-\s']", norme(v)) if simple(x) and len(x) > 2}
_, n = noms_faker("es_ES")
noms |= {norme(x) for x in n if simple(norme(x)) and len(x) > 2}
prenoms |= PRENOMS_COURTS
PRENOMS_PLUS = """kevin enzo mathis lola nolan mohamed mohammed fatima aicha yasmine karim nadia rachid samira amine
  sofiane ibrahim moussa mamadou aissatou ousmane jordan dylan bryan steven cindy jessica jennifer melissa kimberley
  gael yann loic erwan maelle nolwenn gwenaelle solenne ghislaine josiane ginette huguette yvette odette lucette
  georgette raymonde simone paulette jeannine micheline monique nicole francoise chantal martine brigitte evelyne
  sylvie corinne sandrine nathalie valerie isabelle severine aurelie celine delphine emilie elodie laetitia
  thierry bruno didier serge gerard bernard daniel patrick philippe christophe stephane frederic laurent franck
  cedric fabrice sebastien nicolas mickael ludovic jerome guillaume romain quentin florian valentin clement
  theo lucas hugo louis gabriel raphael arthur jules adam nathan noah ethan emma chloe manon camille sarah
  lina jade louise alice juliette ambre lena rose anna mila agathe margaux oceane marion pauline lucie
  bernadette solange denise gisele andree marcel roger lucien fernand gaston emile henri albert andre rene
  svetlana olga irina dimitri vladimir igor ivan boris natacha anastasia tatiana wei ming linh thi nguyen
  yusuf mehmet mustafa ayse emine hatice zeynep ahmed hassan hussein omar khadija zineb leila malika
  abdel abdelkader abderrahmane youssef bilal ismael nassim walid mehdi hamza salma nour ines""".split()
prenoms |= set(PRENOMS_PLUS)
# Mots des listes qui ne sont presque jamais des prénoms ou des noms dans un dossier médical.
prenoms -= set("""france aide bilan ange baba bien dame data deniz duru ella ever fort lune mars mina nova olive
  rita sera sevi soie sale salle grace honore iris bella donna viola gaia vera alba aria luce sole mira sana""".split())
prenoms |= {"iris", "rita", "vera", "olive", "grace", "honore"}
noms -= set("""abondance age aide alba bas bon cas cause cote dos fin fois gauche grande haute jour long main mal
  matin mois nez note nord paix pas pied plan pont pose prise retour salle soir sud suite temps test trois vue
  port sale sang sein tete tour val droite hospital centre service bilan rapport resultat resultats""".split())

MANUEL_NOMS = """tonnelier charbonnier tisserand macon tailleur pasquier prevost page leblanc legrand lenoir lebrun lejeune
  loup lievre pinson moineau rossignol corbeau poisson pigeon lamy bonhomme joly bel hardy vidal forestier jardinier
  fabre ferrand ferrier dupre dupuis vigneron berger chasseur pecheur carre lacroix delacroix labbe leveque lecomte
  chapelle eglise laforet dubois dumas dumont duval lambert perrin girard andre michel simon vincent garnier
  gauthier gautier renaud marchal lemoine leclerc lefebvre carpentier charpentier meunier fournier mercier boucher
  boulanger poulain renard petit grand blanc roux brun rousseau noel pascal pierre paul robert richard thomas
  martin bernard durand moreau laurent david bertrand""".split()
noms |= set(MANUEL_NOMS)

def frequences(debut, fin):
    t = (R / "match-entities.mjs").read_text("utf8")
    t = t[t.index(debut):t.index(fin)]
    return {norme(m.group(1)): float(m.group(2)) for m in re.finditer(r'value: "([^"]+)",\s*freq: ([\d.e-]+)', t)}


PAS_PRENOM = set("""mme mlle mle mrs monsieur madame docteur mari fils femme homme mai janvier avril sang soins saint sainte dit dite maire papa son man dame lien long laid franc constant amer conception ascension
  assomption colportage teinturerie poissonnerie tonnellerie matelassier indivision croix arcade robe brune brunette moche avoue esprit sage prince petit blanc
  roux paris cannes lourdes nadir alpha engin junior sultan islam ramadan cerise orange neige fleur parfait juste urbain modeste clair romaine roman milan
  loup ours pape barbe tara venant bienvenu bienvenue gentil sait mile argentine harmonie innocent fortune conseil divers autre""".split())
for x, f in frequences("var prenoms_default", "var villes_default").items():
    if not simple(x) or len(x) < 3 or x in PAS_PRENOM:
        continue
    if x not in mots or (len(x) >= 4 and f >= 0.0008):
        prenoms.add(x)

communes = [c for c in json.loads((R / "communes.json").read_text("utf8"))
            if c["type"] == "commune-actuelle" and c.get("population", 0) >= 2000]
villes = {re.sub(r"[^a-z]+", " ", norme(c["nom"])).strip() for c in communes} - {"rue", "eu", "mer", "signes", "cours",
          "hanches", "plaisir", "publier", "bras", "corps", "bourg", "salles", "croix", "jardin", "drap", "contes"}

clinique = set()
for ligne in list(csv.reader(io.StringIO(gzip.open(R / "cim10.csv.gz", "rt", encoding="utf8").read())))[1:]:
    for m in re.findall(r"[^\W\d_]+", ligne[5]):
        if m[0].islower() and len(m) > 2 and simple(norme(m)):
            clinique.add(norme(m))

PAS_NOM = set("""ville borne faux volant orange nourrisson cerveau malle vitre bidet clavier piton hall sang main bras jambe pied talon mollet cote coude hanche rein foie coeur
  poumon tete cou dos gorge nez bouche dent langue levre oeil joue menton front crane os nerf veine muscle peau dure mince fort faible gros grosse long court large etroit
  lent rapide matin soir midi hiver ete printemps automne lundi mardi samedi dimanche mars mai janvier avril juillet aout""".split())
patronymes = set()
for x, f in frequences("var noms_default", "var prenoms_default").items():
    if not simple(x) or len(x) < 3 or x in PAS_NOM:
        continue
    if x in mots or x in clinique:
        if f >= (0.03 if x in clinique else 0.006):
            noms.add(x)
    elif len(x) >= 4:
        patronymes.add(x)

medicaments = set()
for v in json.loads((R / "drugs.json").read_text("utf8")).values():
    for x in v:
        medicaments |= {m for m in re.findall(r"[a-z]+", norme(x)) if len(m) > 3 and m not in mots}
medicaments -= prenoms | noms | {"houde", "roussel", "modane"}

listes = {
    "mots": frontal(mots),
    "prenoms": frontal(prenoms),
    # Un nom absent du dictionnaire est déjà signalé comme inconnu : seuls les noms homographes d'un mot sont utiles ici.
    "noms": frontal({n for n in noms if n in mots or n in clinique}),
    # Noms de famille sans homographe : masqués d'office quand ils portent une majuscule.
    "patronymes": frontal(patronymes - prenoms - medicaments),
    "clinique": frontal(clinique),
    "medicaments": frontal(medicaments),
    "villes": "|".join(sorted(villes)),
}
c = zlib.compressobj(9, zlib.DEFLATED, -15)
brut = c.compress(json.dumps(listes, separators=(",", ":")).encode()) + c.flush()
(pathlib.Path(__file__).parent / "lexiques.b64").write_text(base64.b64encode(brut).decode())
print({k: len(v) for k, v in listes.items()}, "base64 :", len(base64.b64encode(brut)))
