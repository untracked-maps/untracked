---
status: proposed
date: 2026-12-14
decision-makers:
  - oertio
---

# A mode without route, or without answer, told alone

## Context and Problem Statement

The directions ask the service a route for each of the four modes at once (decision 0047). Until now, the port answered at least one itinerary, and a failure of the service ended the directions as a whole: one mode that failed took the three others with it. The former app told each mode apart: no route found, or no answer from the service (#391, step 61 of the rebuild plan, #46).

How does the port say that it found no route, and how does the domain tell a mode that failed from one that found nothing?

## Decision Drivers

- The shape of data comes from the service's own answer, as MOTIS gives it (decisions 0012 and 0047).
- The domain never rewrites what the service computes: adapters translate (decisions 0013 and 0049).
- The outcome of one mode does not depend on the others.
- The fake service answers until lot J brings a real one; no new external service is called.

## Considered Options

- An empty list of itineraries for no route, an error for no answer, both told per mode by the domain
- A value of its own in the port for each outcome
- No route and no answer told alike

## Decision Outcome

Chosen option: « An empty list of itineraries for no route, an error for no answer, both told per mode by the domain », because a plan of MOTIS answers an empty list of itineraries when it finds none, and a failed request is an error of the call: the adapter of lot J then translates nothing.

The port answers a list of itineraries that may be empty. The domain reads an empty list as no route, and any error of the call, the loading of the fake engine included, as no answer; it keeps either one for that mode alone, beside the routes of the other modes, and asks that mode again on its own. The [scenarios of the ability](../../src/features/directions/abilities/find-route/find-route.ability.md) state what the visitor reads and asks.

### Consequences

- Good, because the failure of one call stays the failure of one mode.
- Good, because the shape of the port is the shape of MOTIS's answer.
- Bad, because the domain cannot tell why a call failed: a network that is down, a service that is down and a request it refused read the same.
- Neutral, because the published fake service never fails: it finds no route by transit beyond its network, and the failures are proven by the tests.

### Confirmation

The scenarios of the ability that finds a route prove that a mode without route, or without answer, is told alone, and that asking again asks that mode only. The unit tests of the fake service prove when it finds no route.

## Pros and Cons of the Options

### A value of its own in the port for each outcome

- Good, because every outcome is a value the type checker follows.
- Bad, because the adapter of lot J would translate an error into a value the service does not give.

### No route and no answer told alike

- Good, because the domain keeps one outcome fewer.
- Bad, because an error of the call and an answer without itinerary are different facts of the service, and the domain would lose one.
