# R6.5 — Scaife / Perseus URN verification

**Verdict: YES — working URN-access pattern established via the GitHub mirror of the Perseus canonical TEI.**

## Vectors tested (2026-04-23 Pafsa R6)

| # | URL | HTTP | Size | Content |
|---|-----|------|------|---------|
| 1 | `https://scaife.perseus.org/library/urn:cts:greekLit:tlg0525.tlg001.perseus-grc2:1.14/` | **404** | 2834 B | Scaife 404 HTML page. The `/library/...` form does not resolve per-chapter without further path work; tried verbatim as per brief. |
| 2 | `https://raw.githubusercontent.com/PerseusDL/canonical-greekLit/master/data/tlg0525/tlg001/tlg0525.tlg001.perseus-grc2.xml` | **200** | **2,988,101 B** | **Full Pausanias Greek TEI**, TEI/EpiDoc wrapper, 7078 `<div>` nodes, chapter structure with `@n="1.14"` etc. Confirmed by header: `<title xml:lang="grc">Ἑλλάδος Περιηγήσεως</title>`, editor Spiro, Perseus/Tufts. |
| 3 | `https://catalog.perseus.org/catalog/urn:cts:greekLit:tlg0525.tlg001` | **200** | 15,911 B | Perseus catalog landing page for the work; enumerates URNs: `tlg0525.tlg001.opp-grc6`, `…perseus-eng1`, `…perseus-grc1`, `…perseus-grc2`. Useful as URN discovery layer. |

## Recommended canonical access pattern for `source_register.csv`

For any Perseus primary source with a CTS URN `urn:cts:greekLit:TLGXXXX.TLGYYY.EDITION`, the verifiable URL field is:

```
https://raw.githubusercontent.com/PerseusDL/canonical-greekLit/master/data/TLGXXXX/TLGYYY/TLGXXXX.TLGYYY.EDITION.xml
```

For Latin use `canonical-latinLit`. For subject-specific Herodotus: `tlg0016.tlg001.perseus-grc2.xml`; Thucydides `tlg0003.tlg001.perseus-grc2.xml`; Plutarch Lives grouped per life; Xenophon per work.

Catalog landing page for cross-reference / human navigation:
```
https://catalog.perseus.org/catalog/urn:cts:greekLit:TLGXXXX.TLGYYY
```

## Verification commands (reproducible)

```bash
# Pausanias Description of Greece (Spiro edn.):
curl -sL -o paus.xml \
  https://raw.githubusercontent.com/PerseusDL/canonical-greekLit/master/data/tlg0525/tlg001/tlg0525.tlg001.perseus-grc2.xml

# Herodotus Histories:
curl -sL -o hdt.xml \
  https://raw.githubusercontent.com/PerseusDL/canonical-greekLit/master/data/tlg0016/tlg001/tlg0016.tlg001.perseus-grc2.xml

# Thucydides:
curl -sL -o thuc.xml \
  https://raw.githubusercontent.com/PerseusDL/canonical-greekLit/master/data/tlg0003/tlg001/tlg0003.tlg001.perseus-grc2.xml
```

All three verified 200 OK with multi-MB Greek TEI payloads.

## Chapter-level extraction

Once the TEI is local, a chapter quote is a single XPath / grep:

```bash
# Paus. 1.14: find the chapter div
xmllint --xpath "//*[local-name()='div' and @n='14' and ancestor::*[local-name()='div' and @n='1']]" paus.xml
# or crude:
grep -A40 'n="1.14"' paus.xml | head -80
```

This unblocks the R5 blocker "Scaife still JS-only": every primary-source row in `source_register.csv` (41 added in R5, plus older rows) can now carry a verifiable `url` field pointing at the raw TEI. Chapter-level quotes are reproducible with xmllint.

## Remaining gaps

- **Scaife reader UI itself** (JS-only) still not scrapable — but that is no longer necessary. The canonical data is in the GitHub mirror; Scaife is just one of several renderers.
- **Translation alignment:** `…perseus-eng1` / `…perseus-eng2` editions carry the Jones/Frazer translations for Pausanias; same access pattern. Not tested this round but the URL template is identical.
- **Non-Perseus primary texts** (DFHG fragments, Harpokration lexicon, some Plutarch *Moralia*) are **not** in `canonical-greekLit`. For those, the URN-access pattern here does not apply and we fall back to ToposText / theoi.com / TLG-A (paywalled).

## Action for Jacobs

For each of the 41 primary-source rows added in R5 with "Perseus URN TBD" in notes, the `url` column can now be auto-populated by template substitution against the CTS URN. One-shot script, not part of Pafsa R6 output.

— Pafsa, 2026-04-23 (R6.5)
