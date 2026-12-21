import { describe, expect, it } from 'vitest';
import { answerShares } from './share-worker';

const ADDRESS = 'https://maps.example/share/';

const answersTo = (fields: Readonly<Record<string, unknown>>): Promise<readonly Response[]> => {
  const worker = new EventTarget();
  const answers: Promise<Response>[] = [];
  const event = Object.assign(new Event('fetch'), {
    respondWith: (answer: Promise<Response>) => {
      answers.push(answer);
    },
    ...fields
  });
  answerShares(worker);
  worker.dispatchEvent(event);
  return Promise.all(answers);
};

const shareOf = (text: string): Request => {
  const form = new FormData();
  form.append('text', text);
  return new Request(ADDRESS, { method: 'POST', body: form });
};

describe('the worker that receives the shares', () => {
  it('answers a share itself', async () => {
    const [answer] = await answersTo({ request: shareOf('Louvre') });

    expect(answer?.headers.get('location')).toBe('https://maps.example/#shared=Louvre');
  });

  it('leaves every other request to the browser', async () => {
    expect(await answersTo({ request: new Request(ADDRESS) })).toEqual([]);
  });

  it('leaves an event without a request', async () => {
    expect(await answersTo({ request: { method: 'POST' } })).toEqual([]);
  });

  it('leaves an event that holds no request', async () => {
    expect(await answersTo({})).toEqual([]);
  });

  it('leaves an event that cannot be answered', async () => {
    expect(await answersTo({ request: shareOf('Louvre'), respondWith: undefined })).toEqual([]);
  });
});
