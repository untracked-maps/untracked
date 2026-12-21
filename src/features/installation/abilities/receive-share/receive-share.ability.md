# Feature: Receive a text shared to the app

> The installed app stands in the « Share » menu of the phone, where the browser
> allows it. The text shared to it stays on the device.

## Rule: Only the installed app gets ready to receive

### Scenario: The visitor opens the installed app

- When the visitor opens the map in the installed app
- Then the app gets ready to receive a shared text

### Scenario: The visitor installs the app

- Given the visitor has the map open in a tab of the browser
- When the visitor installs the app from that tab
- Then the app gets ready to receive a shared text

### Scenario: The visitor only browses

- When the visitor opens the map in a tab of the browser
- Then the app does not get ready to receive a shared text

## Rule: A shared text is read once

### Scenario: The visitor shares a text to the app

- When the app opens with "Café de Flore" shared to it
- Then the app receives the text "Café de Flore"
- And the app no longer keeps the shared text

### Scenario: The visitor opens the app with nothing shared

- When the app opens with nothing shared to it
- Then the app receives no text
