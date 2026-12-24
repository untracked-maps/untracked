import { describe, expect, it } from 'vitest';
import { categoryNamedIn } from './category-words';

describe('an everyday word', () => {
  it.each([
    ['déjeuner', 'restaurants'],
    ['dîner', 'restaurants'],
    ['cafétéria', 'cafes'],
    ['verre', 'bars'],
    ['sandwich', 'fast-food'],
    ['viennoiseries', 'bakeries'],
    ['confiserie', 'chocolate'],
    ['bonbons', 'chocolate'],
    ['danser', 'nightclubs'],
    ['alimentaire', 'groceries'],
    ['charcuterie', 'butchers'],
    ['chaussures', 'clothes'],
    ['boutique', 'clothes'],
    ['livre', 'bookshops'],
    ['bd', 'bookshops'],
    ['journal', 'newsagents'],
    ['kiosque', 'newsagents'],
    ['cigarettes', 'newsagents'],
    ['fleur', 'florists'],
    ['bouquet', 'florists'],
    ['smartphone', 'phones'],
    ['réparation', 'phones'],
    ['impression', 'stationery'],
    ['disque', 'music'],
    ['vinyle', 'music'],
    ['argent', 'cash-machines'],
    ['liquide', 'cash-machines'],
    ['billet', 'cash-machines'],
    ['agence', 'banks'],
    ['bancaire', 'banks'],
    ['colis', 'post-offices'],
    ['lettre', 'post-offices'],
    ['cosmétiques', 'beauty'],
    ['manucure', 'beauty'],
    ['linge', 'laundries'],
    ['travailler', 'coworking'],
    ['pharma', 'pharmacies'],
    ['médicament', 'pharmacies'],
    ['urgence', 'hospitals'],
    ['clinique', 'hospitals'],
    ['chien', 'pet-shops'],
    ['chat', 'pet-shops'],
    ['expo', 'museums'],
    ['exposition', 'museums'],
    ['galerie', 'museums'],
    ['visite', 'monuments'],
    ['film', 'cinemas'],
    ['séance', 'cinemas'],
    ['spectacle', 'theatres'],
    ['pièce', 'theatres'],
    ['messe', 'places-of-worship'],
    ['enfants', 'playgrounds'],
    ['yoga', 'gyms'],
    ['escalade', 'gyms'],
    ['tombe', 'cemeteries'],
    ['transport', 'metro'],
    ['arrêt', 'metro'],
    ['vélib', 'bikes'],
    ['diesel', 'fuel'],
    ['pompe', 'fuel'],
    ['services', 'fuel'],
    ['électrique', 'charging'],
    ['sanisette', 'toilets'],
    ['auberge', 'hotels'],
    ['dormir', 'hotels']
  ])('names in "%s" the category that answers it', (query, category) => {
    expect(categoryNamedIn(query, [])).toEqual({ category });
  });

  it('goes with what it is asked for', () => {
    expect(categoryNamedIn('restaurant pour dîner', [])).toEqual({ category: 'restaurants' });
  });
});

describe('words that say more together', () => {
  it.each([
    ['bar à vin', 'bars'],
    ['Bars à vins', 'bars'],
    ['wine bar near me', 'bars'],
    ['movie theater', 'cinemas'],
    ['vin', 'wine'],
    ['theater', 'theatres']
  ])('name in "%s" one category', (query, category) => {
    expect(categoryNamedIn(query, [])).toEqual({ category });
  });

  it('are read with a moment', () => {
    expect(categoryNamedIn('bar à vin ouvert demain', [])).toEqual({ category: 'bars', when: { kind: 'day', daysAhead: 1 } });
  });

  it('name nothing run together', () => {
    expect(categoryNamedIn('barvin', [])).toBeUndefined();
  });

  it('name nothing with a word more', () => {
    expect(categoryNamedIn('bar à vin garcia', [])).toBeUndefined();
  });
});

describe('a diet or an access', () => {
  it.each(['végétarien', 'veggie', 'végétarien près de moi'])('names the restaurants without a category: "%s"', (query) => {
    expect(categoryNamedIn(query, [])).toEqual({ category: 'restaurants', criteria: ['vegetarian'] });
  });

  it('keeps the category typed', () => {
    expect(categoryNamedIn('boulangerie végétarienne', [])).toEqual({ category: 'bakeries', criteria: ['vegetarian'] });
  });

  it('names nothing with a word of no category', () => {
    expect(categoryNamedIn('veggie garcia', [])).toBeUndefined();
  });

  it.each(['végétalien', 'végétalienne', 'végétaliens', 'végétaliennes'])('is vegan in "%s"', (query) => {
    expect(categoryNamedIn(query, [])).toEqual({ category: 'restaurants', dish: 'vegan' });
  });

  it('is the wheelchair access in « pmr »', () => {
    expect(categoryNamedIn('musée pmr', [])).toEqual({ category: 'museums', criteria: ['wheelchair'] });
  });

  it('names nothing without a category when it is no diet', () => {
    expect(categoryNamedIn('pmr', [])).toBeUndefined();
  });
});
