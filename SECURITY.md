# Security Policy — Suhail GRC Platform

## Supported Versions

| Version | Supported |
|---------|-----------|
| 2.x     | ✅        |
| 1.x     | ❌        |

## Reporting a Vulnerability

If you discover a security vulnerability, please report it responsibly:

1. **Do NOT** open a public GitHub issue
2. Email: security@suhail-grc.com
3. Include: description, steps to reproduce, potential impact
4. Expected response time: 48 hours

## Security Features

- JWT authentication via HttpOnly cookies (XSS-resistant)
- CSRF protection with SameSite cookies
- Rate limiting on authentication endpoints (5 attempts/minute)
- Refresh token rotation with blacklisting
- Content Security Policy (CSP) headers
- RBAC with 7 roles + object-level permissions
- Automated audit trail via Django signals (14 models tracked)
- Input validation on all API endpoints

## Dependencies

Security updates are monitored via GitHub Dependabot.

---

## Known Advisories and Mitigations

### `xlsx` (SheetJS) — GHSA-4r6h-8v6p-xvw6, GHSA-5pgg-2g8v-p4x9

The npm `xlsx` package on the public registry is unmaintained since
2023 and carries two open advisories:

| Advisory | Class | Trigger |
|---|---|---|
| [GHSA-4r6h-8v6p-xvw6](https://github.com/advisories/GHSA-4r6h-8v6p-xvw6) | Prototype Pollution | Parsing a maliciously-crafted file via `XLSX.read` / `XLSX.readFile` |
| [GHSA-5pgg-2g8v-p4x9](https://github.com/advisories/GHSA-5pgg-2g8v-p4x9) | ReDoS | Parsing attacker-controlled strings via the `sheet_to_*` family |

**Both advisories require the application to call a parse API.**

#### Why these are not exploitable in Suhail

Suhail uses `xlsx` **only for export** — generating workbooks from
in-memory JSON for users to download. The full surface, verified at
commit `9d761cf`:

- **11 files** import the package (10 production + 1 test).
- **5 APIs** are used, all on the write/build path:

  ```
  XLSX.utils.json_to_sheet
  XLSX.utils.book_new
  XLSX.utils.book_append_sheet
  XLSX.writeFile
  import('xlsx')        // dynamic import
  ```

- **Zero calls** to any parse function. Verification:

  ```bash
  grep -rn "XLSX\.read\|XLSX\.readFile\|sheet_to_json\|XLSX\.utils\.sheet_to\|XLSX\.utils\.decode" \
       frontend/src --include="*.js" --include="*.jsx"
  → no matches
  ```

Because both advisories require an attacker-controlled value to flow
into a parse API, and Suhail never calls one, the published exploit
chains have no surface here.

#### Decision

The GitHub Dependabot alerts for `xlsx` are dismissed with reason
**"vulnerable code not used"**. The package stays at its current
version (`0.18.5`) — switching to the official SheetJS CDN
distribution or to `exceljs` was considered but rejected as
unnecessary churn given the zero exploit surface.

#### ⚠️ Future-proofing — read before adding any xlsx import

**If you add any of the following to Suhail, the dismissal above
becomes wrong and both advisories become live**:

- `XLSX.read(...)` / `XLSX.readFile(...)`
- `XLSX.utils.sheet_to_json(...)` (or any `sheet_to_*` reader)
- Any code path that accepts a user-uploaded `.xlsx` and feeds its
  bytes into `xlsx`.

Before merging such a change you **must**:

1. Migrate the parsing path to a maintained library (`exceljs` is
   the recommended replacement — same Excel-2007+ support, actively
   patched).
2. Update or remove this section of `SECURITY.md`.
3. Re-evaluate the Dependabot dismissal — it is no longer valid.

Each `import('xlsx')` site in the codebase carries a one-line
warning pointing back to this section.
