# Flockmark

An 80%-accurate classifier misses every chinstrap penguin. Open one original field record, teach its label, and see exactly which species gain or lose. Flockmark is a small, browser-local machine-learning lab for students encountering model evaluation for the first time.

[Open Flockmark](https://lyjlcbhtq.github.io/flockmark/) · [Watch the captioned demonstration](https://lyjlcbhtq.github.io/flockmark/submission/flockmark-demo.mp4)

![Flockmark showing an original Palmer penguin field record, two-dimensional classifier decision regions and the predicted versus observed label.](submission/02-field-record.png)

## Try an experiment

1. In **Audit**, find the classifier's starting score of 95/119 (79.8%). It detects 52/52 Adélies and 43/43 gentoos, yet detects 0/24 chinstraps.
2. Return to **Field lab** and open the suggested record FM–281. The nearest labeled example is an Adélie. A field scientist identified the bird as a chinstrap.
3. Select **Teach model this label**. The shaded decision regions move. On the unchanged audit set, chinstrap recall rises to 16/24, Adélie recall falls to 51/52 and gentoo recall falls to 36/43. Overall accuracy becomes 103/119 (86.6%).
4. Undo the label and open a different record from the selector or the plot. Opening a record reveals its field identification. Teaching changes the classifier. Browser storage preserves the teaching sequence on this device.

## Run locally

On Windows, double-click `START.cmd`, then visit the address printed in its terminal. On other systems run `python -m http.server 8080 --bind 127.0.0.1` in the repository directory and open `http://127.0.0.1:8080/`. Inference, scoring, plots and record selection run entirely in the browser. The local server serves the data and application without an internet connection. No third-party dependencies, credentials or model downloads are required to run the app.

## Model and experimental design

The original table contains 344 observations. Two lack bill measurements. All 223 usable 2007–08 observations form the teaching pool. All 119 usable 2009 observations form the audit. Archive IDs are one-based source row numbers. Location and collection year are context only.

The classifier uses 1-nearest-neighbor inference on bill length and depth. Distances divide each feature by its teaching-pool standard deviation. One Adélie and one gentoo seed the demonstration. The queue scores each remaining specimen by its distance to the closest labeled specimen divided by 0.75 plus its distance to its ninth closest pool neighbor. The denominator downweights isolated outliers. Neither audit records nor hidden species labels enter queue scoring. All results shown are computed from the current examples.

The initial underrepresentation is deliberate and illustrates the behavior of this classifier with a poor sample. The 2009 cohort is repeatedly inspected as a classroom diagnostic. Scores describe this dataset and do not establish how well the method would perform on another population.

## Verification

- `node --test tests/model.test.mjs` checks missing measurements, year separation, the class-by-class baseline, label-blind record selection, sensitivity to teaching and exhaustion of the pool.
- `python tools/browser.py` exercises the real UI in an installed Edge browser using Python Playwright, verifies reload and undo, checks a 390-pixel viewport and captures the gallery. Add `--capture` to record the demonstration. Video generation additionally needs Playwright's FFmpeg recorder and the Python package `imageio-ffmpeg`.

## Data, art and authorship

Penguin observations were collected by Dr. Kristen Gorman and Palmer Station LTER. The CC0 teaching dataset was distributed by Horst, Hill and Gorman through [palmerpenguins](https://allisonhorst.github.io/palmerpenguins/). The [data dictionary and original study references](https://allisonhorst.github.io/palmerpenguins/reference/penguins.html) document the measurements. The vendored [original CSV](data/penguins.csv) has SHA-256 `f204db2c753b0937caac3cb35258562c14f073e4bbc76be24b4c51ce22767a93`.

Artwork by @allison_horst. The illustration is an optimized copy of the original made available for teaching with the dataset. [Original artwork and attribution guidance](https://allisonhorst.github.io/palmerpenguins/articles/art.html)

Flockmark was developed for SLAY HACKS 2026 at the entrant's request. OpenAI Codex agents designed the experiment and interface, wrote the code and copy, tested the app, and recorded the demonstration. The scientific measurements, verified species labels and existing illustration come from the credited researchers and artist. At runtime, the classifier uses the transparent local nearest-neighbor method described above.
