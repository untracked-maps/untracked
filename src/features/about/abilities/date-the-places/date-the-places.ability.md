# Feature: Date the places

> « About this map » says on which day the places of the map were last
> brought up to date. The day
> comes with the data of the places, described as a schema.org `Dataset`:
> its `dateModified`. The data is asked only once the visitor opens
> « About this map », and only once.

## Rule: The places are dated by their data

### Scenario: The data gives its day

- Given the data of the places was modified on "2026-12-14"
- When the visitor opens « About this map »
- Then the places are said to date from "2026-12-14"

### Scenario: The data gives no day

- Given the data of the places gives no day
- When the visitor opens « About this map »
- Then the places are given no date

### Scenario: The data does not answer

- Given the data of the places does not answer
- When the visitor opens « About this map »
- Then the places are given no date

## Rule: The data is asked once, when « About this map » opens

### Scenario: Nothing is asked before

- Given the data of the places was modified on "2026-12-14"
- Then the data of the places has been asked 0 times

### Scenario: Opened twice

- Given the data of the places was modified on "2026-12-14"
- When the visitor opens « About this map »
- And the visitor opens « About this map »
- Then the data of the places has been asked 1 time
