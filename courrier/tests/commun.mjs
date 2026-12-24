import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import * as M from '../src/moteur.js';
const b64 = readFileSync(new URL('../src/lexiques.b64', import.meta.url), 'utf8');
export const lex = M.decoderLexiques(JSON.parse(inflateRawSync(Buffer.from(b64, 'base64')).toString()));
export const vide = () => ({ ignorer: new Set(), masquer: [] });
export function analyse(texte, identite = {}, decisions = vide(), reg = M.nouveauRegistre(), options) {
  const docs = (Array.isArray(texte) ? texte : [texte]).map((t, i) => ({ id: i, titre: 'Doc ' + (i + 1), texte: t }));
  const r = M.analyser(docs, identite, decisions, reg, lex, options);
  return { ...r, reg, sortie: M.pseudonymiser(r), corps: M.pseudonymiser(r).split('===\n').slice(1).join('===\n') };
}
export { M as moteur };
