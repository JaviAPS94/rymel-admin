/**
 * Código de tipos y subtipos de producto: formato y sugerencia automática.
 *
 * El back aplica la misma regla de formato
 * (`project-back/src/modules/type/catalog-code.ts`) y es quien decide la
 * unicidad; aquí solo se adelanta el aviso.
 */

/** Sin guiones: el guion separa los segmentos de la referencia SAP. */
export const CATALOG_CODE_PATTERN = /^[A-Z0-9]{1,10}$/;
export const CATALOG_CODE_MAX = 10;
export const CATALOG_CODE_MESSAGE =
  'De 1 a 10 caracteres, solo letras A–Z y dígitos';

/** Palabras de enlace que no aportan letra al código. */
const STOPWORDS = new Set(['con', 'de', 'del', 'el', 'la', 'los', 'las', 'y', 'para', 'clase']);

/** A quién pertenece ya un código, para nombrarlo en el aviso. */
export interface CodeOwner {
  label: string;
  deleted: boolean;
}

/** Error local del código, antes de ir al back. */
export const codeError = (code: string, owner: CodeOwner | undefined): string | undefined => {
  if (!code) return 'El código es obligatorio';
  if (!CATALOG_CODE_PATTERN.test(code)) return CATALOG_CODE_MESSAGE;
  if (owner) {
    return `${code} ya es de «${owner.label}»${owner.deleted ? ' (borrado; se puede restaurar)' : ''}`;
  }
  return undefined;
};

const stripAccents = (text: string): string =>
  text.normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Lo que se escribe en el campo de código: mayúsculas, sin tildes ni símbolos. */
export const normalizeCodeInput = (text: string): string =>
  stripAccents(text).toUpperCase().replace(/[^A-Z0-9]/g, '');

const wordsOf = (name: string): string[] =>
  stripAccents(name).trim().split(/\s+/).filter(Boolean);

const same = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase();

const significant = (words: string[]): string[] =>
  words.filter((word) => !STOPWORDS.has(word.toLowerCase()));

/** Una sigla o una letra suelta en mayúsculas (`TC`, `H`, `220`) va entera. */
const isAcronym = (word: string): boolean => word === word.toUpperCase();

/** `prefix` son las primeras palabras de `words`, y no todas. */
const isStrictPrefix = (prefix: string[], words: string[]): boolean =>
  prefix.length > 0 &&
  prefix.length < words.length &&
  prefix.every((word, index) => same(word, words[index]));

export interface CodeSibling {
  name: string;
  code: string;
}

/**
 * El hermano cuyo nombre es el comienzo más largo de `name`: «Pedestal Radial»
 * para «Pedestal Radial Antifraude». Sirve para heredar su código y su tipo de
 * diseño.
 */
export const prefixSibling = <T extends CodeSibling>(name: string, siblings: T[]): T | null => {
  const words = wordsOf(name);
  let best: T | null = null;
  let bestLength = 0;
  for (const sibling of siblings) {
    const siblingWords = wordsOf(sibling.name);
    if (isStrictPrefix(siblingWords, words) && siblingWords.length > bestLength) {
      best = sibling;
      bestLength = siblingWords.length;
    }
  }
  return best;
};

/**
 * Abreviaturas que ya usan los hermanos: si «Convencional» es `CV` y
 * «Convencional Antifraude» es `CVAF`, «antifraude» se abrevia `AF`.
 */
const learnedAbbreviations = (siblings: CodeSibling[]): Map<string, string> => {
  const learned = new Map<string, string>();
  for (const sibling of siblings) {
    const words = wordsOf(sibling.name);
    for (const prefix of siblings) {
      const prefixWords = wordsOf(prefix.name);
      if (!isStrictPrefix(prefixWords, words)) continue;
      if (!sibling.code.startsWith(prefix.code)) continue;
      const tail = significant(words.slice(prefixWords.length)).join(' ').toLowerCase();
      const abbreviation = sibling.code.slice(prefix.code.length);
      if (tail && abbreviation && !learned.has(tail)) learned.set(tail, abbreviation);
    }
  }
  return learned;
};

/** Sin nada que aprender: una palabra da dos letras; varias, sus iniciales. */
const fromWords = (words: string[]): string => {
  if (words.length === 1) {
    return isAcronym(words[0]) ? words[0] : words[0].slice(0, 2);
  }
  return words.map((word) => (isAcronym(word) ? word : word[0])).join('');
};

/** El menor dígito al final que deja el código libre (`CVAF` → `CVAF2`). */
const firstFree = (code: string, taken: Set<string>): string => {
  if (!taken.has(code)) return code;
  for (let n = 2; ; n++) {
    const suffix = String(n);
    const candidate = code.slice(0, CATALOG_CODE_MAX - suffix.length) + suffix;
    if (!taken.has(candidate)) return candidate;
  }
};

/**
 * Sugerencia de código para `name`.
 *
 * - `siblings`: los subtipos del mismo tipo (vacío para un tipo). De ellos se
 *   hereda el código del hermano prefijo y las abreviaturas ya usadas.
 * - `takenCodes`: todos los códigos ocupados, borrados incluidos.
 *
 * Medida sobre los 28 subtipos reales prediciendo cada uno con los otros 27:
 * acierta 22 (ver `catalogCode.spec.ts`).
 */
export const suggestCode = (
  name: string,
  siblings: CodeSibling[],
  takenCodes: Iterable<string>,
): string => {
  const words = wordsOf(name);
  if (words.length === 0) return '';

  const prefix = prefixSibling(name, siblings);
  const rest = significant(prefix ? words.slice(wordsOf(prefix.name).length) : words);
  const learned = learnedAbbreviations(siblings).get(rest.join(' ').toLowerCase());

  let code: string;
  if (prefix) {
    code = prefix.code + (learned ?? (rest.length ? fromWords(rest) : ''));
  } else {
    code = fromWords(rest.length ? rest : words);
  }

  const normalized = normalizeCodeInput(code).slice(0, CATALOG_CODE_MAX);
  if (!normalized) return '';
  const taken = new Set([...takenCodes].map((taken) => taken.toUpperCase()));
  return firstFree(normalized, taken);
};
