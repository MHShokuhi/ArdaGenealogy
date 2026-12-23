# Missing characters

Compared on 2026-12-22 against the LotrProject family tree
(<https://lotrproject.com/family-tree/>). LotrProject's tree data was read from
the page's own script bundle; it lists 984 entries, including unnamed
placeholders, non-canon characters and game/film-only characters.

## Result

The project's GEDCOM files held 724 people in the combined Arda tree before the
comparison and 844 after the import (853 today). 120 canon characters were missing and have
been added to `arda.ged`; each was also added to the people-group file that
matches their race or people (`eldar.ged`, `atanatari.ged`, `atani.ged`,
`casari.ged` or `periandi.ged`) where that file did not already hold them.
Persian spellings were added to `data/names-fa.json`. Namesakes carry titles so
they stay distinct in the search index, for example *Gelmir, Son of Guilin* and
*Gelmir, Messenger of Círdan*, *Rúmil, Sage of Valinor* and *Rúmil, Elf of
Lórien*, *Háma, Son of Helm* and *Háma, Doorward of Théoden*.

Added, grouped as LotrProject groups them:

| Group | Count | Names |
| --- | ---: | --- |
| Man, no people tag | 27 | Aerin, Angrim, Arthad, Avranc, Barliman Butterbur, Bill Ferny, Brodda, Dagnir, Dairuin, Eilinel, Gilbarcid, Gildor, Glirhuin, Gorlim, Grimbeorn, Hathaldir, Henderch, Indor, King of the Dead, Master of Lake-town, Radhruin, Ragnor, Uldor, Ulfang, Ulfast, Ulwarth, Urthel |
| Hobbit | 19 | Bob, Bucca of the Marish, Daddy Twofoot, Farmer Maggot, Halfast Gamgee, Hob Hayward, Marcho, Marmadas Brandybuck, Melilot Brandybuck, Mentha Brandybuck, Merimas Brandybuck, Nob, Old Noakes, Robin Smallburrow, Sandyman, Ted Sandyman, Tobold Hornblower, Will Whitfoot, Willie Banks |
| Man, Rohirrim | 19 | Ceorl, Déorwine, Dúnhere, Elfhelm, Erkenbrand, Fréca, Gamling, Gléowine, Grim, Grimbold, Gríma, Guthláf, Gálmód, Gárulf, Háma (doorward), Horn, Wulf, Wídfara, Éothain |
| Man, Gondorian | 15 | Adrahil I, Anborn, Angbor, Damrod, Findegil, Forlong, Golasgil, Hirgon, Hirluin, Húrin (of Emyn Arnen), Ingold, Ioreth, Mablung (ranger), Minohtar, Targon |
| Elf | 13 | Annael, Duilin (of Gondolin), Edrahil, Erestor, Galdor (of the Havens), Gelmir (son of Guilin), Gelmir (messenger of Círdan), Gildor Inglorion, Lindir, Orophin, Rog, Rúmil (of Lórien), Salgant |
| Man, Northmen | 5 | Bain, Bard I, Bard II, Brand, Girion |
| Man, Númenórean | 5 | Fuinur, Herumor, Ohtar, Ulbar, Îbal |
| Man, Easterling | 4 | Borlach, Borlad, Borthand, Bór |
| Man or Elf | 3 | Aerandir, Erellont, Falathar |
| Drúedain | 3 | Aghan, Ghân, Ghân-buri-Ghân |
| Dwarf | 2 | Durin VII, Narvi |
| Man, Skin-changer | 1 | Beorn |
| Man, Dúnedain | 1 | Halbarad |
| Man, Nazgûl | 1 | Witch-king |
| Man, Black Númenórean | 1 | Mouth of Sauron |
| Unknown | 1 | Gothmog of Morgul |

## Already present under another name

These matched the GEDCOM under a longer or numbered name rather than exactly,
so they were not added again: Nimloth (of Doriath), Durin (I, the Deathless),
Thorin II (Oakenshield), Eärnil (I and II), Denethor II (recorded as
*Denethor*) and Blanco (Bracegirdle).

## Deliberately not added

- **Excluded by request:** Valar and Ainur, Ents and trees, Orcs and monsters,
  and the six elf-fathers Tata, Tatië, Enel, Enelyë, Imin and Iminyë.
- **Unnamed placeholders:** LotrProject entries whose name is just `?`.
- **Non-canon, earlier versions and game/film-only characters:** 21 entries
  that are not in Tolkien's published canon were left out, so the tree does not
  present fan-fiction or adaptation characters as history. They are: Berenhardt
  (sponsored), Ingil, Heden, Eoh, Eriol, Cwén, Naimi, Heorrenda, Horsa, Hengest,
  Eltas, Gilfanon, Borlas, Berelach, Orontor (non-canon), and Thorondur,
  Tarandil, Calimendi, Tardil, Eldathorn, Forodacil (games and films).
  Exception: Salgant and Rog are included because the owner asked for the
  characters of *The Fall of Gondolin*, even though LotrProject marks them
  non-canon as older versions.

## Caveats

- Matching was done by normalized name and alias. A namesake with the same name
  can still hide a difference; the seven cases above were checked by hand.
- LotrProject's data has gaps of its own: many entries have no parents or
  spouse. Relations were imported only where the source actually had a parent
  id, so a number of the new people appear as small fragments rather than
  attached branches.
- Birth and death years were imported when LotrProject gave a simple
  era + year value.
- The base GEDCOM data is CC BY-SA 4.0. LotrProject is an independent fan
  project; character names and parentage are facts, but check LotrProject's
  terms before redistributing anything beyond that.
