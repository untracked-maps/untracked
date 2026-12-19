# Feature: Report a place

> The visitor tells the volunteers who keep the map that a place closed
> for good, closed for works, stands at the wrong spot, or something
> else, as they see it on the spot. A report is a message, not a change
> of the map, and it needs no account. The sheet recalls the report for
> 30 days. Until the end of the rebuild plan, the report is simulated: it
> stays on the device and nobody reads it.

## Rule: Only something else needs a message

### Scenario: Reports with and without a message

- When the visitor reports the place with these messages
  | reason    | message                  | result  |
  | --------- | ------------------------ | ------- |
  | closed    |                          | sent    |
  | works     |                          | sent    |
  | misplaced |                          | sent    |
  | other     | Une seule entrée ouverte | sent    |
  | other     |                          | refused |
  | other     | "   "                    | refused |
- Then each report reads as its result

## Rule: A message holds at most 1000 characters

### Scenario: A long message

- When the visitor reports the place closed with a message of 1001 characters
- Then the report keeps the first 1000 characters

## Rule: A report is sent once, however often the visitor sends it

### Scenario: The visitor sends twice while it is sent

- When the visitor sends a report twice while it is sent
- Then the report is sent once

## Rule: The sheet recalls the latest report for 30 days

### Scenario: A report some hours ago

- Given the visitor reported the place on "2026-12-18T12:00:00Z"
- When the visitor looks at the place these hours later
  | hours | recalled             |
  | ----- | -------------------- |
  | 719   | 2026-12-18T12:00:00Z |
  | 720   | nothing              |
- Then each sheet recalls the report as written

### Scenario: Two reports of the place

- Given the visitor reported the place on "2026-12-01T12:00:00Z"
- And the visitor reported the place on "2026-12-18T12:00:00Z"
- When the visitor opens the place on "2026-12-19T12:00:00Z"
- Then the sheet recalls the report of "2026-12-18T12:00:00Z"

### Scenario: A report just sent

- When the visitor reports the open place
- Then the sheet recalls the report at once
