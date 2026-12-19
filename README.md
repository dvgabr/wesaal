# وصال — تطبيق تذكار هادئ

A calm, Arabic-first (RTL) memorial app built with Expo + TypeScript + Expo Router.
It counts the time since a passing, offers gender-aware supplications, keeps a
log of what was given in their name with one-tap giving on the home screen,
keeps an istighfar tasbih, stores memories, and sends gentle local reminders in
Egyptian Arabic when the app has not been opened for a while.

## Running it

```bash
npm install
npx expo start          # Expo Go / dev client on a phone
npx expo export --platform web --output-dir dist   # static web preview
```

Everything runs locally. There is no backend, no account and no network call:
the store persists to AsyncStorage under `memorial-app-storage-v2`. A
`dhikra-store-v1` install is read once and carried forward (see below).

## Store

`src/store/useMemorialStore.ts` is the single source of truth, persisted to
AsyncStorage under `memorial-app-storage-v2`:

- `memorials[]` + `activeMemorialId` + `useActiveMemorial()`
- per-memorial tasbih (`tasbihByMemorial`), letters, sadaqah entries
- `memories[]` only as the **legacy import input**: the journal itself lives in
  SQLite now (see "The memories database" below), and the one-time import empties
  this array once it has run
- `remembranceDays` per memorial: the local days on which something was done for
  that person, counted once per day and never reset with a warning
- `hasHydrated` guard for the router
- `addMemorial`, `updateMemorial`, `deleteMemorial`, `setActiveMemorial`,
  `incrementTasbih`, `resetSessionTasbih`, and the letters / sadaqah / theme /
  notification actions

A giving entry carries the detail that belongs to its kind: `juz` on a Qur'an
entry (always at least one, so «أجزاء مقروءة» can count), `amount` on a money
entry (a plain number, printed with «ج.م» after it by `formatAmount`, so the
figure stays arithmetic and only the display carries a currency), and `note` on
any of them. `addSadaqah` drops a juz from a
water entry and an amount from a Qur'an entry rather than storing a number
nothing asked for. The log also puts the current month next to the whole record
(«هذا الشهر: 3 صدقات · جزآن · 150 ج.م»), counted with `sadaqahTotalsForMonth`, which
filters on the local calendar month the entry was written in.

Two identifiers keep the old name on purpose, so nothing breaks: the AsyncStorage
key stays `memorial-app-storage-v2`, and the backup file's `app` tag stays
`dhikra` (see `BACKUP_APP_TAG`). Only the copy the user reads says وصال.

