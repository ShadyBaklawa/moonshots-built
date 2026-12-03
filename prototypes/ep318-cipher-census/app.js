const RANK = { weak: 0, "quantum-vulnerable": 1, ok: 2 };
const RISK_LABEL = { weak: "weak", "quantum-vulnerable": "quantum-vulnerable", ok: "OK" };

const EXAMPLE_CERT = `-----BEGIN CERTIFICATE-----
MIIDGDCCAgCgAwIBAgIIEPv4GxNDatYwDQYJKoZIhvcNAQELBQAwTDEcMBoGA1UE
ChMTRXhhbXBsZSBNaWQtU2l6ZSBDbzEsMCoGA1UEAxMjbGVnYWN5LXZwbi1nYXRl
d2F5LmV4YW1wbGUuaW50ZXJuYWwwHhcNMjYwMTE1MDAwMDAwWhcNMjcwMTE1MDAw
MDAwWjBMMRwwGgYDVQQKExNFeGFtcGxlIE1pZC1TaXplIENvMSwwKgYDVQQDEyNs
ZWdhY3ktdnBuLWdhdGV3YXkuZXhhbXBsZS5pbnRlcm5hbDCCASIwDQYJKoZIhvcN
AQEBBQADggEPADCCAQoCggEBAM8O0DNXNzR5LqKgyuxe8TQPK++o/bmmJmm7LWX3
MDRD1hltZe38e5s2cmaCpPpj28Afiqzx8JJMV9eAZRbK5NHm8TYDVkNKwSJ0XwKA
tq7VtmxUaH8zfXMyqUehUL1ioZgoqimqmZd2cR6Ws+8wNAX32weIRckFUc+PErxw
FLiyG+qPmKp7F/VRf23UoKcgTW/HlTlqtnXMfl1JuUvhOMroJZVPrzrZEgb+58CM
jdYKJj22oYu70BJBrfyq2eopTm6ijC9gfBph00kHyQJHzMGXoSCp6rDOsp/ZVc9E
ehwLOag1ZO8Ayduvy2db1bE/YdDvbwYt4b2hyORaqZZQj/ECAwEAATANBgkqhkiG
9w0BAQsFAAOCAQEAhiKuHXW1VagSifQuUcxODrxHK2dwzgQJ3yO1Fltcze1w7O1O
A0gHQv5oAsHwMBv2NlbROEIFytzgBY6xTqAKGC50zR3BqJjb3JSHUJEKLz72v0v0
Iitcee2fPrPAC3WAMSHzOxppV+zNr6HRaAA99+3De1kGSSTi2ullvyi/7YY6gtUv
T/zfK1q5Q27Wlvg4ua88a8WlDGcSdBNjS9VlbCUmduZPVmGDacj8zpIEZBlD5pFD
TnFwliUoo7GpnwJk+43fXkcZn1cTnWhjgZKcJdfwdctKuAVzFcqHb3tBqyRIfpHk
lWGga5Bt97Gg0XRSEjFjYcXhcwNPi5bvHUMw5Q==
-----END CERTIFICATE-----`;

const EXAMPLE_SSH = `ssh-rsa AAAAB3NzaC1yc2EAAAADAQABAAAAgQCS9RsHPydglPs6lO/6EqOcKT8FR6ADnlMjMC4M35DVcCXdw2S/5N2PlgheAxDRaFpNEb0QUv+TXOLTKI+fLn1AryOn3kCI/Jax9c7xZgg/G8exgTaHaIfiuz1rwL9ZpZtjpX46TO0ICddlDovQqV94hLRlUcNW/6w+ydHlURmHAw== legacy-admin@jumpbox
ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAICou+SyktEulLx+G3q6dvToOMYC1HUUHnh3/JXb8otus deploy@build-01`;

const EXAMPLE_CIPHERS = `ECDHE-RSA-AES256-GCM-SHA384, ECDHE-RSA-AES128-GCM-SHA256, AES128-SHA, DES-CBC3-SHA, RC4-MD5
TLS_AES_256_GCM_SHA384`;

const EXAMPLE_BROKEN = `-----BEGIN CERTIFICATE-----
not actually base64 der data, just text pasted by mistake
-----END CERTIFICATE-----
this-is-not-a-known-cipher-or-key-format
ssh-rsa not-valid-base64!!! comment`;

let rows = [];

function fmtDate(d) {
  if (!d || isNaN(d.getTime())) return "—";
  return d.toISOString().slice(0, 10);
}

