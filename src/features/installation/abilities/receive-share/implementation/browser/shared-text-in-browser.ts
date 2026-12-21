import { sharedTextIn } from '#libraries/share-target/share-target';
import type { ReceiveSharePorts } from '../../domain/receive-share';

const sharedTextInBrowser = (host: object, name: string): ReceiveSharePorts => ({
  sharedText: (): string | undefined => {
    const fragment: unknown = Reflect.get(host, name);
    return typeof fragment === 'string' ? sharedTextIn(fragment) : undefined;
  },
  forget: (): void => {
    Reflect.deleteProperty(host, name);
  }
});

export { sharedTextInBrowser };
