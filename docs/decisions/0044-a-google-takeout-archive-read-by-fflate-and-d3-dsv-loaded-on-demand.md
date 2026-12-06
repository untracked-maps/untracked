---
status: proposed
date: 2026-12-06
decision-makers:
  - oertio
  - marc-gavanier
---

# A Google Takeout archive read by fflate and d3-dsv, loaded on demand

## Context and Problem Statement

A visitor brings the places they saved in Google Maps into the app (#332). Google gives them only through Takeout: a ZIP archive holding one CSV table per list and GeoJSON files for the starred and labelled places. The app reads the archive in the browser, and nothing leaves the device. What it reads then goes through the arrival and the merge of a transfer ([0042](0042-the-qr-code-of-a-transfer-drawn-by-a-small-encoder-loaded-on-demand.md)).

The archive comes from anywhere the visitor picks a file: it may be damaged, or built to exhaust the device, as a ZIP bomb whose few kilobytes inflate to gigabytes. The shape of external data comes from a standard, and a standard is never rewritten but imported from the library that implements it ([0012](0012-the-shape-of-external-data-comes-from-a-standard.md)). The Content Security Policy allows no script but the site's own ([0019](0019-a-strict-content-security-policy-built-from-hashes.md)).

What reads the archive and its tables, how is a hostile archive stopped, and when is the code loaded?

## Decision Drivers

- A standard implemented by a maintained library, or by the browser itself.
- Robustness against a hostile archive: its size, the number of its entries, a ZIP bomb.
- The weight added, minified and compressed, and nothing added to the start-up of the map page.
- The Content Security Policy, which refuses a worker built from a Blob.

## Considered Options

- fflate's synchronous unzip, filtered by the sizes the archive declares, and d3-dsv for the tables
- The browser's DecompressionStream behind a reader of ZIP of the app's own
- zip.js
- fflate's asynchronous unzip, in workers
- Papa Parse for the tables

## Decision Outcome

Chosen option: « fflate's synchronous unzip, filtered by the sizes the archive declares, and d3-dsv for the tables », because fflate implements the ZIP format of PKWARE's APPNOTE and the DEFLATE of RFC 1951 in plain JavaScript, maintained and without dependency, a kilobyte lighter than its asynchronous form and twenty-five times lighter than zip.js; and d3-dsv implements the CSV of RFC 4180, which the tables of Takeout follow, six times lighter than Papa Parse.

### A hostile archive is stopped before it is inflated

The archive's central directory declares each entry's size once inflated. Before inflating anything, the app refuses an archive of more than 10,000 entries or whose declared sizes add up to more than 100 MB, the limit already set on the file chosen. fflate then inflates each entry into a buffer of the size declared, and stops there: an entry that lies about its size is cut, never grown, so a ZIP bomb costs the device no more than its declaration allows. An archive refused, or that fflate cannot read, is told to the visitor as a file that could not be read.

### Loaded at the first gesture that needs it

Both libraries are imported only when the visitor chooses a file to import, each in a chunk of its own with a size cap of its own, as the libraries of a backup have ([0043](0043-a-backup-locked-by-a-key-derived-by-argon2id-and-sealed-by-aes-gcm.md)). Reading is synchronous: an archive of saved places weighs a few hundred kilobytes.

### Consequences

- Good, because the map page loads none of it at start-up, and a visitor who never imports never loads it.
- Good, because a ZIP bomb, an archive of countless entries or a damaged archive is refused before it costs the device memory.
- Good, because the Content Security Policy is unchanged.
- Bad, because the code loaded on demand grows by the libraries, 2,734 B and 1,080 B in the app's build.
- Bad, because a synchronous read holds the page while it runs: an archive near 100 MB could freeze it for a moment, where workers would not.
- Neutral, because d3-dsv holds a reader of rows into objects compiled with the Function constructor, which the Content Security Policy would refuse: the app reads rows as arrays, which never call it.
- Neutral, because an encrypted archive, which fflate does not read, is refused as unreadable; Takeout does not encrypt its archives.

### Confirmation

A size cap on each library's chunk fails the build if it grows. The unit tests read an archive and the files taken out of it, refuse a file that is no archive, an archive declaring more than the limit, an archive of too many entries, and cut an entry that declares less than it holds.

## Pros and Cons of the Options

Measured on 2026-12-06: what the app imports, bundled alone by esbuild, minified and compressed with gzip. In the app's build, fflate's chunk weighs 2,734 B and d3-dsv's 1,080 B.

| Option | Standard | Compressed | Maintenance |
| --- | --- | --- | --- |
| fflate 0.8.3, synchronous unzip | APPNOTE, RFC 1951 | 2,767 B | MIT, no dependency, May 2026 |
| fflate 0.8.3, asynchronous unzip | APPNOTE, RFC 1951 | 3,807 B | MIT, no dependency, May 2026 |
| zip.js 2.25.1 | APPNOTE, RFC 1951 | 71,845 B | BSD-3-Clause, no dependency, November 2026 |
| DecompressionStream and a reader of the app's own | RFC 1951 only | the reader of the app's own | the browser and the app |
| d3-dsv 3.0.2 | RFC 4180 | 1,139 B | ISC, November 2026 |
| Papa Parse 5.7.1 | RFC 4180 | 7,347 B | MIT, no dependency, November 2026 |

### The browser's DecompressionStream

Weightless for DEFLATE, and its output can be counted as it streams. But it inflates a stream, not an archive: the headers, the central directory and the sizes of the ZIP format would be read by code of the app's own, a rewrite of the standard that decision 0012 refuses.

### zip.js

Complete, streaming, and maintained, but twenty-five times heavier than fflate for what the app reads, and its workers built from a Blob are refused by the Content Security Policy unless disabled.

### fflate's asynchronous unzip

Inflates in workers, without holding the page, but builds them from a Blob, which the Content Security Policy refuses; and it weighs a kilobyte more.

### Papa Parse

Detects the separator and streams large files, which Takeout's small tables need not, at six times the weight of d3-dsv.

## More Information

- [The ability that imports places from Google Maps](../../src/features/my-places/abilities/import-places/import-places.ability.md)
- [PKWARE's APPNOTE, the ZIP format](https://pkware.cachefly.net/webdocs/casestudies/APPNOTE.TXT)
- [RFC 1951, DEFLATE](https://www.rfc-editor.org/rfc/rfc1951.html)
- [RFC 4180, CSV](https://www.rfc-editor.org/rfc/rfc4180.html)
- [fflate](https://github.com/101arrowz/fflate)
- [d3-dsv](https://github.com/d3/d3-dsv)
- [zip.js](https://github.com/gildas-lormeau/zip.js)
