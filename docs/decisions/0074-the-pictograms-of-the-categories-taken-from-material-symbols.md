---
status: proposed
date: 2026-12-27
decision-makers:
  - oertio
---

# The pictograms of the categories taken from Material Symbols

## Context and Problem Statement

Each category button under the search field bears a filled pictogram, in the colour of its category (#729, #734). The visitor can add any category to the row, so each one needs a drawing that tells it from the others. The pins of the map have pictograms, drawn for this app, but fewer than there are categories: several categories share one, and nine share the same bag.

Where do the pictograms of the categories come from, and when are they loaded?

## Decision Drivers

- A drawing of its own for each category, all in one style.
- A licence compatible with the AGPL ([0028](0028-dependencies-admitted-by-policy-and-licences-compatible-with-the-agpl.md)).
- No drawing of others copied into the repository.
- Little weight added to the start-up of the map page.

## Considered Options

- Material Symbols, as SVG files from a package
- The pictograms of the map pins
- Emojis

## Decision Outcome

Chosen option: « Material Symbols, as SVG files from a package », because it is the only one that gives nearly every category its own drawing in one style, the same on every device.

### Only the drawings used are bundled

Each drawing is imported by its name when the app is built, so that the rest of the collection never ships. None is written in the page: with the few of the original row, its compressed text outgrew what a server sends before the first acknowledgement, and the page showed a round trip later. Those few load as soon as the page runs, in a place kept for them; the others load together, once a visitor has added a category.

### Each drawing is evened by a scale and a thickening

The collection draws its symbols on one grid, but a filled envelope covers over three times the surface of a pair of glasses. The tables give each drawing the scale and the thickening that bring it close to the others, and a drawing too thin or reduced to a plain rectangle gives way to another of the collection.

### The licence is served by the site

The collection is under the Apache License 2.0, which asks for its text: the site serves the one of the package, and the page about the app leads to it.

### Consequences

- Good, because a category is recognised by its drawing, before its name is read.
- Good, because an update of the drawings comes as any update of a dependency.
- Bad, because the drawings of the original row, about 2 kB compressed, load on every visit and appear just after the names.
- Bad, because the button and the pins of a category can bear different drawings, though in the same colour.
- Bad, because a drawing added or updated has to be evened by hand.
- Neutral, because a category the collection lacks, such as cheese, is drawn in the app.

### Confirmation

The type of the tables fails the check when a category has no drawing; a story measures the share of its space that each drawing fills, and fails on one out of the common range; the size caps bound the code, and the cap on the time the page takes to show keeps the drawings out of it; the test of the licence texts reads the one of the package.

## Pros and Cons of the Options

### The pictograms of the map pins

Already in the app, and the same on the button and on the map. Several categories would bear the same drawing side by side in the row.

### Emojis

No weight and no licence. Each system draws its own, in colours that the app does not choose, and the product owner preferred simplified drawings.

## More Information

- [The licence texts served by the site](../../src/libraries/license-texts/)
- [Material Symbols](https://github.com/google/material-design-icons)
- [The package](https://github.com/marella/material-symbols)