`src/store/migrate.ts` carries a `dhikra-store-v1` install forward on first
launch (one inline deceased becomes one memorial, the single tasbih counter
becomes that memorial's counter, memories are attached to it). The old key is
left untouched rather than deleted.

`restoreFromBackup` validates the whole payload with
`src/utils/backupSchema.ts` first and writes in one `set`. A partial or foreign
file is rejected with the list of problems and the live state is never touched.

## The elapsed grid

The six cells are one duration, cut into parts, not six separate totals. The
date of passing is a calendar date, so the count starts at local midnight of
that day:

| cell | what it holds |
| --- | --- |
| سنة / شهر | whole calendar years, then whole months, clamped to real month lengths |
| يوم | the whole days left after the month carry (0-30) |
| ساعة / دقيقة / ثانية | the elapsed time since midnight of today, split up (0-23 / 0-59 / 0-59) |

`src/utils/time.ts` does the arithmetic in calendar days, so a 23- or 25-hour
daylight-saving day still counts as one day. The clock cells are a straight
timestamp subtraction, so they only move forward: on the 25-hour day the hours
cell reads 24 during the repeated hour rather than restarting at 23.
`tests/time.test.ts` pins the carries, the month-end clamps, the leap-day anchor
and the DST cases.

## The memories database

The journal is not in the Zustand store any more. It lives in SQLite, in the
same shape Werd uses: `expo-sqlite`, raw SQL, no ORM and no migration framework.

```
src/db/
  index.ts        one promise-cached connection (getDb), PRAGMAs, openWithRetry
  migrate.ts      walks MIGRATIONS above PRAGMA user_version, one transaction each
  schema.ts       the MIGRATIONS array; never edit a shipped migration, append one
  tables.ts       USER_TABLES in dependency order, read by backup, restore and erase
  queries.ts      every statement, so the tests run the exact SQL the app runs
  repositories.ts one async function per operation
  settings.ts     a (key, value) table, read as a partial object
  natural-keys.ts the key that identifies a memory across devices
  backup.ts       export/import over USER_TABLES, and "erase everything"
  legacy-import.ts the one-time import from the old AsyncStorage journal
  bootstrap.ts    ensureMemoriesReady(): open, migrate, import, once
```

- `getDb()` opens `wesaal.db`, sets `journal_mode = WAL` (best effort: a file
  system that refuses it still gets a working database) and `foreign_keys = ON`,
  then migrates. Every caller shares the same promise, so a screen and the
  startup import can never race into two half-migrated files.
- `migrate()` applies only versions above the stored `user_version`, each inside
  `withTransactionAsync` **together with** the version bump, and tolerates
  "duplicate column name" / "already exists" so an interrupted migration re-runs
  safely. `tests/db.test.ts` covers an empty file, a file with history, and a
  file whose migration was interrupted after its statements.
- Memories are keyed to a memorial by `memorial_id`, without a foreign key: the
  memorials themselves are still in the store, so there is nothing to point at
  yet. The migration that moves memorials into SQL adds the constraint.
- Lists are newest-first with `rowid` as the tiebreaker, so two memories written
  in the same millisecond keep the order they were written in. Date ranges are
  filtered inside the statement (`created_at >= ? AND created_at < ?`), never by
  wrapping the column, so the `(memorial_id, created_at)` index is used.
- On the web the same code runs against wa-sqlite in a worker, over the origin
  private file system. `metro.config.js` adds `wasm` to the asset list because
  that worker imports `wa-sqlite.wasm`; without it the web bundle does not build.
  `expo-sqlite`'s config plugin is in `app.json`.

### The one-time import

Before the database existed the journal was an array in the Zustand store. An
install that has been in use for months has real memories there, so the first
launch that opens the database carries them over:

1. `ensureMemoriesReady()` opens and migrates, then reads `state.memories` from
   the hydrated store.
2. `importLegacyMemories()` returns early if the `legacy_memories_imported` row
   exists in `settings`; otherwise it inserts what is missing and writes the row.
3. `importMemoriesIfAbsent()` skips a memory that already exists — by primary
   key, or by its natural key (memorial, time written, title) when a restore gave
   it a different id.
4. On success the store's `memories` array is cleared, so the same rows are never
   imported, backed up or counted twice.

Safe to run twice: the marker short-circuits every later run, every insert is
`INSERT OR IGNORE`, and the natural-key check catches the copy that survived
under another id. A crash between the inserts and the marker costs one extra
no-op pass, never a duplicate. An install with no memories writes the marker too,
so from then on the check is a single row read. If the database cannot be opened
at all, nothing is cleared: the old journal stays where it is and the memories
screen says it could not open rather than showing an empty journal.

## Themes

`src/theme/index.ts` holds two palettes with the same keys: Calm Ivory and Soft
Night (a warm charcoal-green, never pure black). `colors` and `typography` read
the active palette when they are used, and `themedStyles` rebuilds a screen's
style sheet when the theme flips, so no screen has to know which theme it is in.
Contrast is measured, not eyeballed: every text colour clears 4.5:1 on all
three page surfaces (`background`, `surface`, `tile`) in both palettes. Measured
worst cases: `text` 13:1, `textSecondary` 5.5:1, `textMuted` 4.6:1, `primary`
5.6:1, `accentText` 4.7:1. `accent` is the decorative gold (rules, dots, icons)
and is never used for text; the label on a solid primary button uses
`onPrimary`, which is white on the ivory theme's dark green and the night ink
on the night theme's mint.

## The screen lock

«قفل الشاشة ببصمة الجهاز» (Settings) locks the memories and letters screens with
the device's own biometrics. It is not encryption and does not touch the backup
file, which has its own password. It fails closed: a cancel, an error or a
device with no enrolled biometric leaves the screen locked, and the toggle
refuses to turn on when the device cannot do it.

## Structure

```
app/
  _layout.tsx          fonts, RTL, splash, onboarding gate (Stack.Protected)
  onboarding.tsx       two-step first-launch flow
  settings.tsx         composes the settings sections (profile, records,
                       screen lock, appearance, reminders, backup, about)
  backup.tsx           export, restore, and the last-backup line
  about.tsx            من نحن: the dedication, and what the app does
  privacy.tsx          الخصوصية, written from what the code does
  help.tsx             المساعدة والدعم: the questions, and how to reach him
  (tabs)/
    _layout.tsx        tabs with a custom RTL tab bar
    index.tsx          home: elapsed grid, quick giving, rotating dua, tasbih
    duas.tsx           supplications, favourites, «قرأته» counter, share sheet
    memories.tsx       journal list + add/edit modal
    sadaqah.tsx        the giving log, its own tab
src/
  components/          ElapsedGrid, DuaCard, TasbihCard, MemoryCard, UnsentLetterCard,
                       SadaqahCard, SadaqahQuickCard, LetterModal, MemoryModal, OnboardingSteps,
                       MemorialSwitcher, AddMemorialModal, Dropdown, MemorialShareSheet,
                       SettingsPage, GentleStreakBanner, ShareableDuaCard, WesaalLogo, UI kit
  data/                duas.ts (supplications + share cards), notificationCopy.ts
                       (the Egyptian reminder pool), relationships.ts
  db/                  the database: schema, migrations, repositories, queries,
                       backup, the user's own state (state.ts), the one-time
                       import
  hooks/               useDuaRotation, useReminders, useMemories, useDigits, useWidgetSync
  store/               Zustand store, hydrated from the database and written
                       back to it; nothing of the user's lives in AsyncStorage
  theme/               colours, typography, spacing, radii, elevation
  utils/               time.ts, text.ts (gender tokens), hijri.ts, remembrance.ts,
                       biometrics.ts, backupCrypto.ts, backupSchema.ts,
                       memorialCopy.ts, notifications.ts, reminderSchedule.ts,
                       share.ts, memorialShare.ts, memorySearch.ts, sadaqah.ts,
                       photoBackup.ts, photoFiles.ts, digits.ts, clock.ts,
                       widgetSnapshot.ts, widgetBridge.ts, haptics.ts, rtl.ts
  data/                also contacts.ts: the support links, in one place
```

## Design decisions worth knowing

- **Gender tokens.** Dua templates carry `{himHer}`, `{hu}`, `{was}`, `{who}`,
  `{name}`; `genderize()` in `src/utils/text.ts` resolves them from the
  relationship picked at onboarding, so no copy is ever half-masculine.
  «أخرى» asks for the form explicitly instead of guessing.
- **Elapsed grid.** Years / months / days are a non-overlapping calendar
  decomposition of the time since the date of passing; hours, minutes and
  seconds are the elapsed time since local midnight, which is what makes the
  grid tick every second on a date-only input. The card says so in one line
  under the grid.
- **RTL.** Alignment is fixed to RTL from the app itself and ignores the
  device or browser language: `I18nManager.forceRTL(true)` is set at startup
  and every screen, tab bar, scene and sheet declares `direction: 'rtl'` (the
  `rtl` token in `src/theme/index.ts`), so the very first frame is mirrored
  before the native flag takes effect on the next cold start. The web shell in
  `public/index.html` pins `<html lang="ar" dir="rtl">` with CSS
  `direction: rtl` before any script runs, and `applyRTL()` keeps the
  document pinned at runtime.
  Mirroring the layout is only half of it: text alignment follows the platform
  RTL flag, which is still false on that first launch, so every text style
  states its own `textAlign` (`'right'`, or `'center'` where the design centres
  it) next to `writingDirection: 'rtl'`. `writingDirection` alone is iOS-only,
  which is what left the copy starting from the left on Android. Direction-
  dependent shorthands are avoided too: the toggle is positioned with
  `marginRight` rather than `marginStart`, because `start`/`end` resolve
  against the platform flag. Mixed Arabic-and-number lines are written as one
  template string so the bidi order is decided once, by the paragraph, and not
  by how JSX happened to split the runs.
- **Reminders.** The lines speak in the first person of the person remembered,
  in everyday Egyptian Arabic, and can address the user by name: «متنسانيش من
  الدعاء يا أحمد، دعوتك بتوصلني». Speaker gender and addressee gender are
  separate fields, so a woman remembering a man gets «عايز» from him and
  «فاكرة» from her. A line written for an occasion is only ever eligible on
  that occasion: `pickReminderCopy` never lets «النهاردة الجمعة» or «النهاردة
  ذكرى رحيلي» into the ordinary inactivity sequence, and a test pins it. On
  launch and whenever the app goes to the background, pending
  reminders are cancelled and six are queued (one per threshold interval, at
  10:00 local). This is a local-only stand-in for "has not opened the app for X
  days" — there is no server, so nothing can fire while the OS has suspended
  the app except the already-queued local notifications.
- **The daily reminder.** Six queued reminders run out after a few days and a
  user who opens the app every day never sees one, so there is also a daily
  reminder: a count he picks, five at the floor and twelve at the ceiling, and
  that many OS-held daily triggers, titled «وصال · تذكير اليوم». The times are
  not picked one by one: `dailyReminderTimes` in `src/utils/reminderSchedule.ts`
  spreads them evenly across the hours he is awake, which is the complement of
  his own quiet hours, each in the middle of its slice and rounded to five
  minutes, so nothing lands at 22:00 on someone who keeps 22:00-8:00 quiet. The
  settings screen prints the exact times it will use («9 ص · 11:30 ص · …»)
  before anything is scheduled. The ceiling is twelve because past that the gap
  between two reminders falls under about an hour on a normal waking day, which
  stops being a nudge, and because each one is a pending OS notification. It carries the app's own pool by default, and if the user
  writes a line of their own that line is used instead — exactly as written, with
  only `{userName}` and `{name}` filled in, and never gender-rewritten. Both
  fields (`dailyReminder`, `customLine`) travel in the backup; a file from
  before they existed restores with the reminder off and no line, which is what
  that install was doing.
- **The three reading screens.** من نحن carries the dedication in his own words
  («صدقة جارية عن أمي وحبيبة قلبي إحسان محمد إبراهيم، رحمها الله وأسكنها فسيح
  جناته») — only the spelling of «وأسكنها» was set right for print — followed by
  what the app does and what it promises. الخصوصية is written from what the code
  actually does: everything in a local database, no account, no server, the
  AES-256-GCM backup and what the 2 MB and 20 MB photo ceilings mean, what each
  permission is for, what the lock does and does not protect, what deletion
  removes, and that there is no analytics. المساعدة والدعم answers the questions
  this app raises — backup and restore, photos in the file, reminders that do
  not arrive, a new phone, a forgotten password, the lock, an accidental delete,
  the widget — and ends with the four ways to reach him, pinned in
  `src/data/contacts.ts` and tested.
- **Arabic-Indic digits.** «أرقام عربية (٠١٢٣)» in the appearance section switches
  the figures on screen — the elapsed counter, the tasbih, the giving counts,
  amounts and the month line — to ٠١٢٣. It is display only: everything is
  computed and stored as an ordinary number, and the form fields still take
  either script (`src/utils/digits.ts`). A backup carries the choice; a file
  from before it restores with it off, which is what that install was showing.
- **Finding a memory again.** The memories list groups itself by month («ديسمبر
  2026» over that month's cards) and has a search box. The search folds Arabic
  to one shape before comparing, so «فاطمه» finds «فاطمة», «على» finds «علي»
  and «احمد» finds «أحمد», and it looks in the title, the words and the tag
  (`src/utils/memorySearch.ts`, tested without a device). A search says how many
  it found — «3 ذكريات فيها «عيد»», or «مفيش ذكرى فيها «عيد»» — instead of leaving
  an empty list to be interpreted.
- **Photos in the backup, and the nudge.** The encrypted file used to carry the
  words and drop the pictures. Now each memory's photo travels with it, base64
  next to the memory id, and a restore writes the bytes into the app's own
  folder and points the memory at the new path — never at a path that belonged
  to another phone. Two ceilings keep the file shareable: a photo over 2 MB is
  left out, and the whole set stops at 20 MB, taking as many as fit rather than
  all-or-nothing; the screen says how many went in and how many were too large
  (`planPhotoBackup` in `src/utils/photoBackup.ts`). The web build has no app
  folder to read, so there the photos are left out and the screen says so. The
  store also keeps `lastBackupAt`, set only once the file is actually in the
  user's hands, and both the backup screen and the settings section say «آخر
  نسخة احتياطية: قبل 12 يوم» — with a plain nudge once it is a month old or
  has never happened.
- **The yearly anniversary.** A death date is stored once, as a Gregorian day,
  and the app reminds on the day it comes back around — in the calendar the user
  thinks in. «بأي تاريخ؟» in the reminders section chooses Hijri, Gregorian or
  both; with both, two reminders are queued and each says which one it is, and
  when the two dates land on the same day only one is queued. The Hijri day can
  be a day either side of the computed one (Umm al-Qura against a local
  sighting), so «فرق اليوم في الهجري» moves it a day either way. The arithmetic
  lives in `src/utils/anniversary.ts`, away from React Native, and is tested.
- **Backup reminders and the file itself.** «فكّرني كل قد إيه؟» in the backup
  section sets the cadence — a week, a fortnight, a month, three months, or no
  reminder — and the nudge, the notification and the "last backup" line all read
  the same number (`src/utils/backupSchedule.ts`). A user who has never backed
  up is due now, not in a month. The file is written to a `.part` name and only
  renamed once it is whole, so an interrupted export leaves nothing that looks
  like a backup, and `prunePlan` keeps the newest three while deleting any
  partial file it finds.
- **The currency and the clock.** An amount is stored as a plain number and
  printed with the Egyptian pound after it: «150 ج.م», never «ج.م 150». The one
  function that prints it (`formatAmount` in `src/utils/sadaqah.ts`) is used by
  the entry rows, the totals line, the month line and the home card, so a symbol
  cannot appear in one place and be missing in another. The amount box says
  «المبلغ بالجنيه» so the unit is known before it is typed. Hours are the other
  way round: the store keeps 24-hour (`hour: 20`), which is what the
  notification trigger takes, and only the label is 12-hour — «8 م», «12 م» at
  noon, «12 ص» at midnight (`hourLabel` in `src/utils/clock.ts`). The daily and
  Friday chips and the quiet-hours line all read from it, so no hour is ever
  shown as «20:00» or «0».
- **Sharing.** The share sheet offers the text as a copy and as a picture. It
  starts from the dua on screen and can switch to the general cards (لأمي،
  لأبي، لأخي، لأختي، لمن أحب). The four relationship cards are fixed and
  already gendered, because «لأمي» is a mother whatever the open memorial is;
  «لمن أحب» is written with the same tokens as every other prayer, so it
  follows the memorial's own gender. The card is laid out in the order Ahmed asked for: «دعاء لأمي» from
  the memorial's relationship (the name only when the relationship is one the
  app does not know), the date of passing as `dd/mm/yyyy`, a gold rule, the
  prayer, then the app's own mark (`WesaalLogo`, traced from `assets/logo.svg`)
  with the line «حتى لا ينقطع أثرهم» under it. A general card prints a date
  only when its relationship is the one whose memorial is open, so «لأبي» never
  borrows the date of the user's mother. The type is the app's own Cairo rather
  than the calligraphic Amiri used for reading, which is what the approved
  reference uses. «© وصال» sits small under the slogan, and the copied text ends
  with the same line, so a shared prayer keeps its source. The card comes in a 9:16 status shape or a
  1:1 square, with four fixed palettes (زمردي، ورقي، ليلي، أزرق) and one solid
  background colour per palette (no gradient) so the exported picture does not
  depend on the app's active theme. Every measurement is the
  reference card's, taken at its own 764-pixel width and scaled to the width
  being drawn, and the prayer is fitted so the mark and its line always stay
  inside the picture. The capture is `react-native-view-shot`, so it is a
  device feature: on the web the sheet previews the card and shares the text
  instead, and says so.
- **Sharing the memorial itself.** The share sheet starts from a prayer, so it
  cannot say the thing people actually post on an anniversary. The card that
  holds the elapsed counter has its own share button: it opens a sheet with the
  text exactly as it will be sent, then copy, the phone's own share sheet, or a
  direct «إرسال على واتساب». The text is built in `src/utils/memorialShare.ts`
  from facts the screen already shows — the name, the whole days since the
  passing, the date in both calendars, and a short mercy line whose pronouns
  follow the memorial's gender. Within the same seven days the home badge uses,
  the opening line becomes «باقي يومين على ذكرى رحيل فاطمة», and on the day
  itself «اليوم ذكرى رحيل فاطمة». A missing date of passing drops its line
  rather than printing an empty label, and nothing is shared that the user has
  not read on the sheet.

## Content sourcing

Every hadith attribution in `src/data/duas.ts` was checked against the
transmitted Arabic wording before it shipped:

- Sahih Muslim 963a - «اللهم اغفر له وارحمه وعافه واعف عنه…» (complete, with the
  «وزوجًا خيرًا من زوجه» clause restored).
- Sahih Muslim 920a - «اللهم ارفع درجته في المهديين…» (an excerpt).
- Sunan Abi Dawud 3202 - «اللهم إن فلان بن فلان في ذمتك وحبل جوارك…» (complete,
  including «وأنت أهل الوفاء والحمد»).
- Sunan Abi Dawud 3201 - «اللهم لا تحرمنا أجره ولا تضلنا بعده».
- Jami' at-Tirmidhi 1024 - «اللهم اغفر لحينا وميتنا…» (this ordering is
  Tirmidhi's, so the attribution is Tirmidhi alone).

The sources and provenance labels remain in `src/data/duas.ts` for content
auditing, but the app ignores them: the duas list, the home card, and the
share card show no source or fidelity label, and shared text leaves them out.

The Qur'anic supplications (سورة إبراهيم: ٤١, الحشر: ١٠, البقرة: ٢٠١ و١٢٧
و١٢٨, آل عمران: ٨, الأعراف: ١٢٦, يونس: ٨٥-٨٦) are quoted verbatim with their
surah and ayah references. The remaining duas are common supplications with
no attribution. The daily adhkar list and the
charity list are no longer shipped. No translation was presented as a
quotation. A scholar's review is still worth having before release.

