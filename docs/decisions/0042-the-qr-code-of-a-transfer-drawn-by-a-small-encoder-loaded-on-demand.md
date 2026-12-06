---
status: proposed
date: 2026-12-06
decision-makers:
  - oertio
  - marc-gavanier
---

# The QR code of a transfer drawn by a small encoder loaded on demand

## Context and Problem Statement

A visitor moves all their places to another device through one link (#325), which extends the link of a shared list ([0041](0041-a-shared-list-travels-in-the-fragment-as-a-compressed-schema-org-item-list.md)). The other device is often a phone in the visitor's hand, so the link is also shown as a QR code to scan. The QR code is a standard, ISO/IEC 18004; the shape of external data comes from a standard, and a standard is never rewritten but imported from the library that implements it ([0012](0012-the-shape-of-external-data-comes-from-a-standard.md)). The budgets of the map page left about a hundred bytes of script at start-up when the step began.

Which library encodes the QR code, and when is it loaded?

## Decision Drivers

- An implementation of ISO/IEC 18004, encoding only: the app never reads a QR code.
- The weight it adds, measured on the same link of 1,499 characters, minified and compressed.
- Maintenance: recent releases, tests, no dependency, a free licence.
- Nothing added to the start-up of the map page.

## Considered Options

- lean-qr, its « nano » build
- uqr
- qrcode-generator
- qr
- qrcode

## Decision Outcome

Chosen option: « lean-qr, its « nano » build », because it is the lightest of the encoders that implement ISO/IEC 18004, maintained, tested and free of dependencies, and its output is a grid of modules that the app draws itself as an SVG path, without a canvas or an image.

### Loaded at the first gesture that needs it

The library is imported only when the transfer window opens, in a chunk of its own with a size cap of its own, as the opening-hours library has. Its chunk measured 2.04 kB compressed when it was chosen. The window that holds the code is loaded on demand as well; the dialog itself, a component of the design library, stays in the page.

### The lowest error correction

The link is shown on a screen, not printed, so the code uses the lowest level of error correction, which keeps the grid smallest for a given link; the encoder raises the level when the grid has room left. A link longer than 1,500 characters is not drawn: its grid would be too dense to scan on a phone, and the visitor sends the link instead.

### Consequences

- Good, because the start-up of the map page carries no part of the encoder.
- Good, because the drawing is a single SVG path whose size follows the window, with a white quiet zone around it, legible in the dark theme.
- Bad, because the nano build has no options beyond the defaults: a later need, such as another mode or a mask chosen by hand, means the full build, about 1.6 kB heavier.
- Neutral, because the code was checked by decoding it with another library's decoder when it was chosen; the tests check the drawing of the modules, not the encoder.

### Confirmation

A size cap on the encoder's chunk fails the build if it grows; the story of the QR code checks that it is drawn as an image named for what it holds.

## Pros and Cons of the Options

Measured on the same link of 1,499 characters, minified and compressed with gzip, encoding only; every library gives the same grid of 129 modules.

| Library | Release | Compressed | Maintenance |
| --- | --- | --- | --- |
| lean-qr, « nano » | 2.7.4, September 2026 | 2,071 B | MIT, no dependency, automated tests |
| lean-qr, full | 2.7.4, September 2026 | 3,660 B | the same |
| uqr | 0.1.3, April 2026 | 3,878 B | MIT, a port of a reference encoder, version 0 |
| qr | 0.7.2, September 2026 | 6,624 B | MIT or Apache, a decoder included, which the app does not need |
| qrcode-generator | 2.0.4, August 2025 | 7,613 B | MIT, written before ES modules |
| qrcode | 1.5.4, August 2024 | 9,594 B | MIT, CommonJS, several dependencies |

### uqr

Light and drawn from a reference encoder, but nearly twice as heavy as the nano build and still in a version 0.

### qr

Maintained, but three times heavier, mostly for a decoder the app does not use.

### qrcode-generator and qrcode

Widely used, but three to five times heavier, and qrcode, last released in 2024, is written in CommonJS with dependencies.

## More Information

- [The ability that writes and reads a transfer](../../src/features/my-places/abilities/share-list/share-list.ability.md)
- [lean-qr](https://github.com/davidje13/lean-qr)
