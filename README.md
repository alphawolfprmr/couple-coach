# Coach

A private coaching web app for two people. It opens from a link, installs to the home screen on iPhone and Android, and talks to Gemini through your own small server. There is no app store, no Apple developer account and no passwords.

## Put it online (about 15 minutes, once)

You need a computer with [Node.js](https://nodejs.org) 22 or newer, a free [Cloudflare](https://dash.cloudflare.com/sign-up) account, and your Gemini key.

Unzip the folder. On Windows, open it in File Explorer, click the address bar, type `cmd` and press Enter. (Use that Command Prompt, since PowerShell often blocks npm.) On a Mac, open Terminal, type `cd ` and drag the folder in. Then run these one at a time:

```
npm install
npx wrangler login        # opens your browser to sign in to Cloudflare
npm run deploy            # creates the database, uploads the app, prints your web address
npm run add-key           # asks for your Gemini key. Paste it and press Enter
```

The first deploy may ask you to pick a `workers.dev` name. That becomes part of your address, such as `https://couple-coach.yourname.workers.dev`.

**Open the address straight away and do your own setup.** The first person to open it becomes the owner. After that, nobody can join without an invite from inside the app. To close even that short gap, run `npx wrangler secret put SETUP_CODE` and choose a code first.

Then invite your partner from the Today screen. The link works once and lasts 7 days.

### Or: all in the browser, with nothing to install

Best if you can't install software, or the app will keep changing. After one setup, every change that reaches GitHub goes live by itself.

1. **GitHub:** make a **private** repository called `couple-coach`, with a README ticked so it isn't empty. Choose Add file, Upload files. Unzip this folder and drag in the `src` folder, then commit. Upload again with everything else in the folder, then commit. (Two rounds, because GitHub takes a limited number of files at a time.)
2. **Database:** in the Cloudflare dashboard, open Storage & databases, D1, and create a database called `couple-coach`. Copy its Database ID. Cloudflare's builder isn't allowed to create it for you.
3. **Connect the two:** in GitHub, open `wrangler.jsonc`, click the pencil, and add the ID so the line reads as below. The ID is not a secret.
   `"d1_databases": [{ "binding": "DB", "database_name": "couple-coach", "database_id": "PASTE-ID-HERE" }],`
4. **Deploy:** in Cloudflare, Workers & Pages, Create application, GitHub, and pick the repository. Keep the name `couple-coach`. Build command: `npm run build`. Deploy command: `npx wrangler deploy`.
5. **Open the address straight away** and do your own setup, so you are the owner.
6. **Gemini key:** in the Worker's Settings, Variables and Secrets, add a **Secret** named `GEMINI_API_KEY`. Never put it in a GitHub file.

When you upload a newer version, keep your own `database_id` line. Without it the app can't find your history.

### Where the Gemini key goes

Only into `npm run add-key`. It is stored as an encrypted secret on your Cloudflare server and never reaches either phone. You can also set it in the Cloudflare dashboard: Workers & Pages, couple-coach, Settings, Variables and Secrets, add a **Secret** named `GEMINI_API_KEY`.

Without a key, everything works except live chat, photo and text food estimates, and personalised plans. The app says so and uses its built-in planner.

To use another Gemini model, change `GEMINI_MODEL` in `wrangler.jsonc` and deploy again. If a model is retired, the server tries `gemini-3.5-flash-lite` next.

### Put it on the phones

- **iPhone:** open the address in Safari, tap Share, then Add to Home Screen.
- **Android:** open it in Chrome, tap the menu, then Add to Home screen, Install.

The app shows these steps after setup. If the installed copy asks for a sign-in, get a six-character code from the copy that's already signed in.

**Each of you should make a backup key** (Settings, Another phone and backup). There are no passwords, so it is the only way back in if a phone is lost.

## Try it on your computer first

```
copy .dev.vars.example .dev.vars   # Mac: use cp. Then paste your key into .dev.vars
npm install
npm start                          # http://localhost:8787
```

Phones on the same Wi-Fi can open `http://YOUR-COMPUTER-IP:8787`. Installing to the home screen properly needs the online version. `npm test` runs the privacy and safety tests.

## What is connected and what is not

| Feature | Status |
|---|---|
| Separate accounts, plans, food, favorites, history | Working, stored in your Cloudflare D1 database |
| Sharing switch | Enforced on the server. When off, the partner's phone is never sent the data |
| Private coach chats | Working, and stored encrypted (see below) |
| Gemini coach, plans, targets, meals, photo food estimates | Working with a real key |
| 61 exercises with 3D demos and pictures | Working |
| Starting weights, set-by-set logging, “last time” numbers | Working. Suggestions are light rules of thumb based on body weight and experience, then follow the log |
| Progress charts: time, body weight, strength, calories | Working. Private to each person |
| Works without signal | Working. Changes are saved on the phone and sent later |
| Typed food totals and one-tap favorites | Working |
| Goals in plain words | Working. "Lose half a pound a week" becomes calorie targets, a pace line on the weight chart, and small suggested adjustments from real weigh-ins. Pace is capped, and it never goes under 1,400 calories |
| Apple Watch and MyFitnessPal on iPhone | One free setup for both, in Settings, Watch and food apps. Websites can't read Apple Health, so the free, open-source HealthySync app passes steps, workouts and food along to this server. Steps are added up here with the watch counted first, so they can differ slightly from Apple's own total. Health Auto Export (paid) also works. Tested with sample data in each app's published format. **Not yet tested with a real iPhone** |
| Saved routines, distances and one-day changes | Routines live on the Workouts tab and in Add moves, and Coach can use or save them by name. A one-day change never touches the rest of the plan. Tested with a stand-in Gemini |
| Garmin | Paste a free Garmin personal API key once, on any phone. Steps and activities arrive every hour and when the app is opened. Built from Garmin's own published client and tested against a stand-in. Connected to a real account and working. Garmin allows this for personal, non-commercial use only |
| MyFitnessPal on Android | Two ways, or type the day's totals in. Linked to Garmin Connect, calories arrive with the Garmin updates. Through Health Connect and the HC Webhook app (free from GitHub, paid on Google Play), macros come too. **Not yet tested with a real phone** |
| Four-week plan | Working. Fixed rules, not the AI, decide how each week grows. Check-ins change the weeks ahead, and time away brings an easier week |
| Rest timer sounds | Working: ticks, a chime, and an optional spoken next set. Choose in Settings, Workout sounds, or tap the rest timer. iPhones mute website sounds in silent mode unless "Play even on silent" is on, which pauses music. **Not yet heard on a real iPhone** |
| "This hurts" button | Working. Stops, says when to get help, swaps moves that load the sore spot, asks again in a few days, and brings the old moves back lighter |
| Messages from the coach | Built, and the encryption checked against a second library. **Not yet delivered to a real phone.** Off until each person turns it on in Settings. At most one a day and four in seven days. On iPhone the app must be on the home screen first (iOS 16.4 or later). `npm run deploy` also sets up the hourly job that sends them |

## Where the training advice comes from

Settings, Help and account, Where my advice comes from, lists the sources, and "Why this?" links appear beside moves, weights, plans and food numbers. The two-strength-days minimum, sets, rep-before-weight rule, weekly cardio goal, step goal, protein and time-off advice follow published guidance or trials. First weights, the calorie estimate and the exact size of each weekly step are cautious rules of thumb. **No trainer, dietitian or doctor has reviewed this app.**

## Privacy, plainly

- Neither partner can see the other's coach chats, body weight, goal, watch data, weights lifted, workout feelings, health notes, sore spots, coach messages or food item names in the app.
- Chats and what Coach remembers are encrypted with a key that only that person's signed-in phone can unlock. Looking in the database won't show them.
- Goals, health notes, weigh-ins, watch data and workout notes are stored unencrypted, so whoever owns the Cloudflare account could read those there. That person could also, with effort, change the server's code.
- HealthySync is someone else's app. Set to "My own backend", its makers say it sends only to this server. This server keeps steps, workouts, calories and macros from it, and drops everything else. Single readings are deleted after about six weeks.
- A Garmin key is stored on your server so it can check every hour. It's never sent back to a phone, shown to a partner or put in this repository, but whoever owns the Cloudflare account could read it. It can only read Garmin data. Disconnecting deletes it, and you can also cancel it on Garmin's site.
- Phone notifications travel encrypted through Apple's or Google's delivery service and never mention weight, food or health.
- Messages to Coach, plus the profile details needed to answer, are sent to Google's Gemini, including recent steps and workouts from a connected watch.

This is a coaching aid, not medical advice. It never suggests under 1,400 calories a day, and leaves calorie numbers out entirely for anyone under 18, pregnant, breastfeeding, or who mentions an eating disorder.

## Finding your way around the code

- `shared/` exercise library and planning rules, used by both app and server
- `server/` accounts, privacy rules, Gemini proxy
- `src/` the app; `src/poses.js` holds every exercise animation
- `tools/` redraws the exercise pictures after an animation changes
- `test/` automated tests, including a stand-in for Gemini

## When the day doesn't match the plan

**Count it** on a watch workout only ticks the moves it covers, or asks whether it was instead of the plan or as well as it. A finished day opens a recap of what was done, and **That's not what I did** rebuilds that day from what the watch recorded. Telling Coach what you really did works too. A plan Coach suggests changes nothing until you accept it.

## Bringing in a plan

**Workouts, Bring in a plan** takes pasted text, an Excel file (.xlsx), CSV or plain text. Dated rows are read by fixed rules in `shared/race.js`, on the phone, so dates, distances and food numbers are copied, not guessed. If the text has no clear dates, Coach (Gemini) reads it and the review screen says so. Weeks given only as a mileage range are filled in by fixed rules: repeat the last full written week, stay inside the range, ease back every fourth week, taper into the race. Nothing changes until it's accepted. Bringing in more weeks later replaces only those dates. Any background notes are encrypted like the chat and never shared with a partner.

## Food

Food has its own tab: calories and macros left, a diary by meal, one-tap repeats, the last two weeks of days, and a week view. If a brought-in plan has food numbers by day, the targets follow it. People who hide numbers get the diary without them, and people the app doesn't give numbers to (pregnancy, under 18, a history of disordered eating and similar) don't get a tracker at all. Coach sees the last week of eating, the usual foods and tomorrow's targets. A partner who is shared with sees only the day's totals, never what was eaten. Settings is the gear at the top of Today.

### Food search and barcodes

**Food, What did you eat?** searches the USDA's FoodData Central (branded and plain foods) with a free key added once in the app, under **Turn on the full food database**. The key is checked, stored on the server for the household, and never sent back to a phone. A `USDA_API_KEY` secret on the Worker works too. When a word in the search, usually a brand, isn't found there, or without a key, and for barcodes the USDA doesn't have, it also uses [Open Food Facts](https://world.openfoodfacts.org) (Open Database License), which allows only a few searches a minute. Phones talk only to this server, not to either database. Anything missing or wrong can be added from its label: Coach copies the photo, the person checks it, and it's kept in their own private list and found by its barcode next time. Amounts can be servings, grams or ounces, and are kept with each entry so they can be changed later. Android's own barcode reader is used where there is one; other phones load a small one.

### How Coach earns trust

- **Plans are checked by rule.** Whatever writes a plan, `shared/vet.js` checks the whole week before anyone sees it: the right level, a warm-up, legs, hips, push, pull and core, a day between strength days where possible, the time they asked for, and nothing their body or equipment rules out. If a week can't be made sound, the built-in one is used. **Why you can trust this plan** lists only what is true of that plan (`strengths`).
- **Emergencies don't depend on AI.** `urgent` in `shared/limits.js` spots chest pain, fainting, trouble breathing and thoughts of self-harm, and shows the right number to call (US: 911 and 988) even when Gemini is down.
- **After each workout** Coach writes a short note about it (`coach/after`). If Gemini can't, fixed rules write one. The first time, it also explains soreness.
- Coach is told what the app can really do, how to talk to a beginner, to be honest about how sure it is, and never to invent studies. Calorie numbers under the floor are caught and corrected.

### Practice chat

Settings, Help and account, **Practice chat** (only for the person who set the app up) talks to the real Coach as a made-up beginner. `coach/practice` builds that person from scratch and stores nothing, so a real chat, memory or plan is never read or changed.

### Themes

Settings, Theme: light, dark or match the phone, in five colors. It's saved per person. Quiet colors are one set of lightness steps in `src/app.css`, tinted by `--hue` and `--tint`, so a new color is one line there plus one in `src/theme.jsx` and the list in `server/handler.js`. `public/theme.js` puts the theme on before the first paint. Use `bg-paper` for pale surfaces and `text-dusk-950` on solid color; both stay put in every theme.

### Getting around

Every menu opened from another menu has a Back arrow at the top left, and the phone's own Back button does the same thing (`useBack` in `src/ui.jsx`): it closes what's on top one step at a time, then goes to Today, and only then leaves the app. Meals brought over from MyFitnessPal start with a placeholder name; **Shorter names** on the log screen asks Coach for everyday ones (`coach/names`, only the food names are sent).

### Logging food

The log screen opens on one meal and lists what this person usually has then, whole meals first (`usuals` in `shared/foods.js`). The plus adds the usual amount straight away; tapping the row changes the amount first. Search uses the same single list: their own meals and foods, then the databases, with identical store brands shown once (`fold`). A running total and Undo stay at the bottom until Done.

### Meals and portions

Any amount of a meal can be logged: a quarter of the pot, 1.5 plates, or a fraction typed as 1/4. The app remembers the last portion on the meal (`k`), so the plus button adds that much next time. Coach can save a meal from a chat (`save_meal`) and says so only when it really did.

### Sharing a kitchen

Each person's own foods also show up in the other's search and barcode scans, marked with whose they are: name, brand and label numbers only (`homeFoods` in `shared/foods.js`), never amounts, how often or when. One-off foods from a MyFitnessPal import are left out. **Share my foods** in What's shared turns it off. Meals are shared one at a time from the meal itself (`homeMeals`), and stay up to date. The server enforces both, and neither works while **Share my week** is off.

### Moving over from MyFitnessPal

**Food, Move over from MyFitnessPal** reads the printable diary from MyFitnessPal's own website, copied and pasted by its owner (or saved as a page). `shared/mfp.js` reads it by fixed rules on the device: each food with its usual amount, meals found from foods that keep being logged together, and daily totals for the charts. Every day is added up and compared with MyFitnessPal's own total. No password, no scraping, and nothing is saved until it's reviewed. Days already logged here are never replaced. Saved meals can also be made from any part of the diary with **Save as a meal**. Diaries are private to each person.

## Staying up to date

When a new version is published, an open app moves to it by itself (`src/fresh.js`). It looks when someone comes back to the app, and every 15 minutes while it is open. It only refreshes when they have just come back or have left it untouched for a minute, and never in a workout, with a menu open, with something typed, or while anything is unsent. They stay on the same tab.

## The days ahead

Under today's food targets, **See the days ahead** lists the next one or two weeks: each day's workout, calories, protein, carbs and fat (`src/ahead.jsx`). Tapping days adds them up for cooking ahead, and Coach can plan the prep. Coach is told the targets for the next 14 days.

## Your foods

**Food > Your foods** (`src/pantry.jsx`) fills the food list without logging anything. **Scan your kitchen** keeps the camera open and adds one barcode after another; unknown ones wait in the list with a button to add them from their label. Scanned foods show up in search, below what someone really eats, and in the partner's search while sharing is on. Up to 1,200 foods each.

## Calendar, miles and big screens

- **Calendar** (`src/calendar.jsx`): opens from Workouts and from today's numbers on Food. Training or food targets for every day of a month; tapping a day shows its moves and macros. Days a plan doesn't reach stay empty.
- **Miles or minutes**: `me.runIn`, set with the switch on Workouts. It only changes how runs are shown. A run written in minutes shows "about" so many miles, from recent watch paces when there are some.
- **Uploads** (`shared/race.js`): tables with headings such as Target miles, Pace, Calories or Protein over plain numbers are read by column.
- **Big screens**: from 1024 px wide there is a side menu, two columns and centered pop-ups. Phones are unchanged.
- **Demos** (`src/poses.js`): after changing one, run `tools/thumbs.py` so the small pictures match.

## The opening screen

Coach and the name show from the first moment until the app is ready (`#boot` in `index.html`, styles under "opening" in `src/app.css`). `tools/splash.py` redraws the pictures: the one in the page, the one Android centers on its own screen, and one for each iPhone size.
