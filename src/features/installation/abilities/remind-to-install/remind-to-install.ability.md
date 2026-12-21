# Feature: Remind to install

> Once the visitor has made some use of the app, a card suggests to install
> it. It never insists: it comes back once, two weeks after « Later », then
> never again. The device keeps the days of use and the answers, and sends
> nothing.

## Rule: The visitor is reminded after a sign of use, or on the third day of use

### Scenario: The visitor has only opened the app

- When the visitor opens the app on "2026-12-21"
- Then the app does not remind the visitor to install it

### Scenario: The visitor saves a place

- When the visitor opens the app on "2026-12-21"
- And the visitor gives a sign of use
- Then the app reminds the visitor to install it

### Scenario: The visitor opens the app on three days, not in a row

- When the visitor opens the app on "2026-12-21"
- And the visitor opens the app on "2026-12-24"
- And the visitor opens the app on "2027-01-05"
- Then the app reminds the visitor to install it

### Scenario: The visitor opens the app three times on two days

- When the visitor opens the app on "2026-12-21"
- And the visitor opens the app on "2026-12-21"
- And the visitor opens the app on "2026-12-22"
- Then the app does not remind the visitor to install it

## Rule: An answered reminder comes back once, two weeks later

### Scenario: The visitor answers « Later »

- Given the visitor answered the reminder on "2026-12-21"
- Then the app does not remind the visitor to install it

### Scenario: The visitor comes back thirteen days later

- Given the visitor answered the reminder on "2026-12-21"
- When the visitor opens the app on "2027-01-03"
- Then the app does not remind the visitor to install it

### Scenario: The visitor comes back fourteen days later

- Given the visitor answered the reminder on "2026-12-21"
- When the visitor opens the app on "2027-01-04"
- Then the app reminds the visitor to install it

### Scenario: The visitor answers « Later » a second time

- Given the visitor answered the reminder on "2026-12-21"
- And the visitor answered the reminder on "2027-01-04"
- When the visitor opens the app on "2027-06-01"
- Then the app does not remind the visitor to install it

## Rule: The reminder waits for a free map and an app that can be installed

### Scenario: A sheet is open, then closed

- Given something is open on the map
- When the visitor opens the app on "2026-12-21"
- And the visitor gives a sign of use
- Then the app does not remind the visitor to install it
- When the visitor closes everything on the map
- Then the app reminds the visitor to install it

### Scenario: The app is already installed

- Given the app cannot be installed
- When the visitor opens the app on "2026-12-21"
- And the visitor gives a sign of use
- Then the app does not remind the visitor to install it
