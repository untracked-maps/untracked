---
status: proposed
date: 2026-12-17
decision-makers:
  - oertio
---

# The reviews of a place in the shape of schema.org

## Context and Problem Statement

A visitor reads, on the sheet of a place, what other visitors thought of it: the average of their ratings, how many reviews it has, and each review with its rating, text, nickname, month and photos (#429, step 66 of the rebuild plan, #46). The former app read them from Mangrove, an open review service whose reviews are signed tokens under CC BY 4.0. Until the end of the plan, the review service is simulated: no review of a real service is shown, and no new external service is called.

Where do the reviews come from, who computes the average, and what shape do they take in the domain?

## Decision Drivers

- The shape of data comes from a standard (decision 0012); adapters translate external formats (decision 0013).
- The domain never computes a figure the service gives (decisions 0049 to 0053).
- What the first view does not use loads on demand.

## Considered Options

- schema.org's `Review` and `AggregateRating`, the average and the count given by the service
- Mangrove's review tokens in the domain, the average computed by the domain
- A shape of our own, made for the screen

## Decision Outcome

Chosen option: « schema.org's `Review` and `AggregateRating`, the average and the count given by the service », because schema.org is the vocabulary that the web uses to publish reviews, that review services can map to, and that holds every field the sheet shows.

A port gives the reviews of an opened place: an `AggregateRating` (`ratingValue`, `reviewCount`) and a list of `Review` (`reviewRating.ratingValue`, `datePublished`, optional `reviewBody`, `author.name` and `image`), field names as schema.org names them, written in the domain like the other standards it holds. The domain keeps the average and the count of the service, and computes neither. The fake review service is computed in the page from the identifier of the place, and loads on demand with the use case and the section, on the first opened sheet. The rules of what the sheet shows are the scenarios of the ability.

### Consequences

- Good, because the adapter of a real service, Mangrove or another, translates into a shape that does not change.
- Good, because the view of the domain carries what a future list needs to apply the rules of the ability.
- Bad, because schema.org's `Review` has no field for the language of a review nor for its signature: a real adapter must carry them apart if a screen needs them.
- Bad, because a real service that gives no average makes the adapter compute it.

### Confirmation

The scenarios of the ability that shows the reviews prove the rating is the service's, the order, the absence of reviews and the rule of the 3 reviews. The unit tests of the fake service prove what it gives.

## Pros and Cons of the Options

### Mangrove's review tokens in the domain, the average computed by the domain

- Good, because it matches the service of the former app.
- Bad, because the domain would hold the format of one service, against decision 0013.
- Bad, because the domain would compute the average, a figure that belongs to the service.

### A shape of our own, made for the screen

- Good, because it is the smallest.
- Bad, because it follows no standard, against decision 0012.

## More Information

- [The ability that shows the reviews](../../src/features/places/abilities/show-reviews/show-reviews.ability.md)
- [schema.org's Review](https://schema.org/Review)
- [schema.org's AggregateRating](https://schema.org/AggregateRating)
- [Mangrove](https://mangrove.reviews)
