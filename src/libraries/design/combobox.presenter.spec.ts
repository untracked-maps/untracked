import { BehaviorSubject, firstValueFrom, from, lastValueFrom, NEVER, of, ReplaySubject, Subject, take } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { activeOptionOf, type Combobox, type ComboboxEvent, comboboxOf, isExpanded, OPEN } from './combobox.presenter';

const OPTIONS: readonly string[] = ['first', 'second', 'third'];
const TYPED: ComboboxEvent = { kind: 'typed', text: 'th' };
const DOWN: ComboboxEvent = { kind: 'moved', step: 1 };
const UP: ComboboxEvent = { kind: 'moved', step: -1 };
const CLOSED: Combobox<string> = { text: '', open: false, active: -1, options: [] };

const comboboxAfter = (options: readonly string[], events: readonly ComboboxEvent[]): Promise<Combobox<string>> =>
  lastValueFrom(comboboxOf(of(options), from(events)));

describe('combobox', () => {
  it('starts empty and closed', async () => {
    expect(await lastValueFrom(comboboxOf(NEVER, NEVER).pipe(take(1)))).toEqual(CLOSED);
  });

  it('keeps the text typed', async () => {
    expect((await comboboxAfter(OPTIONS, [TYPED])).text).toBe('th');
  });

  it('opens once the visitor types', async () => {
    expect(isExpanded(await comboboxAfter(OPTIONS, [TYPED]))).toBe(true);
  });

  it('stays collapsed while there is no option', async () => {
    expect(isExpanded(await comboboxAfter([], [TYPED]))).toBe(false);
  });

  it('offers the options listed', async () => {
    expect((await comboboxAfter(OPTIONS, [TYPED])).options).toEqual(OPTIONS);
  });

  it('has no active option once the visitor types', async () => {
    expect(activeOptionOf(await comboboxAfter(OPTIONS, [TYPED]))).toBeUndefined();
  });
});

describe('combobox arrow keys', () => {
  it('make the first option active going down', async () => {
    expect(activeOptionOf(await comboboxAfter(OPTIONS, [TYPED, DOWN]))).toBe('first');
  });

  it('make the last option active going up', async () => {
    expect(activeOptionOf(await comboboxAfter(OPTIONS, [TYPED, UP]))).toBe('third');
  });

  it('move to the next option', async () => {
    expect(activeOptionOf(await comboboxAfter(OPTIONS, [TYPED, DOWN, DOWN]))).toBe('second');
  });

  it('move to the previous option', async () => {
    expect(activeOptionOf(await comboboxAfter(OPTIONS, [TYPED, UP, UP]))).toBe('second');
  });

  it('wrap from the last option to the first', async () => {
    expect(activeOptionOf(await comboboxAfter(OPTIONS, [TYPED, UP, DOWN]))).toBe('first');
  });

  it('wrap from the first option to the last', async () => {
    expect(activeOptionOf(await comboboxAfter(OPTIONS, [TYPED, DOWN, UP]))).toBe('third');
  });

  it('reopen a closed list on its first option', async () => {
    expect(activeOptionOf(await comboboxAfter(OPTIONS, [TYPED, DOWN, DOWN, { kind: 'closed' }, DOWN]))).toBe('first');
  });

  it('do nothing while there is no option', async () => {
    expect(await comboboxAfter([], [DOWN])).toEqual(CLOSED);
  });
});

describe('combobox once closed', () => {
  it('closes when the visitor dismisses it', async () => {
    expect(isExpanded(await comboboxAfter(OPTIONS, [TYPED, { kind: 'closed' }]))).toBe(false);
  });

  it('forgets the active option when closed', async () => {
    expect((await comboboxAfter(OPTIONS, [TYPED, DOWN, { kind: 'closed' }])).active).toBe(-1);
  });

  it('keeps the text when closed', async () => {
    expect((await comboboxAfter(OPTIONS, [TYPED, { kind: 'closed' }])).text).toBe('th');
  });

  it('shows the text of the chosen option', async () => {
    expect((await comboboxAfter(OPTIONS, [TYPED, { kind: 'chosen', text: 'second' }])).text).toBe('second');
  });

  it('closes once an option is chosen', async () => {
    expect(isExpanded(await comboboxAfter(OPTIONS, [TYPED, { kind: 'chosen', text: 'second' }]))).toBe(false);
  });

  it('has no active option once an option is chosen', async () => {
    expect(activeOptionOf(await comboboxAfter(OPTIONS, [TYPED, DOWN, { kind: 'chosen', text: 'second' }]))).toBeUndefined();
  });
});

describe('combobox when new options are listed', () => {
  it('forgets the active option', async () => {
    const options = new BehaviorSubject(OPTIONS);
    const events = new Subject<ComboboxEvent>();
    const latest = new ReplaySubject<Combobox<string>>(1);
    comboboxOf(options, events).subscribe(latest);
    events.next(TYPED);
    events.next(DOWN);

    options.next(OPTIONS);

    expect(activeOptionOf(await firstValueFrom(latest))).toBeUndefined();
  });
});

describe('combobox once the field gets the focus', () => {
  it('opens at once', async () => {
    expect((await comboboxAfter([], [OPEN])).open).toBe(true);
  });

  it('stays collapsed while there is no option', async () => {
    expect(isExpanded(await comboboxAfter([], [OPEN]))).toBe(false);
  });

  it('keeps the active option', async () => {
    expect(activeOptionOf(await comboboxAfter(OPTIONS, [TYPED, DOWN, OPEN]))).toBe('first');
  });

  it('expands again on the options listed before', async () => {
    expect(isExpanded(await comboboxAfter(OPTIONS, [TYPED, { kind: 'closed' }, OPEN]))).toBe(true);
  });
});
