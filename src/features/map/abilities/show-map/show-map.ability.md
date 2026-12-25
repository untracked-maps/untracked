# Feature: Show the map

> The app opens on a map of Paris, drawn from the basemap of its provider,
> unless it is asked for another view. Everything else the app shows sits on
> this map.

## Rule: The map opens on Paris

### Scenario: Opening the app

- Given the basemap of the provider
- When the visitor opens the map
- Then the map is centred on Paris
- And the map shows the city at zoom level 13

## Rule: The map opens on the view it is asked for

### Scenario: Asked for the Eiffel Tower

- Given the basemap of the provider
- And the map is asked to open at zoom level 17 on 48.85837, 2.29448
- When the visitor opens the map
- Then the map is centred on 48.85837, 2.29448
- And the map shows the city at zoom level 17

## Rule: The map shows the basemap of its provider

### Scenario: The provider's basemap is drawn

- Given the basemap of the provider
- When the visitor opens the map
- Then the map shows that basemap

## Rule: The map flies to one place opened, in the middle of what the top bar and the sheet leave visible

### Scenario: A place opens on a phone, above its sheet

- Given a map of 400 by 800 pixels at zoom level 13
- And a top bar down to 72 pixels
- And a sheet 368 pixels tall at the bottom of the map
- When a place opens at 48.86061, 2.33764
- Then the map flies to 48.86061, 2.33764 in 800 ms
- And the place stands 0 pixels right and -148 pixels below the centre of the map
- And the map shows the place at zoom level 16.5

### Scenario: A place opens on a phone while its sheet is still filling

- Given a map of 400 by 800 pixels at zoom level 13
- And a top bar down to 72 pixels
- And a sheet 110 pixels tall at the bottom of the map
- When a place opens at 48.86061, 2.33764
- Then the place stands 0 pixels right and -148 pixels below the centre of the map

### Scenario: A place opens on a large screen, right of the side panel

- Given a map of 1280 by 800 pixels at zoom level 13
- And a top bar down to 72 pixels
- And a side panel 400 pixels wide, ending 412 pixels from the left of the map
- When a place opens at 48.86061, 2.33764
- Then the place stands 206 pixels right and 36 pixels below the centre of the map

### Scenario: A place opens on a map seen from close by

- Given a map of 400 by 800 pixels at zoom level 18
- When a place opens at 48.86061, 2.33764
- Then the map shows the place at zoom level 18

### Scenario: A district without an outline opens whole

- Given a map of 400 by 800 pixels at zoom level 18
- When a district opens at 48.86061, 2.33764
- Then the map flies to 48.86061, 2.33764 in 900 ms
- And the map shows the place at zoom level 14.3

## Rule: The map flies back to the place of the sheet once the directions over it close

### Scenario: The visitor closes the directions to a place

- Given a map of 400 by 800 pixels at zoom level 12
- When the directions close over a sheet of the place at 48.86061, 2.33764
- Then the map flies to 48.86061, 2.33764 in 800 ms
- And the map shows the place at zoom level 16.5

### Scenario: The visitor closes directions opened without a sheet

- When the directions close over no sheet
- Then the map stays where it is

## Rule: The map flies to an exit of a station from closer than to a place

### Scenario: The visitor touches an exit on a phone

- Given a map of 400 by 800 pixels at zoom level 16.5
- And a top bar down to 72 pixels
- And a sheet 368 pixels tall at the bottom of the map
- When the visitor touches the exit at 48.86061, 2.33764
- Then the map flies to 48.86061, 2.33764 in 800 ms
- And the place stands 0 pixels right and -148 pixels below the centre of the map
- And the map shows the place at zoom level 17

### Scenario: The visitor touches an exit on a map seen from closer

- Given a map of 400 by 800 pixels at zoom level 18
- When the visitor touches the exit at 48.86061, 2.33764
- Then the map shows the place at zoom level 18

## Rule: The map flies to a view around its own centre, whatever covers the map

### Scenario: The map steps back on a large screen, beside the side panel

- Given a map of 1280 by 800 pixels at zoom level 16
- And a top bar down to 72 pixels
- And a side panel 400 pixels wide, ending 412 pixels from the left of the map
- When a view opens at zoom level 13.5 on 48.86061, 2.33764
- Then the map flies to 48.86061, 2.33764 in 800 ms
- And the place stands 0 pixels right and 0 pixels below the centre of the map
- And the map shows the place at zoom level 13.5

## Rule: The map fits several places in what the top bar and the sheet leave visible

### Background:

- Given these places to frame
  | longitude | latitude |
  | 2.29 | 48.84 |
  | 2.35 | 48.87 |
  | 2.31 | 48.88 |

### Scenario: Places fit above a sheet on a phone