## The home-screen widget

**This one is not verified.** It was written on a machine with no Xcode and no
Android SDK, so nothing in it has been compiled, installed or run. What was
checked is listed at the end of this section, and that list is short on purpose.

The widget shows the name, the days since the passing as the one big figure,
and one line of context: the month's remembered days in the small size, plus
the Hijri and Gregorian dates of the passing in the medium. Tapping it opens the
app.

### What is in the repo

- `plugins/withWesaalWidget.js` — the config plugin. It adds the App Group
  entitlement to the app, creates the iOS widget extension target (bundle id
  `<app bundle>.widget`, deployment target 16.0), embeds it in the app, copies
  the Swift sources in, and on Android adds the receiver and meta-data to the
  manifest and copies the provider and layouts into `android/app/src/main`.
- `targets/widget/` — the WidgetKit extension: `WesaalWidget.swift` (the
  timeline and the two families), `WidgetSnapshot.swift` (the shared shape and
  the two palettes), `Info.plist`. The entitlements file is generated by the
  plugin so the App Group is named in one place.
- `modules/wesaal-widget/` — the local Expo module that carries the data across:
  Swift writes the JSON into the App Group and asks WidgetKit to reload; Kotlin
  writes it into the app's own preferences and updates the widget.
- `plugins/widget/android/` — the Android provider (`WesaalWidgetProvider.kt`),
  the two RemoteViews layouts, the widget info XML, and the light and night
  backgrounds.