function buildRow(item) {
  const base = { raw: item.text.length > 80 ? item.text.slice(0, 77) + "…" : item.text };
  try {
    if (item.kind === "pem") {
      const c = parseCertificate(item.text);
      const expired = c.notAfter.getTime() < Date.now();
      let rating;
      if (c.sigWeak || expired || (c.keyKind === "RSA" && c.keyBits < 2048) || (c.keyKind.startsWith("EC") && c.keyBits < 224)) {
        rating = "weak";
      } else if (c.postQuantum) {
        rating = "ok";
      } else {
        rating = "quantum-vulnerable";
      }
      const notes = [];
      if (expired) notes.push("expired");
      if (c.sigWeak) notes.push(`${c.sigHash} signature is broken`);
      if (c.postQuantum) notes.push("post-quantum signature scheme");
      return {
        ...base,
        source: "Certificate",
        identifier: "serial " + c.serial,
        algorithm: c.keyKind,
        keySize: c.keyBits,
        detail: c.sigHash,
        expiry: fmtDate(c.notAfter),
        expiredSort: expired,
        rating,
        notes: notes.join("; ") || "—",
      };
    }
    if (item.kind === "ssh") {
      const k = parseSshKeyLine(item.text);
      const weak = k.keyType === "ssh-dss" || (k.keyType === "ssh-rsa" && k.keyBits < 2048);
      return {
        ...base,
        source: "SSH key",
        identifier: k.comment || "(no comment)",
        algorithm: k.keyKind,
        keySize: k.keyBits,
        detail: k.keyType,
        expiry: "n/a",
        expiredSort: false,
        rating: weak ? "weak" : "quantum-vulnerable",
        notes: weak ? "key type/size below modern minimum" : "classical algorithm, breaks under Shor's algorithm",
      };
    }
    if (item.kind === "cipher") {
      const c = classifyCipherSuite(item.text);
      if (!c) throw new Error("not a recognized cipher-suite name");
      return {
        ...base,
        source: "Cipher suite",
        identifier: item.text,
        algorithm: c.encName,
        keySize: null,
        detail: item.text,
        expiry: "n/a",
        expiredSort: false,
        rating: c.rating,
        notes: c.notes.join("; ") || "—",
      };
    }
  } catch (e) {
    return { ...base, source: item.kind, error: e.message };
  }
}

function render() {
  const ok = rows.filter((r) => !r.error);
  const errors = rows.filter((r) => r.error);

  ok.sort((a, b) => {
    const rankDiff = RANK[a.rating] - RANK[b.rating];
    if (rankDiff !== 0) return rankDiff;
    if (a.expiredSort !== b.expiredSort) return a.expiredSort ? -1 : 1;
    const aSize = a.keySize || 99999;
    const bSize = b.keySize || 99999;
    return aSize - bSize;
  });

  const counts = { weak: 0, "quantum-vulnerable": 0, ok: 0 };
  ok.forEach((r) => counts[r.rating]++);

  document.getElementById("summary").innerHTML = ok.length
    ? `<span class="count weak">${counts.weak} weak</span>` +
      `<span class="count quantum">${counts["quantum-vulnerable"]} quantum-vulnerable</span>` +
      `<span class="count ok">${counts.ok} OK</span>` +
      (errors.length ? `<span class="count err">${errors.length} couldn't parse</span>` : "")
    : "";

  const tbody = document.getElementById("rows");
  tbody.innerHTML = "";
  if (!ok.length) {
    document.getElementById("empty-state").style.display = errors.length ? "none" : "block";
  } else {
    document.getElementById("empty-state").style.display = "none";
  }
  document.getElementById("results-table").style.display = ok.length ? "table" : "none";

  for (const r of ok) {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><span class="badge badge-${r.rating}">${RISK_LABEL[r.rating]}</span></td>
      <td>${r.source}</td>
      <td class="mono">${escapeHtml(r.identifier)}</td>
      <td>${escapeHtml(r.algorithm)}</td>
      <td>${r.keySize ? r.keySize + "-bit" : "—"}</td>
      <td>${escapeHtml(r.expiry)}</td>
      <td class="notes">${escapeHtml(r.notes)}</td>
    `;
    tbody.appendChild(tr);
  }

  const errBox = document.getElementById("errors");
  errBox.innerHTML = "";
  if (errors.length) {
    errBox.style.display = "block";
    const list = document.createElement("ul");
    errors.forEach((e) => {
      const li = document.createElement("li");
      li.innerHTML = `<span class="mono">${escapeHtml(e.raw)}</span> — ${escapeHtml(e.error)}`;
      list.appendChild(li);
    });
    errBox.appendChild(list);
  } else {
    errBox.style.display = "none";
  }

  document.getElementById("download-csv").disabled = ok.length === 0;
  window.__rows = ok;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function scan() {
  const raw = document.getElementById("input").value;
  const items = extractItems(raw);
  rows = items.map(buildRow);
  render();
}

function downloadCsv() {
  const data = window.__rows || [];
  const header = ["risk", "source", "identifier", "algorithm", "key_size_bits", "expiry", "notes"];
  const lines = [header.join(",")];
  for (const r of data) {
    const row = [RISK_LABEL[r.rating], r.source, r.identifier, r.algorithm, r.keySize || "", r.expiry, r.notes]
      .map((v) => `"${String(v).replace(/"/g, '""')}"`);
    lines.push(row.join(","));
  }
  const blob = new Blob([lines.join("\n")], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "cipher-census-rotation-table.csv";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("scan-btn").addEventListener("click", scan);
  document.getElementById("download-csv").addEventListener("click", downloadCsv);
  document.getElementById("clear-btn").addEventListener("click", () => {
    document.getElementById("input").value = "";
    rows = [];
    render();
  });
  document.getElementById("load-cert").addEventListener("click", () => {
    document.getElementById("input").value = EXAMPLE_CERT;
    scan();
  });
  document.getElementById("load-ssh").addEventListener("click", () => {
    document.getElementById("input").value = EXAMPLE_SSH;
    scan();
  });
  document.getElementById("load-ciphers").addEventListener("click", () => {
    document.getElementById("input").value = EXAMPLE_CIPHERS;
    scan();
  });
  document.getElementById("load-broken").addEventListener("click", () => {
    document.getElementById("input").value = EXAMPLE_BROKEN;
    scan();
  });
  render();
});
