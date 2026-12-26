import { describe, expect, it } from 'vitest';
import { type CucumberMessage, type Examples, outlinesWithoutExamples, type Scenario } from './outlines-without-examples';

const FILLED: Examples = { tableBody: [{}] };

const EMPTY: Examples = { tableBody: [] };

const scenario = (keyword: string, examples: readonly Examples[]): Scenario => ({
  keyword,
  name: 'told <told>',
  location: { line: 7 },
  examples
});

const featureOf = (children: NonNullable<CucumberMessage['gherkinDocument']>['feature']): CucumberMessage => ({
  gherkinDocument: { uri: 'x.ability.md', feature: children }
});

describe('outlines without examples', () => {
  it('lists an outline whose examples hold no row, with its location', () => {
    expect(outlinesWithoutExamples([featureOf({ children: [{ scenario: scenario('Scenario Outline', [EMPTY]) }] })])).toEqual([
      'x.ability.md:7 told <told>'
    ]);
  });

  it('lists an outline under a rule', () => {
    expect(
      outlinesWithoutExamples([
        featureOf({ children: [{ rule: { children: [{ scenario: scenario('Scenario Outline', [EMPTY]) }] } }] })
      ])
    ).toEqual(['x.ability.md:7 told <told>']);
  });

  it('lists an outline that has one table of examples without a row beside a filled one', () => {
    expect(
      outlinesWithoutExamples([featureOf({ children: [{ scenario: scenario('Scenario Outline', [FILLED, EMPTY]) }] })])
    ).toEqual(['x.ability.md:7 told <told>']);
  });

  it('lists an outline that has no examples at all', () => {
    expect(outlinesWithoutExamples([featureOf({ children: [{ scenario: scenario('Scenario Outline', []) }] })])).toEqual([
      'x.ability.md:7 told <told>'
    ]);
  });

  it('lists a template, the other name of an outline, that has no examples at all', () => {
    expect(outlinesWithoutExamples([featureOf({ children: [{ scenario: scenario('Scenario Template', []) }] })])).toEqual([
      'x.ability.md:7 told <told>'
    ]);
  });

  it('leaves out an outline whose examples hold a row', () => {
    expect(outlinesWithoutExamples([featureOf({ children: [{ scenario: scenario('Scenario Outline', [FILLED]) }] })])).toEqual(
      []
    );
  });

  it('leaves out a plain scenario', () => {
    expect(outlinesWithoutExamples([featureOf({ children: [{ scenario: scenario('Scenario', []) }] })])).toEqual([]);
  });

  it('leaves out a background', () => {
    expect(outlinesWithoutExamples([featureOf({ children: [{}] })])).toEqual([]);
  });

  it('leaves out a document without a feature', () => {
    expect(outlinesWithoutExamples([featureOf(undefined)])).toEqual([]);
  });

  it('leaves out the messages that are not a document', () => {
    expect(outlinesWithoutExamples([{}])).toEqual([]);
  });
});
