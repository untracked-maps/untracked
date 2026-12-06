---
status: proposed
date: 2026-12-06
decision-makers:
  - oertio
  - marc-gavanier
---

# A backup locked by a key derived by Argon2id and sealed by AES-GCM

## Context and Problem Statement

A visitor keeps a copy of their places in a file, to find them again on a new device (#329). The file holds what a transfer holds ([0042](0042-the-qr-code-of-a-transfer-drawn-by-a-small-encoder-loaded-on-demand.md)): the schema.org list of [0041](0041-a-shared-list-travels-in-the-fragment-as-a-compressed-schema-org-item-list.md), with the day of the backup, uncompressed so that it stays readable without the app. It names the visitor's home and work, and it is kept wherever the visitor likes: a cloud drive, a computer, a message to themselves. The visitor may therefore lock it with a password of their choice, of 8 characters at least, typed twice; nobody can open it without that password, the visitor neither.

Whoever holds the file can try passwords as fast as their hardware allows: no server slows them down, and none ever sees the file. The key derivation is the only cost of each guess. The shape of external data comes from a standard, and a standard is never rewritten but imported from the library that implements it ([0012](0012-the-shape-of-external-data-comes-from-a-standard.md)).

How is the key derived from the password, how is the file sealed, and when is the code loaded?

## Decision Drivers

- The cost of each guess to an attacker holding the file, on graphics cards above all.
- A standard implemented by a maintained library, or by the browser itself.
- The weight added, minified and compressed, and nothing added to the start-up of the map page.
- The Content Security Policy, which allows no evaluated code ([0019](0019-a-strict-content-security-policy-built-from-hashes.md)).
- A wait of about a second at most on a phone, once per backup or restoration.

## Considered Options

- Argon2id from @noble/hashes, AES-GCM from the browser
- PBKDF2-HMAC-SHA256 and AES-GCM, both from the browser
- scrypt from @noble/hashes, AES-GCM from the browser
- Argon2id compiled to WebAssembly by hash-wasm, AES-GCM from the browser
- HKDF and AES-GCM, both from the browser

## Decision Outcome

Chosen option: « Argon2id from @noble/hashes, AES-GCM from the browser », because Argon2id is the key derivation that best resists guessing on graphics cards, the first one OWASP's Password Storage Cheat Sheet recommends, standardised by RFC 9106; @noble/hashes implements it in plain JavaScript, maintained, without dependency and without WebAssembly; and the browser's Web Crypto seals the file with AES-256-GCM, standardised by NIST SP 800-38D, at no weight.

### Parameters

The key derivation uses OWASP's minimum for Argon2id: 19 MiB of memory, 2 passes, 1 lane, a random salt of 16 bytes and a key of 32 bytes. AES-GCM uses a random initialisation vector of 12 bytes. The locked file names the format, the derivation and its parameters, the salt, the cipher and the vector, then the sealed data in Base64; it never shows what it holds. A file naming other parameters is refused as not a backup: the app derives only with the parameters it knows, so a file cannot make it spend more memory or time. A wrong password and a damaged sealed file look the same to AES-GCM, so both say « Mot de passe incorrect ».

### Loaded at the first gesture that needs it

The library is imported only when a backup is locked or unlocked, in a chunk of its own with a size cap of its own, as lean-qr has. Its chunk measured 5,641 B compressed when it was chosen. The derivation is asynchronous and yields to the page while it runs.

### Consequences

- Good, because each guess costs an attacker 19 MiB of memory, which limits how many a graphics card runs at once.
- Good, because the map page loads none of it at start-up, and an unlocked backup never loads it.
- Good, because the Content Security Policy is unchanged.
- Bad, because the code loaded on demand grows by the library, 5.6 kB, where PBKDF2 would have added nothing.
- Bad, because plain JavaScript is slower than WebAssembly: 212 ms where hash-wasm takes 62 ms on the machine measured, so a phone may wait close to a second.
- Neutral, because a password of 8 characters chosen by a person stays guessable offline whatever the derivation: the window says « Une phrase de plusieurs mots est plus sûre. ». NIST SP 800-63B-4 keeps 8 characters as the floor and asks for 15 where a password is the only factor; the product owner chose 8.

### Confirmation

A size cap on the library's chunk fails the build if it grows. The unit tests open a file locked by the app with its password, refuse it with another one, check that the locked file shows its parameters and nothing of what it holds, and refuse other parameters.

## Pros and Cons of the Options

Measured on 2026-12-06: the derivation alone, minified and compressed with gzip, and its time once in Node 26 on the session's machine, with OWASP's minimum parameters.

| Option | Standard | Compressed | Time | Maintenance |
| --- | --- | --- | --- | --- |
| Argon2id, @noble/hashes 2.4.0 | RFC 9106 | 5,641 B | 212 ms | MIT, no dependency, August 2026 |
| PBKDF2-HMAC-SHA256, 600,000 iterations, Web Crypto | RFC 8018, NIST SP 800-132 | 0 B | 82 ms | the browser |
| scrypt, @noble/hashes 2.4.0 | RFC 7914 | 4,887 B | 447 ms | MIT, no dependency, August 2026 |
| Argon2id, hash-wasm 4.13.0 | RFC 9106 | 11,360 B | 62 ms | MIT, November 2026, WebAssembly |
| scrypt, scrypt-js 3.0.1 | RFC 7914 | 3,056 B | 1,040 ms | MIT, last released in 2022 |

### PBKDF2 from the browser

Weightless and standard, and the choice of OWASP where FIPS-140 is required. But each guess costs only computation, which graphics cards run in parallel by the thousand: the iterations slow every device alike, the visitor's phone as much as the attacker's card.

### scrypt from @noble/hashes

Memory-hard, and OWASP's choice when Argon2id is not available; with its 128 MiB it is lighter than Argon2id by 0.8 kB but twice as slow here, and Argon2id is available.

### Argon2id from hash-wasm

The fastest, but twice as heavy, and its WebAssembly needs `wasm-unsafe-eval` in the Content Security Policy.

### HKDF from the browser

Not a password derivation: it expects a key that is already random, and costs an attacker nothing per guess.

## More Information

- [The ability that writes and reads a backup](../../src/features/my-places/abilities/share-list/share-list.ability.md)
- [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
- [RFC 9106, Argon2](https://www.rfc-editor.org/rfc/rfc9106.html)
- [NIST SP 800-63B-4, passwords](https://pages.nist.gov/800-63-4/sp800-63b/passwords/)
- [@noble/hashes](https://github.com/paulmillr/noble-hashes)
