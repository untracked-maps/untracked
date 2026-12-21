import { answerToShare } from './share-target';

type Asked = Event & {
  readonly request: Request;
  readonly respondWith: (answer: Promise<Response>) => void;
};

const isAsked = (event: Event): event is Asked =>
  'request' in event && event.request instanceof Request && 'respondWith' in event && typeof event.respondWith === 'function';

const answerShares = (worker: EventTarget): void =>
  worker.addEventListener('fetch', (event) => {
    if (isAsked(event) && event.request.method === 'POST') {
      event.respondWith(answerToShare(event.request));
    }
  });

export { answerShares };
