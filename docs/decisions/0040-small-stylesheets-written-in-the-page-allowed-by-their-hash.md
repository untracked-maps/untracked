---
status: proposed
date: 2026-12-24
decision-makers:
  - oertio
  - marc-gavanier
---

# Small stylesheets written in the page, allowed by their hash

## Context and Problem Statement

SvelteKit links in each page the stylesheet of every component the page may load, on demand included ([0022](0022-what-the-first-view-does-not-need-loaded-on-demand.md)), so that a component shows styled as soon as it loads. Each linked stylesheet blocks the first paint until it arrives. Step 36 (#290) added two of them, the lists of « Mes lieux » and the form of a new list, and Lighthouse measured, three times each, the largest contentful paint of `/fr` at 1 514 to 1 518 ms against 1 372 ms on `main`, over the budget of 1 500 ms. The Content Security Policy allows no inline style beyond the exact text that needs it ([0019](0019-a-strict-content-security-policy-built-from-hashes.md)).

How does the first view keep its paint when each new component brings its own small stylesheet?

## Decision Drivers

- The largest contentful paint stays under its budget as components are added.
- No style runs in a page unless the site wrote it.
- No new rule to follow by hand when a component is written.

## Considered Options

- The stylesheets under 2 kB written in the page by SvelteKit, each allowed by its hash
- The stylesheets kept linked, and the budget of the largest paint raised
- The components loaded on demand grouped in one chunk, so that they share one stylesheet

## Decision Outcome

Chosen option: « The stylesheets under 2 kB written in the page by SvelteKit, each allowed by its hash », because writing the small stylesheets in the page brings the largest paint back under its budget, for no rule to follow by hand. Up to 1 kB, it went from 1 514 to 1 368 ms on `/fr` when « Mes lieux » came. With the fixes of #618 it was 1 519 ms again, and 1 215 ms once written up to 2 kB. SvelteKit's `inlineStyleThreshold` is 2 048 bytes; SvelteKit computes the hash of the styles it writes and adds it to `style-src`, as it does for the pre-paint scripts.

This amends [0019](0019-a-strict-content-security-policy-built-from-hashes.md) and [0024](0024-interface-built-on-native-elements-and-a-design-library-of-the-project.md): inline styles are allowed when SvelteKit writes them from the site's own stylesheets, by their hash, and only then. A `style` attribute and raw HTML stay forbidden.

### Consequences

- Good, because a small component adds no request before the first paint.
- Good, because the policy still allows only the exact text the site wrote.
- Bad, because the styles of components loaded on demand are sent with every page, and cached with it rather than on their own.
- Neutral, because a stylesheet over 2 kB is still linked: a large component still costs a request.

### Confirmation

Lighthouse measures the largest paint against its budget on each pull request, and the end-to-end journeys fail on any refusal of the Content Security Policy.

## Pros and Cons of the Options

### The stylesheets kept linked, and the budget of the largest paint raised

No change to the build, but every new component would push the paint a little later, and the budget with it.

### The components loaded on demand grouped in one chunk, so that they share one stylesheet

Tried with a group of Rolldown's code splitting: the group drew in the modules its components import, the design tokens and the dot of a list among them, which the first view needs, and the start-up code grew from 151,97 kB to 154,81 kB.

## More Information

### History

- 2026-12-04, oertio: first writing.
- 2026-12-24, oertio: the threshold raised from 1 kB to 2 kB.
