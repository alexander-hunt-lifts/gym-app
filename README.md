# Hunt

Hunt is a workout logger for iPhone. It runs from the Home Screen, works offline at the gym, and keeps every workout on the phone.

## Install (for you or a friend)
1. Open the app link in **Safari** on the iPhone. It ends in **github.io/hunt/**.
2. Tap **Share**, then **Add to Home Screen**. Leave **Open as Web App** on, then tap **Add**.
3. Always open Hunt from its Home Screen icon. The icon keeps its own data. If you delete the icon, iOS deletes that data too.

On first launch Hunt shows a short guide and four empty days. Two ways to fill them:
- **Let Hunt draft a program:** Settings (the gear) → **Programs** → **New program** → **Build for me**. Answer a few questions, check the preview, then tap **Create program**.
- **Build it yourself:** pick a day, tap **Edit** at the bottom of the list, then **+ Add exercise** to choose from the library of 200 exercises (each with a how-to, many with a note from a study), or add your own.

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
- **Compact exercises:** the workout page is a list of banners: name, sets × reps and rest on the left, weight and reps on the right (grey = suggested, white = yours). Tap one to open it, tap its name to close it. When its last set is done it closes and the next exercise with open sets opens. Settings › Compact exercises turns it off and shows every exercise in full.
- **Rest clock:** saving Reps and RIR ticks the set and starts the rest. Same numbers as last time? Just tap ✓.
- **End workout:** once every set of the day is ticked, this button replaces Pause and Reset. It stops the clock and stores the end time, so Workout Length in the analysis is exact. A warm-up ticked just before the first set is part of the time. If you tap it more than 10 minutes after the last set, Hunt asks when you finished. If you don't tap it, the last tick counts.
- **Sets in order:** sets go from the first to the last inside an exercise, and you can start with any exercise. If you leave one unfinished, Hunt tells you how many sets are left and asks before moving on, once per exercise.
- **Grey numbers:** tick Done on a set you did as suggested and the grey numbers become yours. Settings › Box suggestion chooses what they show: last time (**Last**), or what to aim for next (**Next**) (more weight once every set reaches the top of the range, otherwise one more rep).
- **Assisted machines:** for assisted pull-ups and dips type the help in Kg. The analysis knows that less help means stronger.
- **Dumbbells:** Settings › Dumbbell weight says whether you type one dumbbell or both together. The analysis always counts both.
- **Warm-up routines:** 15 ready-made ones, 2 to 7 minutes long. Tap **Add a warm-up** at the bottom of a day, or **Edit** the day, and pick one: the first in the list fits what the day trains. It sits on top of the day with a tick for every move; tap a move to see how it is done, **Why these moves** for the reason and the study behind it. It never counts as a set. The program builder adds one to each day when you choose Warm-up.
- **Warm-up sets:** in Edit exercise choose Off, Automatic or My own. Automatic works out weights and reps from your Kg and follows it every week.
- **Dictate:** say name, sets, reps, rest and weight in any order, in English, Italian, Spanish or German. Say "next" before the next exercise.
- **Graphs and Analysis** (in Settings): strength, sets per muscle, habits, body data and what to change. Before you have enough data you can open an example.
  - Every graph is a widget. Tap one for its own page, with the explanation and the numbers for each exercise or muscle.
  - Hold a widget, or tap **Edit**, to arrange the page: drag to move, − to remove, tap for the size (small, medium, large), what it shows and its page. **Add** opens the list of all indicators, and **Back to the preset** undoes everything on that page.
  - **Body** takes weight, body fat, lean mass and tape measures, with a left and a right side for arms and legs. Leave body fat empty and Hunt estimates it from neck, waist, height and sex.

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
