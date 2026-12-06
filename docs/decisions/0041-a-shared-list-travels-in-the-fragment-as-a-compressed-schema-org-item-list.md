---
status: proposed
date: 2026-12-06
decision-makers:
  - oertio
  - marc-gavanier
---

# A shared list travels in the fragment as a compressed schema.org item list

## Context and Problem Statement

A visitor shares one of their lists of places with someone else (#322). The app is static and has no server of its own ([0002](0002-a-static-client-app-reading-map-data-from-outside-behind-ports.md)), and the browser talks only to declared services ([0018](0018-the-browser-talks-only-to-declared-services.md)). The places saved from the online search exist nowhere but on the visitor's device, so the link must carry them whole; the places of the app need only their identifier. A link sent by a messaging app may be cut on the way, and the receiver must then refuse it rather than add half a list.

Where does the list travel, in which shape, and how is a cut link detected?

## Decision Drivers

- No server, and no service that sees the list.
- A shape that comes from a standard ([0012](0012-the-shape-of-external-data-comes-from-a-standard.md)), checked when it is read ([0013](0013-adapters-translate-external-formats-into-a-domain-of-value-objects.md)).
- A link short enough for a messaging app, with no library added to the bundle.
- A cut or garbled link refused whole.

## Considered Options

- A schema.org `ItemList` of `Place`, compressed with the browser's raw deflate and written in base64url after the `#`
- A GeoJSON `FeatureCollection` in the same envelope
- The list stored by a service, the link holding only its key
- The JSON written as it is after the `#`, without compression

## Decision Outcome

Chosen option: « A schema.org `ItemList` of `Place`, compressed with the browser's raw deflate and written in base64url after the `#` ». The fragment never leaves the browser, so no server, the site's included, sees the list. schema.org describes a named list of places with an identifier, a name, a position, a type and a postal address, which is what a list holds; a place of the app is written with its identifier alone. The browser's `CompressionStream` compresses without a library, and a deflate stream cut short fails to decompress, which detects a link cut on the way without a checksum of our own. Every field read is checked against the domain's sets of pictograms and colours, and any doubt refuses the whole list.

### Consequences

- Good, because the list is read and written without any network request, and the Content Security Policy is unchanged.
- Good, because a cut or garbled link fails as a whole, never as a partial list.
- Bad, because a long list gives a long link: no cap is set, and a messaging app may refuse or cut a very long one, which the receiver then refuses.
- Bad, because the pictogram and the colour are not schema.org properties: they are written beside them, under names of the app.
- Bad, because the address is written in the domain's postal address, whose street and house number stay apart where schema.org joins them in one street address.
- Neutral, because base64url is written over the browser's base 64 by hand: the typed arrays' own base64url encoding is not yet widely available in browsers, and can replace it once it is.
- Neutral, because the fragment holds either a view of the map or a list: the list replaces the view once shared, and leaves the address once added or closed.
- Neutral, because a transfer of every list and shortcut to another device (#325) takes the same envelope under a key of its own: an `ItemList` of the lists, the favourites marked by their identifier, beside an `ItemList` of the shortcuts, each a `ListItem` whose item is a place; a transfer is refused as a whole as a list is.

### Confirmation

The unit tests of the adapter read back each list written, and refuse a link cut, garbled, or holding a field outside the domain's sets; the scenarios of the abilities cover what the receiver adds.

## Pros and Cons of the Options

### A GeoJSON `FeatureCollection` in the same envelope

An international standard for positions, but a place of the app, sent without its position, needs a geometry of `null`, which the project's lint forbids, and GeoJSON has no property for a list's name or a place's address.

### The list stored by a service, the link holding only its key

Short links, but a service would see every list shared, against [0018](0018-the-browser-talks-only-to-declared-services.md), and the app has no server ([0002](0002-a-static-client-app-reading-map-data-from-outside-behind-ports.md)).

### The JSON written as it is after the `#`

No compression code, but percent-encoding makes the link about three times longer, and a cut link may still parse into a shorter list.

## More Information

- [The ability that shares a list](../../src/features/my-places/abilities/share-list/share-list.ability.md)
- [The ability that adds a list received](../../src/features/my-places/abilities/save-place/save-place.ability.md)
