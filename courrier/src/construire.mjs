// Assemble la page autonome : node courrier/src/construire.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const lire = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
const script = '\n' + lire('moteur.js').replace(/^export /gm, '') + '\n' + lire('interface.js');
if (/<\/script/i.test(script)) throw new Error('Balise de fin de script dans le code.');
const empreinte = 'sha256-' + createHash('sha256').update(script).digest('base64');
const page = lire('page.html').replace('%%EMPREINTE%%', () => empreinte).replace('%%LEXIQUES%%', () => lire('lexiques.b64').trim()).replace('%%SCRIPT%%', () => script);
writeFileSync(new URL('../pseudonymiseur.html', import.meta.url), page);
console.log('pseudonymiseur.html :', Math.round(page.length / 1024), 'Ko');
