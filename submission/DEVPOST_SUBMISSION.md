# Flockmark

**Tagline**  
An 80%-accurate model misses an entire species. Open a real Antarctic field record and teach it what it missed.

## Inspiration

Picture a class looking at a model that correctly identifies four birds out of five. Would anyone suspect it has never correctly identified a chinstrap? We wanted students to experience the moment a plausible average stops being reassuring, then have the tools to investigate it.

## What it does

Flockmark opens a real archive of Antarctic penguin measurements. Its first classifier has seen one Adélie and one gentoo. It scores 79.8% on a later year of field observations while missing all 24 chinstraps. Open a suggested record to compare the model's prediction with the field scientist's identification. Teach the verified label and watch the decision regions and each species' score change.

Opening record FM–281 reveals a chinstrap from Dream Island. Teaching that record increases chinstrap recall from zero to 16 of 24. It also drops gentoo recall from 43 to 36 of 43. Students can undo a decision, try a different bird, and see how a better average can come at somebody else's expense.

## How it works

Flockmark uses two bill measurements and a standardized one-nearest-neighbor classifier. All 223 complete records from 2007–08 are available to the teaching queue. The model chooses its next question using distance from verified examples and local sample density. It never uses a hidden field label to rank candidates. The 119 observations from 2009 stay out of training and provide a fixed classroom audit.

The only runtime requirements are a browser and the bundled data. A static server delivers the page. All inference, record selection and scoring happen on the device.

## Challenges and what we learned

Adding a verified example does not guarantee improvement for every species. We kept those regressions visible and included undo so students can test their hypotheses on the same records. A keyboard-accessible record selector provides an alternative to clicking a small plot point.

## What's next

A classroom comparison of two student-chosen labeling strategies could let learners investigate which records recover a missing class and at what cost to the other species.

## Credits and AI disclosure

The entrant commissioned this project for SLAY HACKS. OpenAI Codex agents designed and implemented the new prototype, tested it, produced the screenshots and recording, and drafted this description. The field measurements and verified species labels come from Kristen Gorman and Palmer Station LTER through the CC0 palmerpenguins dataset. Artwork by @allison_horst, used under the artist's educational-use invitation. All numerical results quoted here were reproduced against the bundled data.

**Built with**  
JavaScript, HTML5 Canvas, CSS, active learning, nearest-neighbor classification, GitHub Pages, Node.js, Python Playwright.

**Demo:** https://lyjlcbhtq.github.io/flockmark/  
**Repository:** https://github.com/lyjlcbhtq/flockmark  
**Video:** https://lyjlcbhtq.github.io/flockmark/submission/flockmark-demo.mp4  
**Gallery:** 02-field-record.png, 03-holdout-audit.png, 04-mobile.png.
