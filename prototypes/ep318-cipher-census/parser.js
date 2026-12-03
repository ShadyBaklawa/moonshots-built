// Local-only parsing: PEM/X.509 DER, SSH public keys, TLS cipher-suite strings.
// Nothing in this file touches the network.

function base64ToBytes(b64) {
  const clean = b64.replace(/[^A-Za-z0-9+/=]/g, "");
  const bin = atob(clean);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

// ---- Minimal DER reader ----------------------------------------------------

function readTLV(bytes, pos) {
  if (pos >= bytes.length) throw new Error("unexpected end of DER data");
  const tag = bytes[pos];
  const constructed = (tag & 0x20) !== 0;
  let p = pos + 1;
  let len = bytes[p];
  p += 1;
  if (len & 0x80) {
    const n = len & 0x7f;
    if (n === 0) throw new Error("indefinite-length DER not supported");
    len = 0;
    for (let i = 0; i < n; i++) { len = len * 256 + bytes[p]; p += 1; }
  }
  const start = p;
  const end = p + len;
  if (end > bytes.length) throw new Error("DER length exceeds buffer");
  return { tag, constructed, start, end, next: end };
}

function children(bytes, node) {
  const out = [];
  let p = node.start;
  while (p < node.end) {
    const t = readTLV(bytes, p);
    out.push(t);
    p = t.next;
  }
  return out;
}

function bytesToBigInt(bytes) {
  let hex = "0";
  for (let i = 0; i < bytes.length; i++) hex += bytes[i].toString(16).padStart(2, "0");
  return BigInt("0x" + hex);
}

function bitLength(bytes) {
  let i = 0;
  while (i < bytes.length - 1 && bytes[i] === 0) i++;
  const first = bytes[i];
  if (first === 0) return 0;
  return (bytes.length - i - 1) * 8 + (32 - Math.clz32(first));
}

function readOID(bytes, node) {
  const buf = bytes.slice(node.start, node.end);
  const parts = [];
  let first = true;
  let val = 0;
  for (let i = 0; i < buf.length; i++) {
    val = val * 128 + (buf[i] & 0x7f);
    if (!(buf[i] & 0x80)) {
      if (first) { parts.push(Math.floor(val / 40)); parts.push(val % 40); first = false; }
      else parts.push(val);
      val = 0;
    }
  }
  return parts.join(".");
}

function readTime(bytes, node) {
  const s = new TextDecoder().decode(bytes.slice(node.start, node.end));
  let y, mo, d, h, mi, se;
  if (node.tag === 0x17) { // UTCTime YYMMDDHHMMSSZ
    const yy = parseInt(s.slice(0, 2), 10);
    y = yy < 50 ? 2000 + yy : 1900 + yy;
    [mo, d, h, mi, se] = [s.slice(2, 4), s.slice(4, 6), s.slice(6, 8), s.slice(8, 10), s.slice(10, 12)].map(Number);
  } else { // GeneralizedTime YYYYMMDDHHMMSSZ
    y = Number(s.slice(0, 4));
    [mo, d, h, mi, se] = [s.slice(4, 6), s.slice(6, 8), s.slice(8, 10), s.slice(10, 12), s.slice(12, 14)].map(Number);
  }
  return new Date(Date.UTC(y, mo - 1, d, h, mi, se));
}

function parseCertificate(pem) {
  const body = pem
    .replace(/-----BEGIN CERTIFICATE-----/g, "")
    .replace(/-----END CERTIFICATE-----/g, "")
    .trim();
  if (!body) throw new Error("empty certificate block");
  const der = base64ToBytes(body);
  const cert = readTLV(der, 0);
  const [tbs, sigAlgNode] = children(der, cert);
  const tbsChildren = children(der, tbs);

  let idx = 0;
  let versionNode = null;
  if (tbsChildren[idx].tag === 0xa0) { versionNode = tbsChildren[idx]; idx++; }
  const serialNode = tbsChildren[idx++];
  const sigAlgInTbs = tbsChildren[idx++];
  idx++; // issuer
  const validityNode = tbsChildren[idx++];
  idx++; // subject
  const spkiNode = tbsChildren[idx++];

  const sigAlgOid = readOID(der, children(der, sigAlgInTbs)[0]);
  const sigInfo = OID_SIG_ALG[sigAlgOid] || { name: sigAlgOid, hash: "unknown", weak: false };

  const validityParts = children(der, validityNode);
  const notBefore = readTime(der, validityParts[0]);
  const notAfter = readTime(der, validityParts[1]);

  const spkiParts = children(der, spkiNode);
  const algNode = spkiParts[0];
  const algParts = children(der, algNode);
  const pubAlgOid = readOID(der, algParts[0]);
  const pubAlgInfo = OID_PUBKEY_ALG[pubAlgOid] || { kind: pubAlgOid };

  const bitStringNode = spkiParts[1];
  const keyBytes = der.slice(bitStringNode.start + 1, bitStringNode.end); // skip unused-bits byte

  let keyKind = pubAlgInfo.kind;
  let keyBits = pubAlgInfo.fixedBits || null;
  let curveName = null;

  if (keyKind === "RSA") {
    const rsaSeq = readTLV(keyBytes, 0);
    const [modNode] = children(keyBytes, rsaSeq);
    keyBits = bitLength(keyBytes.slice(modNode.start, modNode.end));
  } else if (keyKind === "EC") {
    const curveOid = readOID(der, algParts[1]);
    const curve = EC_CURVES[curveOid];
    curveName = curve ? curve.name : curveOid;
    keyBits = curve ? curve.bits : null;
    keyKind = "EC";
  }

  const serial = bytesToBigInt(der.slice(serialNode.start, serialNode.end)).toString(16);

  return {
    type: "certificate",
    keyKind: curveName ? `EC (${curveName})` : keyKind,
    keyBits,
    sigHash: sigInfo.hash,
    sigWeak: sigInfo.weak,
    notBefore,
    notAfter,
    serial,
    postQuantum: !!pubAlgInfo.postQuantum,
  };
}

// ---- SSH public keys --------------------------------------------------------

function sshReadString(buf, pos) {
  const len = (buf[pos] << 24 | buf[pos + 1] << 16 | buf[pos + 2] << 8 | buf[pos + 3]) >>> 0;
  const start = pos + 4;
  const end = start + len;
  if (end > buf.length) throw new Error("truncated SSH key blob");
  return { bytes: buf.slice(start, end), next: end };
}

function parseSshKeyLine(line) {
  const tokens = line.trim().split(/\s+/).filter(Boolean);
  const typeIdx = tokens.findIndex((t) => SSH_KEY_TYPES.includes(t));
  if (typeIdx === -1) throw new Error("unrecognized SSH key type");
  const keyType = tokens[typeIdx];
  const blobToken = tokens[typeIdx + 1];
  if (!blobToken) throw new Error("missing key data after type");
  const comment = tokens.slice(typeIdx + 2).join(" ") || null;
  const blob = base64ToBytes(blobToken);

  let pos = 0;
  const { bytes: innerType, next } = sshReadString(blob, pos);
  pos = next;
  const typeStr = new TextDecoder().decode(innerType);

  let keyBits = null;
  let curveName = null;

  if (typeStr === "ssh-ed25519" || typeStr === "ssh-ed448") {
    keyBits = typeStr === "ssh-ed25519" ? 256 : 456;
  } else if (typeStr === "ssh-rsa") {
    const e = sshReadString(blob, pos); pos = e.next;
    const n = sshReadString(blob, pos); pos = n.next;
    keyBits = bitLength(n.bytes);
  } else if (typeStr === "ssh-dss") {
    const p = sshReadString(blob, pos); pos = p.next;
    keyBits = bitLength(p.bytes);
  } else if (typeStr.startsWith("ecdsa-sha2-")) {
    const curve = sshReadString(blob, pos); pos = curve.next;
    curveName = new TextDecoder().decode(curve.bytes);
    keyBits = SSH_CURVE_BITS[curveName] || null;
  } else if (typeStr.includes("ed25519")) {
    keyBits = 256;
  } else {
    throw new Error("unsupported SSH key encoding: " + typeStr);
  }

  return {
    type: "ssh-key",
    keyType,
    keyKind: curveName ? `ECDSA (${curveName})` : keyType.replace("ssh-", "").toUpperCase(),
    keyBits,
    comment,
  };
}

// ---- Item splitting ----------------------------------------------------------

function extractItems(raw) {
  const items = [];
  const pemRe = /-----BEGIN CERTIFICATE-----[\s\S]*?-----END CERTIFICATE-----/g;
  let text = raw;
  let m;
  while ((m = pemRe.exec(raw)) !== null) {
    items.push({ kind: "pem", text: m[0] });
  }
  text = raw.replace(pemRe, "\n");

  // Catch unterminated / malformed PEM headers left behind.
  const strayBegin = /-----BEGIN CERTIFICATE-----[\s\S]*/g;
  let stray;
  while ((stray = strayBegin.exec(text)) !== null) {
    items.push({ kind: "pem", text: stray[0] });
    text = text.replace(stray[0], "");
  }

  const lines = text.split(/\n/).map((l) => l.trim()).filter(Boolean);
  for (const line of lines) {
    const tokens = line.split(/\s+/);
    const hasSshType = tokens.some((t) => SSH_KEY_TYPES.includes(t));
    if (hasSshType) {
      items.push({ kind: "ssh", text: line });
      continue;
    }
    const parts = line.split(/[,:]/).map((p) => p.trim()).filter(Boolean);
    for (const part of parts) {
      items.push({ kind: "cipher", text: part });
    }
  }
  return items;
}
