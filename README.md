# Hunt

Hunt is a workout logger for iPhone. It runs from the Home Screen, works offline at the gym, and keeps every workout on the phone.

## Install (for you or a friend)
1. Open the app link in **Safari** on the iPhone. It ends in **github.io/hunt/**.
2. Tap **Share**, then **Add to Home Screen**. Leave **Open as Web App** on, then tap **Add**.
3. Always open Hunt from its Home Screen icon. The icon keeps its own data. If you delete the icon, iOS deletes that data too.

On first launch Hunt shows a short guide and four empty days. Two ways to fill them:
- **Let Hunt draft a program:** Settings (the gear) → **Programs** → **New program** → **Build for me**. Answer a few questions, check the preview, then tap **Create program**.
- **Build it yourself:** pick a day, tap **Edit** at the bottom of the list, then **+ Add exercise** to choose from the library of 256 exercises (each with a how-to, many with a note from a study), or add your own.

Hunt is in English, Italian, Spanish and German. It follows the iPhone's language, and you can change it in Settings.

## Publish it with GitHub Pages
Do these steps on a computer, because iPhone Safari can't upload folders to GitHub.
1. On https://github.com, click **+**, then **New repository**. Name it `hunt`, choose **Public**, and click **Create repository**.
2. Click **uploading an existing file**. Drag in everything **inside** this folder (not the folder itself), then click **Commit changes**.
3. Open **Settings**, then **Pages**. Set **Source** to **Deploy from a branch**, **Branch** to `main`, and the folder to `/ (root)`, then click **Save**.
4. After 1–2 minutes the Pages screen shows the link: `https://YOUR-USERNAME.github.io/hunt/`

## Updating Hunt
1. In the repository, click **Add file**, then **Upload files**. Drag in the new files and click **Commit changes**.
2. After a minute, open Hunt, close it fully, and open it again. Your data stays as it is.
3. The Home Screen icon only updates when the app is added again: delete the icon and repeat the install steps. Deleting the icon also deletes the data on that iPhone, so save a backup first.

## Icon colors
Settings → **App icon** lets you pick the background and logo colors. Because iOS reads the icon only when the app is added, the screen walks you through it: save a backup, copy the icon link and open it in Safari, Add to Home Screen, restore the backup in the new icon, then delete the old one.

## Training help

- **Wheels:** tap Kg, Reps or RIR, scroll, then tap anywhere outside to save. **Type** opens the keypad, **Cancel** leaves everything as it was.
- **Compact exercises:** the workout page is a list of banners: name, sets × reps and rest on the left, weight and reps on the right (grey = suggested, white = yours). Tap one to open it, tap its name to close it. You can keep several open. When its last set is done it closes and the next exercise with open sets opens. Settings › Compact exercises turns it off and shows every exercise in full.
- **Rest clock:** saving Reps and RIR ticks the set and starts the rest. Same numbers as last time? Just tap ✓. Pause and Reset only touch the rest.
- **Workout clock:** the small time next to the progress line is the whole workout, from start to finish: rests, pauses and changes of machine included. It starts with **Start** in the bar or with the first thing you tick. Starting the next set early never stops it. Tap it to end the workout, start it again or correct the length.
- **End workout:** once every set of the day is ticked, this button replaces Pause and Reset. It stops the clock and stores the end time. If you tap it more than 10 minutes after the last set, Hunt asks when you finished. If you don't tap it, the last tick counts.
- **Sets in order:** sets go from the first to the last inside an exercise, and you can start with any exercise. If you leave one unfinished, Hunt tells you how many sets are left and asks before moving on, once per exercise.
- **Grey numbers:** tick Done on a set you did as suggested and the grey numbers become yours. Settings › Box suggestion chooses what they show: last time (**Last**), or what to aim for next (**Next**) (more weight once every set reaches the top of the range, otherwise one more rep).
- **Assisted machines:** for assisted pull-ups and dips type the help in Kg. The analysis knows that less help means stronger.
- **Dumbbells:** Settings › Dumbbell weight says whether you type one dumbbell or both together. The analysis always counts both.
- **Warm-up and Warm-down:** every day opens with a warm-up and closes with stretching that fit what the day trains, each with its own ticks. They never count as sets. Tap **Edit** inside a block to change the moves, their reps, time, sides and rounds, to reorder, remove or add moves (from the library or your own), or to start from one of the 30 ready-made routines. A move with a time has a play button that counts down, side by side. Settings › My program switches both blocks on and off for the whole program.
- **A weight for every set:** in Edit exercise choose **Per set** to give each set its own weight and reps, with **Pyramid** and **Inverted** ready to tap. On the workout page every set gets its own Kg box.
- **Warm-up sets:** in Edit exercise choose Off, Automatic or My own. Automatic works out weights and reps from your Kg and follows it every week.
- **Dictate:** say name, sets, reps, rest and weight in any order, in English, Italian, Spanish or German. Say "next" before the next exercise ("poi" in Italian, "luego" in Spanish, "dann" in German). English exercise names work in every language, and "12, 10, 8, 6" gives every set its own reps.
- **Graphs and Analysis** (in Settings): strength, sets per muscle, habits, body data and what to change. Before you have enough data you can open an example.
  - **Exercises** shows one card for every exercise: weight, estimated 1RM or volume, in kg or in % since the first week. The graph button in an open exercise leads straight to its page.
  - Every graph is a widget. Tap one for its own page, with the explanation and the numbers for each exercise or muscle.
  - Hold a widget, or tap **Edit**, to arrange the page: drag to move, − to remove, tap for the size (small, medium, large), what it shows and its page. **Add** opens the list of all indicators, and **Back to the preset** undoes everything on that page.
  - **Body** takes weight, body fat, lean mass and tape measures, with a left and a right side for arms and legs. Leave body fat empty and Hunt estimates it from neck, waist, height and sex.

- **Deload weeks:** Settings › your program › **Deload**. Choose how often (every 4, 5, 6, 8 or 12 weeks), tap single weeks to add or remove one, or switch them off. Weeks you already trained keep the status they had.

## Share, copy, import

- **At the end of a workout** Hunt shows what came out of it and three ways to share it. The same page opens with **Share workout** at the bottom of a day you have trained. Settings › Share at the end switches the pop-up off.
  - **Story:** a sticker without background (numbers, muscles, exercises, record, progress or one line) in white, black, gold or on a dark card. **Copy**, then hold a finger on your Instagram story and tap **Paste**.
  - **Coach:** one picture with every set next to last time, what got better, notes and the week, made for WhatsApp. The same as text or as a link.
    Choose **Week** and every workout of the week goes into one picture: days done and still to do, weight and reps of each exercise, what changed since last time, notes, strength and body weight. When the last workout of the week ends, the week is already chosen.
  - **Link:** the workout or the whole program as a link or a QR code. It opens in any browser, also without Hunt. Everything it shows stands in the link itself: nothing is uploaded, and your logged numbers are never in it.
- **Days and programs** can be shared the same way: Settings › Programs › the three dots, or your program › a day.
- **Copy** a day here, into another program or into a new one; copy a whole program from the three dots.
- **Import** (Settings › Programs › Import program or day) takes a link, a file or plain text. If the program or the day is already yours, **Update** changes it from the first week still to do and keeps your numbers for every exercise that is still there.

## Excel

Settings › Export & backup › **Share Excel file**: progress week by week (gold is a new best), every workout, every set, the weeks and your body, in the language of the app. **Copy table** and the CSV file hold the same numbers as plain text, for Notes or Claude.

## Colors

- Day colors come in a classic and a bright set (Settings › My program › a day › Color).
- Settings › Background changes the whole app, with 12 dark and 12 light shades.

## Handy gestures and sound

- Settings › Font offers six font pairs (titles and numbers + words). They are all stored with the app, so they work offline.
- Swipe the workout page left or right to change workout day or week (Settings › Swipe between).
- Drag any page to the right to go back. On Edit day and Edit exercise this saves your changes.
- Swipe an exercise (Edit day) or a workout day (Settings › My program) to the left to show the bin.
- Tap the exercise name in the rest bar to jump to that exercise, on its own day and week.
- The timer beep follows Settings › Timer sound. With Play on silent on, it plays even when the iPhone is on silent, and music from other apps pauses for a moment.

## Backups
Settings (the gear) → **Export & backup** → **Share backup file**, then save it to Files. Do this every week. **Restore** on the same page brings a backup back.
