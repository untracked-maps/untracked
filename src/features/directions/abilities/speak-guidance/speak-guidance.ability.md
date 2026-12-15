# Feature: Speak the guidance

> The visitor follows a guided route without looking at the screen.
> Each new instruction of the guidance is read aloud by a voice of the
> device, in the language of the page. The visitor mutes the voice and
> turns it on again; the choice is kept on the device.
> Only the voices installed on the device read: a voice that sends the
> text to a service is never used.

## Rule: Each instruction is read aloud, a new one cutting the one before

### Scenario: The first instruction is read when the guidance starts

- Given the device has a voice of the language of the page
- When the guidance gives the instruction "In 350 metres, turn left."
- Then the voice reads "In 350 metres, turn left."

### Scenario: The next instruction is read in its turn

- Given the device has a voice of the language of the page
- When the guidance gives the instruction "In 350 metres, turn left."
- And the guidance gives the instruction "In 1.2 kilometres, turn right."
- Then the voice reads "In 1.2 kilometres, turn right."

### Scenario: A new instruction cuts the one being read

- Given the device has a voice of the language of the page
- When the guidance gives the instruction "In 350 metres, turn left."
- And the guidance gives the instruction "In 1.2 kilometres, turn right."
- Then the voice stopped reading "In 350 metres, turn left."

### Scenario: The voice is on at first

- Given the device has a voice of the language of the page
- When the guidance gives the instruction "In 350 metres, turn left."
- Then the voice is on

## Rule: The visitor mutes the voice, and the choice is kept on the device

### Scenario: Muting stops the instruction being read

- Given the device has a voice of the language of the page
- When the guidance gives the instruction "In 350 metres, turn left."
- And the visitor mutes the voice
- Then the voice stopped reading "In 350 metres, turn left."

### Scenario: A muted voice reads nothing more

- Given the device has a voice of the language of the page
- When the guidance gives the instruction "In 350 metres, turn left."
- And the visitor mutes the voice
- And the guidance gives the instruction "In 1.2 kilometres, turn right."
- Then the voice read nothing but "In 350 metres, turn left."

### Scenario: Turning the voice on again reads the instruction of the moment

- Given the device has a voice of the language of the page
- And the visitor muted the voice last time
- When the guidance gives the instruction "In 350 metres, turn left."
- And the visitor turns the voice on
- Then the voice reads "In 350 metres, turn left."

### Scenario: The voice muted last time stays muted

- Given the device has a voice of the language of the page
- And the visitor muted the voice last time
- When the guidance gives the instruction "In 350 metres, turn left."
- Then the voice read nothing

## Rule: Without a voice of the page's language on the device, the guidance is silent

### Scenario: A device without a voice of the language reads nothing

- Given the device has no voice of the language of the page
- When the guidance gives the instruction "In 350 metres, turn left."
- Then the voice read nothing

### Scenario: A device without a voice of the language has no voice to mute

- Given the device has no voice of the language of the page
- When the guidance gives the instruction "In 350 metres, turn left."
- Then there is no voice

### Scenario: A voice installed late reads the instruction of the moment

- Given the device has no voice of the language of the page
- When the guidance gives the instruction "In 350 metres, turn left."
- And a voice of the language of the page is installed
- Then the voice reads "In 350 metres, turn left."
