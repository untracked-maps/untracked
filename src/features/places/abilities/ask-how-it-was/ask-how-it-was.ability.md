# Feature: Ask how a place was

> When a guidance has led the visitor to a place, the app asks how it
> was when the visitor comes back to the app, later. The device keeps the
> arrival, and the places already asked about, and sends nothing.

## Rule: The visitor is asked between one hour and two days after arriving at a place by a guidance

### Scenario: The visitor comes back an hour and ten minutes after arriving

- Given the visitor arrived at "Café des Lilas" by a guidance at "2026-12-18T12:00:00Z"
- When the visitor comes back to the app at "2026-12-18T13:10:00Z"
- Then the app asks how "Café des Lilas" was

### Scenario: The visitor comes back before an hour, then after

- Given the visitor arrived at "Café des Lilas" by a guidance at "2026-12-18T12:00:00Z"
- When the visitor comes back to the app at "2026-12-18T12:40:00Z"
- Then the app asks nothing
- When the visitor comes back to the app at "2026-12-18T13:05:00Z"
- Then the app asks how "Café des Lilas" was

### Scenario: The visitor comes back exactly an hour after arriving

- Given the visitor arrived at "Café des Lilas" by a guidance at "2026-12-18T12:00:00Z"
- When the visitor comes back to the app at "2026-12-18T13:00:00Z"
- Then the app asks how "Café des Lilas" was

### Scenario: The visitor comes back exactly two days after arriving

- Given the visitor arrived at "Café des Lilas" by a guidance at "2026-12-18T12:00:00Z"
- When the visitor comes back to the app at "2026-12-20T12:00:00Z"
- Then the app asks how "Café des Lilas" was

### Scenario: The visitor comes back more than two days after arriving

- Given the visitor arrived at "Café des Lilas" by a guidance at "2026-12-18T12:00:00Z"
- When the visitor comes back to the app at "2026-12-20T12:01:00Z"
- Then the app asks nothing

## Rule: A guidance leads to the place when the visitor confirms the arrival, or ends it less than 250 metres from it, at a known position

### Scenario: The visitor confirms the arrival 2 kilometres from the place

- Given the visitor confirmed the arrival at "Café des Lilas" 2000 metres from it at "2026-12-18T12:00:00Z"
- When the visitor comes back to the app at "2026-12-18T13:10:00Z"
- Then the app asks how "Café des Lilas" was

### Scenario: The visitor finishes the guidance 180 metres from the place

- Given the visitor finished a guidance to "Café des Lilas" 180 metres from it at "2026-12-18T12:00:00Z"
- When the visitor comes back to the app at "2026-12-18T13:10:00Z"
- Then the app asks how "Café des Lilas" was

### Scenario: The visitor finishes the guidance 300 metres from the place

- Given the visitor finished a guidance to "Café des Lilas" 300 metres from it at "2026-12-18T12:00:00Z"
- When the visitor comes back to the app at "2026-12-18T13:10:00Z"
- Then the app asks nothing

### Scenario: The visitor confirms the arrival without a known position

- Given the visitor confirmed the arrival at "Café des Lilas" without a known position at "2026-12-18T12:00:00Z"
- When the visitor comes back to the app at "2026-12-18T13:10:00Z"
- Then the app asks nothing

### Scenario: The visitor confirms the arrival, then finishes the guidance later

- Given the visitor arrived at "Café des Lilas" by a guidance at "2026-12-18T12:00:00Z"
- And the visitor finished a guidance to "Café des Lilas" 20 metres from it at "2026-12-18T12:30:00Z"
- When the visitor comes back to the app at "2026-12-18T13:10:00Z"
- Then the app asks how "Café des Lilas" was

## Rule: The visitor is asked once per place, whatever they answer

### Scenario: The visitor closes the question

- Given the visitor arrived at "Café des Lilas" by a guidance at "2026-12-18T12:00:00Z"
- When the visitor comes back to the app at "2026-12-18T13:10:00Z"
- And the visitor closes the question
- Then the app asks nothing

### Scenario: The visitor leaves without answering, then comes back

- Given the visitor arrived at "Café des Lilas" by a guidance at "2026-12-18T12:00:00Z"
- When the visitor comes back to the app at "2026-12-18T13:10:00Z"
- And the visitor comes back to the app at "2026-12-18T15:00:00Z"
- Then the app asks nothing

### Scenario: A guidance leads the visitor to the same place a month later

- Given the visitor arrived at "Café des Lilas" by a guidance at "2026-12-18T12:00:00Z"
- When the visitor comes back to the app at "2026-12-18T13:10:00Z"
- And the visitor closes the question
- And the visitor arrived at "Café des Lilas" by a guidance at "2027-01-18T12:00:00Z"
- And the visitor comes back to the app at "2027-01-18T13:10:00Z"
- Then the app asks nothing

## Rule: A place the visitor has rated is never asked about

### Scenario: The visitor rated the place before coming back

- Given the visitor arrived at "Café des Lilas" by a guidance at "2026-12-18T12:00:00Z"
- And the visitor has rated "Café des Lilas"
- When the visitor comes back to the app at "2026-12-18T13:10:00Z"
- Then the app asks nothing

## Rule: One question at a time, about the most recent arrival

### Scenario: Two arrivals, then two returns

- Given the visitor arrived at "Café des Lilas" by a guidance at "2026-12-18T10:00:00Z"
- And the visitor arrived at "Librairie du Canal" by a guidance at "2026-12-18T11:00:00Z"
- When the visitor comes back to the app at "2026-12-18T13:00:00Z"
- Then the app asks how "Librairie du Canal" was
- When the visitor closes the question
- And the visitor comes back to the app at "2026-12-18T14:00:00Z"
- Then the app asks how "Café des Lilas" was

### Scenario: The most recent arrival is rated, the other is asked about

- Given the visitor arrived at "Café des Lilas" by a guidance at "2026-12-18T10:00:00Z"
- And the visitor arrived at "Librairie du Canal" by a guidance at "2026-12-18T11:00:00Z"
- And the visitor has rated "Librairie du Canal"
- When the visitor comes back to the app at "2026-12-18T13:00:00Z"
- Then the app asks how "Café des Lilas" was

## Rule: The visitor is asked only when nothing else is open, or else on a later return

### Scenario: Something is open when the visitor comes back

- Given the visitor arrived at "Café des Lilas" by a guidance at "2026-12-18T12:00:00Z"
- When the visitor comes back to the app at "2026-12-18T13:10:00Z" with something open
- Then the app asks nothing
- When the visitor comes back to the app at "2026-12-18T14:00:00Z"
- Then the app asks how "Café des Lilas" was
