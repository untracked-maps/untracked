# Feature: Review a place

> The visitor rates a place from 1 to 5 stars, and may tell what they
> thought, sign with a nickname and add up to 4 photos. The review goes to
> the review service, which keeps one review of the visitor per place: a
> new one replaces the former. The visitor may remove their review. Until
> the end of the rebuild plan, the review service is simulated and keeps
> the review on the device.

## Rule: A review needs a rating of 1 to 5 stars

### Scenario: A review rated 4 stars

- Given the visitor rates the place 4 stars
- When the visitor publishes their review
- Then the service keeps a review rated 4

### Scenario: A review without a rating

- Given the visitor rates the place 0 stars
- When the visitor publishes their review
- Then the service keeps no review

## Rule: A review keeps what the visitor wrote, and nothing around it

### Scenario: Spaces around the text and the nickname

- Given the visitor rates the place 4 stars
- And the visitor writes " Très bon café, accueil souriant. "
- And the visitor signs " Héron du canal "
- When the visitor publishes their review
- Then the service keeps a review saying "Très bon café, accueil souriant."
- And the review is signed "Héron du canal"

### Scenario: A text and a nickname of spaces only

- Given the visitor rates the place 3 stars
- And the visitor writes " "
- And the visitor signs " "
- When the visitor publishes their review
- Then the service keeps a review without text
- And the review is signed by nobody

## Rule: A review holds 1,000 characters of text, 40 of nickname and 4 photos

### Scenario: Texts and photos beyond their limits

- Given the visitor rates the place 5 stars
- And the visitor writes 1001 characters
- And the visitor signs with 41 characters
- And the visitor adds 5 photos
- When the visitor publishes their review
- Then the service keeps a review of 1000 characters, signed with 40, with 4 photos

## Rule: A review holds each photo once

### Scenario: The same photo added twice

- Given the visitor rates the place 5 stars
- And the visitor adds the same photo 2 times
- When the visitor publishes their review
- Then the service keeps a review with 1 photo

## Rule: A review is dated the day it is published

### Scenario: A review published on 17 December 2026

- Given the day is 2026-12-17
- And the visitor rates the place 4 stars
- When the visitor publishes their review
- Then the service keeps a review published on 2026-12-17

## Rule: A review is sent once, however often the visitor publishes it

### Scenario: The visitor publishes twice while it is sent

- Given the visitor rates the place 4 stars
- When the visitor publishes their review twice while it is sent
- Then the service is asked once

## Rule: A failed sending is told, and may be tried again

### Scenario: The service refuses the review

- Given the review service refuses reviews
- And the visitor rates the place 4 stars
- When the visitor publishes their review
- Then the sending failed

## Rule: The visitor may remove their review

### Scenario: The visitor removes their review

- Given the visitor rates the place 4 stars
- When the visitor publishes their review, then removes it
- Then the service keeps no review
