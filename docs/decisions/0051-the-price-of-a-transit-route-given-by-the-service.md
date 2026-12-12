---
status: proposed
date: 2026-12-12
decision-makers:
  - oertio
---

# The price of a transit route given by the service

## Context and Problem Statement

A visitor comparing the transit proposals reads what each costs, in single tickets at full fare (#374, step 59 of the rebuild plan, #46). The former app computed the price itself, from a profile of the fares of each city. Decision 0047 gave the route the shape of a MOTIS itinerary, and decision 0049 left to the service what it computes. MOTIS gives the fares of an itinerary in the shape of GTFS-Fares v2: products, each with an amount and an ISO 4217 currency, grouped by the transfers a ticket allows.

Who computes the price of a transit route, and what shape does it take in the domain?

## Decision Drivers

- The domain never rewrites what the service computes: adapters translate (decisions 0013 and 0049).
- A figure the service does not give is never made up.
- The shape of data comes from a standard (decision 0012).
- The fake service answers until lot J brings a real one; no new external service is called.
- What the first view does not use loads on demand.

## Considered Options

- One total price on the route, as the service gives it, translated by the adapter from GTFS-Fares v2
- The products and transfers of GTFS-Fares v2 in the domain, as MOTIS gives them
- The domain computes the price from a profile of the fares of each city, as the former app did

## Decision Outcome

Chosen option: « One total price on the route, as the service gives it, translated by the adapter from GTFS-Fares v2 », because the visitor reads one price per proposal: the domain needs the total, and the rules that combine tickets belong to the data of the network, not to the app.

A route carries an optional fare: an amount and its ISO 4217 currency, the two fields that GTFS-Fares v2 gives each fare product. It is the total of the single tickets at full fare that the route needs. A route without a fare shows no price; the domain computes none. An adapter of MOTIS reads its fare transfers, keeps the full fare single tickets, applies the rule of each transfer and adds their amounts. The fake service prices its routes by the rules of Île-de-France Mobilités for single tickets, loaded with it on demand. The currency is written as the locale of the visitor writes it.

### Consequences

- Good, because the domain shows what the route carries, and keeps one port.
- Good, because any network that publishes GTFS-Fares v2 is priced without a change of the domain.
- Bad, because the networks that publish no fares get no price: the adapter of lot J must check whether Île-de-France Mobilités publishes its fares in GTFS-Fares v2, and carry the rule of its single tickets otherwise.
- Bad, because the choice among the products of GTFS-Fares v2 (full fare, single ticket) is made by the adapter, out of the visitor's sight.
- Neutral, because the note under the proposals names the fares of Île-de-France Mobilités, which only the fake service and a service of that network give.

### Confirmation

The scenarios of the ability that finds a route prove that a proposal costs the price the service gives, or none. The unit tests of the fake service prove its single tickets of Île-de-France: one for the rail network with its transfers, one for the bus and the tram, one more each time the route leaves a network.

## Pros and Cons of the Options

### The products and transfers of GTFS-Fares v2 in the domain, as MOTIS gives them

- Good, because no information of the service is lost.
- Bad, because the domain would apply the rules of the transfers, a computation that belongs to the adapter of the service.
- Bad, because the domain would load products, media and rider categories that no screen shows.

### The domain computes the price from a profile of the fares of each city, as the former app did

- Good, because it prices a route of a service that gives no fares.
- Bad, because the domain computes a figure that belongs to the service, against decision 0049.
- Bad, because each city needs a profile kept by hand, out of date at each change of fares.

## More Information

- [The ability that finds a route](../../src/features/directions/abilities/find-route/find-route.ability.md)
- [MOTIS's plan endpoint](https://github.com/motis-project/motis/blob/master/openapi.yaml)
- [GTFS-Fares v2](https://gtfs.org/documentation/schedule/reference/#fare_productstxt)
