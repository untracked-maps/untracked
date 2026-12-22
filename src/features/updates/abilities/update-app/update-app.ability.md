# Feature: Update the app

> A visitor may keep an old version of the app open while a new one is
> published. The app looks for it when it opens, when the visitor comes back
> to it, and every ten minutes. Just opened, it reloads by itself, once; later,
> a banner offers to update. Neither happens while the visitor does anything
> else, so that nothing is ever lost.

## Rule: The app that has just opened reloads by itself, once, when the map is free

### Scenario: A new version is out when the app opens

- Given a new version of the app is out
- When the visitor opens the app that was published before
- Then the app reloads by itself
- And no update is offered

### Scenario: The version is the last one

- When the visitor opens the app that was published before
- Then the app stays as it is
- And no update is offered

### Scenario: Something is open when the new version is found

- Given a new version of the app is out
- And the visitor is busy on the map
- When the visitor opens the app that was published before
- Then the app stays as it is
- And no update is offered

### Scenario: What was open is closed a moment later

- Given a new version of the app is out
- And the visitor is busy on the map
- When the visitor opens the app that was published before
- And the visitor is done on the map
- Then the app stays as it is
- And the update is offered

### Scenario: The new version comes out after the opening

- When the visitor opens the app that was published before
- And 15 seconds go by
- And a new version of the app comes out
- And the visitor comes back to the app
- Then the app stays as it is
- And the update is offered

### Scenario: The app was opened by a text shared to it

- Given a new version of the app is out
- And a text was shared to the app
- When the visitor opens the app that was published before
- Then the app stays as it is
- And the update is offered

### Scenario: The old version comes back after the reload

- Given a new version of the app is out
- And the app has already reloaded by itself
- When the visitor opens the app that was published before
- Then the app stays as it is
- And the update is offered

## Rule: The app looks for a new version every ten minutes

### Scenario: The visitor never leaves the app

- When the visitor opens the app that was published before
- And a new version of the app comes out
- And 600 seconds go by
- Then the update is offered

### Scenario: Ten minutes have not gone by

- When the visitor opens the app that was published before
- And a new version of the app comes out
- And 599 seconds go by
- Then no update is offered

## Rule: The update waits for a free map and for the network

### Scenario: The visitor opens a place

- Given the update has been offered
- When the visitor is busy on the map
- Then no update is offered
- When the visitor is done on the map
- Then the update is offered

### Scenario: The network goes, then comes back

- Given the update has been offered
- When the network goes
- Then no update is offered
- When the network comes back
- Then the update is offered

## Rule: A file gone with the old version is offered the update at once

### Scenario: The guidance cannot start

- Given the visitor is busy on the map
- When the visitor opens the app that was published before
- And a new version of the app comes out
- And a file of the app is missing
- Then the update is offered

### Scenario: A file is missing for another reason

- When the visitor opens the app that was published before
- And a file of the app is missing
- Then no update is offered

## Rule: The app updates only when the site answers

### Scenario: The site answers

- Given the update has been offered
- When the visitor updates the app
- Then the app reloads

### Scenario: The site does not answer

- Given the update has been offered
- And the site does not answer
- When the visitor updates the app
- Then the app stays as it is
- And the visitor is told that there is no connection

## Rule: An app that cannot start, a file of its version being gone, reloads once the page has changed

### Scenario: The site already gives the new page

- Given a file the app needs to start is gone
- And the site gives the page of "the new version"
- When the visitor opens the page of the old version
- Then the page has been asked 1 time
- And the page reloads

### Scenario: The site still gives the old page

- Given a file the app needs to start is gone
- And the site gives the page of "the old version"
- When the visitor opens the page of the old version
- Then the page has been asked 1 time
- And the page does not reload

### Scenario: The site gives the new page at last

- Given a file the app needs to start is gone
- And the site gives in turn the pages of:

  | the old version |
  | an error |
  | nothing |
  | the new version |

- When the visitor opens the page of the old version
- And the visitor waits for 30 seconds
- Then the page has been asked 4 times
- And the page reloads

### Scenario: Several files are gone

- Given a file the app needs to start is gone
- And a file the app needs to start is gone
- And the site gives the page of "the old version"
- When the visitor opens the page of the old version
- Then the page has been asked 1 time

### Scenario: The app has started

- Given the app has started
- And a file the app needs to start is gone
- When the visitor opens the page of the old version
- Then the page has been asked 0 times

### Scenario: An image is gone

- Given an image is gone
- When the visitor opens the page of the old version
- Then the page has been asked 0 times
