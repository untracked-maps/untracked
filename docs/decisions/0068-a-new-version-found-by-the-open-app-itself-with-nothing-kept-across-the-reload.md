---
status: proposed
date: 2026-12-22
decision-makers:
  - oertio
---

# A new version found by the open app itself, with nothing kept across the reload

## Context and Problem Statement

A visitor keeps the app open while a new version is published. The host then serves only the files of the new version: whatever the open app has not loaded yet is gone. Step 76 of the rebuild plan (#465, #46) brings back the reload and the offer of the former app.

How does an open app learn of a new version, and reach it safely, on a static host?

## Decision Drivers

- No state is lost by a reload, and no code is needed for each window to be restored.
- A reload never repeats without end, whatever the host answers.
- No service is contacted but the site itself (decision 0018).
- What the first view does not use loads on demand.

## Considered Options

- The version file of SvelteKit, and a reload that keeps nothing but the address
- The version file of SvelteKit, and the open windows restored after the reload
- A service worker that holds the old version until the new one is ready

## Decision Outcome

Chosen option: « The version file of SvelteKit, and a reload that keeps nothing but the address », because the framework already publishes that file with each build, and an app that only reloads when nothing is at stake has no state to carry over.

When the app proposes the new version, and when it does not, is the matter of the scenarios of the ability. The architecture holds four points:

- **The guard against a loop is in the tab**: it remembers the versions it has left by itself. A browser that refuses to remember counts as having done so.
- **The site is asked before a reload that the visitor wants**, so that an app that runs is never exchanged for an error page of the browser.
- **The watch survives the failure it reports**: a missing file may end the other streams of the page, so the offer has its own subscription and takes a failed input for a map in use.
- **An app that cannot start is recovered by an inline script**, allowed by its hash (decision 0019), since none of its files can be relied on. It stays active until the page is mounted, and reloads only once the page of the site no longer names the missing file.

### Consequences

- Good, because a window added later needs nothing more than to be known as open.
- Good, because the recovery ends by itself: it needs a page that has changed.
- Bad, because each release proposes an update to each open app: releases will have to be grouped once the app has visitors.
- Bad, because the time a new version takes to be seen depends on the cache of the host, which the app does not control.
- Neutral, because the use of the app without network is left to step 52.

### Confirmation

The scenarios of the ability play the rules in virtual time, and run the inline script itself. The unit tests cover the use case and its adapter.

## Pros and Cons of the Options

### The version file of SvelteKit, and the open windows restored after the reload

- Good, because the visitor could update at any moment.
- Bad, because each window would need its own way to be kept, and one forgotten loses what was typed.

### A service worker that holds the old version until the new one is ready

- Good, because no file of the old version is ever missing.
- Bad, because a worker of the whole site comes with the use without network, which the plan decides at step 52 (decision 0066).

## More Information

- [The ability that updates the app](../../src/features/updates/abilities/update-app/update-app.ability.md)
- [Version detection in SvelteKit](https://svelte.dev/docs/kit/configuration#version)
- [Load error handling in Vite](https://vite.dev/guide/build#load-error-handling)

### History

- 2026-12-22, oertio: first writing.
