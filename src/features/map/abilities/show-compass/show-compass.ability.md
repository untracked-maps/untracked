# Feature: Show the compass

> A map turned or tilted by two fingers, or by the right button of a mouse,
> is hard to read, and hard to put straight by hand. The compass shows where
> north is, and puts the map straight in one press.

## Rule: The compass shows only on a map that is turned or tilted

### Scenario: The map is straight

- Given a flat map with north up
- Then the visitor sees no compass

### Scenario: The visitor turns the map

- Given a flat map with north up
- When the visitor turns the map by 40 degrees
- Then the visitor sees the compass

### Scenario: The visitor tilts the map

- Given a flat map with north up
- When the visitor tilts the map by 30 degrees
- Then the visitor sees the compass

## Rule: The compass puts north back up and the map flat

### Scenario: The visitor presses the compass

- Given a flat map with north up
- When the visitor turns the map by 40 degrees
- And the visitor tilts the map by 30 degrees
- And the visitor presses the compass
- Then the map is flat with north up
- And the visitor sees no compass

## Rule: The guidance turns the map itself, without a compass

### Scenario: The visitor is guided

- Given a flat map with north up
- When the visitor turns the map by 40 degrees
- And the guidance takes the map over
- Then the visitor sees no compass
