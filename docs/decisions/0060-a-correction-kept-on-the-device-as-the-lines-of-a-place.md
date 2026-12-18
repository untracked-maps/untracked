---
status: proposed
date: 2026-12-18
decision-makers:
  - oertio
---

# A correction kept on the device as the lines of a place

## Context and Problem Statement

The visitor can correct a place from its sheet: its name, its address, its website, its phone, its terrace and its wheelchair access (#438, step 69 of the rebuild plan, #46; the rules are the scenarios of the ability). The OpenStreetMap account stays simulated until the end of the plan: nothing may leave the device, and nothing may let the visitor believe a correction reached OpenStreetMap. Yet the sheet must show the corrected values at once, for 7 days, as the former app did, and the sign-in must leave the app and come back to the confirmation, as a real OpenStreetMap sign-in will. A phone typed in any form must be checked and written in one form.

What does the device keep, in what shape, how does the sheet show it, and what checks a phone?

## Decision Drivers

- The shape of data comes from a standard; a standard is never rewritten (decision 0012).
- Adapters translate external formats into the domain's value objects (decision 0013).
- The browser talks only to declared services (decision 0018).
- What the first view does not use loads on demand.

## Considered Options

- Each correction kept in `localStorage` as the changed lines, dated by schema.org's `dateModified`, laid over the place when its sheet opens; phones checked by libphonenumber-js
- Each correction kept as OpenStreetMap tags, the format of a future changeset
- The places file rewritten on the device with the corrected values

## Decision Outcome

Chosen option: « Each correction kept in `localStorage` as the changed lines, dated by schema.org's `dateModified`, laid over the place when its sheet opens; phones checked by libphonenumber-js », because the lines are what the visitor changed and what the sheet shows, `dateModified` is the standard name of the date of a change, and the phone library implements E.164, the international standard of phone numbers.

A new ability of the places feature, `correct-place`, checks each typed line, keeps only what differs from the place, and sends a correction through its port; a correction of the same place replaces the former one line by line. The simulated OpenStreetMap adapter keeps the corrections under the `localStorage` key `untracked-corrections`, the trial account under `untracked-openstreetmap-account`, and the correction being written under the `sessionStorage` key `untracked-correction-draft` while the visitor signs in on a page of the site itself; it checks each value it reads. One fake place, set in `src/configuration`, answers with a conflict. The route lays a correction younger than 7 days over the opened place, so the sheet, its title and the save window show it, and renames the place in Mes lieux. The search and the map keep reading the places file. libphonenumber-js joins the packages a domain may import, with its smallest metadata; it loads only when a phone is checked. The ability, its adapter and its window load when a sheet first opens.

### Consequences

- Good, because nothing leaves the device and the « Who sees what » page says what stays on it.
- Good, because the sign-in leaves the page and comes back as a real one will, so the real account only replaces the adapter.
- Bad, because the search, the map and a shared link still show the former name, as in the former app.
- Bad, because a correction is shown for 7 days only, then the place takes back its values: no real map takes over.
- Bad, because the phone library weighs about 29 kB compressed, loaded on demand.

### Confirmation

The scenarios of the ability prove what is checked, kept, sent once, refused without account, and shown for 7 days. The unit tests of the adapter prove what it keeps and refuses; the stories of the window prove the editing, the confirmation, the conflict and the thanks.

## Pros and Cons of the Options

### Each correction kept as OpenStreetMap tags, the format of a future changeset

- Good, because a real changeset would reuse it.
- Bad, because OpenStreetMap's tags are a transfer format: the domain would hold them, against decision 0013.

### The places file rewritten on the device with the corrected values

- Good, because the search and the map would show the new name.
- Bad, because the whole places file would be copied for one line, and the copy would outlive the 7 days.

## More Information

- [The ability that corrects a place](../../src/features/places/abilities/correct-place/correct-place.ability.md)
- [schema.org's dateModified](https://schema.org/dateModified)
- [libphonenumber-js](https://github.com/catamphetamine/libphonenumber-js)
