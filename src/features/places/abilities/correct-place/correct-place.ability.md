# Feature: Correct a place

> The visitor corrects what is wrong on a place, as they see it on the
> spot: its name, its address, its website, its phone, its opening hours,
> its terrace and its wheelchair access. The correction goes to OpenStreetMap with the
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

## Rule: The opening hours start from those of the place

### Scenario: Opening hours read

- When the visitor opens the opening hours of these places
  | opening hours                            | kept                                               |
  | ---------------------------------------- | -------------------------------------------------- |
  | Mo-Sa 07:00-20:00; Su 08:00-19:00        | Mo-Sa 07:00-20:00; Su 08:00-19:00                  |
  | Fr,Sa 19:00-02:00                        | Fr,Sa 19:00-02:00                                  |
  | Mo-Su 07:00-02:00                        | Mo-Su 07:00-02:00                                  |
  | Mo 00:00-24:00                           | Mo 00:00-24:00                                     |
  | Sa 00:00-24:00; Su 00:00-09:00           | Sa 00:00-24:00; Su 00:00-09:00                     |
  | 24/7                                     | 24/7                                               |
  | Mo-Sa 10:00-19:00; Su unknown            | Mo-Sa 10:00-19:00 without details                  |
  | Mo-Sa 10:00-19:00; PH off                | Mo-Sa 10:00-19:00 without holidays                 |
  | Apr-Sep 10:00-18:30; Oct-Mar 10:00-18:00 | Mo-Su 10:00-18:00 without details                  |
  | Mo-Su 10:00-18:00; May 01 off            | Mo-Su 10:00-18:00 without details                  |
  | Mo-Sa 10:00-19:00; PH off; May 02 off    | Mo-Sa 10:00-19:00 without holidays without details |
  | Mo 08:00-09:00,10:00-11:00,12:00-13:00   | Mo 08:00-09:00,10:00-11:00 without details         |
  | 9h-18h sauf dimanche                     | unreadable                                         |
  |                                          | nothing                                            |
- Then each line reads as kept

## Rule: A closed day opened takes the hours of the nearest open day before it, else after it

### Scenario: Days touched

- When the visitor touches these days
  | opening hours                  | day     | kept                              |
  | ------------------------------ | ------- | --------------------------------- |
  | Mo 09:00-12:00; We 10:00-19:00 | tuesday | Mo,Tu 09:00-12:00; We 10:00-19:00 |
  | We 10:00-19:00                 | monday  | Mo 10:00-19:00; We 10:00-19:00    |
  | Mo-Fr 09:00-19:00              | friday  | Mo-Th 09:00-19:00                 |
  |                                | monday  | refused as incomplete             |
- Then each line reads as kept

## Rule: The tools copy the hours of a day onto others

### Scenario: Tools used

- When the visitor uses these tools
  | opening hours                              | tool             | kept                                           |
  | ------------------------------------------ | ---------------- | ---------------------------------------------- |
  | Mo 09:00-12:00,14:00-19:00; Sa 10:00-13:00 | monday to friday | Mo-Fr 09:00-12:00,14:00-19:00; Sa 10:00-13:00  |
  | Tu 09:00-19:00; Th,Sa 10:00-13:00          | first open day   | Tu 09:00-19:00; Th 09:00-19:00; Sa 09:00-19:00 |
  | Mo-Fr 09:00-19:00                          | all day          | 24/7                                           |
  | Mo-Fr 09:00-19:00                          | all day twice    | Mo-Fr 09:00-19:00                              |
- Then each line reads as kept

## Rule: Opening hours are a day open at least, complete times and ranges that do not overlap

### Scenario: Typed opening hours

- When the visitor types these opening hours
  | typed                                  | kept                           |
  | -------------------------------------- | ------------------------------ |
  | monday 9:00-12:00, 14:00-19:00         | Mo 09:00-12:00,14:00-19:00     |
  | monday 9:00-19:00; tuesday 9:00-19:00  | Mo,Tu 09:00-19:00              |
  | friday 19:00-2:00                      | Fr 19:00-02:00                 |
  | friday 19:00-2:00; saturday 19:00-3:00 | Fr 19:00-02:00, Sa 19:00-03:00 |
  | friday 19:00-2:00; saturday 2:00-12:00 | Fr 19:00-02:00, Sa 02:00-12:00 |
  | monday 22:00-0:00                      | Mo 22:00-24:00                 |
  | monday 0:00-24:00                      | Mo 00:00-24:00                 |
  |                                        | refused as closed week         |
  | monday ?-19:00                         | refused as incomplete          |
  | monday 9:00-9:00                       | refused as incomplete          |
  | monday 9:00-14:00, 12:00-19:00         | refused as overlap             |
  | friday 19:00-2:00; saturday 1:00-12:00 | refused as overlap of days     |
  | sunday 19:00-2:00; monday 1:00-12:00   | refused as overlap of days     |
- Then each line reads as kept

## Rule: Only what differs from the place is a correction

### Scenario: The same phone typed again

- Given a place whose phone is "+33 1 45 51 00 00"
- When the visitor corrects the phone to "+33 1 45 51 00 00"
- And the visitor corrects the name to "Café des Lilas et du Canal"
- Then the visitor sends 1 correction

### Scenario: The same opening hours confirmed

- When the visitor confirms the opening hours of these places after these changes
  | opening hours                            | touched        | kept                                     |
  | ---------------------------------------- | -------------- | ---------------------------------------- |
  | Mo-Sa 10:00-19:00; PH off                |                | Mo-Sa 10:00-19:00; PH off                |
  | Apr-Sep 10:00-18:30; Oct-Mar 10:00-18:00 |                | Apr-Sep 10:00-18:30; Oct-Mar 10:00-18:00 |
  | Tu-Su 10:00-18:00; PH off                | sunday, sunday | Tu-Su 10:00-18:00; PH off                |
  | Tu-Su 10:00-18:00; PH off                | sunday         | Tu-Sa 10:00-18:00                        |
- Then each line reads as kept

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