- `src/utils/widgetSnapshot.ts` — the data contract, built in JavaScript.
- `src/hooks/useWidgetSync.ts` — pushes a new snapshot when the memorial, its
  date, the month's remembered days, the theme or the digits setting changes.

### Why the strings are built in JavaScript

Neither native side can format this app's Arabic: the plural forms, the Hijri
month names, the Egyptian month names, the ٠١٢٣ digits. So the snapshot carries
finished strings — «٣٥٤», «يوم من الرحيل», «٤ أيام تذكّر في ديسمبر», «٩ رجب ١٤٤٧ هـ»,
«٣٠ ديسمبر ٢٠٢٥» — and the widget only lays them out. One place decides the
wording, and a test pins the exact keys both native sides decode.

The digits option and the light/night setting therefore reach the widget with
the same data, not through a second implementation: `arabicDigits` is applied
where the strings are built, and `theme` travels in the snapshot so the widget
follows the app's own setting rather than the phone's appearance.

### Turning it on

1. `npx expo prebuild` (or `--clean`), which runs the plugin.
2. `npx expo run:ios` / `npx expo run:android`, or an EAS dev build. Expo Go
   cannot carry it: a widget is native code.
3. On iOS the App Group `group.com.gabrwesaal.memorial` has to exist on the
   Apple developer account and be enabled for both the app and the extension.

