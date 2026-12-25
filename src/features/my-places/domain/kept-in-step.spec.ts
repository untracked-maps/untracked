import { concat, type Observable, of, Subject, throwError } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { keptInStep } from './kept-in-step';

type Names = readonly string[];

type Device = {
  readonly read: () => Names;
  readonly write: (names: Names) => void;
};

type Tab = {
  readonly add: (name: string) => void;
  readonly shown: () => readonly Names[];
  readonly elsewhere: Subject<void>;
};

const deviceKeeping = (first: Names): Device => {
  const kept = new Map([['names', first]]);
  return {
    read: () => kept.get('names') ?? [],
    write: (names): void => {
      kept.set('names', names);
    }
  };
};

const keepOn =
  (device: Device) =>
  (names: Names): Observable<void> => {
    device.write(names);
    return of(undefined);
  };

const refuse = (): Observable<void> => throwError(() => new Error('Full.'));

const tabOn = (
  stored: () => Observable<Names>,
  store: (names: Names) => Observable<void>,
  edits: Subject<string> = new Subject()
): Tab => {
  const elsewhere = new Subject<void>();
  const shown: Names[] = [];
  keptInStep<Names, Names, string>(
    {
      stored,
      store,
      first: [],
      keptOf: (names) => names,
      refreshed: (_, names) => names,
      edited: (names, name) => [...names, ...(name === '' ? [] : [name])],
      refused: (names, name) => [...names, `${name} refused`]
    },
    { edits, elsewhere }
  ).subscribe((names) => {
    shown.push(names);
  });
  return { add: (name): void => edits.next(name), shown: () => shown, elsewhere };
};

const tabKeepingOn = (device: Device): Tab => tabOn(() => of(device.read()), keepOn(device));

describe('what two tabs keep on the same device', () => {
  it('holds the changes of both, even when a tab was not told of the other', () => {
    const device = deviceKeeping([]);
    const first = tabKeepingOn(device);
    const second = tabKeepingOn(device);
    first.add('Musées');
    second.add('Restos');
    first.add('Bars');
    expect(device.read()).toStrictEqual(['Musées', 'Restos', 'Bars']);
  });

  it('shows in a tab as soon as it is told of the other', () => {
    const device = deviceKeeping([]);
    const tab = tabKeepingOn(device);
    device.write(['Musées']);
    tab.elsewhere.next();
    expect(tab.shown()).toStrictEqual([[], ['Musées']]);
  });

  it('shows once when nothing changed on the device', () => {
    const tab = tabKeepingOn(deviceKeeping(['Musées']));
    tab.elsewhere.next();
    expect(tab.shown()).toStrictEqual([['Musées']]);
  });

  it('forgets what the other tab took out', () => {
    const device = deviceKeeping([]);
    const tab = tabKeepingOn(device);
    tab.add('Musées');
    device.write([]);
    tab.add('Bars');
    expect(device.read()).toStrictEqual(['Bars']);
  });
});

describe('what a tab shows when the device fails', () => {
  it('says which change the device refuses', () => {
    const tab = tabOn(() => of(['Restos']), refuse);
    tab.add('Musées');
    expect(tab.shown()).toStrictEqual([['Restos'], ['Restos', 'Musées refused']]);
  });

  it('refuses nothing when the change changes nothing', () => {
    const tab = tabOn(() => of(['Restos']), refuse);
    tab.add('');
    expect(tab.shown().at(-1)).toStrictEqual(['Restos']);
  });

  it('never makes a refused change later', () => {
    const device = deviceKeeping([]);
    const answers = [refuse, keepOn(device)].values();
    const tab = tabOn(
      () => of(device.read()),
      (names) => (answers.next().value ?? keepOn(device))(names)
    );
    tab.add('Musées');
    device.write(['Restos']);
    tab.elsewhere.next();
    tab.add('Bars');
    expect(device.read()).toStrictEqual(['Restos', 'Bars']);
  });

  it('starts empty when the device cannot be read', () => {
    expect(
      tabOn(
        () => throwError(() => new Error('Locked.')),
        () => of(undefined)
      ).shown()
    ).toStrictEqual([[]]);
  });

  it('says which change is refused when the device cannot be read', () => {
    const tab = tabOn(() => throwError(() => new Error('Locked.')), refuse);
    tab.add('Musées');
    expect(tab.shown().at(-1)).toStrictEqual(['Musées refused']);
  });

  it('starts from the first places the device gives', () => {
    const tab = tabOn(() => concat(of(['Musées']), of(['Restos'])), refuse);
    expect(tab.shown()).toStrictEqual([['Musées']]);
  });
});

describe('a change asked while another one is being shown', () => {
  it('comes after it', () => {
    const device = deviceKeeping([]);
    const edits = new Subject<string>();
    const tab = tabOn(
      () => of(device.read()),
      (names) => {
        if (names.length === 1) {
          edits.next('Bars');
        }
        return keepOn(device)(names);
      },
      edits
    );
    tab.add('Musées');
    expect(device.read()).toStrictEqual(['Musées', 'Bars']);
  });
});
