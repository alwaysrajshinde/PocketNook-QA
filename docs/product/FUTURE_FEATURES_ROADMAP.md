# PocketNook – Future Features & Product Roadmap

**Document Type:** Product & Engineering Specification (Planning Only)  
**Target Repository:** PocketNook QA (`PocketNook-QA`)  
**Last Updated:** 2026-12-05  
**Status:** Draft for Product Approval — **No future feature is approved for implementation until explicitly authorized one feature at a time.**

---

## 1. Product Vision

PocketNook aims to evolve from a manual expense ledger into a **low-friction, privacy-first daily money companion** for mobile-first users (primary platform: Android, with Web/PWA parity where applicable).  

The long-term goal is to make recording daily expenses take **under 5 seconds**, reinforce consistent tracking habits without nagging or guilt, and turn accurate user-confirmed records into clear, honest financial insights—while keeping all core financial data offline-capable, zero-server-cost where possible, and fully under the user's control.

---

## 2. Current User Problem

The primary reason users abandon personal expense trackers is **daily logging friction**:
1. **Manual entry fatigue:** Opening an app, typing an amount, picking a category, choosing a payment mode, and writing a note after every small UPI/cash purchase feels tedious.
2. **Memory gaps:** When users wait until the end of the day or week, they forget small expenses, leading to inaccurate totals and eventual drop-off.
3. **Passive data without habit loops:** Without gentle reminders, quick-entry surfaces, or meaningful weekly recaps, users lose motivation to keep logging.
4. **Fear of messy data:** Duplicate entries, missing context on old transactions, or confusing "zero logged" vs. "zero spent" days reduce trust in reports.

---

## 3. Product Design Principles

All future features must adhere to the following non-negotiable engineering and product rules:
1. **Single Financial Source of Truth:** Reuse `api.js` (`createTransaction`, `updateTransaction`, `deleteTransaction`), `offlineStorage.js` (IndexedDB), `firestoreService.js`, `syncService.js`, and `googleSheetsService.js`. Never create parallel expense storage or duplicate budget/calculation logic.
2. **Explicit User Confirmation:** Never auto-save parsed, spoken, shared, or pattern-detected expenses without an explicit user review/confirm action.
3. **Never Invent Missing Data:** If an amount, merchant, date, or category cannot be extracted reliably, leave it blank or clearly marked for user input—never fabricate amounts or assume unlogged days had zero spending.
4. **Actuals vs. Estimates Separation:** Clearly label forecasts, projections, and suggestions as estimates—never mix them into actual transaction totals or budget math.
5. **Android-First, Offline-Capable, Zero Paid APIs:** Prefer on-device processing (ML Kit, local heuristics, Capacitor local plugins) and existing Firebase/Google Sheets infrastructure. Do not introduce paid APIs, cloud OCR/speech fees, or unnecessary permissions (never request SMS-read, Notification Listener, or Accessibility permissions).
6. **Genuine OS Integration:** Notifications must use real Android system notifications (`@capacitor/local-notifications`), not merely in-app modals or toasts.

---

## 4. Feature Overview & Repository Inspection Findings

### Existing Architecture Discovered During Inspection
- **Frontend & Mobile Shell:** React `19.3.1`, Vite `8.3.6`, Tailwind CSS `4.3.5`, Capacitor `8.x` (`@capacitor/core@^8.6.3`, `@capacitor/android@^8.6.3` on `android-prod` and `feature/qa-android-notifications-share`).
- **Transaction & Sync Pipeline:** `client/src/services/api.js` (`createTransaction` writes optimistically to `localStorage` + IndexedDB via `offlineStorage.js`, dispatches `expense_tracker_updated`, queues offline mutations in `syncService.js`, and syncs to Firestore + optional Google Sheets v4 via `googleSheetsService.js`).
- **Existing Parsers & Helpers:**
  - `speedChipsService.js`, `SpeedChips.jsx`, `SpeedChipsModal.jsx` (1-tap chips + history analyzer).
  - `recurringExpensesService.js`, `RecurringSubscriptionsModal.jsx` (manual subscription templates & burn-rate tracking).
  - `smsParserService.js`, `import/duplicateDetector.js`, `import/narrationClassifier.js`.
  - `WhatsAppChatboxModal.jsx` (uses browser `window.SpeechRecognition || window.webkitSpeechRecognition` for AI chat voice input only).
  - `notificationService.js` + `NotificationsModal.jsx` (implemented on `feature/notification-system` & `feature/qa-android-notifications-share`; not yet on `qa/main` or `android-prod`).
  - `ShareReceiverActivity.java`, `ShareTargetPlugin.java`, `shareExtractionService.js`, `shareDuplicateService.js`, `shareBridgeService.js`, `ShareToExpenseModal.jsx` (implemented on `feature/qa-android-notifications-share`; awaiting final device verification; not yet on `qa/main` or `android-prod`).
- **Documentation Structure:** `docs/qa/` and `docs/user-journeys/` exist; `docs/product/` was created as the clean home for this roadmap without duplicating QA test reports.

### Status Summary
| Capability | Current Status | Notes from Codebase Inspection |
|---|---|---|
| Reliable Android System Notifications | **Partially Implemented** | Built on `feature/notification-system` & `feature/qa-android-notifications-share`; `Send Test Notification` verified on device; not yet merged to `qa/main` / `android-prod`. |
| 1. Smart Speed Chips | **Already Implemented** | `speedChipsService.js`, `SpeedChips.jsx`, `SpeedChipsModal.jsx` exist in `qa/main` and `prod`. Enhancement opportunity: option to prefill `AddExpenseModal` for quick amount edits before saving. |
| 2. Share to PocketNook | **Partially Implemented** | Built on `feature/qa-android-notifications-share` (`ShareReceiverActivity` + ML Kit OCR + `ShareToExpenseModal`); awaiting final physical device verification. |
| 3. Voice Expense Entry | **Partially Implemented** | Browser `SpeechRecognition` exists inside `WhatsAppChatboxModal.jsx` only; no dedicated voice-to-expense entry in `AddExpenseModal` and no native Android Capacitor speech plugin. |
| 4. Android Home Screen Quick-Add Widget | **Not Implemented** | No `AppWidgetProvider`, Glance/RemoteViews XML, or widget-to-Capacitor bridge exists in `client/android/`. |
| 5. Daily Expense Check-in | **Partially Implemented** | Daily reminder schedule exists in `notificationService.js`, but no Daily Check-in review screen or "mark day reviewed" persistence exists. |
| 6. Weekly Money Recap | **Partially Implemented** | Weekly summary notification schedule exists in `notificationService.js`, but no dedicated Weekly Recap UI or week-over-week comparison card exists. |
| 7. Expense Activity Calendar | **Not Implemented** | No monthly habit/activity calendar component or reviewed-day marker exists. |
| 8. Savings Goals | **Not Implemented** | Only conversational 50/30/20 text tips exist in `aiAssistantService.js`; no persistent goals CRUD or progress tracker. |
| 9. Recurring Expense Detection | **Partially Implemented** | Manual recurring templates exist (`recurringExpensesService.js`), but automatic detection from transaction history is not implemented. |
| 10. Smart Spending Insights | **Partially Implemented** | Category charts (`Reports.jsx`) and AI chat Q&A exist, but proactive period comparison insight cards with data-sufficiency guards are not implemented. |
| 11. Duplicate Expense Detection | **Partially Implemented** | Exists for Excel/CSV imports (`import/duplicateDetector.js`) and Share to Expense (`shareDuplicateService.js`), but not for manual `AddExpenseModal` or Speed Chips. |
| 12. Monthly Spending Forecast | **Not Implemented** | No month-end projection engine or insufficient-data guard exists. |

