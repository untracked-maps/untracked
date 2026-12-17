---
status: proposed
date: 2026-12-17
decision-makers:
  - oertio
---

# A review published into the simulated service and kept on the device

## Context and Problem Statement

A visitor gives a review of a place: a rating, a text, a nickname and photos, all optional but the rating; then edits or deletes it (#432, step 67 of the rebuild plan, #46). The former app published it to Mangrove, an open review service. Until the end of the plan, the review service is simulated: no review leaves the device, and no new external service is called. The visitor still sees their review on the sheet, counted in the average, after a reload.

Where does the review go, in what shape, and how does the sheet learn it changed?

## Decision Drivers

- The shape of data comes from a standard (decision 0012); the reviews of a place take schema.org's shape (decision 0057).
- The domain never computes a figure the service gives (decision 0057).
- Nothing may let the visitor believe a review goes to a real service.
- What the first view does not use loads on demand.

## Considered Options

- A port that publishes and removes a schema.org `Review`, served by IndexedDB on the device
- The review kept in `localStorage`
- The review kept in memory only

## Decision Outcome

Chosen option: « A port that publishes and removes a schema.org `Review`, served by IndexedDB on the device », because IndexedDB keeps the photos, which `localStorage` limits to a few megabytes of text, and keeps the review after a reload, which memory does not.

A new ability, `review-place`, turns the visitor's asks, to publish a draft or to remove the review of a place, into states: idle, sending, published, removed or failed. The rules of the draft are the scenarios of the ability. Its ports publish a `Review` for a place, remove it, and give the day. The device adapter keeps one review per place in the IndexedDB database `untracked-reviews`, and checks each review it reads. The simulated service of the reviews gives the visitor's review apart from the others, and counts it in the average and the number of reviews, as a real service would. The ability that shows the reviews reloads a place once a review of it is published or removed. Photos are drawn again as JPEG, 1 600 pixels at most on their longest side, which drops their position, and are kept as data URLs. The window, its use case and its adapter load on the first opened sheet. The tests of the adapter run on `fake-indexeddb`, a dev dependency that implements IndexedDB in Node.

### Consequences

- Good, because the adapter of a real service replaces the device adapter behind the same port.
- Good, because the review and its photos stay on the device: the « Who sees what » page says so, and that clearing the site's data deletes them.
- Bad, because a review kept on one device is lost with its data, and the backup of Mes lieux does not carry it.
- Bad, because the simulated service, not the domain, adds the visitor's rating to the average: a real service must do it too.

### Confirmation

The scenarios of the ability that reviews a place prove the rules of the draft, the single ask and the failure. The scenarios of the ability that shows the reviews prove the visitor's review comes first, is counted, and invites no second review. The unit tests of the device adapter prove what it keeps, removes and refuses.

## Pros and Cons of the Options

### The review kept in `localStorage`

- Good, because it is synchronous and needs no dev dependency to test.
- Bad, because its few megabytes of text hold few photos.

### The review kept in memory only

- Good, because it is the smallest.
- Bad, because the review disappears on reload, unlike any published review.

## More Information

- [The ability that reviews a place](../../src/features/places/abilities/review-place/review-place.ability.md)
- [The ability that shows the reviews](../../src/features/places/abilities/show-reviews/show-reviews.ability.md)
