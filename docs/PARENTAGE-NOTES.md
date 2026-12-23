# Parentage and lineage notes

Some characters have more than one recorded parentage in Tolkien's writings.
The cards keep the source data's choice, show a note badge, and explain the alternative
below. Notes are defined in `data/notes.json` and attached by name (and title
when a name is shared).

نشانهٔ یادداشت کنار نام یعنی منابع دربارهٔ نسب آن فرد اختلاف دارند. دادهٔ اصلی
تغییر نکرده، اما اختلاف در کارت و در همین فایل توضیح داده شده است.

Last reviewed: **2026-12-23**.

---

## Gil-galad

**Data:** son of Orodreth (`arda:f:F224`). Birth is displayed as around
F.A. 455 (the source said “est 450”; the override follows Tolkien Gateway).

**فارسی:** نسب گیل-گالاد در نوشته‌های تالکین یکدست نیست. در سیلماریلیون
منتشر‌شده او پسر فینگون است، اما در نوشته‌های متأخرتر او پسر اورودرت و برادر
فیندویلاس دانسته می‌شود؛ همین نسبت در منبع اصلی آمده است. سال تولد او هم قطعی
نیست.

**English:** In the published *Silmarillion* Gil-galad is Fingon's son. Later
texts make him the son of Orodreth and brother of Finduilas. Tolkien Gateway's
current article follows Orodreth and treats the birth year as approximate.

**Decision:** keep Orodreth, mark the birth as estimated, add a note. Do not
silently pick one tradition.

**Sources:**
[Tolkien Gateway: Gil-galad](https://tolkiengateway.net/wiki/Gil-galad) ·
[The Encyclopedia of Arda: Gil-galad](https://www.encyclopedia-of-arda.com/g/gilgalad.html)

---

## Celebrimbor

**Data:** son of Curufin (`arda:f:F367`).

**فارسی:** منبع اصلی او را پسر کوروفین می‌داند، که با سیلماریلیون هم‌خوان است.
اما تالکین در نوشته‌های متأخر نسب او را بازنگری کرد و نسخه‌هایی هست که او را
از دودمان سیندار یا با نسبتی دیگر می‌داند. مادرش نیز در منابع روشن نیست.

**English:** *The Silmarillion* makes Celebrimbor the son of Curufin, and
Tolkien Gateway follows that. Later textual discussions revisit his descent;
his mother is not clearly recorded in any version.

**Decision:** keep Curufin and note that the lineage is not final in the
legendarium.

**Sources:**
[Tolkien Gateway: Celebrimbor](https://tolkiengateway.net/wiki/Celebrimbor) ·
[The Encyclopedia of Arda: Celebrimbor](https://www.encyclopedia-of-arda.com/c/celebrimbor.html)

---

## Amroth

**Data:** son of Amdír (`arda:f:F311`).

**فارسی:** منبع اصلی او را پسر آمدیر می‌داند. در قصه‌های ناتمام چند نسخه وجود
دارد: پسر آمدیر، پسر مالگالاد، و حتی پسر کله‌بورن و گالادریل. نسخهٔ آمدیر با
فرمانروای حلقه‌ها سازگارتر دانسته می‌شود.

**English:** *Unfinished Tales* preserves several versions: Amroth as son of
Amdír, as son of Malgalad, and as son of Celeborn and Galadriel. The Amdír
version is usually considered the most consistent with *The Lord of the Rings*.

**Decision:** keep Amdír and note the alternatives.

**Sources:**
[The Encyclopedia of Arda: Amroth](https://www.encyclopedia-of-arda.com/a/amroth.html) ·
[Tolkien Gateway: Amroth](https://tolkiengateway.net/wiki/Amroth)

---

## Amdír / Malgalad

**Data:** “Malgalad” is recorded as an alias of Amdír.

**فارسی:** در قصه‌های ناتمام این دو نام در روایت‌های متفاوتی آمده‌اند و
یکی‌دانستن قطعی آن‌ها بر نسب آمروت هم اثر می‌گذارد؛ ازاین‌رو آن را در کنار هم
نگه داشتهایم، نه به‌عنوان یک حقیقت قطعی.

**English:** The two names appear in different versions of the Lórien
succession. Treating them as one person is convenient but not certain, and it
directly affects Amroth's parentage.

**Decision:** keep the alias from the source, flag it, and let the reader see the
uncertainty.

**Sources:**
[The Encyclopedia of Arda: Amroth](https://www.encyclopedia-of-arda.com/a/amroth.html) ·
[Tolkien Gateway: Amdír](https://tolkiengateway.net/wiki/Amd%C3%ADr)

---

## Nori, Dori and Ori

**Data:** recorded in a family with children but no parents (`arda:f:F131`).

**فارسی:** این سه دورف از مردم دورین‌اند، اما تالکین نسب والدینی‌شان را روشن
نکرده است. این یک جای خالی است، نه ادعای یتیم بودن.

**English:** They belong to Durin's Folk, but Tolkien never stated their
parentage. The empty family is a gap, not a claim that they were orphans.

**Decision:** keep the sibling group, mark it as unknown parents, and do not
invent a father or mother.

**Sources:**
[Tolkien Gateway: Nori](https://tolkiengateway.net/wiki/Nori) ·
[Tolkien Gateway: Dori](https://tolkiengateway.net/wiki/Dori) ·
[Tolkien Gateway: Ori](https://tolkiengateway.net/wiki/Ori)

---

## Other data-quality notes

- **Unnamed people.** 26 records use a title or position instead of a preserved
  name (“3rd Prince of Dol Amroth”, “father of Bifur”). They get a question badge.
- **Duplicate names.** The same name can belong to unrelated people (three
  Boromirs, many princes of Dol Amroth). Search results include the title and,
  on the home page, the tree.
- **One-parent families.** Many families record only a father or only a mother.
  The site shows what exists and never fills the other parent by guesswork.
- **Missing dates.** “نامشخص” / “Unknown” means the source has no date. It does
  not mean the person never died or was never born.
- **Nation labels.** The custom `NATI` field comes from the source and
  sometimes reflects the tree rather than the character's race. Aragorn, for
  example, is a Man who appears in the Elves tree as Arwen's husband;
  `data/overrides.json` refines his nation to Dúnedain. Further corrections are
  welcome.
- **Married-in spouses.** A spouse with no recorded parents in a tree is placed
  at the spouse's generation instead of at the top as a founder. The Elves tree
  therefore shows Aragorn beside Arwen, not in generation 1. Two partners who
  both have recorded ancestries keep their own ancestry depth, which can differ
  widely in the combined tree.
- **Era mixing.** Years in different eras are not comparable as plain numbers.
  Always read the era code with the year.

## Adding a note

1. Add an object to `data/notes.json` with a stable `id`, Persian and English text,
   `match.names` (folded display names) and/or `match.titles`, and source URLs.
2. Optionally attach it from `data/overrides.json` with `noteIds`.
3. Run `npm run data:build` and `npm test`.
4. Add the full explanation to this file.
