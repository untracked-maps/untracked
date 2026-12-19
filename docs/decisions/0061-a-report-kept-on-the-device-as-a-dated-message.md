---
status: proposed
date: 2026-12-19
decision-makers:
  - oertio
---

# A report kept on the device as a dated message

## Context and Problem Statement

The visitor can tell the volunteers who keep the map that a place closed for good, closed for works, stands at the wrong spot, or something else (#444, step 70 of the rebuild plan, #46; the rules are the scenarios of the ability). A report is a message, not a change of the map, and needs no account. It stays simulated until the end of the plan: nothing may leave the device, and nothing may let the visitor believe that a volunteer will read it. Yet the sheet must recall the latest report for 30 days, and the points and badges of steps 72 and 73 will count reports.

What does the device keep, in what shape, and for how long?

## Decision Drivers

- The shape of data comes from a standard; a standard is never rewritten (decision 0012).
- Adapters translate external formats into the domain's value objects (decision 0013).
- The browser talks only to declared services (decision 0018).
- Abilities never import each other (decision 0006).
- What the first view does not use loads on demand.

## Considered Options

- Each report kept in `localStorage` as its reason, its message and schema.org's `dateCreated`, every report of a place kept 30 days
- Each report kept as an OpenStreetMap note, the format of a future real report
- Only the latest report of a place kept, a new one replacing it

## Decision Outcome

Chosen option: « Each report kept in `localStorage` as its reason, its message and schema.org's `dateCreated`, every report of a place kept 30 days », because the reason and the message are what the visitor said, `dateCreated` is the standard name of the date a thing was made, and keeping every report leaves steps 72 and 73 free to decide what counts.

A new ability of the places feature, `report-place`, holds the rules its scenarios state, and sends a report through its port. Its adapter keeps the reports under the `localStorage` key `untracked-reports`, checks each value it reads and forgets those of 30 days or more when a report is sent. The correction window of `correct-place` tells the route which reason was chosen; the route opens the report window, since an ability does not import another. The report window and the reminder of the sheet load when a sheet first opens.

### Consequences

- Good, because nothing leaves the device and the « Who sees what » page says what stays on it.
- Good, because a real report only replaces the adapter.
- Bad, because the device keeps every report of a place for 30 days, not only the one the sheet recalls.

### Confirmation

The scenarios of the ability prove its rules. The unit tests of the adapter prove what it keeps, forgets and refuses; the stories of the windows prove the choices, the message, the refusal and the thanks.

## Pros and Cons of the Options

### Each report kept as an OpenStreetMap note, the format of a future real report

- Good, because a real note would reuse it.
- Bad, because a note is a transfer format, a position and a text: the domain would hold it, against decision 0013, and lose the reason.

### Only the latest report of a place kept, a new one replacing it

- Good, because the device keeps less.
- Bad, because the points and badges of steps 72 and 73 would lose the former reports.

## More Information

- [The ability that reports a place](../../src/features/places/abilities/report-place/report-place.ability.md)
- [schema.org's dateCreated](https://schema.org/dateCreated)
