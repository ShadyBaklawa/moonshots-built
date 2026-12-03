# Cipher Census

A crypto rotation inventory: paste PEM certificates, SSH public keys (`authorized_keys` /
`known_hosts` lines), or TLS cipher-suite names, and get back a table ranking each one as
**weak**, **quantum-vulnerable**, or **OK**, sorted so the items to fix first are at the top —
plus a CSV to hand to whoever owns the migration.

## Where this came from

On Moonshots episode 318, "Can AI Hack Everything? Inside Cybersecurity's COVID Moment"
(around 00:04:33), Salim Ismail argues that institutions need an ongoing ability to rotate
cryptography instead of a fixed design, responding to rumours that an unreleased model had
"sort of, quote, cracked 2048-bit encryption." The opportunity behind this prototype is a
fixed-fee "Key Rotation Readiness Sprint" for mid-size companies that have no dedicated PKI
team and no idea where their RSA/EC keys actually live.

## How to use it

1. Paste any mix of PEM certificates, SSH public key lines, and/or cipher-suite names into the
   box — any order, any combination. Or click one of the **Example** buttons to try it with
   sample data, including a deliberately broken paste.
2. Click **Scan & rank**. Each item is parsed and rated; the table sorts weak and
   quantum-vulnerable items above anything rated OK, and within a rating, expired or
   smaller-key items first.
3. Click **Download CSV** to save the rotation table.

## What's real vs. simulated

- **Real parsing, real math.** The page contains a small hand-written DER/ASN.1 reader for
  X.509 certificates, an SSH wire-format reader for public keys, and a pattern-based classifier
  for TLS cipher-suite names. Every row in the table is computed from the bytes you paste —
  nothing is canned or looked up from a server.
- **Nothing leaves the browser.** There are no `fetch`/`XHR` calls anywhere in the code; the
  bundled algorithm/OID/cipher tables in `algorithms.js` are the only "dataset," and they ship
  with the page.
- **The example inputs are synthetic.** The example certificate and SSH keys were generated
  for this demo with a throwaway, locally-generated RSA/Ed25519 keypair — they are not real
  credentials from any system. The 2048-bit rumour and the "next 18 months" quote are shown
  only as episode context, labeled "as stated on the podcast."
- **Quantum-vulnerability is a classical judgment, not a live attack.** "Quantum-vulnerable"
  means the algorithm (RSA, ECDSA, Ed25519, classical Diffie-Hellman) is known to be breakable
  by Shor's algorithm on a sufficiently large quantum computer — it does not mean it's broken
  today.

## Ideas for v2

- Parse PKCS#7/PKCS#12 bundles and `.jks`/`.p12` style inputs, not just single PEM blocks.
- Detect hybrid post-quantum TLS key-exchange groups (e.g. X25519MLKEM768) from a pasted
  `openssl s_client` handshake log, not just the cipher-suite name.
- Let a visitor upload a folder of certs/keys (via the File System Access API) instead of
  copy-pasting text.
- Add a second CSV column set tuned for ticketing systems (Jira/ServiceNow import format).

## Changelog

### v1
- Initial release: PEM certificate, SSH public key, and TLS cipher-suite parsing with a
  ranked rotation table, CSV export, and per-item error handling for malformed input.
