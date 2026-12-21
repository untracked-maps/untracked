---
status: proposed
date: 2026-12-21
decision-makers:
  - oertio
---

# The app installed from a manifest and icons drawn at build, without a service worker

## Context and Problem Statement

Step 75 of the rebuild plan (#460, #46) lets a visitor install the app, as the former app did. Each browser installs its own way, some cannot, and most say nothing of it.

How does the app become installable, how does it know what the browser can do, and what does it keep on the device to choose when to remind?

## Decision Drivers

- What can be generated is never committed (decision 0021).
- The shape of data comes from a standard (decision 0012).
- The app keeps nothing about its visitor but on their device, and says so (decision 0018).
- What the first view does not use loads on demand.

## Considered Options

- A web app manifest and icons drawn at build, without a service worker
- The same with a service worker that keeps the app for use without a network
- Icons committed as images

## Decision Outcome

Chosen option: « A web app manifest and icons drawn at build, without a service worker », because Chromium no longer asks for a service worker to offer the installation, and a worker that keeps files would add a second cache to update before step 76 decides how a new version reaches the visitor.

### The manifest and the icons

One library holds the drawing of the former app as rows of pixels and draws the SVG of the tab and the PNG files with sharp. Another writes one W3C manifest for each language: the same `id` and `scope`, so that they are one app, and the `start_url` of the language. All are prerendered.

### What the browser can do

Chromium announces the installation with an event. An inline script, allowed by its hash (decision 0019), keeps that event when it comes before the app has started. No standard tells the other browsers apart, so an adapter reads the user agent, on the device only.

### What the device keeps

What decides when to remind stays in the local storage, checked when it is read (decision 0013). The installed app asks the browser to keep its data through the Storage standard, but in Firefox, which would ask the visitor.

### The whole screen

The page asks for the whole screen of an iPhone, clock included, so every element at an edge of the screen counts the safe area.

### Consequences

- Good, because no image is committed and one drawing gives every icon.
- Good, because the first view loads neither the steps nor the reminder.
- Bad, because the user agent may lie or change: a browser taken for another is told steps that do not match its menus.
- Bad, because the installed app does not open without a network, and nothing says it does.
- Bad, because an installed app stays bound to its address: the address must be final before the first real visitor.

### Confirmation

The scenarios of both abilities prove the rules; the unit tests prove the browsers told apart, the manifest and the icons; the stories prove the windows and cards. Chromium reports no installability error on the built app and announces the installation.

## Pros and Cons of the Options

### The same with a service worker that keeps the app for use without a network

- Good, because the app would open without a network.
- Bad, because an old version could stay in place without the visitor knowing, before step 76 handles new versions.

### Icons committed as images

- Good, because no library draws them.
- Bad, because four images would have to be redone by hand at each change of the drawing.

## More Information

- [The ability that installs the app](../../src/features/installation/abilities/install-app/install-app.ability.md)
- [The ability that reminds to install it](../../src/features/installation/abilities/remind-to-install/remind-to-install.ability.md)
- [Web Application Manifest](https://www.w3.org/TR/appmanifest/)
- [The install criteria of Chrome](https://developer.chrome.com/blog/update-install-criteria)

### History

- 2026-12-21, oertio: first writing.
