import { type HtmlValue, interpolate, type RawFragment, raw } from "./lib/html";

const LOCALES = ["fa", "en"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "fa";

const fa: Record<string, string> = {
  "site.name": "شجره‌نامهٔ آردا",
  "site.tagline": "شجره‌نامهٔ مردمان آردا، از نخستین الف‌ها تا هابیت‌های شایر",
  "nav.home": "خانه",
  "nav.guide": "راهنما",
  "nav.about": "درباره",
  "nav.skip": "پرش به محتوا",
  "nav.menu": "فهرست",

  "lang.fa": "فارسی",
  "lang.en": "English",
  "lang.switch": "تغییر زبان",

  "common.loading": "در حال بارگذاری…",
  "common.error": "داده‌های این صفحه بارگذاری نشد.",
  "common.retry": "تلاش دوباره",
  "common.close": "بستن",
  "common.open": "باز کردن",
  "common.people": "نفر",
  "common.generations": "نسل",
  "common.unknown": "نامشخص",
  "common.estimated": "حدود",
  "common.source": "منبع",
  "common.notes": "یادداشت‌ها",
  "common.toTop": "بازگشت به بالا",
  "common.and": "و",

  "home.eyebrow": "بایگانی شجره‌نامه‌ها",
  "home.lead":
    "شش شجره‌نامه، یک رشته‌افسانه. هر شاخه را باز کنید، در آن بگردید و از یک شخصیت به شخصیتی دیگر سر بزنید",
  "home.search.label": "جست‌وجو در همهٔ شجره‌نامه‌ها",
  "home.search.placeholder": "نام، لقب یا خویشاوند…",
  "home.search.hint": "در هر شش شجره‌نامه جست‌وجو می‌شود؛ نتیجه شما را به همان شاخه می‌برد.",
  "home.trees.title": "از کوئی‌وینن تا شایر",
  "home.trees.lead": "پنج شجره‌نامهٔ مردمان و یک شجره‌نامه که همه را در بر دارد",
  "home.card.people": "{count} نفر",
  "home.card.people.one": "{count} نفر",
  "home.card.open": "دیدن شجره‌نامه",
  "home.card.combined": "همه‌چیز در یک جا",
  "home.card.combinedHint": "جست‌وجوی سراسری و شجره‌نامهٔ کامل آردا",
  "home.facts.people": "شخصیت یکتا در آردا",
  "home.facts.families": "خانواده",

  "search.resultCount": "نمایش {count} نتیجه",
  "search.resultCount.one": "نمایش {count} نتیجه",
  "search.noResults": "نتیجه‌ای نیست.",
  "search.keyboard": "با کلیدهای بالا و پایین جابه‌جا شوید؛ «Enter» برای رفتن.",
  "search.clear": "پاک کردن جست‌وجو",
  "search.showingFirst": "نمایش {shown} از {total} نتیجه",
  "search.error": "جست‌وجو اکنون در دسترس نیست. دوباره تلاش کنید.",

  "tree.back": "همهٔ شجره‌نامه‌ها",
  "tree.search.label": "جست‌وجو در {tree}",
  "tree.search.placeholder": "در این شجره‌نامه بگردید…",
  "tree.search.hint": "فقط در «{tree}» جست‌وجو می‌شود.",
  "tree.toolbar.expand": "باز کردن همه",
  "tree.toolbar.collapse": "بستن همه",
  "tree.toolbar.reset": "بازنشانی",
  "tree.toolbar.resetHint": "همه‌چیز را باز می‌کند و به بالای شجره‌نامه برمی‌گردد.",
  "tree.legend.title": "نشانه‌ها",
  "tree.stats.people": "نفر",
  "tree.stats.families": "خانواده",
  "tree.stats.generations": "نسل",
  "tree.stats.branches": "شاخه",
  "tree.stats.links": "پیوند فرهنگنامه",
  "tree.stats.notes": "یادداشت",
  "tree.component": "شاخه",
  "tree.generation": "نسل {n}",
  "tree.generation.count": "{count} نفر",
  "tree.generation.count.one": "{count} نفر",
  "tree.group.roots": "بنیان‌گذاران و پیوندهای ازدواج",
  "tree.group.unknown": "فرزندان با والدین ناشناس",
  "tree.group.parents": "فرزندان {names}",
  "tree.group.children": "{count} فرزند",
  "tree.group.children.one": "{count} فرزند",
  "tree.group.open": "باز کردن فرزندان",
  "tree.group.close": "بستن فرزندان",
  "tree.fragments": "شاخه‌های پراکنده",
  "tree.fragments.lead": "افراد و خانواده‌های کوچک‌تری که در شجره‌نامه جدا افتاده‌اند.",
  "tree.generationJump": "پرش به نسل",
  "tree.generationJumpHint": "یک نسل را انتخاب کنید",

  "person.born": "تولد",
  "person.died": "مرگ",
  "person.birthPlace": "محل تولد",
  "person.deathPlace": "محل مرگ",
  "person.nation": "تبار",
  "person.parents": "والدین",
  "person.spouses": "همسر",
  "person.children": "فرزندان",
  "person.arda": "فرهنگنامهٔ آردا",
  "person.ardaMissing": "مدخل فرهنگنامه: در انتظار افزودن",
  "person.collapse": "بستن جزئیات",
  "person.expand": "باز کردن جزئیات",
  "person.noRelations": "خویشاوند ثبت‌شده‌ای نیست.",
  "person.notes": "یادداشت‌ها",
  "person.unnamed": "نام اصلی حفظ نشده",
  "person.namePending": "نام فارسی این شخص در فهرست نام‌ها نیست.",

  "nation.elf": "اِلف",
  "nation.man": "آدمیزاد",
  "nation.gondorian": "گوندوری",
  "nation.numenorean": "دونه‌داین",
  "nation.arnorian": "آرنوری",
  "nation.rohirrim": "روهیریم",
  "nation.hobbit": "هابیت",
  "nation.dwarf": "دورف",
  "nation.half-elf": "نیم‌اِلف",
  "nation.maiar": "مایا",
  "nation.unknown": "ناشناس",

  "era.YT": "سال‌های درختان",
  "era.FA": "دوران اول",
  "era.SA": "دوران دوم",
  "era.TA": "دوران سوم",
  "era.SR": "تقویم شایر",
  "era.FoA": "دوران چهارم",
  "eraShort.YT": "درختان",
  "eraShort.FA": "د۱",
  "eraShort.SA": "د۲",
  "eraShort.TA": "د۳",
  "eraShort.SR": "ش",
  "eraShort.FoA": "د۴",

  "month.Jan": "ژانویه",
  "month.Feb": "فوریه",
  "month.Mar": "مارس",
  "month.Apr": "آوریل",
  "month.May": "مه",
  "month.Jun": "ژوئن",
  "month.Jul": "ژوئیه",
  "month.Aug": "اوت",
  "month.Sep": "سپتامبر",
  "month.Oct": "اکتبر",
  "month.Nov": "نوامبر",
  "month.Dec": "دسامبر",

  "guide.title": "راهنما",
  "guide.lead": "چطور در شجره‌نامه بگردیم، آن را باز و بسته کنیم و تاریخ‌ها را بخوانیم",
  "guide.search.title": "جست‌وجو",
  "guide.search.body":
    "در صفحهٔ اصلی، جست‌وجو در هر شش شجره‌نامه انجام می‌شود. در هر شجره‌نامه، جست‌وجو فقط همان شجره را می‌بیند. نام‌ها با و بدون اعراب، نام‌های دیگر، لقب‌ها و حتی برگردان تقریبی فارسی به لاتین مقایسه می‌شوند.",
  "guide.search.example":
    "مثلاً «لوتین» و «Lúthien» و «luthien» هر سه به یک نفر می‌رسند. نتیجه را که انتخاب کنید، صفحه به همان کارت می‌رود و آن را در میانهٔ نمایشگر می‌آورد.",
  "guide.collapse.title": "باز و بسته کردن",
  "guide.collapse.body":
    "هر نسل، هر گروه خانوادگی و هر کارت را می‌توانید ببندید. دکمه‌های «بستن همه» و «باز کردن همه» در نوار ابزار همین کار را برای کل صفحه انجام می‌دهند.",
  "guide.reset.title": "بازنشانی",
  "guide.reset.body":
    "«بازنشانی» همهٔ بخش‌های بسته‌شده را باز می‌کند، جست‌وجو و نشانه‌گذاری را پاک می‌کند و شما را به بالای شجره‌نامه برمی‌گرداند. در صفحهٔ اصلی نیازی به آن نیست.",
  "guide.dates.title": "تاریخ‌ها و دوران‌ها",
  "guide.dates.body":
    "سال‌ها همان‌طور که در منبع آمده‌اند، با نشانهٔ دوران نمایش داده می‌شوند: «درختان» برای سال‌های درختان، «د۱» دوران اول، «د۲» دوران دوم، «د۳» دوران سوم، «ش» تقویم شایر و «د۴» دوران چهارم. این دوران‌ها تقویم یکسان ندارند، پس سال‌ها را بدون تبدیل کنار هم گذاشته‌ایم. «حدود» یعنی سال تخمینی است.",
  "guide.notes.title": "یادداشت‌های اصل‌ونسب",
  "guide.notes.body":
    "نشانهٔ یادداشت کنار نام یعنی در منابع دربارهٔ نسب یا نام آن فرد اختلاف است. متن کوتاه و منبع‌ها در همان کارت آمده‌اند.",
  "guide.links.title": "پیوندهای بیرونی",
  "guide.links.body":
    "اگر مدخلی در فرهنگنامهٔ آردا (arda.ir) برای فرد پیدا شده باشد، پیوند آن در کارت می‌آید. اگر نه، جای پیوند خالی می‌ماند تا بعداً پر شود.",
  "guide.mobile.title": "روی گوشی",
  "guide.mobile.body":
    "کارت‌های شجره‌نامه در گوشی دو‌ستونه و در نمایشگر بزرگ پنج‌ستونه‌اند؛ کارت افراد وقتی جا تنگ باشد یک‌ستونه می‌شود. نوار جست‌وجو هنگام پیمایش بالای صفحه می‌ماند.",
  "guide.data.title": "داده‌ها",
  "guide.data.body":
    "دادهٔ پایه از پروژهٔ شجره‌نامهٔ سرزمین میانه گرفته شده و با فرهنگنامهٔ آردا، Tolkien Gateway ،The Encyclopedia of Arda و دیگر منابع مقابله شده است. مقادیر خالی را حدس نزده‌ایم. اگر نام فارسی یک شخص در فهرست نام‌ها نباشد، نام انگلیسی با خط نقطه‌چین می‌ماند.",
  "guide.contribute.title": "مشارکت",
  "guide.contribute.body":
    "برای اصلاح داده، افزودن پیوند یا گزارش تناقض، از راه مخزن کد یا صفحهٔ «درباره» با ما در تماس باشید.",

  "about.title": "درباره",
  "about.lead": "یک بایگانی کوچک و آزاد از شجره‌نامه‌های آردا، به فارسی و انگلیسی",
  "about.project.title": "این پروژه",
  "about.project.body":
    "شجره‌نامهٔ آردا یک بایگانی غیررسمی است که طرفداران تالکین در ایران ساخته‌اند؛ همهٔ صفحه‌ها به فارسی و انگلیسی در دسترس‌اند.",
  "about.data.title": "داده و پژوهش",
  "about.data.body":
    "دادهٔ پایه از مخزن middle-earth-genealogy-project (RobSis) با پروانهٔ CC BY-SA 4.0 آمده است. برای رفع ابهام‌ها و افزودن مقادیر جامانده، از فرهنگنامهٔ آردا، Tolkien Gateway، The Encyclopedia of Arda و منابع مختلف دیگری کمک گرفته‌ایم تا بیش از ۱۰۰ شخصیت و جزییات دیگر به دادۀ پایه اضافه شود. این صفحه یک پروژه طرفداری از سوی آردا (Arda.ir) است و وابسته به هیچ‌کدام از منابع دیگر، بنیاد تالکین، تراست تالکین، هارپرکالینز و دیگر صاحبان حقوق نیست.",
  "about.code.title": "کد و مشارکت",
  "about.code.body":
    "کد این پروژه آزاد است و می‌توانید آن را برای خودتان تغییر دهید. اگر خطایی دیدید یا نامی برای افزودن دارید، از راه مخزن کد با ما در تماس باشید.",
  "about.repo": "مخزن کد",
  "about.repoPending": "به‌زودی",
  "about.deployments": "نسخهٔ اصلی",
  "about.deploymentPending": "نشانی انتشار تنظیم نشده است.",
  "about.license": "پروانه",
  "about.license.code": "کد: MITNC-1.0",
  "about.license.data": "داده: CC BY-SA 4.0",
  "about.links": "پیوندها",
  "about.link.source": "دادهٔ پایه: Middle-earth Genealogy Project",
  "about.link.newsource": "دادهٔ پایه + تکمیلی",
  "about.link.arda": "فرهنگنامهٔ آردا",
  "about.link.tg": "Tolkien Gateway",
  "about.link.eoa": "The Encyclopedia of Arda",

  "footer.credit": "دادهٔ پایه: Middle-earth Genealogy Project، پروانهٔ CC BY-SA 4.0.",
  "footer.built": "کد MITNC-1.0، داده CC BY-SA 4.0.",
  "footer.sources": "منابع",
  "footer.guide": "راهنما",
  "footer.about": "درباره",

  "notfound.title": "این صفحه پیدا نشد.",
  "notfound.body": "نشانی را بررسی کنید یا به خانه برگردید.",
  "notfound.home": "بازگشت به خانه",
};

const en: Record<string, string> = {
  "site.name": "Arda Genealogy",
  "site.tagline": "The genealogies of Arda, from the first Elves to the Hobbits of the Shire.",
  "nav.home": "Home",
  "nav.guide": "Guide",
  "nav.about": "About",
  "nav.skip": "Skip to content",
  "nav.menu": "Menu",

  "lang.fa": "فارسی",
  "lang.en": "English",
  "lang.switch": "Switch language",

  "common.loading": "Loading…",
  "common.error": "This page's data could not be loaded.",
  "common.retry": "Try again",
  "common.close": "Close",
  "common.open": "Open",
  "common.people": "people",
  "common.generations": "generations",
  "common.unknown": "Unknown",
  "common.estimated": "c.",
  "common.source": "Source",
  "common.notes": "Notes",
  // Not "Back to top": Fanboy Annoyances hides [aria-label="Back to top"].
  "common.toTop": "Return to top",
  "common.and": "and",

  "home.eyebrow": "An archive of lineages",
  "home.lead":
    "Six genealogies, one Legendarium. Open a branch, search inside it, and move from one character to another.",
  "home.search.label": "Search all genealogies",
  "home.search.placeholder": "Name, title or kin…",
  "home.search.hint": "Every tree is searched; a result takes you to the right branch.",
  "home.trees.title": "From Cuiviénen to the Shire",
  "home.trees.lead": "Five family trees of peoples, and one tree that holds them all.",
  "home.card.people": "{count} people",
  "home.card.people.one": "{count} person",
  "home.card.open": "Open the genealogy",
  "home.card.combined": "Everything in one place",
  "home.card.combinedHint": "Global search and the complete tree of Arda",
  "home.facts.people": "unique people in Arda",
  "home.facts.families": "families",

  "search.resultCount": "Showing {count} results",
  "search.resultCount.one": "Showing {count} result",
  "search.noResults": "No results.",
  "search.keyboard": "Use the up and down keys to move; Enter opens.",
  "search.clear": "Clear search",
  "search.showingFirst": "Showing {shown} of {total} results",
  "search.error": "Search is unavailable right now. Try again.",

  "tree.back": "All genealogies",
  "tree.search.label": "Search in {tree}",
  "tree.search.placeholder": "Search this genealogy…",
  "tree.search.hint": "Only “{tree}” is searched.",
  "tree.toolbar.expand": "Expand all",
  "tree.toolbar.collapse": "Collapse all",
  "tree.toolbar.reset": "Reset",
  "tree.toolbar.resetHint": "Reopens everything and returns to the top of the genealogy.",
  "tree.legend.title": "Key",
  "tree.stats.people": "people",
  "tree.stats.families": "families",
  "tree.stats.generations": "generations",
  "tree.stats.branches": "branches",
  "tree.stats.links": "Arda links",
  "tree.stats.notes": "notes",
  "tree.component": "Branch",
  "tree.generation": "Generation {n}",
  "tree.generation.count": "{count} people",
  "tree.generation.count.one": "{count} person",
  "tree.group.roots": "Founders and marriage links",
  "tree.group.unknown": "Children with unknown parents",
  "tree.group.parents": "Children of {names}",
  "tree.group.children": "{count} children",
  "tree.group.children.one": "{count} child",
  "tree.group.open": "Open the children",
  "tree.group.close": "Close the children",
  "tree.fragments": "Scattered branches",
  "tree.fragments.lead": "Smaller people and families that sit apart in the genealogy.",
  "tree.generationJump": "Jump to generation",
  "tree.generationJumpHint": "Choose a generation",

  "person.born": "Born",
  "person.died": "Died",
  "person.birthPlace": "Birthplace",
  "person.deathPlace": "Place of death",
  "person.nation": "Nation",
  "person.parents": "Parents",
  "person.spouses": "Spouse",
  "person.children": "Children",
  "person.arda": "Arda Encyclopedia",
  "person.ardaMissing": "Encyclopedia entry: to be added",
  "person.collapse": "Collapse details",
  "person.expand": "Expand details",
  "person.noRelations": "No recorded relations.",
  "person.notes": "Notes",
  "person.unnamed": "Original name not preserved",
  "person.namePending": "This person has no Persian spelling in the name list yet.",

  "nation.elf": "Elf",
  "nation.man": "Man",
  "nation.gondorian": "Gondorian",
  "nation.numenorean": "Dúnedain",
  "nation.arnorian": "Arnorians",
  "nation.rohirrim": "Rohirrim",
  "nation.hobbit": "Hobbit",
  "nation.dwarf": "Dwarf",
  "nation.half-elf": "Half-elf",
  "nation.maiar": "Maia",
  "nation.unknown": "Unknown",

  "era.YT": "Years of the Trees",
  "era.FA": "First Age",
  "era.SA": "Second Age",
  "era.TA": "Third Age",
  "era.SR": "Shire Reckoning",
  "era.FoA": "Fourth Age",
  "eraShort.YT": "YT",
  "eraShort.FA": "FA",
  "eraShort.SA": "SA",
  "eraShort.TA": "TA",
  "eraShort.SR": "SR",
  "eraShort.FoA": "FoA",

  "month.Jan": "January",
  "month.Feb": "February",
  "month.Mar": "March",
  "month.Apr": "April",
  "month.May": "May",
  "month.Jun": "June",
  "month.Jul": "July",
  "month.Aug": "August",
  "month.Sep": "September",
  "month.Oct": "October",
  "month.Nov": "November",
  "month.Dec": "December",

  "guide.title": "Guide",
  "guide.lead": "How to move through a genealogy, fold it away, and read its dates",
  "guide.search.title": "Search",
  "guide.search.body":
    "On the home page the search covers all six trees. Inside a tree it only searches that tree. Names are compared with and without accents, together with aliases, titles, and a rough Persian-to-Latin transliteration.",
  "guide.search.example":
    "For example, «لوتین», «Lúthien» and «luthien» all reach the same person. Choosing a result takes the page to that card and centres it on screen.",
  "guide.collapse.title": "Opening and closing",
  "guide.collapse.body":
    "Every generation, family group and person card can be folded. The “Expand all” and “Collapse all” buttons in the toolbar do the same for the whole page.",
  "guide.reset.title": "Reset",
  "guide.reset.body":
    "“Reset” reopens every folded section, clears the search and its highlight, and returns you to the top of the genealogy. The home page does not need one.",
  "guide.dates.title": "Dates and eras",
  "guide.dates.body":
    "Years are shown as they appear in the source, with an era marker: YT Years of the Trees, FA First Age, SA Second Age, TA Third Age, SR Shire Reckoning, FoA Fourth Age. These eras do not share one calendar, so the years sit side by side without conversion. “c.” marks an estimated year.",
  "guide.notes.title": "Lineage notes",
  "guide.notes.body":
    "A note badge beside a name means the sources disagree about that person's parentage or name. The short explanation and its sources are in the card.",
  "guide.links.title": "External links",
  "guide.links.body":
    "When an entry for the person exists in the Arda Encyclopedia (arda.ir), the card links to it. Otherwise the link slot stays empty so it can be filled later.",
  "guide.mobile.title": "On a phone",
  "guide.mobile.body":
    "Tree cards use two columns on a phone and five on a wide screen; person cards fall back to one column when space is tight. The search bar stays at the top while you scroll.",
  "guide.data.title": "The data",
  "guide.data.body":
    "The base data comes from the Middle-earth Genealogy Project and was checked against the Arda Encyclopedia, Tolkien Gateway, The Encyclopedia of Arda and other sources. Missing values are left missing rather than guessed. When a person has no Persian spelling in the name list, the English name stays with a dotted underline.",
  "guide.contribute.title": "Contributing",
  "guide.contribute.body":
    "To correct data, add a link or report a contradiction, reach us through the code repository or the About page.",

  "about.title": "About",
  "about.lead": "A small, free archive of Arda's lineages, in Persian and English",
  "about.project.title": "This project",
  "about.project.body":
    "Arda Genealogy is an Iranian community-made, unofficial archive of Arda's lineages; every page is available in Persian and English.",
  "about.data.title": "Data and research",
  "about.data.body":
    "The base data comes from the middle-earth-genealogy-project repository (RobSis) under CC BY-SA 4.0. Ambiguities or missing data were checked against the Arda Encyclopedia, Tolkien Gateway, The Encyclopedia of Arda and various other sources to add +100 characters and other details. This page is a fan project of Arda (Arda.ir) for educational purposes and is not affiliated with any of other sources, Tolkien Estate, Tolkien Trust, HarperCollins and other right owners.",
  "about.code.title": "Code and contributing",
  "about.code.body":
    "The code is free and you can change it for your own copy. If you spot an error or have a name to add, reach out through the code repository.",
  "about.repo": "Code repository",
  "about.repoPending": "Coming soon",
  "about.deployments": "Main deployment",
  "about.deploymentPending": "No deployment address is configured.",
  "about.license": "Licence",
  "about.license.code": "Code: MITNC-1.0",
  "about.license.data": "Data: CC BY-SA 4.0",
  "about.links": "Links",
  "about.link.source": "Base data: Middle-earth Genealogy Project",
  "about.link.newsource": "Base + Amended data",
  "about.link.arda": "Arda Encyclopedia",
  "about.link.tg": "Tolkien Gateway",
  "about.link.eoa": "The Encyclopedia of Arda",

  "footer.credit": "Base data: Middle-earth Genealogy Project, CC BY-SA 4.0.",
  "footer.built": "Code MITNC-1.0, data CC BY-SA 4.0.",
  "footer.sources": "Sources",
  "footer.guide": "Guide",
  "footer.about": "About",

  "notfound.title": "This page was not found.",
  "notfound.body": "Check the address or return home.",
  "notfound.home": "Back to home",
};

export const DICTIONARIES: Record<Locale, Record<string, string>> = { fa, en };

export function t(locale: Locale, key: string, values?: Record<string, string | number>): string {
  const template = DICTIONARIES[locale][key] ?? DICTIONARIES.en[key] ?? key;
  if (!values) return template;
  return template.replace(/\{(\w+)\}/g, (_, name: string) => String(values[name] ?? `{${name}}`));
}

export function tHtml(
  locale: Locale,
  key: string,
  values: Record<string, HtmlValue> = {},
): RawFragment {
  const template = DICTIONARIES[locale][key] ?? DICTIONARIES.en[key] ?? key;
  return raw(interpolate(template, values));
}

const pluralRules = new Map<Locale, Intl.PluralRules>();

function pluralRule(locale: Locale): Intl.PluralRules {
  let rules = pluralRules.get(locale);
  if (!rules) {
    rules = new Intl.PluralRules(locale === "fa" ? "fa-IR" : "en-US");
    pluralRules.set(locale, rules);
  }
  return rules;
}

export function tCount(
  locale: Locale,
  key: string,
  count: number,
  values?: Record<string, string | number>,
): string {
  const pluralKey = `${key}.${pluralRule(locale).select(count)}`;
  const chosen = DICTIONARIES[locale][pluralKey] !== undefined ? pluralKey : key;
  return t(locale, chosen, { count, ...values });
}

export function isLocale(value: string | null | undefined): value is Locale {
  return value === "fa" || value === "en";
}

export function direction(locale: Locale): "rtl" | "ltr" {
  return locale === "fa" ? "rtl" : "ltr";
}
