import { SHARED_TEXT_KEY } from '#libraries/share-target/share-target';

const SHARED_FRAGMENT = 'sharedFragment';

const SHARED_TEXT_BEFORE_START: string = `if (location.hash.startsWith('#${SHARED_TEXT_KEY}=')) { globalThis.${SHARED_FRAGMENT} = location.hash.slice(1); history.replaceState(null, '', location.pathname); }`;

export { SHARED_FRAGMENT, SHARED_TEXT_BEFORE_START };
