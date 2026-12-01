# Feature: Credit the map

> The map is drawn from OpenStreetMap's data, served by OpenFreeMap in the
> OpenMapTiles schema: their credit shows on the map when it opens. On a
> narrow screen, where it takes room from the map, it folds away once the
> visitor moves the map, as MapLibre's own credit does; « About this map »
> keeps every credit.

## Rule: The credit shows until the visitor moves the map

### Scenario: The map has just opened

- Given the visitor has not moved the map yet
- Then the credit of the map is shown

### Scenario: The visitor moves the map

- Given the visitor has not moved the map yet
- When the visitor pans the map
- Then the credit of the map is folded away

### Scenario: The credit does not come back

- Given the visitor has not moved the map yet
- When the visitor pans the map
- And the visitor pans the map
- Then the credit of the map is folded away