---

## 5. Detailed Feature Requirements

### Foundation: Reliable Android System Notifications *(Phase 1.1)*
- **Current Status:** **Partially Implemented** (`feature/notification-system` & `feature/qa-android-notifications-share`).
- **Summary:** Central `notificationService.js` unifying `@capacitor/local-notifications` (Android 13+ `POST_NOTIFICATIONS`, `RECEIVE_BOOT_COMPLETED`, 5 channels, inexact battery-friendly schedules, tap routing) with the persistent in-app `NotificationsModal.jsx` and `Settings.jsx` preferences. Requires physical device verification across cold/killed/reboot/offline states before promotion to `qa/main` and `android-prod`.

---

### Feature 1: Smart Speed Chips
1. **Feature name:** Smart Speed Chips
2. **Problem statement:** Users repeatedly log the same daily items (chai, lunch, metro, milk) and waste time re-entering identical category, payment mode, and description fields.
3. **Why the feature is needed:** Cutting frequent entries down to 1–2 taps removes the biggest friction in daily habit formation.
4. **User story:** As a user, I want to quickly select my frequently used expenses so that I don't have to enter the same details every time.
5. **Expected user journey:** User opens Home/Overview or Add Expense → sees personalized Speed Chips (e.g., `☕ Chai ₹20`, `🛺 Auto ₹50`) → taps a chip → either confirms/edits amount & note in a prefilled sheet or logs with confirmation → transaction saves via `api.createTransaction`.
6. **Functional requirements:**
   - Analyze existing transaction history (`analyzeTransactionHistoryForChips`) to suggest frequent merchant/category/amount/mode combinations.
   - Allow creating, editing, reordering, and deleting custom Speed Chips (`SpeedChipsModal`).
   - Support "Prefill & Review" mode in `AddExpenseModal` so users can adjust the amount/date before saving.
   - Never silently auto-save when opened in prefill/review mode.
7. **UI/UX expectations:** Compact horizontal chip strip on Overview + optional quick-pick row inside `AddExpenseModal`; clear emoji/icon, label, and amount; accessible 44px+ tap targets.
8. **Positive scenarios:** Tapping `Auto ₹50` prefills `50`, `Auto`, `Transportation`, `Cash` for editing or instant confirmation; history analyzer generates top 5 real recurring habits.
9. **Negative scenarios:** New user with 0 transactions sees sensible starter chips (`DEFAULT_SPEED_CHIPS`) without errors; empty label/0 amount prevented in `SpeedChipsModal`.
10. **Edge cases:** Category renamed or archived in `CategoryManagerModal`; duplicate chips with same label/amount; offline tapping.
11. **Data requirements:** Local chip array (`expense_tracker_speed_chips` in `localStorage`, optionally synced in user settings) + read access to `getTransactions()`.
12. **Technical dependencies:** `speedChipsService.js`, `SpeedChips.jsx`, `SpeedChipsModal.jsx`, `AddExpenseModal.jsx`, `api.createTransaction`.
13. **Android and Web compatibility:** 100% compatible on Android APK, Mobile PWA, and Desktop Web.
14. **Offline behaviour:** Fully functional offline; saved transactions queue via `syncService.js`.
15. **Privacy and security considerations:** History analysis runs 100% locally in-memory; no chip telemetry sent externally.
16. **Acceptance criteria:** Users can generate chips from history, customize them, tap a chip to prefill `AddExpenseModal`, edit amount, and confirm save without auto-save surprises.
17. **Potential risks and limitations:** Users with <5 transactions have weak history-based suggestions (mitigated by default chips). *Needs Technical Investigation:* Whether `SpeedChips.jsx` instant-log vs. prefill-in-`AddExpenseModal` should be user-configurable.
18. **Estimated implementation complexity:** **Low** (core engine already built; prefill enhancement is small).

---

### Feature 2: Share to PocketNook
1. **Feature name:** Share to PocketNook (Share to Expense)
2. **Problem statement:** After paying via GPay, PhonePe, Paytm, BHIM, or bank apps, users switch apps and manually retype amount, merchant, date, mode, and reference ID.
3. **Why the feature is needed:** Capturing payment confirmations directly from the Android Share sheet turns a 30-second manual entry into a 3-second review.
4. **User story:** As a user, I want to share a payment confirmation from another application directly with PocketNook so that I can record the expense without manually entering all the details.
5. **Expected user journey:** User completes payment in a UPI app → taps Share (receipt text or screenshot) → selects **PocketNook** → PocketNook opens cleanly in its own task stack → displays Review screen with detected fields & badges → user edits if needed and taps **Save Expense** (or **Cancel**).
6. **Functional requirements:**
   - Register PocketNook as an Android `ACTION_SEND` target for `text/plain` and `image/*`.
   - Handle cold launch and warm launch without overwriting unreviewed queued shares.
   - Extract available amount, merchant/recipient, payment note, date/time, payment mode, transaction reference/UTR, status, and suggested category.
   - Run 100% on-device OCR (`com.google.mlkit:text-recognition`) for screenshots; never upload images externally.
   - Flag failed payments, refunds, incoming credits, and balance-only messages; never invent missing fields; warn on duplicates.
