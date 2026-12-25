# Feature: Close what is open

> The Escape key and the back button close what is open, one element at each
> press, the one on top first: the "About" window, the window to install the app, the window about the cycling map, the map menu, the field
> of directions being typed in, the editor of the categories, the window
> opened from a place, the detail of a trip, the directions, the sheet of a spot, the sheet of a place, the menu of
> the moments, the list of a kind of places, then the search. The
> back button leaves the app only when nothing is open.

## Rule: Escape closes the element on top, and nothing else

### Scenario: A sheet is open

- Given the visitor has opened the "spot"
- When the visitor presses Escape
- Then the "spot" is closed

### Scenario: Two elements are open

- Given the visitor has opened the "kind list"
- And the visitor has opened the "spot"
- When the visitor presses Escape
- Then the "kind list" is still open

### Scenario: Nothing is open

- When the visitor presses Escape
- Then the visitor is still in the app

## Rule: The back button closes the element on top, and nothing else

### Scenario: A sheet is open

- Given the visitor has opened the "spot"
- When the visitor presses the back button
- Then the "spot" is closed

### Scenario: The back button does not leave the app while something is open

- Given the visitor has opened the "about"
- When the visitor presses the back button
- Then the visitor is still in the app

### Scenario: Two elements are open

- Given the visitor has opened the "kind list"
- And the visitor has opened the "spot"
- When the visitor presses the back button
- Then the "kind list" is still open

### Scenario: The back button closes the second element at the second press

- Given the visitor has opened the "kind list"
- And the visitor has opened the "spot"
- When the visitor presses the back button
- And the visitor presses the back button
- Then the "kind list" is closed

### Scenario: The visitor is still in the app once everything is closed

- Given the visitor has opened the "kind list"
- And the visitor has opened the "spot"
- When the visitor presses the back button
- And the visitor presses the back button
- Then the visitor is still in the app

## Rule: The back button leaves the app when nothing is open

### Scenario: Nothing was opened

- When the visitor presses the back button
- Then the visitor has left the app

### Scenario: Everything was closed with the back button

- Given the visitor has opened the "map menu"
- When the visitor presses the back button
- And the visitor presses the back button
- Then the visitor has left the app

### Scenario: Everything was closed with Escape

- Given the visitor has opened the "search"
- When the visitor presses Escape
- And the visitor presses the back button
- Then the visitor has left the app

### Scenario: Everything was closed with a close button

- Given the visitor has opened the "spot"
- When the visitor closes the "spot" with its own button
- And the visitor presses the back button
- Then the visitor has left the app

## Rule: Elements close in order, whatever the order they were opened in

### Scenario: The "About" window closes first

- Given the visitor has opened the "about"
- And the visitor has opened the "map menu"
- When the visitor presses Escape
- Then the "about" is closed

### Scenario: The window to install the app closes before the map menu

- Given the visitor has opened the "map menu"
- And the visitor has opened the "install window"
- When the visitor presses Escape
- Then the "map menu" is still open

### Scenario: The window about the cycling map closes before the map menu

- Given the visitor has opened the "map menu"
- And the visitor has opened the "bike map window"
- When the visitor presses Escape
- Then the "map menu" is still open

### Scenario: The map menu closes before a sheet

- Given the visitor has opened the "map menu"
- And the visitor has opened the "spot"
- When the visitor presses Escape
- Then the "spot" is still open

### Scenario: The raised bar of the guidance closes before the guidance

- Given the visitor has opened the "guidance"
- And the visitor has opened the "guidance bar"
- When the visitor presses Escape
- Then the "guidance" is still open

### Scenario: The guidance closes before the directions

- Given the visitor has opened the "directions"
- And the visitor has opened the "guidance"
- When the visitor presses Escape
- Then the "directions" is still open

### Scenario: The back button closes the guidance before the directions

- Given the visitor has opened the "directions"
- And the visitor has opened the "guidance"
- When the visitor presses the back button
- Then the "guidance" is closed

### Scenario: The menu of the moments closes before the list of a kind

- Given the visitor has opened the "kind list"
- And the visitor has opened the "moment menu"
- When the visitor presses Escape
- Then the "kind list" is still open

### Scenario: The photos in full screen close before the map menu

- Given the visitor has opened the "map menu"
- And the visitor has opened the "photo viewer"
- When the visitor presses Escape
- Then the "map menu" is still open

### Scenario: The photos in full screen close after the "About" window

- Given the visitor has opened the "photo viewer"
- And the visitor has opened the "about"
- When the visitor presses Escape
- Then the "photo viewer" is still open

### Scenario: The editor of the categories closes before the list of a kind

- Given the visitor has opened the "kind list"
- And the visitor has opened the "categories editor"
- When the visitor presses Escape
- Then the "kind list" is still open

### Scenario: The editor of the categories closes before my places

- Given the visitor has opened the "my places"
- And the visitor has opened the "categories editor"
- When the visitor presses Escape
- Then the "categories editor" is closed
- And the "my places" is still open

### Scenario: The map menu closes before the editor of the categories

- Given the visitor has opened the "categories editor"
- And the visitor has opened the "map menu"
- When the visitor presses Escape
- Then the "categories editor" is still open

