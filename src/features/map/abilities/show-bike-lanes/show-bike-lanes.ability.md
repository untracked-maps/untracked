# Feature: Show the bike lanes

> The visitor shows the bike lanes by choosing the cycling map or by asking for
> directions by bike, and hides them by choosing another one. They are drawn in
> the colours of the map. In Île-de-France they come from Île-de-France
> Mobilités, square by square, only for the area the visitor looks at, close
> enough to read them. Everywhere else, and when that source does not answer,
> the separate tracks of the basemap stay.

## Rule: The bike lanes are hidden until the visitor shows them

### Scenario: A first visit

- Given a visitor who never showed the bike lanes
- When the map is shown in the "light" palette
- Then the map draws no bike lanes

## Rule: The bike lanes are drawn in the palette of the map

### Scenario: The visitor shows the bike lanes

- Given a visitor who never showed the bike lanes
- When the map is shown in the "light" palette
- And the visitor shows the bike lanes
- Then the map draws the bike lanes in the "light" palette

### Scenario: The map turns dark

- Given a visitor who showed the bike lanes on an earlier visit
- When the map is shown in the "light" palette
- And the map turns to the "dark" palette
- Then the map draws the bike lanes in the "dark" palette

### Scenario: The visitor hides them again

- Given a visitor who showed the bike lanes on an earlier visit
- When the map is shown in the "light" palette
- And the visitor hides the bike lanes
- Then the map draws no bike lanes

## Rule: Only the area the visitor looks at is asked for, and only once

### Scenario: Nothing is asked for until the visitor shows the bike lanes

- Given a visitor who never showed the bike lanes
- When the map is shown in the "light" palette
- And the visitor looks at this area
  | zoom | west | south | east | north |
  | ---- | ---- | ----- | ---- | ----- |
  | 14   | 2.31 | 48.86 | 2.39 | 48.89 |
- Then no square has been asked for

### Scenario: The visitor looks at the centre of Paris

- Given a visitor who showed the bike lanes on an earlier visit
- When the map is shown in the "light" palette
- And the visitor looks at this area
  | zoom | west | south | east | north |
  | ---- | ---- | ----- | ---- | ----- |
  | 14   | 2.31 | 48.86 | 2.42 | 48.89 |
- Then these squares have been asked for
  | west | south | east | north |
  | ---- | ----- | ---- | ----- |
  | 2.3  | 48.85 | 2.4  | 48.9  |
  | 2.4  | 48.85 | 2.5  | 48.9  |

### Scenario: The visitor is too far to read the bike lanes

- Given a visitor who showed the bike lanes on an earlier visit
- When the map is shown in the "light" palette
- And the visitor looks at this area
  | zoom | west | south | east | north |
  | ---- | ---- | ----- | ---- | ----- |
  | 10.9 | 2.31 | 48.86 | 2.39 | 48.89 |
- Then no square has been asked for

### Scenario: The visitor comes back to the same area

- Given a visitor who showed the bike lanes on an earlier visit
- When the map is shown in the "light" palette
- And the visitor looks at this area
  | zoom | west | south | east | north |
  | ---- | ---- | ----- | ---- | ----- |
  | 14   | 2.31 | 48.86 | 2.39 | 48.89 |
  | 15   | 2.33 | 48.87 | 2.35 | 48.88 |
- Then these squares have been asked for
  | west | south | east | north |
  | ---- | ----- | ---- | ----- |
  | 2.3  | 48.85 | 2.4  | 48.9  |

## Rule: The choice is kept on this device

### Scenario: The visitor comes back after showing the bike lanes

- Given a visitor who showed the bike lanes on an earlier visit
- When the map is shown in the "dark" palette
- Then the map draws the bike lanes in the "dark" palette