7. **UI/UX expectations:** Translucent `ShareReceiverActivity` launches `MainActivity` in PocketNook's own task; dedicated `ShareToExpenseModal` with "Detected" vs. "Needs input" badges, collapsible original preview, and explicit `Cancel` / `Save Expense` actions.
8. **Positive scenarios:** Sharing GPay/PhonePe/Paytm confirmation text or screenshot extracts amount, merchant, note, mode, date, and reference ID accurately and saves via `api.createTransaction`.
9. **Negative scenarios:** Sharing a failed payment, refund, incoming credit, or balance notice shows a clear warning; sharing an unreadable image or non-payment text leaves missing fields blank for manual input; oversized (>10 MB) or inaccessible URI fails gracefully.
10. **Edge cases:** Split `₹` and digit blocks in OCR, spaces inside numbers (`1, 250. 00`), promotional cashback footers (`Win up to ₹100`), multiple rapid shares queued in FIFO order, user logged out when sharing.
11. **Data requirements:** Uses existing transaction schema plus optional `reference_id` and `notes`.
12. **Technical dependencies:** `ShareReceiverActivity.java`, `ShareTargetPlugin.java`, `com.google.mlkit:text-recognition`, `shareExtractionService.js`, `shareDuplicateService.js`, `shareBridgeService.js`, `ShareToExpenseModal.jsx`.
13. **Android and Web compatibility:** Full text + image OCR on Android APK. *Needs Technical Investigation:* Web PWA `"share_target"` in `manifest.json` + `sw.js` can support `text/plain` shares, while browser image OCR would require heavy WASM (`tesseract.js`) or manual entry.
14. **Offline behaviour:** 100% offline-capable (on-device ML Kit + local extraction + offline transaction queue).
15. **Privacy and security considerations:** No SMS, Notification Listener, or Accessibility permissions; 10 MB URI read cap; immediate bitmap/stream cleanup; no logging of raw payment text or UTRs.
16. **Acceptance criteria:** PocketNook appears in Android Share menu, opens in its own task, extracts fields without inventing missing data, warns on non-expenses/duplicates, and saves only on explicit user confirmation.
17. **Potential risks and limitations:** Payment apps frequently change UI/OCR layouts; stylized `₹` fonts can occasionally be misread by Latin OCR.
18. **Estimated implementation complexity:** **Medium–High** (native Android + ML Kit + extraction layer built on QA branch; requires ongoing real-device layout testing).

---

### Feature 3: Voice Expense Entry
1. **Feature name:** Voice Expense Entry
2. **Problem statement:** Typing on a small mobile keyboard while commuting, shopping, or holding bags is slow and error-prone.
3. **Why the feature is needed:** Speaking `"Spent 120 rupees on petrol today"` lets users log expenses hands-free in seconds.
4. **User story:** As a user, I want to speak my expense details instead of typing them so that recording an expense becomes faster and easier.
5. **Expected user journey:** User taps a mic button on Home/Add Expense → speaks naturally → live transcript appears → structured fields (amount, description, date, category, payment mode) populate in a review view → user edits any misheard detail and taps **Save Expense**.
6. **Functional requirements:**
   - Provide a mic trigger inside `AddExpenseModal` (and/or quick-add bar).
   - Convert speech to text using built-in/free speech recognition.
   - Parse transcript into amount, merchant/description, date (`today`, `yesterday`, explicit date), payment mode, and suggested category (reusing `smsParserService.js` / `shareExtractionService.js` logic).
   - Display transcript + extracted fields for review; leave missing fields blank without inventing values.
7. **UI/UX expectations:** Clear listening animation, language selector (English / Hinglish / regional support where OS supports), live transcript preview, easy retry, and editable review fields.
8. **Positive scenarios:** `"Spent 120 rupees on petrol today"` → Amount `120`, Description `Petrol`, Category `Transportation`, Date `today`.
9. **Negative scenarios:** Background noise, empty speech, or `"Hello"` produces a friendly `"Could not detect an amount — please speak again or type below"` message without inventing numbers; mic permission denied shows recovery guidance.
10. **Edge cases:** Hinglish phrases (`"250 rupaye chai"`), Indian number words (`"five hundred"`, `"1.5k"`), multiple numbers in one sentence (`"2 coffees for 180"`), offline Android devices without offline speech pack installed.
11. **Data requirements:** Transient speech transcript only (discarded after review); saved transaction uses existing `api.createTransaction` schema.
12. **Technical dependencies:** Web `SpeechRecognition` / `webkitSpeechRecognition` (already used in `WhatsAppChatboxModal.jsx`) + *Needs Technical Investigation:* `@capacitor-community/speech-recognition` (free native Android `SpeechRecognizer` bridge, since Android WebView often blocks/lacks `webkitSpeechRecognition`) + `RECORD_AUDIO` runtime permission.
13. **Android and Web compatibility:** Native Android `SpeechRecognizer` via Capacitor plugin for APK; `SpeechRecognition` API for supported desktop/mobile browsers.
14. **Offline behaviour:** Works offline only if the user's Android device has offline speech recognition packs downloaded; otherwise gracefully notifies user that speech-to-text requires connectivity or OS offline language pack.
15. **Privacy and security considerations:** Request `RECORD_AUDIO` only when user taps the mic; never record audio continuously in background; do not upload audio to paid third-party servers.
16. **Acceptance criteria:** Mic button captures speech, extracts structured fields without fabricating missing data, shows editable review, and saves only on confirmation.
17. **Potential risks and limitations:** Android WebView `webkitSpeechRecognition` support varies across OEMs; noisy environments reduce transcription accuracy.
18. **Estimated implementation complexity:** **Medium**

---

### Feature 4: Android Home Screen Quick-Add Widget
1. **Feature name:** Android Home Screen Quick-Add Widget
2. **Problem statement:** Opening the full app, waiting for WebView initialization, and navigating to Add Expense adds friction for quick purchases.
3. **Why the feature is needed:** A home-screen widget puts 1-tap shortcuts and quick amount entry directly on the user's phone launcher.
4. **User story:** As a user, I want to add an expense directly from my Android home screen so that I don't need to open the entire application.
5. **Expected user journey:** User long-presses Android home screen → adds PocketNook Quick-Add widget → taps a quick shortcut (e.g., `+ Expense`, or a Speed Chip like `Chai ₹20`) → either enters amount in a lightweight native quick-entry dialog or deep-links straight into PocketNook's `AddExpenseModal` prefilled.
6. **Functional requirements:**
   - Implement an Android `AppWidgetProvider` with configurable quick actions (`+ Add Expense` + top Speed Chips).
   - Deep-link or bridge widget taps cleanly into `MainActivity` -> `AddExpenseModal` (or save pending widget draft into Capacitor Preferences/SQLite for immediate sync on app open).
   - Ensure any saved expense goes through PocketNook's existing `api.createTransaction` and sync pipeline—never a separate widget-only database.
