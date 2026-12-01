import { describe, expect, it } from 'vitest';
import ABBREVIATIONS from './abbreviations.json' with { type: 'json' };
import NICKNAMES from './nicknames.json' with { type: 'json' };
import { indexedWordsOf, queryWordsOf, significantWordCountOf } from './words';

const STOP_WORDS = [
  'a',
  'and',
  'au',
  'aux',
  'd',
  'de',
  'des',
  'du',
  'en',
  'et',
  'l',
  'la',
  'le',
  'les',
  'of',
  'paris',
  'sure',
  'the'
];

describe('words of a query', () => {
  it('are the significant words typed', () => {
    expect(queryWordsOf('Musée du Louvre')).toEqual(['musee', 'louvre']);
  });

  it.each(STOP_WORDS)('leave out the stop word "%s"', (stop) => {
    expect(queryWordsOf(`orsay ${stop}`)).toEqual(['orsay']);
  });

  it('keep every word when all of them are stop words', () => {
    expect(queryWordsOf('Le Paris')).toEqual(['le', 'paris']);
  });

  it('are none for a blank query', () => {
    expect(queryWordsOf('  ')).toEqual([]);
  });
});

describe('words typed short', () => {
  it('spell out an abbreviation', () => {
    expect(queryWordsOf('st germain')).toEqual(['saint', 'germain']);
  });

  it('spell out an abbreviation of two words', () => {
    expect(queryWordsOf('nd de lorette')).toEqual(['notre', 'dame', 'lorette']);
  });

  it('spell out a nickname', () => {
    expect(queryWordsOf('bk')).toEqual(['burger', 'king']);
  });

  it('keep a word that is no abbreviation', () => {
    expect(queryWordsOf('bvd')).toEqual(['bvd']);
  });

  it('spell out every abbreviation and every nickname', () => {
    expect(Object.keys({ ...ABBREVIATIONS, ...NICKNAMES }).filter((short) => queryWordsOf(short)[0] === short)).toEqual([]);
  });
});

describe('significant word count of a name', () => {
  it('counts the words that are not stop words', () => {
    expect(significantWordCountOf('Gare de Lyon')).toBe(2);
  });

  it('is at least one', () => {
    expect(significantWordCountOf('Les Halles de Paris')).toBe(1);
  });

  it('counts the spelt-out words of an abbreviation', () => {
    expect(significantWordCountOf('ND de Lorette')).toBe(3);
  });

  it('is one for a name made of stop words only', () => {
    expect(significantWordCountOf('Le')).toBe(1);
  });
});

describe('indexed words of a name', () => {
  it('are the words of the name', () => {
    expect(indexedWordsOf('Gare de Lyon')).toEqual(['gare', 'de', 'lyon']);
  });

  it('add the word an elided letter is glued to', () => {
    expect(indexedWordsOf("Musée d'Orsay")).toEqual(['musee', 'd', 'orsay', 'dorsay']);
  });

  it('do not glue a longer word to the next one', () => {
    expect(indexedWordsOf('Le Grand Palais')).toEqual(['le', 'grand', 'palais']);
  });

  it('do not glue a last letter to anything', () => {
    expect(indexedWordsOf('Vitamine C')).toEqual(['vitamine', 'c']);
  });

  it('add the spelt-out words of an abbreviation', () => {
    expect(indexedWordsOf('St Germain')).toEqual(['st', 'germain', 'saint']);
  });

  it('add the spelt-out words of a nickname', () => {
    expect(indexedWordsOf('Mcdo')).toEqual(['mcdo', 'mcdonald']);
  });

  it('list each word once', () => {
    expect(indexedWordsOf('Bar Bar')).toEqual(['bar']);
  });
});