### What it does not do yet

- **The font is the system Arabic font, not Cairo.** The mockups were drawn in
  Cairo; a widget extension cannot read the app's font from
  `@expo-google-fonts`. To match the mockups exactly, drop
  `Cairo_400Regular.ttf`, `Cairo_600SemiBold.ttf` and `Cairo_700Bold.ttf` into
  `targets/widget/`, add them to the target, and register them under
  `UIAppFonts` in `Info.plist`. Android would need the same files under
  `res/font` with a `fontFamily` on the TextViews.
- **Nothing is drawn by the app itself.** There is no in-app preview of the
  widget; what the user sees is what the native side renders.

### What was checked

- `git apply --check` clean on a fresh clone of the real HEAD, on top of the ten
  patches already on main.
- `tsc --noEmit` and `tsc -p tests/tsconfig.json`: no errors.
- `npm test`: 599 + 93 + 71 + 46 passed, 0 failed, including 16 new checks on
  the snapshot (wording, digits, both dates, the empty month, and the key list
  the native side decodes).
- `expo export --platform web`: succeeds, because the bridge is optional and
  absent on the web.
- **Not checked:** prebuild, the Xcode project surgery, compiling the Swift or
  the Kotlin, the widget appearing on a home screen, tapping it, and the App
  Group actually being shared. Expect to fix something in
  `plugins/withWesaalWidget.js` on the first real prebuild.

