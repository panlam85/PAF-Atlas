# marathon-soros — Tumulus (Soros) of the Athenians at Marathon

**Layer (proposed):** `cemeteries.geojson` (new) — closely related to sibling `marathon-battlefield` (polygon)
**Kind:** `cemetery` (funerary monument; tumulus)
**Confidence:** `identified`
**Proposed geometry:** `[23.9725, 38.1222]` (±20 m; known preserved tumulus, modern archaeological park)
**Region:** `Diakria`
**Period:** 490 BCE (Battle of Marathon); construction immediately following the battle

## Ancient testimonia

**Herodotus 6.117** (the canonical casualty figure for the Athenian dead at Marathon):

> ἐν ταύτῃ τῇ ἐν Μαραθῶνι μάχῃ ἀπέθανον τῶν βαρβάρων κατὰ ἑξακισχιλίους καὶ τετρακοσίους ἄνδρας, Ἀθηναίων δὲ ἑκατὸν καὶ ἐνενήκοντα καὶ δύο.
>
> *"In this battle at Marathon there died of the barbarians about six thousand four hundred men, and of the Athenians one hundred and ninety-two."*
> — Hdt. 6.117.1 (Greek text after the Perseus TLG edition tlg0016.tlg001, as recovered via uchicago Perseus fragment 2026-04-24; diacritics to be re-verified against a TEI file before print-layout. The earlier form "ἔπεσον ἐν τῇ μάχῃ ταύτῃ…" that appeared in Round 1 was a paraphrase and is withdrawn.)

**Thucydides 2.34** — Thucydides's famous note on the burial of the war dead: ordinarily the Athenian dead were brought back to the Kerameikos for the *dēmosion sēma*, "except the men who fell at Marathon, for their valour was judged extraordinary and they were buried on the spot" (ἔν γε Μαραθῶνι αὐτοῦ).

**Pausanias 1.32.3** (English trans., Greek to be verified against Perseus before commit):

> "There is a parish in Attica called Marathon, equally distant from Athens and Karystos in Euboea... On the plain is the grave of the Athenians, and upon it are stelai giving the names of the slain according to their tribes; and there is another grave for the Boeotian Plataeans and for the slaves, for slaves fought then for the first time by the side of their masters... Every night you can hear horses neighing and men fighting. Anyone who has expressly set himself to behold this vision has never got any good from it, but the spirits are not angry with such as by chance or by accident become witnesses."
> — Paus. 1.32.3–4 (trans. adapted from Jones, Loeb 1918)

## Modern scholarship

- Petrakos, V. Ch. (1996) *Marathon*. Athens: Archaeological Society. → propose `petrakos-1996-marathon`
- Vanderpool, E. (1966) "A Monument to the Battle of Marathon." *Hesperia* 35 (2): 93–106. DOI: **10.2307/147299** — VERIFIED 2026-04-24 (Round 2); the Round-1 DOI 10.2307/147218 was wrong (it resolved to Hesperia 26(4):289, 1957).
- Whitley, J. (1994) "The Monuments That Stood before Marathon: Tomb Cult and Hero Cult in Archaic Attica." *AJA* 98 (2): 213–230. **DOI not publicly resolvable this session**; cite Cardiff ORCA open-access record https://orca.cardiff.ac.uk/id/eprint/55239/. The Round-1 DOI 10.2307/506636 was wrong (it redirected to a University-of-Chicago page not matching Whitley).
- Krentz, P. (2010) *The Battle of Marathon*. Yale UP. → propose `krentz-2010-marathon`
- van der Veer, J. A. G. (1982) "The Battle of Marathon: A Topographical Survey." *Mnemosyne* 35 (3/4): 290–321. DOI: **10.1163/156852582X00053** — VERIFIED 2026-04-24 (redirects to brill.com article page). The Round-1 DOI 10.1163/156852582X00298 returned 404.
- Marinatos, Sp. (1970) "Further News from Marathon." *Archaiologika Analekta ex Athinon* (AAA) 3: 153–166. → propose `marinatos-1970-marathon` (Plataean tumulus publication)