7. **UI/UX expectations:** Clean light/dark Material You / PocketNook soft-blue widget card (`2x1` compact and `4x1` / `4x2` with Speed Chips); responsive across launcher grids.
8. **Positive scenarios:** Tapping `+ Add` on widget opens PocketNook directly to `AddExpenseModal` (even from killed state); tapping a Speed Chip opens prefilled review.
9. **Negative scenarios:** User logged out → tapping widget routes to login and preserves pending quick-add action; widget tapped while offline → saves offline via standard `syncService` queue once confirmed.
10. **Edge cases:** Device reboot (`APPWIDGET_UPDATE`), dark mode launcher changes, user modifies Speed Chips inside app (widget needs refresh broadcast), multiple widget instances.
11. **Data requirements:** SharedPreferences / Capacitor Preferences mirror of top 3–4 Speed Chips for native widget rendering; transactions saved via existing JS `api.createTransaction`.
12. **Technical dependencies:** *Needs Technical Investigation:* Custom Android `AppWidgetProvider` (RemoteViews / Jetpack Glance) + `AndroidManifest.xml` `<receiver>` + deep-link URI / `MainActivity` intent handler + `@capacitor/preferences` (or custom plugin) to share Speed Chips with native widget.
13. **Android and Web compatibility:** Android APK only (not applicable to Web/Desktop).
14. **Offline behaviour:** Widget rendering and deep-linking work 100% offline; saved expenses queue via `syncService`.
15. **Privacy and security considerations:** Do not display sensitive account balances or full transaction amounts on lock-screen/home-screen widgets by default; show only generic `+ Add` and user-chosen chip labels.
16. **Acceptance criteria:** Widget can be placed on Android home screen, launches PocketNook directly to Add Expense or prefilled Speed Chip review, and saves through existing sync architecture.
17. **Potential risks and limitations:** If a native widget tries to write directly to Firestore/IndexedDB without launching the WebView, data could diverge; therefore deep-linking into `MainActivity` (or passing a pending draft to `App.jsx` on launch) is strongly recommended over native DB writes.
18. **Estimated implementation complexity:** **High**

---

### Feature 5: Daily Expense Check-in
1. **Feature name:** Daily Expense Check-in
2. **Problem statement:** Users forget to log cash or small evening purchases and have no quick end-of-day ritual to close their daily ledger.
3. **Why the feature is needed:** A gentle daily check-in builds a consistent tracking habit without forcing users to open full reports.
4. **User story:** As a user, I want a gentle daily reminder to review my expenses so that I don't forget to record them.
5. **Expected user journey:** User configures check-in time (e.g., 8:30 PM) → receives Android system notification → taps notification → opens Daily Check-in screen showing today's logged expenses → adds any missing expense OR taps **"Everything logged / Mark Day Reviewed"** → day is marked as reviewed.
6. **Functional requirements:**
   - Configurable reminder time in `Settings → Notifications & Reminders` (reusing `notificationService.js`).
   - Tapping the daily check-in notification navigates directly to the Daily Check-in view.
   - Display today's recorded expenses, count, and total spent.
   - Provide quick `+ Add Missing Expense` button (opens `AddExpenseModal` prefilled with that date).
   - Provide explicit **"Mark Day Reviewed"** toggle/action persisted per user per date (`YYYY-MM-DD`).
   - Never treat an unlogged day as "₹0 spent".
7. **UI/UX expectations:** Calm, non-judgmental modal/screen ("Today's Check-in — 3 expenses logged"); clear visual distinction between `Reviewed` and `Not Reviewed Yet`.
8. **Positive scenarios:** Notification fires at configured time; tapping opens today's check-in; user logs 1 missed cash snack and marks day reviewed.
9. **Negative scenarios:** Notification permission denied → in-app check-in prompt remains accessible from Home/Calendar; user skips check-in → no nagging spam or fake ₹0 entry created.
10. **Edge cases:** Timezone/midnight crossover, user edits/deletes a transaction after marking day reviewed, user checks in for yesterday.
11. **Data requirements:** Per-user `reviewed_dates` map (`{ "2026-12-05": { reviewedAt, zeroSpendConfirmed: bool } }`) stored in Firestore user settings + `localStorage` offline cache.
12. **Technical dependencies:** `notificationService.js` (`DAILY_REMINDER` tap route `{ action: 'daily-checkin' }`), new `DailyCheckinModal.jsx` / view, `api.js` settings sync.
13. **Android and Web compatibility:** Check-in UI works on Android & Web; background scheduled tray notification requires Android APK (`@capacitor/local-notifications`).
14. **Offline behaviour:** Fully functional offline; reviewed-day status syncs when back online.
15. **Privacy and security considerations:** Notification body should stay generic (`"Take 10 seconds to review today's expenses"`)—never expose amounts on lock screen.
16. **Acceptance criteria:** Reminder fires via Android notification, tap opens Daily Check-in screen for that date, user can add missing items, mark day reviewed, and status persists across devices.
17. **Potential risks and limitations:** OEM battery savers may delay exact reminder time without `SCHEDULE_EXACT_ALARM` (acceptable for a gentle check-in).
18. **Estimated implementation complexity:** **Low–Medium**

---

### Feature 6: Weekly Money Recap
1. **Feature name:** Weekly Money Recap
2. **Problem statement:** Monthly reports feel too distant; users want a quick 7-day pulse check to course-correct mid-month.
3. **Why the feature is needed:** Weekly feedback reinforces awareness and keeps users engaged with their budget pace.
4. **User story:** As a user, I want a weekly summary of my spending so that I can understand my financial activities without manually analysing reports.
5. **Expected user journey:** User receives weekly Sunday evening notification (or opens Weekly Recap card from Overview/Insights) → views total spent this week, top spending category, week-over-week comparison (if prior week data exists), and notable category shifts.
6. **Functional requirements:**
   - Compute 7-day window totals (Mon–Sun or rolling 7 days—*Needs Product Decision*) from actual transactions.
   - Identify highest-spending category and percentage share.
   - Compare with the previous week ONLY when previous week has recorded transactions; otherwise display `"Not enough data from last week for comparison"`.
   - Highlight meaningful changes (e.g., category >25% higher/lower with minimum rupee threshold).
7. **UI/UX expectations:** Story/digest-style clean summary card with 3–4 digestible metrics; tap through to filtered Transactions or Insights.
8. **Positive scenarios:** Full 2 weeks of data → shows this week's total, top category, and `+12% vs last week` with clear explanation.
9. **Negative scenarios:** First week user with no prior week → shows this week's total + honest `"First week tracked — comparison unlocks next week"` message; zero transactions this week → does not fabricate insights.
10. **Edge cases:** Refunds (`is_refund: true`) reducing net spend, week spanning across two calendar months, sparse logging (only 1 day logged).
11. **Data requirements:** Read-only aggregation over `api.getTransactions()`. No new DB collections required.
12. **Technical dependencies:** `notificationService.js` (`WEEKLY_SUMMARY` tap route), new `weeklyRecapService.js` + `WeeklyRecapModal.jsx` / `Reports.jsx` card.
13. **Android and Web compatibility:** UI 100% compatible on Android & Web; scheduled push/local tray trigger on Android APK.
14. **Offline behaviour:** Computed 100% locally from cached transactions.
15. **Privacy and security considerations:** No amounts in lock-screen notification text; all calculations on-device.
16. **Acceptance criteria:** Weekly totals, top category, and valid week-over-week comparisons match ledger math exactly, and insufficient-data states are handled honestly.
17. **Potential risks and limitations:** Partial logging in the prior week can make week-over-week comparisons look artificially high (must note `"based on logged entries"`).
18. **Estimated implementation complexity:** **Low–Medium**