## Tests

```bash
npm test            # content + crypto + migration + import validation
npm run typecheck   # app types and test types
```

Twelve suites, run in this order: `content` (607), `store` (93), `defaults`
(22), `rtl` (7), `routes` (15), `time` (71), `currency` (17), `anniversary` (19),
`backupSchedule` (30), `a11y` (7), `state` (43) and `db` (46) — 977 checks, none
of them needing a device.

Covers: backup encryption (round trip, wrong password, tampered payload,
swapped nonce, unknown version, foreign file, short password, fresh salt and
nonce per export) and the file's validation, including the photos and the
digits choice; Hijri conversion and anniversary search; every reminder line in
all four gender combinations and the daily reminder's spread across the waking
hours; every dua in both genders; the provenance labels; the giving totals the
home screen and the giving log both read, with the pound after every amount; the
memorial share text; the search folding («فاطمه» finds «فاطمة») and the month
grouping; the Arabic-Indic digits and their round trip; the widget snapshot and
the key list both native sides decode; the support links and the dedication;
and the memories database against real SQLite, including the one-time import
and the photo plan.

## Backup: what it does and does not contain

`src/utils/backupCrypto.ts` encrypts the backup payload with AES-256-GCM and a
PBKDF2-SHA256 key (120k iterations) derived from the user's password, with a
fresh 16-byte salt and 12-byte nonce per export, in a versioned file. Decryption
authenticates the ciphertext, so a wrong password and a modified file both fail
loudly. Nothing leaves the device.

