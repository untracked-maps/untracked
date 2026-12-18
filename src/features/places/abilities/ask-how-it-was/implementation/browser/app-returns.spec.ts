import { firstValueFrom, last, map, take } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { appReturns } from './app-returns';

type Page = EventTarget & { visibilityState: DocumentVisibilityState };

const VISIBLE: DocumentVisibilityState = 'visible';

const pageShown = (): Page => Object.assign(new EventTarget(), { visibilityState: VISIBLE });

const shown = (page: Page, state: DocumentVisibilityState): void => {
  page.visibilityState = state;
  page.dispatchEvent(new Event('visibilitychange'));
};

describe('the returns to the app', () => {
  it('count the opening of the app', async () => {
    expect(await firstValueFrom(appReturns(pageShown()))).toBeUndefined();
  });

  it('count the page shown again, not hidden', async () => {
    const page = pageShown();
    const returned = firstValueFrom(
      appReturns(page).pipe(
        take(2),
        last(),
        map(() => page.visibilityState)
      )
    );
    shown(page, 'hidden');
    shown(page, 'visible');

    expect(await returned).toBe('visible');
  });
});