- Given a map of 400 by 800 pixels at zoom level 13
- And a top bar down to 72 pixels
- And a sheet 300 pixels tall at the bottom of the map
- When the places are framed
- Then the map fits the places in 700 ms
- And it fits the longitudes from 2.29 to 2.35
- And it fits the latitudes from 48.84 to 48.88
- And it keeps 96 pixels free at the top and 324 at the bottom
- And it keeps 36 pixels free on the left and 36 on the right
- And it goes no closer than zoom level 17

### Scenario: A tall sheet counts for 60 % of the map at most

- Given a map of 400 by 800 pixels at zoom level 13
- And a top bar down to 72 pixels
- And a sheet 600 pixels tall at the bottom of the map
- When the places are framed
- Then it keeps 96 pixels free at the top and 504 at the bottom
- And it keeps 36 pixels free on the left and 36 on the right

### Scenario: Places fit above the credits floating over the sheet on a phone

- Given a map of 400 by 800 pixels at zoom level 13
- And a top bar down to 72 pixels
- And a sheet 300 pixels tall at the bottom of the map
- And credits 56 pixels tall above the sheet
- When the places are framed
- Then it keeps 96 pixels free at the top and 380 at the bottom

### Scenario: Places fit right of the side panel on a large screen

- Given a map of 1280 by 800 pixels at zoom level 13
- And a top bar down to 72 pixels
- And a side panel 400 pixels wide, ending 412 pixels from the left of the map
- When the places are framed
- Then it keeps 60 pixels free at the top and 60 at the bottom
- And it keeps 460 pixels free on the left and 60 on the right

## Rule: The map fits a route with the bubble of its duration, beside the buttons of the map

### Background:

- Given these places to frame
  | longitude | latitude |
  | 2.29 | 48.84 |
  | 2.35 | 48.87 |

### Scenario: A route fits under the top bar of a phone, with its bubble

- Given a map of 400 by 800 pixels at zoom level 13
- And a top bar down to 100 pixels
- And a sheet 300 pixels tall at the bottom of the map
- When the route through these places is framed
- Then the map fits the places in 700 ms
- And it keeps 140 pixels free at the top and 324 at the bottom
- And it keeps 36 pixels free on the left and 36 on the right

### Scenario: A route fits between the side panel and the buttons of a large screen

- Given a map of 1280 by 800 pixels at zoom level 13
- And a top bar down to 100 pixels
- And a side panel 400 pixels wide, ending 412 pixels from the left of the map
- When the route through these places is framed
- Then it keeps 60 pixels free at the top and 60 at the bottom
- And it keeps 460 pixels free on the left and 100 on the right

## Rule: The map fits the outline of a district in what the top bar and the sheet leave visible

### Background:

- Given these places to frame
  | longitude | latitude |
  | 2.35 | 48.852 |
  | 2.37 | 48.855 |
  | 2.36 | 48.866 |

### Scenario: A district fits above a sheet on a phone

- Given a map of 400 by 800 pixels at zoom level 13
- And a top bar down to 72 pixels
- And a sheet 300 pixels tall at the bottom of the map
- When the district outlined by these places opens
- Then the map fits the district in 900 ms
- And it fits the longitudes from 2.35 to 2.37
- And it fits the latitudes from 48.852 to 48.866
- And it keeps 112 pixels free at the top and 340 at the bottom
- And it keeps 40 pixels free on the left and 40 on the right
- And it goes no closer than zoom level 14.3

### Scenario: A district fits right of the side panel on a large screen

- Given a map of 1280 by 800 pixels at zoom level 13
- And a top bar down to 72 pixels
- And a side panel 400 pixels wide, ending 412 pixels from the left of the map
- When the district outlined by these places opens
- Then it keeps 40 pixels free at the top and 40 at the bottom
- And it keeps 440 pixels free on the left and 40 on the right

## Rule: The map shows again what it framed once the screen turns

### Scenario: The visitor turns the phone over the sheet of a place

- Given a map of 400 by 800 pixels at zoom level 13
- And a top bar down to 72 pixels
- And a sheet 368 pixels tall at the bottom of the map
- And the turned screen is 800 by 400 pixels, with a side panel ending 312 pixels from the left
- When a place opens at 48.86061, 2.33764, then the screen turns
- Then the map flies to 48.86061, 2.33764 in 800 ms
- And the place stands 156 pixels right and 36 pixels below the centre of the map

### Scenario: The visitor turns the phone over the sheet of a spot touched on the map

- Given a map of 400 by 800 pixels at zoom level 13
- And a top bar down to 72 pixels
- And a sheet 368 pixels tall at the bottom of the map
- And the turned screen is 800 by 400 pixels, with a side panel ending 312 pixels from the left
- When the visitor touches 48.86061, 2.33764, then turns the screen
- Then the map flies to 48.86061, 2.33764 in 800 ms
- And the place stands 156 pixels right and 36 pixels below the centre of the map
- And the map shows the place at zoom level 13

## Rule: The map jumps without flying when the visitor asks for less motion

### Scenario: The move is not essential

- Given a map of 400 by 800 pixels at zoom level 13
- When a place opens at 48.86061, 2.33764
- Then the move can be left out of the animation