---

### Feature 7: Expense Activity Calendar
1. **Feature name:** Expense Activity Calendar
2. **Problem statement:** Users cannot easily see at a glance which days of the month they logged expenses, missed logging, or confirmed a no-spend day.
3. **Why the feature is needed:** Visual habit tracking ("don't break the chain") motivates daily consistency and surfaces unlogged gaps.
4. **User story:** As a user, I want to see my expense-tracking activity on a calendar so that I can identify which days I recorded or reviewed my expenses.
5. **Expected user journey:** User opens Activity Calendar (from Insights or Overview) → sees current month grid with color-coded day states (`Logged`, `Reviewed / Confirmed Zero-Spend`, `Unlogged`) → taps any date → views that day's transactions or opens Daily Check-in / Add Expense for that date.
6. **Functional requirements:**
   - Render monthly calendar grid with month navigation.
   - Clearly distinguish 3 states: (a) has recorded expenses, (b) explicitly marked reviewed with 0 expenses, (c) no entries & not reviewed.
   - Tapping a date opens day-level transaction list + `+ Add Expense` for that date + `Mark Reviewed`.
   - Never display unlogged days as `₹0 spent`.
7. **UI/UX expectations:** Clean mobile-friendly calendar grid matching PocketNook's `#1D72B8` palette; subtle dot/badge indicators (emerald for reviewed, blue for logged, muted outline for unlogged); optional daily total under date if amounts are visible (respecting Show/Hide Amounts toggle!).
8. **Positive scenarios:** Tapping `Dec 3` shows all transactions on `2026-12-03` and their sum; tapping an unlogged day offers `Add Expense` or `Confirm No-Spend / Mark Reviewed`.
9. **Negative scenarios:** Future dates are disabled/non-reviewable; Show/Hide Amounts privacy toggle hides rupee totals on calendar cells.
10. **Edge cases:** Month with 31 days vs. Feb 28/29; user deletes the only transaction on a day; timezone boundaries.
11. **Data requirements:** Read `getTransactions({ month })` + `reviewed_dates` map shared with Feature 5 (Daily Expense Check-in).
12. **Technical dependencies:** Shares `reviewed_dates` persistence with Feature 5; integrates into `Reports.jsx` / `Home.jsx`.
13. **Android and Web compatibility:** 100% compatible on Android & Web.
14. **Offline behaviour:** Works offline using local cached transactions and reviewed-dates cache.
15. **Privacy and security considerations:** Must respect PocketNook's existing Show/Hide Amounts privacy mode.
16. **Acceptance criteria:** Calendar accurately reflects logged days, reviewed days, and unlogged days without equating missing data to zero spend, and allows drilling into any past/today date.
17. **Potential risks and limitations:** Cluttered calendar cells on small 360px phones if too much text is shown per day (use compact dots/badges + bottom day-detail panel).
18. **Estimated implementation complexity:** **Medium**

---

### Feature 8: Savings Goals
1. **Feature name:** Savings Goals
2. **Problem statement:** Users track where money goes, but have no structured place in PocketNook to track positive progress toward targets (Emergency Fund, Vacation, Laptop).
3. **Why the feature is needed:** Tracking goals alongside spending gives users positive motivation to cut discretionary expenses.
4. **User story:** As a user, I want to set savings goals and monitor my progress so that I can stay motivated to save money.
5. **Expected user journey:** User opens Savings Goals → taps `+ New Goal` → enters title, target amount, target date, and optional initial saved amount → updates saved amount periodically → sees progress bar, remaining amount, and suggested monthly pace.
6. **Functional requirements:**
   - Create, edit, and delete savings goals (`id`, `title`, `targetAmount`, `savedAmount`, `targetDate`, `icon`, `color`, `status`).
   - Calculate progress %, remaining amount, and required monthly savings pace (when target date is in the future).
   - Allow adding/withdrawing contributions to `savedAmount`.
   - Keep goal progress **strictly separate** from actual expense records and monthly expense totals unless explicitly designed otherwise.
7. **UI/UX expectations:** Clean goal cards with progress bars, milestone badges (25%, 50%, 100% Achieved), and quick `+ Add Contribution` button.
8. **Positive scenarios:** Goal `Emergency Fund` (`₹50,000`, `₹20,000` saved) displays `40%` progress and `₹30,000 remaining`; adding `₹5,000` updates progress to `50%` without inflating monthly expenses.
9. **Negative scenarios:** Target amount `<= 0` or past target date rejected with clear validation; deleting a goal requires confirmation and never touches expense transactions.
10. **Edge cases:** `savedAmount > targetAmount` (cap progress bar at 100% while showing surplus), target date = current month, goal paused/archived.
11. **Data requirements:** New isolated collection/store `users/{uid}/savings_goals` in Firestore + `offlineStorage.js` cache (requires explicit schema approval before implementation).
12. **Technical dependencies:** New `savingsGoalsService.js` + `SavingsGoalsModal.jsx` / tab; Firestore rules update if adding a subcollection (`users/{uid}/savings_goals`).
13. **Android and Web compatibility:** 100% compatible on Android & Web.
14. **Offline behaviour:** Offline-first CRUD queued through `syncService.js` or dedicated goal sync queue.
15. **Privacy and security considerations:** Strict per-user UID isolation in Firestore rules (`request.auth.uid == userId`) and `offlineStorage.js`; respect Show/Hide Amounts toggle.
16. **Acceptance criteria:** Users can CRUD goals and update saved amounts offline/online with accurate progress and zero contamination of expense reports or budgets.
17. **Potential risks and limitations:** Users might expect goal contributions to auto-deduct from "Remaining Budget" (*Needs Product Decision* — keep completely separate in v1 per spec).
18. **Estimated implementation complexity:** **Medium**

---

