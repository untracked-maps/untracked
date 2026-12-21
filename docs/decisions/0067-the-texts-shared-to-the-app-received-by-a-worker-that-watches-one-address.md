---
status: proposed
date: 2026-12-21
decision-makers:
  - oertio
---

# The texts shared to the app received by a worker that watches one address

## Context and Problem Statement

The former app stood in the « Share » menu of Android once installed: a text shared to it came in the address of the page, so the host of the site received it. Step 75 of the rebuild plan (#460, #46) brings the feature back.

How does the installed app receive a shared text without the host of the site seeing it?

## Decision Drivers

- What a visitor shares stays on their device (decision 0018).
- No worker keeps files before the plan decides how a new version reaches the visitor (decision 0066).
- What the first view does not use loads on demand.

## Considered Options

- A form received by a worker that watches one address
- The text in the address of the page
- A worker that watches the whole site

## Decision Outcome

Chosen option: « A form received by a worker that watches one address », because the browser gives the text to the worker, on the device, and no other request of the app ever reaches that worker.

The manifest asks the phone to send what is shared as a form, to an address of the site that holds no page. A service worker registered for that address alone answers the form: it sends the browser to the page of the language, with the text after the « # » of the address, which no browser sends. An inline script, allowed by its hash (decision 0019), takes the text out of the address before the app starts, so that neither the entries of the history that the app writes nor what it reads from its address ever hold it.

The worker is registered when the app is installed, and at each opening of the installed app. It has no cache.

### Consequences

- Good, because the host of the site does not receive the text.
- Good, because the worker is never woken but by a share, so it can neither slow the app nor hold an old version of it.
- Good, because a visitor who does not install the app loads nothing of it.
- Bad, because a form shared while the browser holds no worker, once the visitor has cleared the data of the site, goes to the host, which has no page to answer it. « Who sees what » says so.
- Bad, because the history of the browser may record the address before the script cleans it.
- Neutral, because no worker of the whole site exists yet: a later one would be registered beside this one.

### Confirmation

The unit tests prove the answer of the worker and the address it watches. The journey of a shared place sends a real form to the built app, whose host has no such address, and sees the place open.

## Pros and Cons of the Options

### The text in the address of the page

- Good, because it needs no worker.
- Bad, because the host of the site receives each text.

### A worker that watches the whole site

- Good, because the framework registers it by itself.
- Bad, because every request of the app would wait for the worker to wake up.

## More Information

- [The ability that receives a shared text](../../src/features/installation/abilities/receive-share/receive-share.ability.md)
- [Web Share Target](https://w3c.github.io/web-share-target/)
- [Service Workers](https://www.w3.org/TR/service-workers/)

### History

- 2026-12-21, oertio: first writing.