The memories in the file come from the database now (`src/db/backup.ts`), and a
restore replaces the table with the file's list in one transaction before the
store is touched — a file the database refuses leaves the device exactly as it
was.

Photos attached to memories travel inside the same encrypted file, base64 next
to the memory they belong to, and a restore writes the bytes into the app's own
folder and points the memory at the new path (`src/db/backup.ts`,
`src/utils/photoFiles.ts`). Two ceilings keep the file shareable: a photo over
2 MB is left out, and the whole set stops at 20 MB, taking as many as fit. The
export screen says how many went in and how many were too large, so it never
implies a complete file when it is not. On the web there is no app folder to
read and a picked picture is a blob URL, so photos are left out there and the
screen says so.

`lastBackupAt` is recorded only after the file has actually been produced, and
both the backup screen and the settings section show «آخر نسخة احتياطية: قبل 12
يوم», with a plain nudge once it is a month old or has never happened.

## Hijri dates

`src/utils/hijri.ts` prefers the platform's Umm al-Qura calendar through Intl and
falls back to the tabular arithmetic calendar when the runtime has no such
calendar. The fallback can differ from Umm al-Qura by a day, and
`hijriCalendar()` reports which one is in use so the UI can say so.

Prayer-time reminders are not computed: the app does not know local prayer or
iqamah times, so a "golden hour" reminder is only offered as a time the user
sets from their own mosque timetable.

