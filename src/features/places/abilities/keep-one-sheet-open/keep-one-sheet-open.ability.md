# Feature: Keep one sheet open

> The sheet of a place, the card of a spot touched on the map and the
> sheet of a district share the bottom of the screen: opening one closes
> the others, and the map knows whether one of them is open.

## Rule: Opening a sheet closes the others first

### Scenario: Opening a place closes the spot, then the district

- When the visitor opens the sheet of a place
- Then the sheets are closed, then opened, in this order
  | spot |
  | district |
  | place |

### Scenario: Touching a spot closes the place, then the district

- When the visitor opens the card of a spot
- Then the sheets are closed, then opened, in this order
  | place |
  | district |
  | spot |

### Scenario: Opening a district closes the place, then the spot

- When the visitor opens the sheet of a district
- Then the sheets are closed, then opened, in this order
  | place |
  | spot |
  | district |

## Rule: Closing the sheets closes them all

### Scenario: The map is touched away from any sheet

- When the visitor closes the sheets
- Then the sheets are closed, then opened, in this order
  | place |
  | district |
  | spot |

## Rule: A sheet is open while one of the three is not closed

### Scenario: Nothing is open

- Given the sheet of a place is "closed", the card of a spot "none" and the sheet of a district "closed"
- Then the map knows that no sheet is open

### Scenario: A place being loaded counts as open

- Given the sheet of a place is "loading", the card of a spot "none" and the sheet of a district "closed"
- Then the map knows that a sheet is open

### Scenario: A spot looked at counts as open

- Given the sheet of a place is "closed", the card of a spot "looking" and the sheet of a district "closed"
- Then the map knows that a sheet is open

### Scenario: A district counts as open

- Given the sheet of a place is "closed", the card of a spot "none" and the sheet of a district "open"
- Then the map knows that a sheet is open