### Feature 9: Recurring Expense Detection
1. **Feature name:** Recurring Expense Detection
2. **Problem statement:** Users forget regular subscriptions, rent, SIPs, or utility bills, or don't realize how many recurring commitments they have in their history.
3. **Why the feature is needed:** Automatically surfacing repeated patterns from existing history saves setup time and improves monthly commitment visibility.
4. **User story:** As a user, I want PocketNook to identify repeated expenses so that I can manage regular payments more easily.
5. **Expected user journey:** Pattern detector scans transaction history → finds repeated charges (e.g., `Netflix ₹499` on ~15th of 2+ consecutive months) → shows a `"Suggested Recurring Expenses"` card → user reviews and taps **Confirm Template** (or **Dismiss**) → confirmed template joins `recurringExpensesService.js` with optional renewal reminders.
6. **Functional requirements:**
   - Scan transaction history locally for repeated merchant + similar amount (±5–10% tolerance for utilities) + regular cadence (weekly, monthly, yearly).
   - Present suggestions in a review list inside `RecurringSubscriptionsModal.jsx`.
   - Allow user to edit, confirm, or dismiss suggestions; never auto-create future transactions from detected patterns.
   - Connect confirmed templates with optional advance reminder notifications (`notificationService.js`).
7. **UI/UX expectations:** Clean `"Detected from your history (2)"` banner inside Recurring Expenses modal showing confidence cues (e.g., `"3 monthly payments found"`).
8. **Positive scenarios:** 3 monthly `Airtel ₹799` payments detected → user confirms → template created with next due date & optional 3-day reminder.
9. **Negative scenarios:** Irregular coffee purchases (`₹30`, `₹80`, `₹45`) at varying intervals are NOT falsely flagged as subscriptions; dismissed suggestions do not reappear for the same pattern.
10. **Edge cases:** Price hike (₹499 -> ₹549), weekend date shift (15th -> 17th), user already has a matching template in `recurringExpensesService.js` (suppress duplicate suggestion).
11. **Data requirements:** Read-only scan of `getTransactions()`; dismissed suggestion keys stored in `localStorage`/settings; confirmed items use existing `recurringExpensesService.js`.
12. **Technical dependencies:** Extend `recurringExpensesService.js`, `RecurringSubscriptionsModal.jsx`, `notificationService.js`.
13. **Android and Web compatibility:** 100% compatible on Android & Web (reminders require Android APK for background tray alerts).
14. **Offline behaviour:** Pattern detection runs 100% locally offline.
15. **Privacy and security considerations:** Zero external ML calls; all pattern matching runs on-device.
16. **Acceptance criteria:** Detects genuine multi-month/weekly repeats without false positives on random daily spend, never auto-creates transactions, and integrates cleanly with existing recurring templates.
17. **Potential risks and limitations:** Users with <60 days of history won't have enough cycles for monthly detection (must gracefully hide suggestions until 2+ cycles exist).
18. **Estimated implementation complexity:** **Medium**

---

### Feature 10: Smart Spending Insights
1. **Feature name:** Smart Spending Insights
2. **Problem statement:** Raw pie charts and tables require users to mentally compare months and spot unusual spending spikes themselves.
3. **Why the feature is needed:** Concise, plain-language insights surface actionable patterns immediately without requiring financial expertise.
4. **User story:** As a user, I want PocketNook to highlight useful spending patterns so that I can make better financial decisions.
5. **Expected user journey:** User views Insights / Overview → sees 1–3 concise, data-backed insight cards (e.g., `"Food & Dining is 34% higher than last month (+₹1,850)"` or `"Top weekday spend: Saturdays"`) → taps an insight to inspect supporting transactions.
6. **Functional requirements:**
   - Compute deterministic category-wise trends, period-over-period comparisons, and top drivers.
   - Enforce minimum data thresholds (e.g., require >= 2 months of data and >= N transactions before asserting trends).
   - Provide plain-language explanations citing exact figures; clearly separate actuals from any observations.
   - Never generate sensational, judgmental, or unsupported conclusions.
7. **UI/UX expectations:** Compact insight cards in `Reports.jsx` / `Home.jsx` with neutral/informative tone, clear numbers, and tap-to-drill-down.
8. **Positive scenarios:** Multi-month user sees accurate category delta (`+₹1,850 vs Oct`) backed by tap-to-view transactions.
9. **Negative scenarios:** Brand-new user with 3 transactions sees `"Log a few more days of expenses to unlock spending insights"` rather than misleading percentages.
10. **Edge cases:** Divide-by-zero when prior month category spend was `₹0` (show `"New spend this month: ₹X"` instead of `Infinity%`), refunds skewing totals, bulk historical import distorting a single day.
11. **Data requirements:** Read-only aggregation over `getTransactions()`.
12. **Technical dependencies:** New `spendingInsightsService.js`, `Reports.jsx`, `WindowsReportsPanel.jsx`.
13. **Android and Web compatibility:** 100% compatible on Android & Web.
14. **Offline behaviour:** Computed 100% locally offline.
15. **Privacy and security considerations:** Computed locally; no financial data uploaded to external analytics or LLMs.
16. **Acceptance criteria:** Every displayed insight matches underlying ledger totals, respects data-sufficiency thresholds, handles `₹0` baselines safely, and links to supporting entries.
17. **Potential risks and limitations:** If a user skipped logging for 2 weeks last month, period comparisons can look artificially high (must caveat `"based on recorded entries"`).
18. **Estimated implementation complexity:** **Medium**

---

### Feature 11: Duplicate Expense Detection
1. **Feature name:** Duplicate Expense Detection
2. **Problem statement:** Users may accidentally tap Save twice, re-import a statement, log an expense manually and also share the UPI receipt, or double-tap a Speed Chip.
3. **Why the feature is needed:** Preventing accidental double entries preserves trust in monthly totals, budgets, and reports.
4. **User story:** As a user, I want PocketNook to warn me when I may be adding the same expense twice so that my records remain accurate.
5. **Expected user journey:** User submits an expense (manual Add Expense, Speed Chip, Share to Expense, or Import) → detector checks existing transactions → if a match is found, displays a clear warning banner/dialog showing the existing entry → user chooses **Cancel** or **Save Anyway**.
6. **Functional requirements:**
   - **Priority 1:** Match by Transaction Reference / UTR ID when available.
   - **Priority 2:** Fallback comparison on `amount` + `date` + `merchant/description` + `payment_mode`.
   - Unify detection logic across `AddExpenseModal`, `ShareToExpenseModal` (`shareDuplicateService.js`), and `SpeedChips`.
   - Always let the user override and save if genuinely two separate identical purchases (e.g., two ₹50 auto rides on the same day).