## Verified

- `npx tsc --noEmit` passes with `strict`, `noUnusedLocals`, `noUncheckedIndexedAccess`.
- Every screen renders and navigates in the web export (same components, same
  store) at 402×874 and 360×800. Screenshots were captured during review and
  are not committed to the repo.
- Onboarding → home → duas → memories → settings flows, memory create/read,
  favourites and the gender-aware copy were exercised in that render.
- Tasbih, asserted one tap at a time from clean storage: 0 → 1 → 2, reset
  clears the session (0) and keeps the all-time total (2), and a reload keeps
  both values.
- Gender, asserted both ways: with a male deceased the duas read «اغفر له
  وارحمه»; after switching the relationship to «أم» they read «اغفر لها
  وارحمها», with the reminder preview switching to a feminine speaker
  («أنا عايزة دعوة صغيرة من قلبك») addressing the male user.
- No personal data ships prefilled: a cleared store opens on onboarding with
  user null, deceased null, no memories and a zero tasbih.
- `npx expo install --check` reports dependencies up to date (react and
  react-dom are pinned to the same 19.3.0 the SDK expects; a 19.3.1 mismatch
  breaks the web render with React error #527).

## Accessibility

Text follows the system font size everywhere except the share card, which is a
fixed-size picture and opts out deliberately. Every touchable either says what
it is (`accessibilityRole`) or what it does (`accessibilityLabel`); the modal
backdrops are hidden from assistive tech instead of announcing a second,
invisible «إغلاق» over the whole screen, and each sheet keeps its own labelled
close button. The lock cover reads as one card with one labelled button. The
settings switches, the theme cards and the currency chips carry a role and a
selected state, so VoiceOver and TalkBack read them as controls rather than
plain text.

What is not done: the app has not been walked through with VoiceOver or
TalkBack on a device, and no screen has been looked at under a large-text
setting. The type is sized in points rather than capped, so it should grow, but
"should" is not "checked" — that needs his phone.

## Still to build

- Type follows the system font size only where React Native does it by
  default; nothing here has been reviewed against a large-text setting or a
  screen reader yet.
- The home-screen widget is scaffolding: it needs `expo prebuild` and a dev
  build, and nothing in it has been compiled or run (see its own section).
- Everything in the "Not verified" list below, which only a real device can
  settle.

## Not verified (needs a real device)

- Local notification delivery, permission prompts and the OS-level behaviour of
  the queued reminders. The code paths are written and guarded, but nothing was
  observed on iOS or Android.
- Native date picker, haptics, and image picker.
- SQLite on iOS and Android. The database layer was exercised in the web build
  (import, add, delete, reload, backup and restore); the native `expo-sqlite`
  module itself was not run on a device here.
- The native build itself (`eas build` / `expo run:ios` / `expo run:android`)
  was not run in this environment.
