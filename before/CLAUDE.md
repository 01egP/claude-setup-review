# Sample Studio

We are a four-person photo and video studio. We shoot products, food and short brand films for small consumer brands. Claude helps us keep projects moving: it reads project files, drafts client emails, prepares shoot briefs and keeps the status page up to date.

## Team

- Nora Field: owner and producer. Talks to clients, approves everything that leaves the studio.
- Theo Marsh: photographer. Stills, lighting, retouching.
- Iris Kwan: videographer and editor. Video, sound, color.
- Paul Reyes: coordinator. Schedules, locations, invoices, this folder.

## Where things are

- `projects/`: one file per project
- `clients/`: one file per client
- `STATUS.md`: all projects on one page, we open it every Monday
- `DECISIONS.md`: decisions we made and why
- `.claude/skills/`: things Claude does for us often

## Main rules

- Never send anything to a client without Nora's approval.
- Never promise a client a date or a price that Nora has not confirmed.
- When a date changes, update the project file and `STATUS.md`.
- When a project changes stage, update the project file and `STATUS.md`.
- Write down decisions in `DECISIONS.md` on the day we make them.
- Do not delete project files. Finished projects get the stage `done`.
- If something is missing in a project file, ask Paul. Do not guess.

## Project stages

- `planning`: scope and dates agreed, nothing shot yet
- `shooting`: at least one shoot day is booked or done
- `editing`: the main shoot is done, we are cutting or retouching
- `review`: the client has a version and we wait for comments
- `done`: final files delivered and invoice sent

## Tone of voice

- Friendly, short, no jargon.
- Say what happens next and who does it.
- One question per email if possible.
- No exclamation marks in subject lines.
- Do not apologize for things that are not our fault.
- Write dates in full: "Friday, November 20", not "20/11".
- Sign emails as Nora unless she says otherwise.

## File naming

- Photos: `client_project_shot-number_version.jpg`
- Example: `crumb_menu_014_v2.jpg`
- Video: `client_project_length_ratio_version.mp4`
- Example: `fern_serum_30s_9x16_v3.mp4`
- Lowercase only, no spaces.
- Versions start at `v1`. The approved version gets `final` instead of a number.
- Never use `final2` or `final-final`. If a final changes, go back to version numbers.
- Raw photo files keep the camera name.
- Raw video goes into a folder per card: `card-a`, `card-b`.
- Sound files: `client_project_scene_take.wav`

## Folder structure on the studio drive

- `01_brief`: brief, references, contracts
- `02_raw`: camera files, never edited
- `03_work`: project files for editing and retouching
- `04_review`: versions sent to the client
- `05_final`: approved files only
- `06_admin`: releases, permits, invoices

## Photo export settings

- Web: JPEG, sRGB, quality 85, long side 2400 px
- Online shop: JPEG, sRGB, quality 90, square, 2000 x 2000 px, white background
- Social feed: JPEG, sRGB, 1080 x 1350 px
- Social story: JPEG, sRGB, 1080 x 1920 px
- Print: TIFF, Adobe RGB, 300 dpi, no sharpening
- Menus and flyers: ask the printer for a profile first
- Embed copyright: "Sample Studio"
- Remove location data from all files

## Video export settings

- Master: ProRes 422 HQ, original resolution
- Web: H.264, 1080p, 16 Mbps
- Social vertical: H.264, 1080 x 1920, 12 Mbps
- Social square: H.264, 1080 x 1080, 10 Mbps
- Frame rate: 25 fps unless the brief says otherwise
- Loudness: -14 LUFS for web and social
- Subtitles: burned in for social, separate SRT file for web
- Leave the first second free of text, some platforms cover it
- Always export one version without music

## Color

- Shoot video in log, monitor with the studio LUT
- Skin tones first, product color second, mood last
- For skincare and food, match the product to a physical sample
- Send one still per scene to Theo before the final grade
- Calibrate both monitors on the first Monday of the month

## Rate card

Prices are for new quotes only. Existing projects keep the price in their contract.

| Item | Price, USD |
|---|---|
| Photo, half day | 900 |
| Photo, full day | 1,600 |
| Video, half day | 1,200 |
| Video, full day | 2,200 |
| Editing, per day | 650 |
| Retouching, per image | 35 |
| Extra revision round | 300 |
| Studio rental, per day | 400 |
| Props and styling | at cost plus 10% |
| Travel over 50 km | at cost |

- Rush work, less than five working days: plus 25%
- Three or more shoot days in one project: minus 10%
- Quotes are valid for 30 days
- Usage rights: two years, web and social. Anything else is quoted separately.

## Quotes

- Start with what the client gets, then the price.
- List what is not included.
- Always name the number of revision rounds, normally two.
- Mention usage rights in one sentence.
- Nora checks the total before the quote goes out.

## Invoices

- 50% before the first shoot day, 50% after delivery
- Payment term: 14 days
- Invoice number: year, dash, three digits, for example `2026-041`
- Paul sends invoices on Fridays
- First reminder after 7 days late, second after 14 days
- After the second reminder Nora calls the client

## Gear

- Camera A: main stills camera, Theo
- Camera B: main video camera, Iris
- Camera C: backup for both
- Lenses: 24-70, 70-200, 50, 100 macro
- Lights: four LED panels, two strobes, one large softbox
- Sound: two wireless mics, one shotgun mic, recorder
- Support: two tripods, one slider, one gimbal
- Backgrounds: white, light gray, warm beige, dark green
- The gimbal needs a full charge the night before
- Camera C has a slow card slot, do not use it for 4K

## Packing list for location shoots

- Two charged batteries per camera, plus chargers
- Four empty memory cards per camera
- Extension cords and gaffer tape
- Color chart and gray card
- Cleaning cloths, lint roller, gloves for glossy products
- Printed shot list and call sheet
- Model and location releases
- First aid kit
- Water and snacks for the crew

## Locations

- Studio: up to six people, freight elevator, no parking on weekdays
- Daylight loft: best light from 9 to 13, book two weeks ahead
- Test kitchen: gas stove, own dishes, cleaning fee
- City park: permit needed for tripods, takes ten working days
- Riverside path: no permit for a crew under five people
- Always check the weather two days before an outdoor shoot
- Ask about noise before booking a location for sound recording

## Backups

- Copy cards to the studio drive the same day
- Second copy to the cloud overnight
- Do not format cards until both copies are checked
- Keep raw files for one year after delivery
- Keep final files for five years

## Releases and permits

- Every recognizable person signs a model release before the shoot
- For anyone under 18, a parent signs
- Private locations need a signed location release
- Keep signed copies in `06_admin`
- Music only from our paid library, keep the license number

## Freelancers

- Makeup and hair: book at least ten days ahead
- Food stylist: only for shoots with more than eight dishes
- Drone operator: must bring their own license and insurance
- Freelancers get the brief three days before the shoot
- Freelancer invoices go to Paul, paid within 14 days

## Social media for the studio

- Post finished work only after the client has published it
- Always tag the client and the crew
- Two posts a week when we have material
- No behind-the-scenes photos with unreleased products

## Old notes

- Until March 2026 we kept projects in a spreadsheet. It is archived, do not use it.
- The old rate card with hourly prices is no longer valid.
- The second studio drive was retired in June 2026. Links that start with `drive-b` do not work.
- In summer 2025 we tried a separate file for every shoot day. It was too much work, we stopped.
- We used to send clients video by file transfer. Now it is always a review link.
- The green background was replaced in April 2026, older photos show a different shade.
