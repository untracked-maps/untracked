---
status: proposed
date: 2026-12-24
decision-makers:
  - oertio
  - marc-gavanier
---

# A backup locked by a key derived by Argon2id and sealed by AES-GCM

## Context and Problem Statement

A visitor keeps a copy of their places in a file, to find them again on a new device (#329). The file holds what a transfer holds ([0042](0042-the-qr-code-of-a-transfer-drawn-by-a-small-encoder-loaded-on-demand.md)): the schema.org list of [0041](0041-a-shared-list-travels-in-the-fragment-as-a-compressed-schema-org-item-list.md), with each place written whole, so that the file outlives the places of the app, and the day of the backup, uncompressed so that it stays readable without the app. It names the visitor's home and work, and it is kept wherever the visitor likes: a cloud drive, a computer, a message to themselves. The visitor may therefore lock it with a password of their choice; nobody can open it without that password, the visitor neither.

Whoever holds the file can try passwords as fast as their hardware allows: no server slows them down, and none ever sees the file. The key derivation is the only cost of each guess. The shape of external data comes from a standard, and a standard is never rewritten but imported from the library that implements it ([0012](0012-the-shape-of-external-data-comes-from-a-standard.md)).

How is the key derived from the password, how is the file sealed, in what shape is the sealed file written, and when is the code loaded?

## Decision Drivers

- The cost of each guess to an attacker holding the file, on graphics cards above all.
- A standard implemented by a maintained library, or by the browser itself.
- The weight added, minified and compressed, and nothing added to the start-up of the map page.
- The Content Security Policy, which allows no evaluated code ([0019](0019-a-strict-content-security-policy-built-from-hashes.md)).
- A wait of about a second at most on a phone, once per backup or restoration.

## Considered Options

- Argon2id from @noble/hashes, AES-GCM from the browser, in a JSON Web Encryption written by jose
- Argon2id from @noble/hashes, AES-GCM from the browser, in an envelope of the app's own
- PBKDF2-HMAC-SHA256 and AES-GCM, both from the browser
- scrypt from @noble/hashes, AES-GCM from the browser
- Argon2id compiled to WebAssembly by hash-wasm, AES-GCM from the browser
- HKDF and AES-GCM, both from the browser

## Decision Outcome

Chosen option: « Argon2id from @noble/hashes, AES-GCM from the browser, in a JSON Web Encryption written by jose », because Argon2id is the key derivation that best resists guessing on graphics cards, the first one OWASP's Password Storage Cheat Sheet recommends, standardised by RFC 9106; @noble/hashes implements it in plain JavaScript, maintained, without dependency and without WebAssembly; the browser's Web Crypto holds the key; and the sealed file is a JSON Web Encryption, standardised by RFC 7516, whose cipher A256GCM is AES-256-GCM of NIST SP 800-38D, written and read by jose, the library that implements it, as decision 0012 asks.

### Parameters

The key derivation uses OWASP's minimum for Argon2id: 19 MiB of memory, 2 passes, 1 lane, a random salt of 16 bytes and a key of 32 bytes, kept in the browser and never exported.

The locked file is a JSON Web Encryption in the flattened JSON serialisation: `protected`, `iv`, `ciphertext` and `tag`. Its protected header names the key management `dir`, the key being the derived one, and the cipher `A256GCM`; jose draws the initialisation vector of 12 bytes. JOSE registers no password-based key management but PBES2, which derives with PBKDF2: the parameters of Argon2id therefore go in a private header parameter, `argon2id`, holding `m`, `t` and `p` as RFC 9106 names them, and the salt in base64url. The protected header is authenticated by AES-GCM, so a file whose parameters were changed is not opened. Any JOSE library opens the file once given the key; only the derivation is the app's.

A file naming other parameters, another key management or another cipher is refused as not a backup: the app derives only with the parameters it knows, so a file cannot make it spend more memory or time. A wrong password and a damaged sealed file look the same to AES-GCM, so the app cannot tell them apart.

### Loaded at the first gesture that needs it

Both libraries are imported only when a backup is locked or unlocked, each in a chunk of its own with a size cap of its own, as lean-qr has. Their chunks measured 5,641 B for @noble/hashes and 9,101 B for jose 6.2.18, compressed, when they were chosen. The derivation is asynchronous and yields to the page while it runs.

### Consequences

- Good, because each guess costs an attacker 19 MiB of memory, which limits how many a graphics card runs at once.
- Good, because the map page loads none of it at start-up, and an unlocked backup never loads it.
- Good, because the sealed file is a standard any JOSE library reads with the key.
- Good, because the Content Security Policy is unchanged.
- Bad, because the code loaded on demand grows by the libraries, 5.6 kB and 9.1 kB, where PBKDF2 in an envelope of the app's own would have added nothing.
- Bad, because JOSE registers no Argon2id: a JOSE library opens the file only once given the key, derived by code outside it.
- Bad, because plain JavaScript is slower than WebAssembly: 212 ms where hash-wasm takes 62 ms on the machine measured, so a phone may wait close to a second.
- Neutral, because a short password chosen by a person stays guessable offline whatever the derivation. NIST SP 800-63B-4 keeps 8 characters as the floor and asks for 15 where a password is the only factor: the derivation slows each guess, it does not make up for a short password.

### Confirmation

A size cap on each library's chunk fails the build if it grows. The unit tests open a file locked by the app with its password, refuse it with another one, check that the locked file is a JSON Web Encryption whose protected header shows its parameters and nothing of what it holds, and refuse other parameters, another key management and another cipher.

## Pros and Cons of the Options

Measured on 2026-12-06: the derivation alone, minified and compressed with gzip, and its time once in Node 26 on the session's machine, with OWASP's minimum parameters.

| Option | Standard | Compressed | Time | Maintenance |
| --- | --- | --- | --- | --- |
| Argon2id, @noble/hashes 2.4.0 | RFC 9106 | 5,641 B | 212 ms | MIT, no dependency, August 2026 |
| PBKDF2-HMAC-SHA256, 600,000 iterations, Web Crypto | RFC 8018, NIST SP 800-132 | 0 B | 82 ms | the browser |
| scrypt, @noble/hashes 2.4.0 | RFC 7914 | 4,887 B | 447 ms | MIT, no dependency, August 2026 |
| Argon2id, hash-wasm 4.13.0 | RFC 9106 | 11,360 B | 62 ms | MIT, November 2026, WebAssembly |
| scrypt, scrypt-js 3.0.1 | RFC 7914 | 3,056 B | 1,040 ms | MIT, last released in 2022 |

The envelope of the sealed file, measured the same day, encryption and decryption only:

| Option | Standard | Compressed | Maintenance |
| --- | --- | --- | --- |
| jose 6.2.18, flattened JSON serialisation | RFC 7516 | 9,101 B | MIT, no dependency, November 2026 |
| An envelope of the app's own | none | about 0.2 kB less in the app's code | the app |

### An envelope of the app's own

No weight, but a shape that no standard describes and no tool reads, where decision 0012 asks for a standard first; and RFC 7516 covers everything but the derivation.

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
- [RFC 7516, JSON Web Encryption](https://www.rfc-editor.org/rfc/rfc7516.html)
- [jose](https://github.com/panva/jose)