7. **UI/UX expectations:** Non-blocking warning card showing the conflicting entry (`"Already logged ₹50 · Auto · Today"`) with `Cancel` and `Save Anyway` buttons.
8. **Positive scenarios:** Double-logging a ₹349 Swiggy UPI order with same Ref ID or same amount/date/merchant triggers warning; legitimate second chai purchase can still be saved via `Save Anyway`.
9. **Negative scenarios:** Different amounts (`₹50` vs `₹55`) or different dates do not trigger false duplicate warnings.
10. **Edge cases:** Editing an existing transaction (must exclude `editingTransaction.id` from duplicate matches!), refunded vs. expense transactions with same amount on same day.
11. **Data requirements:** Read-only check against `api.getLocalTransactions()` (and loaded month cache).
12. **Technical dependencies:** Generalize `shareDuplicateService.js` (and align with `import/duplicateDetector.js`) into `AddExpenseModal.jsx` and `SpeedChips.jsx`.
13. **Android and Web compatibility:** 100% compatible on Android & Web.
14. **Offline behaviour:** Runs 100% offline against local transaction cache.
15. **Privacy and security considerations:** Local-only comparison; no reference IDs logged.
16. **Acceptance criteria:** Duplicate warnings trigger for Priority 1 (Ref ID) and Priority 2 (Amount+Date+Merchant+Mode) across manual, Share, and Speed Chip flows, never silently block/delete legitimate entries, and exclude self when editing.
17. **Potential risks and limitations:** Two genuinely identical cash purchases (`₹20 Chai`) on the same day will trigger a gentle confirmation prompt (acceptable as long as `Save Anyway` is 1 tap).
18. **Estimated implementation complexity:** **Low**

---

### Feature 12: Monthly Spending Forecast
1. **Feature name:** Monthly Spending Forecast
2. **Problem statement:** Mid-month, users know how much they have spent so far, but don't know if their current pace will stay within their monthly budget by month-end.
3. **Why the feature is needed:** A realistic pace projection helps users adjust discretionary spending early rather than discovering an overrun on the 28th.
4. **User story:** As a user, I want to see an estimate of my monthly spending based on my existing activity so that I can plan ahead.
5. **Expected user journey:** User views Overview / Budget card or Insights → sees **Actual Spent So Far** clearly separated from **Projected Month-End Total** (e.g., `"At your current pace, projected month-end spend is ~₹11,400 (Estimate)"`) → if early in the month or insufficient data, sees `"Forecast available after more days of activity"`.
6. **Functional requirements:**
   - Separate variable daily burn rate from known fixed recurring commitments (so a ₹10,000 rent paid on Day 1 is NOT multiplied by 30!).
   - Require minimum elapsed days (e.g., >= 5–7 days in the month and >= 3–5 transactions) before showing a projection.
   - Always label projections clearly as **Estimate / Forecast** and keep actual `total_spent` / `remaining_budget` calculations completely untouched.
7. **UI/UX expectations:** Subtle dashed/secondary projection indicator alongside actual budget progress bar with a 1-line explanation (`"Based on ₹X/day variable pace + committed bills"`).
8. **Positive scenarios:** Day 15 with steady daily spend + known rent accurately projects realistic month-end range without over-counting Day-1 rent.
9. **Negative scenarios:** Day 1–4 of the month or <3 transactions → hides projection and shows an honest insufficient-data note.
10. **Edge cases:** Large one-off expense (flight ticket / laptop) skewing daily average (needs outlier smoothing or median/capped pace—*Needs Technical Investigation*), historical months (never show forecast for past closed months!), `budget === 0`.
11. **Data requirements:** Read-only over current month transactions + optional `recurringExpensesService.js` active commitments.
12. **Technical dependencies:** New `spendingForecastService.js`, `Reports.jsx` / `Home.jsx` / `AndroidHome.jsx`.
13. **Android and Web compatibility:** 100% compatible on Android & Web.
14. **Offline behaviour:** Computed 100% locally offline.
15. **Privacy and security considerations:** Local calculation only; never store forecasts as transactions.
16. **Acceptance criteria:** Forecasts are only shown for the active current month when sufficient data exists, separate fixed/one-off spikes or clearly caveat estimates, and never alter actual financial totals.
17. **Potential risks and limitations:** Outliers (one big purchase) can distort naive linear extrapolation (`spent / daysElapsed * daysInMonth`), so fixed vs. variable separation is essential.
18. **Estimated implementation complexity:** **Medium**

---

## 6. Proposed User Journeys

1. **Effortless Post-Payment Capture (Share / Voice / Speed Chip):**
   - Pay via UPI → Share receipt to PocketNook (or tap Speed Chip / Voice Mic) → Review prefilled details + duplicate/status warnings → Tap **Save Expense** → Syncs offline/Firestore/Google Sheets.
2. **End-of-Day Habit Loop (Notification → Check-in → Calendar):**
   - Receive 8:30 PM Android notification → Tap to open Daily Check-in → Log any missed cash item → Tap **Mark Day Reviewed** → Expense Activity Calendar updates day badge.
3. **Weekly & Monthly Awareness (Recap → Insights → Forecast → Goals):**
   - Receive Sunday Weekly Money Recap → Review top category & week-over-week change → Check Monthly Spending Forecast & Smart Insights → Allocate surplus to Savings Goals.

---

## 7. Implementation Roadmap

*Proposed priorities only — not approved for implementation until reviewed and authorized one feature at a time.*

### Phase 1 – Make Expense Entry Effortless
1. **Reliable Android System Notifications** *(Foundation — finish device verification & merge to QA/Prod)*
2. **Smart Speed Chips** *(Already built; add optional prefill-to-AddExpenseModal enhancement)*
3. **Share to PocketNook** *(Finish device verification on `bc55c3a` & merge)*
4. **Voice Expense Entry** *(Native Android speech plugin + Web fallback)*
5. **Daily Expense Check-in** *(Builds directly on Phase 1.1 notification tap routing)*

### Phase 2 – Build Consistent Tracking Habits
1. **Android Home Screen Quick-Add Widget** *(Depends on finalized Speed Chips + `AddExpenseModal` deep-link)*
2. **Weekly Money Recap** *(Builds on Phase 1.1 weekly summary notification + ledger aggregation)*
3. **Expense Activity Calendar** *(Shares `reviewed_dates` model with Daily Expense Check-in)*
4. **Recurring Expense Detection** *(Extends existing `recurringExpensesService.js`)*

### Phase 3 – Provide Smarter Financial Insights
1. **Smart Spending Insights** *(Pure read-only analytics over clean, consistent Phase 1–2 data)*
2. **Savings Goals** *(Requires new `savings_goals` schema/Firestore rules approval)*
3. **Monthly Spending Forecast** *(Benefits from Phase 2 Recurring templates to avoid rent/bill distortion)*
4. **Duplicate Expense Detection** *(Unify existing `shareDuplicateService` / `import/duplicateDetector` into manual & Speed Chip entry — can also be pulled earlier if desired)*

---

## 8. Technical Dependencies

