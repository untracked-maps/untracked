# Feature: Choose the basemap

> The visitor chooses one map among four: the plan, the transit lines, the
> satellite view or the bike lanes. Each of the last three is drawn on the
> plan, which stays when its source does not answer. The satellite view draws
> aerial photos under the labels of the plan, and they are fetched only once
> the visitor chooses it. The choice is kept on this device. Directions by bike
> show the cycling map as long as they last, without changing the choice.

## Rule: The plan is drawn until the visitor chooses another map

### Scenario: A first visit

- Given a visitor who never chose a basemap
- When the map is drawn
- Then the map draws no aerial photos
- And no aerial photos are fetched

## Rule: The satellite view draws the aerial photos

### Scenario: The visitor chooses the satellite view

- Given a visitor who never chose a basemap
- When the map is drawn
- And the visitor chooses the "satellite" basemap
- Then the map draws the aerial photos

### Scenario: The visitor goes back to the plan

- Given a visitor who chose the "satellite" basemap on an earlier visit
- When the map is drawn
- And the visitor chooses the "plan" basemap
- Then the map draws no aerial photos

## Rule: One map is drawn at a time

### Scenario: The visitor chooses the transit lines

- Given a visitor who never chose a basemap
- When the map is drawn
- And the visitor chooses the "transit" basemap
- Then the transit lines are shown on the basemap

### Scenario: The satellite view replaces the transit lines

- Given a visitor who chose the "transit" basemap on an earlier visit
- When the map is drawn
- And the visitor chooses the "satellite" basemap
- Then the map draws the aerial photos
- And the transit lines are not shown on the basemap

### Scenario: The bike lanes replace the aerial photos

- Given a visitor who chose the "satellite" basemap on an earlier visit
- When the map is drawn
- And the visitor chooses the "bike" basemap
- Then the bike lanes are shown on the basemap
- And the map draws no aerial photos

### Scenario: The plan replaces the bike lanes

- Given a visitor who chose the "bike" basemap on an earlier visit
- When the map is drawn
- And the visitor chooses the "plan" basemap
- Then the bike lanes are not shown on the basemap

## Rule: Directions by bike show the cycling map until they end

### Scenario: The visitor asks for directions by bike

- Given a visitor who never chose a basemap
- When the map is drawn
- And the visitor asks for directions by bike
- Then the bike lanes are shown on the basemap

### Scenario: The chosen map comes back after the directions

- Given a visitor who chose the "transit" basemap on an earlier visit
- When the map is drawn
- And the visitor asks for directions by bike
- And the visitor leaves the directions by bike
- Then the transit lines are shown on the basemap
- And the bike lanes are not shown on the basemap

### Scenario: The visitor chooses another map on the way

- Given a visitor who never chose a basemap
- When the map is drawn
- And the visitor asks for directions by bike
- And the visitor chooses the "satellite" basemap
- And the visitor leaves the directions by bike
- Then the map draws the aerial photos

## Rule: The choice is kept on this device

### Scenario: The visitor comes back after choosing the satellite view

- Given a visitor who chose the "satellite" basemap on an earlier visit
- When the map is drawn
- Then the map draws the aerial photos
