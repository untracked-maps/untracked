# Feature: Install the app

> A visitor who often comes back can put the app on the home screen of the
> device. Each browser has its own way: a window it opens itself, steps to
> follow in its menus, or no way at all, and then the app says where to
> open the page. Once installed, the app no longer offers it.

## Rule: Each browser is told its own way to install

### Scenario: The visitor comes with each browser

- Then each browser is offered its own way to install:
  | system   | browser    | way            |
  | -------- | ---------- | -------------- |
  | iphone   | safari     | share button   |
  | iphone   | other      | share menu     |
  | iphone   | brave      | open in safari |
  | iphone   | embedded   | open elsewhere |
  | ipad     | safari     | share button   |
  | android  | firefox    | firefox menu   |
  | android  | embedded   | open elsewhere |
  | android  | other      | open elsewhere |
  | android  | announcing | none           |
  | computer | firefox    | none           |
  | computer | safari     | none           |
  | computer | announcing | none           |

### Scenario: The visitor asks how to install on an iPhone

- Given the visitor browses with "safari" on "iphone"
- When the visitor asks to install the app
- Then the app explains the way "share button"

## Rule: A browser that can install the app says so, and opens its own window

### Scenario: The browser says it can install the app

- Given the visitor browses with "announcing" on "android"
- When the browser says it can install the app
- Then the app offers the way "browser window"

### Scenario: The visitor refuses in the window of the browser

- Given the visitor browses with "announcing" on "android"
- When the browser says it can install the app
- And the visitor asks to install the app
- And the visitor refuses in the window of the browser
- Then the app offers no way to install

### Scenario: The browser says it again after a refusal

- Given the visitor browses with "announcing" on "android"
- When the browser says it can install the app
- And the visitor asks to install the app
- And the visitor refuses in the window of the browser
- And the browser says it can install the app
- Then the app offers the way "browser window"

## Rule: Once installed, the app no longer offers it

### Scenario: The visitor installs the app

- Given the visitor browses with "announcing" on "computer"
- When the browser says it can install the app
- And the browser has installed the app
- Then the app says it is installed

### Scenario: The visitor opens the installed app

- Given the visitor has opened the installed app with "safari" on "iphone"
- Then the app offers no way to install

## Rule: The installed app asks the browser to keep its data, unless the browser would ask the visitor

### Scenario: The browser answers by itself

- Given the visitor has opened the installed app with "safari" on "iphone"
- Then the browser is asked to keep the data

### Scenario: Firefox would ask the visitor

- Given the visitor has opened the installed app with "firefox" on "android"
- Then the browser is not asked to keep the data
