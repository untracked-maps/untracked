# Feature: Correct a place

> The visitor corrects what is wrong on a place, as they see it on the
> spot: its name, its address, its website, its phone, its terrace and its
> wheelchair access. The correction goes to OpenStreetMap with the
> visitor's account, and the visitor sees it on the place for 7 days.
> Until the end of the rebuild plan, the OpenStreetMap account and service
> are simulated, and the correction is kept on the device.

## Rule: A website is completed with https://, and needs a dot

### Scenario: Typed websites

- When the visitor types these websites
  | typed                  | kept                    |
  | ---------------------- | ----------------------- |
  | cafedeslilas.fr        | https://cafedeslilas.fr |
  | http://cafedeslilas.fr | http://cafedeslilas.fr  |
  | cafedeslilas           | refused as website      |
  | ftp://cafedeslilas.fr  | refused as website      |
  |                        | refused as empty        |
- Then each line reads as kept

## Rule: A phone number is written the international way

### Scenario: Typed phone numbers

- When the visitor types these phone numbers
  | typed             | kept              |
  | ----------------- | ----------------- |
  | 0145510000        | +33 1 45 51 00 00 |
  | 01 45 51 00 00    | +33 1 45 51 00 00 |
  | +33 6 12 34 56 78 | +33 6 12 34 56 78 |
  | 01 45             | refused as phone  |
- Then each line reads as kept

## Rule: A house number is a number, maybe with bis, ter or a letter

### Scenario: Typed addresses

- When the visitor types these addresses
  | number | street        | kept                 |
  | ------ | ------------- | -------------------- |
  | 12     | rue des Lilas | 12 rue des Lilas     |
  | 12bis  | rue des Lilas | 12 bis rue des Lilas |
  | 12 b   | rue des Lilas | 12 B rue des Lilas   |
  |        | rue des Lilas | rue des Lilas        |
  | douze  | rue des Lilas | refused as number    |
  | 12     |               | refused as street    |
- Then each line reads as kept

## Rule: A terrace and a wheelchair access are chosen among their answers

### Scenario: No answer chosen

- When the visitor chooses no answer for the terrace
- Then the terrace line reads "refused as choice"

## Rule: Only what differs from the place is a correction

### Scenario: The same phone typed again

- Given a place whose phone is "+33 1 45 51 00 00"
- When the visitor corrects the phone to "+33 1 45 51 00 00"
- And the visitor corrects the name to "Café des Lilas et du Canal"
- Then the visitor sends 1 correction

## Rule: A correction is sent with an OpenStreetMap account

### Scenario: The visitor is signed in

- Given the visitor is signed in to OpenStreetMap
- When the visitor sends a new name for the place
- Then the correction is sent

### Scenario: The visitor is signed out

- Given the visitor is signed out of OpenStreetMap
- When the visitor sends a new name for the place
- Then the correction is not sent, for want of an account

## Rule: A correction is sent once, however often the visitor sends it

### Scenario: The visitor sends twice while it is sent

- Given the visitor is signed in to OpenStreetMap
- When the visitor sends a new name twice while it is sent
- Then OpenStreetMap is asked once

## Rule: A place changed meanwhile by someone else refuses the correction

### Scenario: A conflict

- Given the visitor is signed in to OpenStreetMap
- And someone else changed the place meanwhile
- When the visitor sends a new name for the place
- Then the visitor is told of the conflict

## Rule: The visitor sees their correction on the place for 7 days

### Scenario: A name corrected some hours ago

- Given the visitor corrected the name to "Café des Lilas et du Canal"
- When the visitor opens the place these hours later
  | hours | name                       |
  | ----- | -------------------------- |
  | 167   | Café des Lilas et du Canal |
  | 168   | Café des Lilas             |
- Then each line reads as kept

## Rule: A new correction of the place replaces the former, line by line

### Scenario: The phone corrected after the name

- Given the visitor is signed in to OpenStreetMap
- And the visitor corrected the name to "Café des Lilas et du Canal" 24 hours ago
- When the visitor sends the phone "+33 1 45 51 00 01"
- Then the place is named "Café des Lilas et du Canal" with the phone "+33 1 45 51 00 01"