### Scenario: The window opened from a place closes before its sheet

- Given the visitor has opened the "place"
- And the visitor has opened the "place window"
- When the visitor presses Escape
- Then the "place" is still open

### Scenario: The window to save a place closes before its sheet

- Given the visitor has opened the "place"
- And the visitor has opened the "save window"
- When the visitor presses Escape
- Then the "place" is still open

### Scenario: The correction window closes before the sheet of its place

- Given the visitor has opened the "place"
- And the visitor has opened the "correction window"
- When the visitor presses Escape
- Then the "place" is still open

### Scenario: The report window closes before the sheet of its place

- Given the visitor has opened the "place"
- And the visitor has opened the "report window"
- When the visitor presses Escape
- Then the "place" is still open

### Scenario: The review window closes before the sheet of its place

- Given the visitor has opened the "place"
- And the visitor has opened the "review window"
- When the visitor presses Escape
- Then the "place" is still open

### Scenario: The level window closes before the sheet of its place

- Given the visitor has opened the "place"
- And the visitor has opened the "level window"
- When the visitor presses Escape
- Then the "place" is still open

### Scenario: The window to save a place closes before the map menu

- Given the visitor has opened the "map menu"
- And the visitor has opened the "save window"
- When the visitor presses Escape
- Then the "map menu" is still open

### Scenario: The window of a shortcut closes before « Mes lieux »

- Given the visitor has opened the "my places"
- And the visitor has opened the "shortcut window"
- When the visitor presses Escape
- Then the "my places" is still open

### Scenario: The menu of a shortcut closes before the search

- Given the visitor has opened the "search"
- And the visitor has opened the "shortcut menu"
- When the visitor presses Escape
- Then the "search" is still open

### Scenario: The window of a shortcut closes before the menu it was opened from

- Given the visitor has opened the "shortcut menu"
- And the visitor has opened the "shortcut window"
- When the visitor presses Escape
- Then the "shortcut menu" is still open

### Scenario: The photos in full screen close before the window to save a place

- Given the visitor has opened the "save window"
- And the visitor has opened the "photo viewer"
- When the visitor presses Escape
- Then the "save window" is still open

### Scenario: The sheet of a spot closes before the list of a kind

- Given the visitor has opened the "spot"
- And the visitor has opened the "kind list"
- When the visitor presses the back button
- Then the "kind list" is still open

### Scenario: The sheet of a place closes before the list of a kind

- Given the visitor has opened the "kind list"
- And the visitor has opened the "place"
- When the visitor presses Escape
- Then the "kind list" is still open

### Scenario: The sheet of a district closes before the list of a kind

- Given the visitor has opened the "kind list"
- And the visitor has opened the "district"
- When the visitor presses Escape
- Then the "kind list" is still open

### Scenario: The sheet of a spot closes before the sheet of a place

- Given the visitor has opened the "spot"
- And the visitor has opened the "place"
- When the visitor presses the back button
- Then the "place" is still open

### Scenario: The directions close before the sheet of a place

- Given the visitor has opened the "place"
- And the visitor has opened the "directions"
- When the visitor presses Escape
- Then the "place" is still open

### Scenario: The field of directions being typed in closes before the directions

- Given the visitor has opened the "directions"
- And the visitor has opened the "directions field"
- When the visitor presses the back button
- Then the "directions" is still open

### Scenario: The window of the time of a trip closes before the directions

- Given the visitor has opened the "directions"
- And the visitor has opened the "trip time window"
- When the visitor presses the back button
- Then the "directions" is still open

### Scenario: The detail of a trip closes before the directions

- Given the visitor has opened the "directions"
- And the visitor has opened the "trip detail"
- When the visitor presses the back button
- Then the "directions" is still open

### Scenario: Escape closes the detail of a trip before the directions

- Given the visitor has opened the "directions"
- And the visitor has opened the "trip detail"
- When the visitor presses Escape
- Then the "directions" is still open

### Scenario: The search closes last

- Given the visitor has opened the "search"
- And the visitor has opened the "kind list"
- When the visitor presses the back button
- Then the "search" is still open

## Rule: The app adds one entry to the history while something is open

### Scenario: One element is open

- When the visitor has opened the "spot"
- Then the app has added 1 entry to the history

### Scenario: A second element above adds no entry

- Given the visitor has opened the "spot"
- When the visitor has opened the "map menu"
- Then the app has added 1 entry to the history

### Scenario: The entry goes when everything is closed another way

- Given the visitor has opened the "spot"
- When the visitor closes the "spot" with its own button
- Then the app has added 0 entry to the history

### Scenario: An entry stays while something is still open after the back button

- Given the visitor has opened the "spot"
- And the visitor has opened the "map menu"
- When the visitor presses the back button
- Then the app has added 1 entry to the history

## Rule: Going to another page closes the window it was asked from

### Scenario: The "About" window leads to another page

- Given the visitor has opened the "about"
- When the visitor goes to another page
- Then the "about" is closed

### Scenario: The entry of the window goes with it

- Given the visitor has opened the "about"
- When the visitor goes to another page
- Then the app has added 0 entry to the history
