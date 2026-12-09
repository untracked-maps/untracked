# Feature: Suggest a mode

> The visitor looks at a place, an address or a spot on the map.
> Before asking for directions, they learn how long it takes to go there,
> by the mode that suits the distance and their habits.
> The time is an estimate made on the device: the distance as the crow
> flies, lengthened by 1.3, at 80 metres a minute on foot, 250 by bike,
> 22 km/h on an electric bike, 300 by car and 330 by transit, plus a wait
> of 4 minutes for transit.

## Rule: Walking is suggested when it takes ten minutes at most

### Scenario: The place is a short walk away, whatever the last mode

- Given the visitor last chose the "car"
- And the visitor is 600 metres from the place
- When the visitor looks at the place
- Then the suggestion is "walk" in 10 minutes

### Scenario: Ten minutes on foot is still a short walk

- Given the visitor last chose the "transit"
- And the visitor is 615 metres from the place
- When the visitor looks at the place
- Then the suggestion is "walk" in 10 minutes

## Rule: Otherwise the mode the visitor chose last is suggested

### Scenario: The visitor chose the bike last time

- Given the visitor last chose the "bike"
- And the visitor is 3000 metres from the place
- When the visitor looks at the place
- Then the suggestion is "bike" in 16 minutes

### Scenario: The visitor walks a quarter of an hour

- Given the visitor last chose the "walk"
- And the visitor is 923 metres from the place
- When the visitor looks at the place
- Then the suggestion is "walk" in 15 minutes

### Scenario: The visitor chose the car last time

- Given the visitor last chose the "car"
- And the visitor is 2000 metres from the place
- When the visitor looks at the place
- Then the suggestion is "car" in 9 minutes

### Scenario: The car has no limit

- Given the visitor last chose the "car"
- And the visitor is 27692 metres from the place
- When the visitor looks at the place
- Then the suggestion is "car" in 120 minutes

### Scenario: The visitor chose transit last time

- Given the visitor last chose the "transit"
- And the visitor is 2000 metres from the place
- When the visitor looks at the place
- Then the suggestion is "transit" in 12 minutes

## Rule: A long walk or a long bike ride gives way to transit

### Scenario: The walk takes more than twenty-five minutes

- Given the visitor last chose the "walk"
- And the visitor is 2000 metres from the place
- When the visitor looks at the place
- Then the suggestion is "transit" in 12 minutes

### Scenario: Twenty-five minutes on foot is still a walk

- Given the visitor last chose the "walk"
- And the visitor is 1538 metres from the place
- When the visitor looks at the place
- Then the suggestion is "walk" in 25 minutes

### Scenario: The bike ride takes more than forty-five minutes

- Given the visitor last chose the "bike"
- And the visitor is 10000 metres from the place
- When the visitor looks at the place
- Then the suggestion is "transit" in 43 minutes

### Scenario: Forty-five minutes by bike is still a ride

- Given the visitor last chose the "bike"
- And the visitor is 8654 metres from the place
- When the visitor looks at the place
- Then the suggestion is "bike" in 45 minutes

## Rule: The time by bike follows the type of bike chosen

### Scenario: The electric bike rides at 22 km/h

- Given the visitor last chose the "bike"
- And the visitor last chose the "electric" bike
- And the visitor is 3000 metres from the place
- When the visitor looks at the place
- Then the suggestion is "bike" in 11 minutes

### Scenario: A ride too long on a regular bike is short enough on an electric bike

- Given the visitor last chose the "bike"
- And the visitor last chose the "electric" bike
- And the visitor is 10000 metres from the place
- When the visitor looks at the place
- Then the suggestion is "bike" in 35 minutes

## Rule: Without a mode chosen yet, walking up to twenty minutes, transit beyond

### Scenario: A first place within twenty minutes on foot

- Given the visitor is 1000 metres from the place
- When the visitor looks at the place
- Then the suggestion is "walk" in 16 minutes

### Scenario: Twenty minutes on foot is still a walk

- Given the visitor is 1231 metres from the place
- When the visitor looks at the place
- Then the suggestion is "walk" in 20 minutes

### Scenario: A first place further than twenty minutes on foot

- Given the visitor is 1500 metres from the place
- When the visitor looks at the place
- Then the suggestion is "transit" in 10 minutes

## Rule: No time without the position of the visitor, nor next to the place

### Scenario: The place is next to the visitor

- Given the visitor is 40 metres from the place
- When the visitor looks at the place
- Then no time is suggested, the visitor being next to the place

### Scenario: The position of the visitor is not known

- Given the position of the visitor is not known
- When the visitor looks at the place
- Then no time is suggested, the position being unknown

### Scenario: The position of the visitor arrives

- Given the position of the visitor is not known
- When the visitor looks at the place
- And the position of the visitor arrives 1000 metres from the place
- Then the suggestion is "walk" in 16 minutes

## Rule: The suggestion follows the visitor and their choices

### Scenario: The visitor walks towards the place

- Given the visitor is 1500 metres from the place
- When the visitor looks at the place
- And the visitor walks to 600 metres from the place
- Then the suggestion is "walk" in 10 minutes

### Scenario: The visitor chooses another mode

- Given the visitor is 3000 metres from the place
- When the visitor looks at the place
- And the visitor keeps the "bike" as their mode
- Then the suggestion is "bike" in 16 minutes
