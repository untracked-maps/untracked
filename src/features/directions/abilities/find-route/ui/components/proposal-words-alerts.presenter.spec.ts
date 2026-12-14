import { describe, expect, it } from 'vitest';
import { proposalWords } from './proposal-words.presenter';

const { alerts } = proposalWords;

describe('the titles and causes of the traffic alerts', () => {
  it('title an interrupted line', () => {
    expect(alerts.titles.interrupted('')).toBe('No service');
  });

  it('title a stop not served', () => {
    expect(alerts.titles['not-served']('Square Fleuri')).toBe('Square Fleuri not served');
  });

  it('title a disrupted line', () => {
    expect(alerts.titles.disrupted('')).toBe('Disrupted service');
  });

  it('title a lift out of order', () => {
    expect(alerts.titles.accessibility('')).toBe('Lift out of order');
  });

  it('name the cause of an alert', () => {
    expect(alerts.causes.get('CONSTRUCTION')?.()).toBe('Works');
  });
});

describe('the details of the traffic alerts', () => {
  it('name a cause at a stop', () => {
    expect(alerts.causeAt('Works', 'Square Fleuri')).toBe('Works, at Square Fleuri');
  });

  it('name a stop alone', () => {
    expect(alerts.atStop('Square Fleuri')).toBe('At Square Fleuri');
  });

  it('end on a day', () => {
    expect(alerts.untilDay('19 Dec')).toBe('until 19 Dec');
  });

  it('end at a time', () => {
    expect(alerts.untilTime('12:30')).toBe('until 12:30');
  });

  it('fold one more message', () => {
    expect(alerts.more(1)).toBe('1 more message');
  });

  it('fold several more messages', () => {
    expect(alerts.more(3)).toBe('3 more messages');
  });
});

describe('the warnings of the traffic alerts', () => {
  it('warn of an interrupted line', () => {
    expect(alerts.warnings.interrupted('Metro 22', '')).toBe('Metro 22: no service');
  });

  it('warn of a stop not served', () => {
    expect(alerts.warnings['not-served']('Metro 22', 'Square Fleuri')).toBe('Metro 22: Square Fleuri not served');
  });

  it('warn of a disrupted line', () => {
    expect(alerts.warnings.disrupted('Metro 22', '')).toBe('Metro 22: disrupted service');
  });
});
