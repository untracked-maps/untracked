# Feature: Tell the connection

> A visitor whose phone loses the network, in the metro for example, is told
> so once, and told again when it comes back. What they asked for meanwhile
> then arrives by itself.

## Rule: The visitor is told when the connection leaves and when it returns

### Scenario: The connection leaves

- Given the visitor uses the app with a connection
- When the connection leaves
- Then the visitor is told that the connection is lost

### Scenario: The connection returns

- Given the visitor uses the app with a connection
- When the connection leaves
- And the connection returns
- Then the visitor is told that the connection is restored

### Scenario: The visitor opens the app without a connection

- Given the visitor uses the app without a connection
- Then the visitor is told that the connection is lost

## Rule: A connection that never left is not worth a word

### Scenario: The visitor opens the app with a connection

- Given the visitor uses the app with a connection
- Then the visitor is told nothing about the connection