## Source IDs

- `hdt-6-117` — NEW, propose
- `thuc-2-34` — NEW, propose (also covers the Kerameikos *dēmosion sēma*)
- `paus-1-32-3` — NEW, propose
- `petrakos-1996-marathon` — NEW, propose
- `vanderpool-1966-marathon-monument` — NEW, propose (DOI to be verified)
- `whitley-1994-tomb-cult` — NEW, propose (DOI to be verified)
- `krentz-2010-marathon` — NEW, propose
- `marinatos-1970-marathon` — NEW, propose

## Cross-references

- **Pleiades:** no Pleiades resource specific to the Classical soros. The deme-level entry https://pleiades.stoa.org/places/580021 (Marathon) covers it implicitly. The Mycenaean tholos resource 32732054 previously cited is a DIFFERENT monument and has been removed from this cross-reference list.
- **Pleiades (deme):** https://pleiades.stoa.org/places/580021 — "Marathon" (the deme/tetrapolis centre)
- **ToposText:** /place/381240DMar (Marathon deme; verified 2026-04-24 via ToposText direct fetch — coords 38.1466, 23.9701)
- **Wikidata:** **Q17276497** (Soros / Tumulus of the Athenians at Marathon) — CORRECTED 2026-04-24. The Round-1 Q1479423 was a Wikimedia disambiguation page "Igawa" and is withdrawn.

### ID-disagreement flag

The Pleiades entry 32732054 titled "Tholos tomb at Marathon" refers to the **Mycenaean** tholos tomb in the Vrana valley, not to the Classical battle tumulus (Soros). The battle Soros does not appear to have its own Pleiades ID visible in my WebSearch results this session — it is nested under the Marathon deme entry 580021. This is a Pleiades-granularity gap, not a topographic dispute. **Flag for JonJon:** if we want a Pleiades-backed ID for the Soros specifically, one may need to be proposed to the Pleiades editors.

## Confidence rationale

**Identified.** The Soros stands preserved 9 m high, 50 m diameter, on the coastal plain of Marathon. It was excavated by Staïs in 1890; burned human remains and Archaic black-figure pottery (c. 500–490 BCE) were found at the base, consistent with the 490 date. The identification as the Athenian war-dead monument described by Thucydides and Pausanias is not disputed in any serious modern source.

Caveats:
- The **Plataean tumulus** (Paus. 1.32.3) was identified by Marinatos 1970 with a tumulus in the Vrana valley, but the identification is contested — some scholars place the Plataean tumulus elsewhere on the plain. That uncertainty belongs on the sibling `marathon-plataean` feature (`located`, ±150 m), not on the Soros itself.
- The **precise battle-line reconstruction** (where the Greek phalanx stood, where the Persian camp was) is debated (van der Veer 1982; Krentz 2010). The Soros's position is fixed; the `marathon-battlefield` polygon should carry `located` confidence with a wide band.

## Handoff notes for the digitizer

- **Point geometry** `[23.9725, 38.1222]` = Soros summit. Precision ±20 m (a 50-m-diameter mound; the "point" is the visual centroid).
- The Soros is **visible on modern orthophotos** as a circular mound c. 50 m across surrounded by a modern fence/park. Confirm against Google/ESRI imagery before committing the final digit.
- **Sibling feature** `marathon-battlefield` should be a **polygon**, not a point. Proposed bounding box for the battlefield polygon: roughly `[23.930, 38.105]` to `[24.010, 38.160]` — the coastal plain between Mt. Agrieliki (SW) and the Charadra stream (N). This is a ±1.5 km band of reconstruction, not precision geography.
- **Do not conflate** the Soros (point, `identified`) with the battlefield (polygon, `located`) with the Plataean tumulus (point, `located`, disputed). Three features, three confidence levels.
- If rendering a popup: the Herodotos casualty count (6.117) and the Thucydides note (2.34) on extraordinary valour are the two "must-quote" primary sources; the Pausanias passage is the atmospheric one (horses neighing at night) and belongs in the secondary/supplementary notes.

— Pafsa, 2026-04-24
