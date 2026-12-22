# Feature: Show the transit lines

> The visitor shows the metro, RER, train and tram lines of Île-de-France by
> choosing the transit map, and hides them by choosing another one. They are
> drawn in their official colours under the labels of the map. They come from
> Île-de-France Mobilités, and are fetched only once the visitor shows them.
> The choice is kept on this device. Choosing the transit map steps back to see
> the lines as a whole, or tells that there are none here.

## Rule: The transit lines are hidden until the visitor shows them

### Scenario: A first visit

- Given a visitor who never showed the transit lines
- When the map opens
- Then the map draws no transit lines
- And no transit lines are fetched

## Rule: The transit lines are drawn once shown

### Scenario: The visitor shows the transit lines

- Given a visitor who never showed the transit lines
- When the map opens
- And the visitor shows the transit lines
- Then the map draws the transit lines

### Scenario: The visitor hides them again

- Given a visitor who showed the transit lines on an earlier visit
- When the map opens
- And the visitor hides the transit lines
- Then the map draws no transit lines

## Rule: The transit lines are fetched once

### Scenario: The visitor shows them twice

- Given a visitor who never showed the transit lines
- When the map opens
- And the visitor shows the transit lines
- And the visitor hides the transit lines
- And the visitor shows the transit lines
- Then the transit lines were fetched once

## Rule: The map stays as it was when the transit lines cannot be fetched

### Scenario: Île-de-France Mobilités does not answer

- Given a visitor who never showed the transit lines
- And transit lines that cannot be fetched
- When the map opens
- And the visitor shows the transit lines
- Then the map draws no transit lines

## Rule: The choice is kept on this device

### Scenario: The visitor comes back after showing the transit lines

- Given a visitor who showed the transit lines on an earlier visit
- When the map opens
- Then the map draws the transit lines

## Rule: Choosing the transit map steps back from beyond zoom 14.5

### Scenario: The visitor looks at a street

- Given a map at zoom 16 on 48.8606, 2.3377
- When the visitor chooses the transit map
- Then the map steps back to zoom 13.5 on 48.8606, 2.3377

### Scenario: The visitor already sees the district

- Given a map at zoom 14.5 on 48.8606, 2.3377
- When the visitor chooses the transit map
- Then the map does not step back

### Scenario: The transit map was chosen on an earlier visit

- Given a map at zoom 16 on 48.8606, 2.3377
- When the visitor comes back to the transit map
- Then the map does not step back

### Scenario: The visitor chooses another map

- Given a map at zoom 16 on 48.8606, 2.3377
- When the visitor chooses another map
- Then the map does not step back

## Rule: Choosing the transit map tells when it has no lines here

### Scenario: The visitor sees a line

- Given a map at zoom 13 on 48.8606, 2.3377
- When the visitor chooses the transit map
- Then the app says nothing of the lines

### Scenario: The visitor looks at Lyon

- Given a map at zoom 13 on 45.764, 4.8357
- When the visitor chooses the transit map
- Then the app tells that it has no transit lines here

### Scenario: The lines cannot be fetched

- Given a map at zoom 13 on 48.8606, 2.3377
- And transit lines that cannot be fetched
- When the visitor chooses the transit map
- Then the app tells that it has no transit lines here

### Scenario: The visitor comes back to the transit map in Lyon

- Given a map at zoom 13 on 45.764, 4.8357
- When the visitor comes back to the transit map
- Then the app says nothing of the lines
