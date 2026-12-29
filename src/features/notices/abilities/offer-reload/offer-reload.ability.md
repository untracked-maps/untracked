# Feature: Offer to reload the app

> A visitor whose app missed a part of itself, on a bad network for example,
> would press a button that does nothing. They are told so, and offered to
> reload the app, which brings that part back.

## Rule: A part of the app that was missed is told until the app is reloaded

### Scenario: A part of the app is missed

- Given the visitor uses the app with the network
- When a part of the app is missed
- Then the visitor is offered to reload the app

### Scenario: Every part of the app comes

- Given the visitor uses the app with the network
- Then the visitor is not offered to reload the app

## Rule: Reloading is offered only when it can work

### Scenario: The network leaves after a part was missed

- Given the visitor uses the app with the network
- When a part of the app is missed
- And the network leaves the visitor
- Then the visitor is not offered to reload the app

### Scenario: The network comes back after a part was missed

- Given the visitor uses the app with the network
- When a part of the app is missed
- And the network leaves the visitor
- And the network comes back to the visitor
- Then the visitor is offered to reload the app

## Rule: Another message comes first

### Scenario: The visitor is told something else

- Given the visitor uses the app with the network
- When a part of the app is missed
- And the visitor is told something else
- Then the visitor is not offered to reload the app

### Scenario: The other message is gone

- Given the visitor uses the app with the network
- When a part of the app is missed
- And the visitor is told something else
- And the other message is gone
- Then the visitor is offered to reload the app
