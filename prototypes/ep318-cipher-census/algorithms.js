// Bundled reference tables: OIDs, SSH key types, cipher-suite name fragments.
// No network calls — everything the classifier needs ships in this file.

const OID_SIG_ALG = {
  "1.2.840.113549.1.1.2": { name: "md2WithRSAEncryption", hash: "MD5", weak: true },
  "1.2.840.113549.1.1.4": { name: "md5WithRSAEncryption", hash: "MD5", weak: true },
  "1.2.840.113549.1.1.5": { name: "sha1WithRSAEncryption", hash: "SHA-1", weak: true },
  "1.2.840.113549.1.1.11": { name: "sha256WithRSAEncryption", hash: "SHA-256", weak: false },
  "1.2.840.113549.1.1.12": { name: "sha384WithRSAEncryption", hash: "SHA-384", weak: false },
  "1.2.840.113549.1.1.13": { name: "sha512WithRSAEncryption", hash: "SHA-512", weak: false },
  "1.2.840.113549.1.1.10": { name: "rsassaPss", hash: "SHA-256 (PSS)", weak: false },
  "1.2.840.10040.4.3": { name: "dsa-with-sha1", hash: "SHA-1", weak: true },
  "2.16.840.1.101.3.4.3.1": { name: "dsa-with-sha256", hash: "SHA-256", weak: false },
  "1.2.840.10045.4.1": { name: "ecdsa-with-SHA1", hash: "SHA-1", weak: true },
  "1.2.840.10045.4.3.1": { name: "ecdsa-with-SHA224", hash: "SHA-224", weak: false },
  "1.2.840.10045.4.3.2": { name: "ecdsa-with-SHA256", hash: "SHA-256", weak: false },
  "1.2.840.10045.4.3.3": { name: "ecdsa-with-SHA384", hash: "SHA-384", weak: false },
  "1.2.840.10045.4.3.4": { name: "ecdsa-with-SHA512", hash: "SHA-512", weak: false },
  "1.3.101.112": { name: "Ed25519", hash: "SHA-512 (built in)", weak: false },
  "1.3.101.113": { name: "Ed448", hash: "SHAKE256 (built in)", weak: false },
};

const OID_PUBKEY_ALG = {
  "1.2.840.113549.1.1.1": { kind: "RSA" },
  "1.2.840.10040.4.1": { kind: "DSA" },
  "1.2.840.10045.2.1": { kind: "EC" },
  "1.3.101.112": { kind: "Ed25519", fixedBits: 256 },
  "1.3.101.113": { kind: "Ed448", fixedBits: 456 },
  // NIST CSOR draft/final arcs for FIPS 204 (ML-DSA, née Dilithium) — included so a
  // post-quantum cert is flagged OK instead of "unknown" if a client ever sends one.
  "2.16.840.1.101.3.4.3.17": { kind: "ML-DSA-44", fixedBits: 44 * 32, postQuantum: true },
  "2.16.840.1.101.3.4.3.18": { kind: "ML-DSA-65", fixedBits: 65 * 32, postQuantum: true },
  "2.16.840.1.101.3.4.3.19": { kind: "ML-DSA-87", fixedBits: 87 * 32, postQuantum: true },
};

const EC_CURVES = {
  "1.2.840.10045.3.1.7": { name: "P-256 (secp256r1)", bits: 256 },
  "1.3.132.0.34": { name: "P-384 (secp384r1)", bits: 384 },
  "1.3.132.0.35": { name: "P-521 (secp521r1)", bits: 521 },
  "1.3.132.0.10": { name: "secp256k1", bits: 256 },
};

const SSH_KEY_TYPES = [
  "ssh-ed25519", "ssh-ed448", "ssh-rsa", "ssh-dss",
  "ecdsa-sha2-nistp256", "ecdsa-sha2-nistp384", "ecdsa-sha2-nistp521",
  "sk-ssh-ed25519@openssh.com", "sk-ecdsa-sha2-nistp256@openssh.com",
];

const SSH_CURVE_BITS = { nistp256: 256, nistp384: 384, nistp521: 521 };

// Pattern classifier for TLS cipher-suite strings (OpenSSL and IANA naming, plus common
// scanner output from tools like `openssl ciphers -v`, nmap and testssl.sh).
function classifyCipherSuite(raw) {
  const s = raw.toUpperCase();
  const looksLikeCipher =
    /(TLS_|SSL_)/.test(s) ||
    /(AES|CHACHA20|3DES|DES|RC4|RC2|NULL|CAMELLIA|SEED|IDEA)/.test(s) ||
    /(ECDHE|DHE|EDH|ECDH|RSA|DSS|PSK|ANON|ADH|AECDH|GOST)/.test(s);
  if (!looksLikeCipher) return null;

  let rating = "quantum-vulnerable";
  let notes = [];

  if (/(NULL|EXPORT|EXP-|^EXP)/.test(s)) {
    rating = "weak"; notes.push("null/export grade cipher");
  }
  if (/(RC4|RC2|\bDES\b|MD5)/.test(s) && !/3DES|DES-CBC3|DES_CBC3/.test(s)) {
    rating = "weak"; notes.push("broken cipher or hash component");
  }
  if (/3DES|DES-CBC3|DES_CBC3/.test(s)) {
    rating = "weak"; notes.push("3DES is deprecated (64-bit block size)");
  }
  if (/(ANON|ADH|AECDH)/.test(s)) {
    rating = "weak"; notes.push("anonymous key exchange, no authentication");
  }
  if (rating !== "weak") {
    if (/(ECDHE|DHE|EDH)/.test(s)) {
      notes.push("forward-secret, but classical Diffie-Hellman breaks under Shor's algorithm");
    } else if (/(TLS_AES|TLS_CHACHA20)/.test(s)) {
      notes.push("TLS 1.3 name — key exchange group negotiated separately, assume classical by default");
    } else if (/RSA/.test(s)) {
      notes.push("static RSA key exchange, no forward secrecy");
    }
  }

  const kindMatch = s.match(/AES[_-]?(128|256)/);
  const encName = /CHACHA20/.test(s) ? "ChaCha20-Poly1305"
    : kindMatch ? `AES-${kindMatch[1]}`
    : /3DES|DES-CBC3/.test(s) ? "3DES"
    : /RC4/.test(s) ? "RC4"
    : /NULL/.test(s) ? "none"
    : "unknown";

  return { rating, encName, notes };
}
