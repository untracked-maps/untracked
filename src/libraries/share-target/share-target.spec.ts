import { describe, expect, it } from 'vitest';
import { answerToShare, sharedTextIn, shareScope, shareTarget } from './share-target';

const formOf = (fields: Readonly<Record<string, string>>): FormData => {
  const form = new FormData();
  return Object.entries(fields).reduce((filled, [name, value]) => {
    filled.append(name, value);
    return filled;
  }, form);
};

const answered = (fields: Readonly<Record<string, string>>, page = 'fr'): Promise<Response> =>
  answerToShare(new Request(`https://maps.example/base/share/${page}`, { method: 'POST', body: formOf(fields) }));

const addressAfter = async (fields: Readonly<Record<string, string>>, page?: string): Promise<string | null> =>
  (await answered(fields, page)).headers.get('location');

const textAfter = async (fields: Readonly<Record<string, string>>): Promise<string | undefined> =>
  sharedTextIn(new URL((await addressAfter(fields)) ?? '').hash.slice(1));

describe('what the manifest says of a share', () => {
  it('sends it as a form, never in an address', () => {
    expect(shareTarget('/base/', '/base/fr')).toEqual({
      action: '/base/share/fr',
      method: 'POST',
      enctype: 'multipart/form-data',
      params: { title: 'title', text: 'text', url: 'url' }
    });
  });

  it('sends it under the folder of the shares in the first language', () => {
    expect(shareTarget('/base/', '/base/')).toHaveProperty('action', shareScope('/base/'));
  });
});

describe('the answer to a share', () => {
  it('opens the page after a form', async () => {
    expect(await answered({ text: 'Louvre' })).toHaveProperty('status', 303);
  });

  it('opens the page of the language, with the text after the address', async () => {
    expect(await addressAfter({ text: 'Louvre' })).toBe('https://maps.example/base/fr#shared=Louvre');
  });

  it('opens the page of a site whose own address holds the same word', async () => {
    const request = new Request('https://maps.example/share/map/share/fr', { method: 'POST', body: formOf({}) });

    expect((await answerToShare(request)).headers.get('location')).toBe('https://maps.example/share/map/fr');
  });

  it('opens the page of the first language', async () => {
    expect(await addressAfter({ text: 'Louvre' }, '')).toBe('https://maps.example/base/#shared=Louvre');
  });

  it('opens the page alone when nothing is shared', async () => {
    expect(await addressAfter({ title: ' ' })).toBe('https://maps.example/base/fr');
  });
});

describe('the text of a share', () => {
  it('keeps its accents, its marks and its links', async () => {
    expect(await textAfter({ text: 'Café & Cie #1 + 2 https://a.example/?q=b&c=d' })).toBe(
      'Café & Cie #1 + 2 https://a.example/?q=b&c=d'
    );
  });

  it('holds its title, its text and its link, in that order', async () => {
    expect(await textAfter({ url: 'https://a.example', text: 'Rivoli', title: 'Louvre' })).toBe(
      'Louvre Rivoli https://a.example'
    );
  });

  it('does not repeat a title that the text holds', async () => {
    expect(await textAfter({ title: 'Louvre', text: 'Louvre, Paris' })).toBe('Louvre, Paris');
  });

  it('does not repeat a link that is also the text', async () => {
    expect(await textAfter({ text: 'https://a.example', url: 'https://a.example' })).toBe('https://a.example');
  });

  it('is on one line', async () => {
    expect(await textAfter({ text: ' Louvre\n\nParis ' })).toBe('Louvre Paris');
  });

  it('is none in another address', () => {
    expect(sharedTextIn('map=17/48.86/2.33')).toBeUndefined();
  });
});