- **Native Android (Capacitor 8):**
  - `@capacitor/local-notifications@^8.x` (Notifications & Daily/Weekly reminders)
  - `com.google.mlkit:text-recognition:16.0.1` + `ShareReceiverActivity` / `ShareTargetPlugin` (Share to PocketNook)
  - *Investigation needed:* `@capacitor-community/speech-recognition` (or custom Android `SpeechRecognizer` plugin) for Voice Expense Entry
  - *Investigation needed:* Android `AppWidgetProvider` + `@capacitor/preferences` for Home Screen Widget
- **Shared Core Services:** `api.js`, `offlineStorage.js`, `syncService.js`, `firestoreService.js`, `googleSheetsService.js`, `notificationService.js`, `recurringExpensesService.js`, `speedChipsService.js`.
- **Cloud / Schema Changes:** Only **Savings Goals** (new subcollection `users/{uid}/savings_goals` + `firestore.rules`) and **Daily Check-in / Activity Calendar** (`reviewed_dates` user setting field) require persistent storage additions.

---

## 9. Privacy and Security Considerations

- **Minimal Permissions Only:** Never request `READ_SMS`, `RECEIVE_SMS`, `BIND_NOTIFICATION_LISTENER_SERVICE`, or Accessibility permissions. Request `POST_NOTIFICATIONS` and `RECORD_AUDIO` contextually only when the user enables those features.
- **On-Device Processing First:** ML Kit OCR, speech parsing, duplicate detection, insights, forecasts, and pattern detection run locally without uploading screenshots or transaction logs to paid third-party servers.
- **Lock-Screen Privacy:** System notifications must not expose rupee amounts, merchant names, or account numbers on the lock screen.
- **Input & URI Safety:** Enforce byte-size limits (10 MB) and MIME checks on shared Android URIs, clean up temporary bitmaps/buffers immediately, and avoid logging raw financial text or UTRs.
- **UID Isolation:** All new local (`localStorage`/IndexedDB) and Firestore records must remain strictly partitioned by authenticated Firebase UID.

---

## 10. Testing Strategy

For each feature when approved:
1. **Unit / Service Tests:** Extraction accuracy, missing-field non-fabrication, status guards, duplicate matching, forecast/insight math, and zero-data/insufficient-data boundaries.
2. **UI & Regression Tests (Playwright):** Modal flows, offline persistence, preference persistence, Show/Hide Amounts privacy mode, and zero regressions to existing transactions, categories, budgets, Google Login, and Google Sheets sync.
3. **Physical Android Device Tests (for native features):** Fresh install, permissions granted/denied/re-enabled, foreground/background/killed-app/reboot behavior, cold & warm intents, offline saving + online sync, and OEM battery optimization behavior.

---

## 11. Risks and Limitations

- **OEM Battery Restrictions:** Xiaomi, OnePlus, Samsung, and Oppo devices aggressively throttle background alarms unless the user exempts the app from battery optimization.
- **OCR Variability:** Indian UPI apps update receipt layouts frequently and use stylized `₹` symbols that Latin OCR can misread; human review before saving remains mandatory.
- **Sparse Logging:** Insights, weekly comparisons, and monthly forecasts lose accuracy if a user logs intermittently; honest caveats and data-sufficiency guards are required.
- **Native APK Dependency:** Notifications, Share Target, Voice (native), and Home Screen Widget require APK updates on `android-prod` (cannot be shipped purely via OTA once native plugins/manifest entries change).

---

## 12. Open Questions and Decisions

1. **Smart Speed Chips UX:** Should tapping a Speed Chip on Home remain 1-tap instant log, or default to opening `AddExpenseModal` prefilled for confirmation (or offer a toggle)?
2. **Weekly Recap Window:** Should Weekly Money Recap use calendar weeks (**Monday–Sunday**) or a **rolling last 7 days**?
3. **Duplicate Detection Priority:** Should unifying Duplicate Detection into manual `AddExpenseModal` move up into **Phase 1** alongside Share to Expense and Speed Chips?
4. **Savings Goals Integration:** Confirm whether Savings Goals should remain 100% separate from monthly budget/expense calculations in v1.
5. **Voice Languages:** Which languages should Voice Expense Entry prioritize first (English only, or English + Hindi/Hinglish)?

---

## 13. Future Implementation Tracking

| Feature | Priority | Current Status | Phase | Dependencies | Approval Status |
|---|---|---|---|---|---|
| Reliable Android System Notifications | P0 (Foundation) | **Partially Implemented** | Phase 1 | `@capacitor/local-notifications`, `POST_NOTIFICATIONS`, `RECEIVE_BOOT_COMPLETED` | **Not Approved** *(QA verification in progress)* |
| Smart Speed Chips (Prefill Enhancement) | High | **Already Implemented** | Phase 1 | `speedChipsService.js`, `AddExpenseModal.jsx` | **Not Approved** |
| Share to PocketNook | High | **Partially Implemented** | Phase 1 | `ShareReceiverActivity`, `ShareTargetPlugin`, ML Kit OCR | **Not Approved** *(QA verification in progress)* |
| Voice Expense Entry | High | **Partially Implemented** | Phase 1 | Native Android speech plugin (Needs Investigation), `RECORD_AUDIO`, parser reuse | **Not Approved** |
| Daily Expense Check-in | High | **Partially Implemented** | Phase 1 | `notificationService.js`, `reviewed_dates` persistence | **Not Approved** |
| Android Home Screen Quick-Add Widget | Medium | **Not Implemented** | Phase 2 | Android `AppWidgetProvider` (Needs Investigation), Speed Chips, deep-link | **Not Approved** |
| Weekly Money Recap | Medium | **Partially Implemented** | Phase 2 | `notificationService.js`, transaction aggregation | **Not Approved** |
| Expense Activity Calendar | Medium | **Not Implemented** | Phase 2 | Daily Check-in `reviewed_dates`, `getTransactions()` | **Not Approved** |
| Recurring Expense Detection | Medium | **Partially Implemented** | Phase 2 | `recurringExpensesService.js`, `notificationService.js` | **Not Approved** |
| Smart Spending Insights | Medium | **Partially Implemented** | Phase 3 | Clean historical transaction data, `Reports.jsx` | **Not Approved** |
| Savings Goals | Medium | **Not Implemented** | Phase 3 | New Firestore subcollection + rules, `offlineStorage.js` | **Not Approved** |
| Monthly Spending Forecast | Low–Medium | **Not Implemented** | Phase 3 | Recurring templates + variable pace model | **Not Approved** |
| Duplicate Expense Detection (Unified) | High | **Partially Implemented** | Phase 3 | `shareDuplicateService.js`, `AddExpenseModal.jsx` | **Not Approved** |
