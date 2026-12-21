---
status: proposed
date: 2026-12-21
decision-makers:
  - oertio
---

# The day of the places given by a schema.org Dataset served with them

## Context and Problem Statement

Step 74 of the rebuild plan (#458, #46) completes « About this map ». Next to OpenStreetMap, the main source of the places, it says on which day the places were last brought up to date, as the former app did. The product owner wants the texts written as the app will show them once the real data is plugged in, so the day cannot be written in a message: it belongs to the data, which a dedicated project will produce (decision 0002).

Where does the app read that day, in what shape, and when?

## Decision Drivers

- The shape of data comes from a standard (decision 0012).
- Adapters check every external data when they read it (decision 0013).
- The browser talks only to declared services (decision 0018); the site itself is one.
- What the first view does not use loads on demand.

## Considered Options

- A schema.org `Dataset` served next to the places, its `dateModified` read when « About this map » first opens
- The day written in each file of places
- The day of the build of the app

## Decision Outcome

Chosen option: « A schema.org `Dataset` served next to the places, its `dateModified` read when « About this map » first opens », because schema.org describes a set of data and its last change in one standard object, which the data project can publish without touching the files of places.

### The ability

The about feature gets an ability, `date-the-places`: its use case turns the openings of « About this map » into the day of the places, asking its port once, at the first opening, and keeping the answer. A file without a day, with a day that is not a calendar date, or that does not answer gives no day; the scenarios of the ability hold these rules.

### The file

The site serves `/data/dataset.json`, prerendered like the other files of the fake places, with a fixed day. The adapter reads it with `fetch` and keeps only an ISO 8601 calendar date that exists, such as `2026-12-14`.

### Loading

« About this map » now loads its content, with the presenter of the day, only when it opens: the start-up of every page no longer carries it.

### Consequences

- Good, because plugging in the real data changes the file, not a text.
- Good, because the first view asks nothing more.
- Bad, because the day is known only once one small file is read, after the first opening.

### Confirmation

The scenarios of the ability prove the rules; the unit tests of the domain and of the adapter prove what is asked, kept and refused; the stories of « About this map » prove how the day is written.

## Pros and Cons of the Options

### The day written in each file of places

- Good, because no file is added.
- Bad, because « About this map » would load every place to read one day.

### The day of the build of the app

- Good, because nothing is read.
- Bad, because the app is built far more often than the data changes: the day would lie.

## More Information

- [The ability that dates the places](../../src/features/about/abilities/date-the-places/date-the-places.ability.md)
- [schema.org Dataset](https://schema.org/Dataset)

### History

- 2026-12-21, oertio: first writing.
