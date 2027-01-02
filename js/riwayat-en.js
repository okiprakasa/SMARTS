// Update History in English, keyed by version (same order of points as riwayat.js).
// Loaded only when the Update History sheet is opened in English. A version missing here falls back to Indonesian.
export const RIWAYAT_EN = {
  '5.48.2': [
    "The \"Learn draft survey from zero\" video in Learn › Guide now comes in five parts (46 minutes) that play in order, so you can learn a little at a time.",
  ],
  '5.48.1': [
    "DraftVision: a wrong mark can be selected directly by touching its label in the image, then removed, without removing the marks made after it.",
  ],
  '5.48.0': [
    "Back Up Data: the choices are clearer, and the DraftVision part is separate. If you set a password, the Excel file and videos are locked with the same password (at least 12 characters). On Windows, a locked ZIP file may need 7-Zip or WinRAR to open.",
    "Sounding and Draft Survey: warnings about unusual figures now give the normal range, from and to, roughly rounded. The officer still needs to read the table again.",
    "Syncing data: a new picture, the four pieces of the SMARTS logo turn into a ship, a fish, a whale, and more while you wait.",
    "DraftVision: the first screen fits on one page on most phones, and a moving hint shows how to mark the figures in the picture.",
    "DraftVision: you can move the result video to any second, the reading figures appear more often, and the line follows the curve of the figures on the hull.",
    "DraftVision: readings that are not counted are now also left out of the average in the result video, so it matches the final result and Excel. If the video is too short, the confidence level says so.",
  ],
  '5.47.2': [
    "Sounding: the warning about a table volume that does not agree with an older sounding now gives a normal range, for example about 792,000 to 808,000 L, instead of one exact figure.",
  ],
  '5.47.1': [
    "Sounding: the warning about a table volume that does not agree with an older sounding no longer states what the volume should be, so the officer reads the table again.",
    "Sounding: the estimates in the warnings about fraction volume, the difference between two table rows, and floating roof weight are now rounded.",
  ],
  '5.47.0': [
    "Sounding: liquid temperatures below zero can now be entered, for example for LPG or refrigerated ammonia. The officer must first tick that the temperature really is below zero; until then the result cannot be saved. On iPhone and iPad the temperature fields have a ± button.",
    "Draft Survey: the displacement warning no longer appears twice with different figures. The normal range is rounded, and SMARTS no longer states what the figure should be based on another survey, so the officer reads the ship's table again.",
    "Cargo Weight Report: the warning about a large ship's constant now shows where the figure comes from: net displacement minus lightship.",
    "Draft Survey: the hints for moulded draft and list correction are shorter and clearer.",
  ],
  '5.46.0': [
    "Ship Picture: when the ship leans, it is also drawn large from behind, with the port and starboard sides, an arrow, and the depth difference. It is in the Draft Survey PDF too.",
    "Compare Quantity: a new layout with a bar for each figure and the difference in the middle, with MT and KGM next to the field.",
    "What if a reading were slightly off: each case has its own box, so it is easier to read on a phone.",
    "DraftVision: a waterline drawing while your account is checked, and the beta tester card now shows above its button.",
  ],
  '5.45.0': [
    "Draft Survey: unusual displacement, TPC, LCF, LBP, and lightship figures are flagged as you enter them, with the normal value. If the ship was surveyed before, the warning names the survey that differs.",
    "Cargo Weight Report: when the displacements of the two surveys do not match, SMARTS gives two suggestions, the final figure if the initial one is right and the initial figure if the final one is right.",
    "Sounding and Draft Survey: fields to check turn yellow, and impossible ones turn red.",
    "Sounding: new checks for height, table volume, density, temperature, floating roof, and free water, also compared with earlier soundings of the same tank.",
    "Reports: an eye button to view a report, and a Create Report button right on the sounding card. Cancelling an edit now returns to Reports.",
    "Sample Sheet is now called Sampling Record, and the wording in Compare Quantity is clearer.",
    "Fixes: the ship drawing no longer looks sunk, the MT and KGM buttons slide correctly, and the wave sheet no longer opens by itself when a dot is changed to a comma.",
  ],
  '5.44.0': [
    "Draft Survey: the same ship picture as in the report now appears below Step 4 once enough is filled in. Trim, list, ballast, fresh water and fuel oil are drawn too. The calculation is unchanged.",
    "Check Code: a sample report code that the SMARTS version on the device does not know yet now asks you to update SMARTS instead of being called a probable forgery.",
  ],
  '5.43.0': [
    "Settings: Back up can now include Video Draft too, meaning the readings, Excel files, and the videos. If Excel files or videos are included, you get one ZIP file that can be restored with Restore. The password locks only the SMARTS data and the readings, not the Excel files and videos.",
    "Settings: on phones, when a backup file takes long to prepare, a Save File button appears so you can still save it.",
    "Ship and company names are now typed or picked from the same kind of list in Sounding, Draft Survey, and DraftVision.",
    "DraftVision (beta testers): a tidier first screen with steps 1 to 3, clear video requirements, and one button to your saved readings in Reports. The result screen now shows the running video time.",
    "DraftVision (beta testers): the recording time uses the SMARTS calendar, and numbers that are negative, too large, too small, or have a misplaced decimal mark are pointed out right away.",
    "DraftVision (beta testers): when the waterline is unclear, the screen tells you at which second it was lost and, when possible, which number to mark.",
  ],
  '5.42.0': [
    "Tank and ship pictures in reports now follow everything you enter. Tanks show free water at the bottom, BSW, a floating roof, ullage, and trim correction. Ships show trim, list, hull bending, ballast, fresh water, and fuel. This applies to the Calculation Report, Ship Weight Report, and Cargo Weight Report PDFs, and to the code check page.",
    "The tank picture in the Sounding calculator also shows free water, BSW, a floating roof, and a tilted ship tank once those fields are filled in.",
    "Finished Sample Reports are more complete: 38 samples, each with a moving picture you can open without opening the PDF.",
    "The BA Report form draws the opening and closing tank contents from the soundings you choose.",
  ],
  '5.41.3': [
    "Reports menu: the report types under Sounding and Draft Survey are now icon tiles, the same size as in Master Data.",
    "In Reports › Draft Survey, Ship Weight Report and Cargo Weight Report are now called Ship Weight and Cargo Weight. The reports themselves have not changed.",
  ],
  '5.41.2': [
    "Draft Survey: DraftVision beta testers can now tap Read from video right below the draft readings and in Record Waves. Wave records and entries stay in place after DraftVision is closed, and the result is still typed in by hand.",
  ],
  '5.41.1': [
    "The Sign in and Sign up page now tells you when your network, such as office internet, may be preventing you from signing in, and suggests using mobile data.",
    "When only Google services are blocked, the app no longer says that your internet is off.",
    "The advice shown when the reCAPTCHA check fails is simpler: try another network, such as mobile data.",
  ],
  '5.41.0': [
    "Every number field now reads back the dot and comma below it, including draft mark distances, trim corrections and Master Data.",
    "LCF, trim, heel and draft mark distances use the number keypad, with a ± button for negative values.",
    "Date and time are picked in SMARTS's own calendar, with a Now button and a 24-hour clock.",
    "Calculation Details: Lightship has its own explanation, and the effect of a misreading is shown in a separate box so it is not mistaken for a result or an error.",
    "Ship Weight Report PDF: the drawing follows the survey. Barges look different from ships, and the more cargo on board, the deeper the ship sits.",
    "Calculation Report PDF: a drawing of the shore tank or ship tank shows its liquid height, including when measured by ullage.",
    "Ship weight and cargo weight report cards show the company name first, then the goods.",
  ],
  '5.40.0': [
    "DraftVision Beta: all draft readings from video are now in Reports, Draft Survey, Video Draft. Each card shows the date, ship, company, reading, draft position, and video length, with buttons to view, share, download, edit, and delete.",
    "DraftVision Beta: the ship name, company, and recording time can be noted on each reading. Ships can be picked from your existing data, and the time fills in by itself and can be changed. All three stay on the device and are not sent to the developer.",
    "DraftVision Beta: one download button with a choice of Video or Excel, a welcome screen that fits on one page, a tidier chart and details, and a return to the app without reloading.",
    "Report cards are more compact, with the empty space above the company name removed.",
  ],
  '5.39.2': [
    "In DraftVision, the draft position is chosen by touching a point on the ship drawing, on the port or starboard side at the bow, middle, or stern.",
    "The DraftVision card in Draft Survey shows a sample result, with Send video and Join testing buttons.",
    "On laptops, the hint on the collapse menu button now changes right away when the language is changed.",
  ],
  '5.39.1': [
    "DraftVision opens inside the app instead of a new tab, and Back returns to the previous page.",
    "Saved DraftVision readings now appear in Reports, Master Data, Draft from Video.",
    "The DraftVision send and mark screens are simpler. Senders are no longer asked for their own draft reading, because the result comes only from the video.",
    "The previous water level is shown moving down the waterline again, one number at a time.",
    "Check Document Code offers an update when SMARTS on the device is an old version, and there is an email button for those who want to help test DraftVision.",
  ],
  '5.39.0': [
    "DraftVision Beta: reads the draft from a video, open for now to a few Employee accounts acting as beta testers. Send the video first, mark the numbers, then the result opens. Results are still being tested, so the draft used remains the officer's own reading.",
    "Beta testers get a numbered card they can share. The QR on the card opens the Check Code page to confirm that the card is genuine and still valid.",
    "The Privacy Policy now explains the data kept about DraftVision beta testers.",
  ],
  '5.38.27': [
    "Send Draft Video and Privacy Policy: the explanation of how videos are used is shorter. Videos are used only to develop and test DraftVision.",
  ],
  '5.38.26': [
    "Send Draft Video: the consent wording is shorter and clearer.",
  ],
  '5.38.25': [
    "Send Draft Video: the explanation of how videos are used is shorter.",
  ],
  '5.38.24': [
    "Every Employee account must complete the name, NIP, and office before using the app, on any device. Existing accounts with incomplete details are asked once, and their other data does not change.",
    "The Officer Data page is more compact on phones and laptops. Fields that need fixing are marked in red right away, and there is a Sign out / switch account button in case you signed in to the wrong account.",
  ],
  '5.38.23': [
    "New Employee accounts that restore a backup file are still asked to complete their name, NIP, position, and office before using the app. Details from the backup are already filled in, so you only need to check and complete them.",
  ],
  '5.38.22': [
    "The on/off switches in Settings, the save forms, and BA Reports look cleaner, with the same shape on Android, iPhone, and laptop.",
  ],
  '5.38.21': [
    "On a laptop, the Display button in the Sounding and Draft Survey calculators now also offers Compact: pictures stay, hints are hidden. The choice on a laptop does not change the one on your phone.",
    "An app already installed on a laptop no longer asks to be installed when its window is full screen.",
    "Clicking your name in the side menu always opens the Account section of Settings.",
    "Settings › Info on a laptop: the link to the web version of the Privacy Policy is now centred on the page.",
  ],
  '5.38.20': [
    "Send a Draft Video page: the consent sentence is shorter. How the video is used is now explained above the checkbox.",
  ],
  '5.38.19': [
    "Sounding and Draft Survey calculators on phones: one sentence below Full, Compact, and Plain now explains what is shown, so the difference is clear right away.",
    "Compact view has one blue line with a Report steps link. Plain view still has no blue box.",
  ],
  '5.38.18': [
    "On a phone, Full, Compact and Plain are now shown right above the Sounding and Draft Survey calculators, so it is easy to switch and switch back.",
    "In Full view, a blue box above the calculator explains that the form is for one measurement, and that a report needs it filled in before and after loading or unloading. It links to the steps.",
    "The Collapse button above the calculator (phone) folds all steps at once, then changes to Open.",
    "Question mark buttons were added to LBP, Lightship, Table density, LCF, Water density, ballast water, fuel and other fields that have a glossary entry, in Draft Survey and Sounding.",
    "The full name of SMARTS in Settings, Info is now split neatly into two lines.",
  ],
  '5.38.17': [
    "The top of the Sounding and Draft Survey calculators on phones is now the same and tidier. Hints are turned on or off with the Show hints switch, which always stays in the same place, also in the Plain display.",
    "When hints are on, Step 1 has a short note on how to start and the link See the steps up to the report, now in Sounding too.",
    "The temperature fields in Sounding no longer run past their card on small phone screens in English.",
  ],
  '5.38.16': [
    "In the Reports menu on phones, the buttons on each card (Calculation Report, sample, edit, and delete) are slightly larger so they are harder to mis-tap. The connection status and theme buttons at the top right are also easier to touch.",
    "When installing SMARTS with Chrome on Android, the install window can show four pictures of the app: tank sounding, draft survey, reports, and practice.",
  ],
  '5.38.15': [
    "Learn menu: switching to Terms and Quiz is now smooth and no longer jitters the first time it is opened. So is Master Data in the Reports menu.",
  ],
  '5.38.14': [
    "Send a Draft Video page: when there is more than one video, each shows its order and the total, for example Video 1 of 2.",
  ],
  '5.38.13': [
    "Send Video: one video can now be up to 500 MB. For larger videos, the page suggests trimming them to about 60 seconds.",
  ],
  '5.38.12': [
    "Send Video: the draft you type is read back below its field in metres and centimetres. If it looks like centimetres, millimetres, or a misplaced dot, just tap the right figure.",
    "Send Video: a video that is too large or already in the list now shows the reason right below the Add videos button.",
  ],
  '5.38.11': [
    "Send Video page: the draft field only needs the figure because the metre unit is already shown on the right, the hints are shorter, and the Open SMARTS link is on its own line.",
  ],
  '5.38.10': [
    "The Guide menu at the bottom is now called Learn; it still contains Guide, Terms, and Quiz.",
    "The app description in Settings, Info is shorter and now covers all reports and official records (BA).",
  ],
  '5.38.9': [
    "Send a Draft Video page: each video can now carry the draft reading and where it was read. Optional, and used only for comparison when testing DraftVision.",
  ],
  '5.38.8': [
    "Draft Survey, Step 4: the water density fields are now named Surface, Half draft and Keel depth, so it is clear how deep to take the water. Keel depth means as deep as the draft, not the seabed.",
  ],
  '5.38.7': [
    "Quiz and Terms in English and Chinese: terms and spelling now match the ones on screen, such as the names for the datum plate, reference height and corrected height.",
  ],
  '5.38.6': [
    "The measuring point at the middle of the hull is now called Midship in Draft Survey, so it is not confused with the middle point of the liquid in Sounding.",
    "Chinese terms are now consistent for accounts, document check codes, email codes and tank tables.",
    "Numbers in the English and Chinese quiz, terms and ship booklet examples now use a decimal comma, as in the calculators.",
  ],
  '5.38.5': [
    "The Liquid Temperature help is clearer: it is the top, middle and bottom readings that should not differ by more than 5 °C.",
    "English and Chinese: terms and spelling in the help texts are now consistent, such as the names for the calibration table, gauge hatch and bob.",
  ],
  '5.38.4': [
    "The LCF explanation in Draft Survey is no longer confusing. Choose the same plus direction as the ship booklet, then type the figure and its sign as they are. Its position is now written in words, for example 4 m forward of midship.",
    "The guide, glossary, sample ship tables and practice questions no longer tell you to reverse the LCF sign, because SMARTS already adjusts it.",
    "Terms: 13 new terms from the Sounding and Draft Survey entries, for example V1 and V2, remaining mm, position of the draft marks, and deductions.",
    "Terms: 12 explanations made clearer, including tank correction, tables per trim, and density.",
  ],
  '5.38.3': [
    "Ship tank sounding: the Tank Contents buttons now save the same word in every language, and Draft Survey recognizes tank contents written in Chinese, so ballast and fuel go to the right deduction field.",
  ],
  '5.38.2': [
    "English and Chinese: the Initial and Final survey labels in Draft Survey now match the buttons and the Guide.",
    "English and Chinese: all numbers use the same format as on the screen, for example 1.000 for one thousand and 0,0011 for decimals.",
    "English and Chinese: the message about empty fields when saving a sounding now names the fields correctly.",
    "BA report: the tank picture in the form now says Opening sounding and Closing sounding, and both tanks are aligned.",
    "English and Chinese: the report count in the Cargo Recap and a few other texts that were still in Indonesian are now translated.",
  ],
  '5.38.1': [
    "English and Chinese: the examples in input boxes have been tidied up. Examples for entries printed on the BA stay in Indonesian.",
  ],
  '5.38.0': [
    "Sounding: a warning appears when the density seems to be typed in kg/m³, or the heights in the tank table seem to be in cm, together with the number it should be.",
    "Save Sounding: empty fields are marked in red and the screen goes straight to them.",
    "Ship Tank Summary can be opened right after saving a ship tank sounding, and from Sounding Recap. When the tanks hold different contents, the PDF highlights the cargo total.",
    "The petroleum Calculation Report shows the net volume at 15 °C in the result box.",
    "Interim Cargo: when the displacements of two surveys do not agree, the app points to the survey to check and its button goes straight to the Displacement field.",
    "Compare Quantity tells you when the units KGM and MT may have been mixed up.",
    "The large ship's constant warning now explains what the constant is and which survey to check.",
    "Ship Weight Report: the print button now says PDF, and the mean draft is written with four decimals everywhere.",
    "The hint for box barges without LCF and MTC is clearer, and the tank picture in the BA report form now says before and after the goods leave.",
  ],
  '5.37.2': [
    "BA Report, Sample Sheet, and Trim and Heel Correction: input boxes that used to be blank now show an example or a short hint, like the other forms.",
  ],
  '5.37.1': [
    "Master Data: example numbers in the Tank and Ship forms now match Sounding and Draft Survey. Calibration Temperature and Datum Plate Height now have examples, and the draft mark distances show 0 because a blank counts as 0.",
  ],
  '5.37.0': [
    "Export to Excel: the draft survey sheets now include trim, bottom plate thickness, moulded draft, trim corrections and corrected displacement. New columns are at the far right, so existing columns keep their place.",
    "Draft survey reports state that LCF is measured from midship, plus towards the stern. Petroleum sounding reports state the density at 15 °C.",
    "The Ship Tank Summary states its mass basis, and tells you when some tanks are calculated in air and some in vacuum.",
    "Interim Cargo explains which survey is incomplete, with an Edit Survey button when something needs checking.",
    "The Calculation Report prints the water height from the water finding paste next to the free water volume. The BA Report form reminds you to attach the Calculation Report when a correction is not itemised in the BA.",
    "Sounding: the final result in Calculation Details is held back while an entry is missing or wrong, the same as at the bottom of the screen.",
    "Draft Survey: there is guidance for box barges whose table has no LCF and MTC.",
    "The sounding list uses the rounding in force when the data was saved, not the current setting.",
    "Five more finished report examples: two floating roof tanks, a listing ship, a box barge and an interim survey. The Guide includes the formulas for ullage, free water, floating roof and petroleum.",
  ],
  '5.36.1': [
    "Check Document Code: the page no longer shifts when the report appears.",
    "Quiz: the question type label is easier to read in the light theme.",
    "Prepare and Reference Regulations: heading order tidied up for screen readers.",
    "The smarts.run address now blocks camera, microphone, and location access, because SMARTS does not need them.",
  ],
  '5.36.0': [
    "Interim surveys in Draft Survey: when saving, choose Interim for a reading taken partway through loading or discharging.",
    "The Interim Cargo button on an interim survey card shows the cargo since the initial survey and the change since the previous survey, up to the final survey.",
    "Interim surveys are only a progress record. The cargo weight in the report is still calculated from the initial and final surveys.",
  ],
  '5.35.0': [
    "Sounding: the Does the tank have a floating roof? section now has an animation showing the difference between a fixed roof and a floating roof, and which liquids usually use one.",
    "Example numbers in the input boxes are now consistent in Sounding and Draft Survey. Measurement and table fields show an example number, including the six draft readings and three water densities. A 0 means the field may be left empty and counts as 0.",
  ],
  '5.34.0': [
    "Guide › Practice: Sounding Cases gains two floating roof tank cases, now 17.",
    "Floating roof tank: methanol, the table does not include the roof correction, so the volume displaced by the roof is deducted.",
    "Floating roof, table already corrected: crude oil, only the difference from the reference density is calculated. The correction can be positive or negative.",
    "Both cases also practise checking the critical zone. Other unfinished questions can still be continued.",
  ],
  '5.33.0': [
    "New Ship Tank Summary in the Reports menu, Sounding section: press the ship button on a ship tank sounding, and all of that ship's tanks are added up by content on one sheet.",
    "The ones already ticked are soundings taken around the same time, one for each tank. You can change the ticks, and a tank ticked twice is not added up.",
    "The summary can be printed to PDF with the level, temperature, volume, density and mass of each tank. It has no QR code; the Calculation Report for each tank stays the same.",
  ],
  '5.32.0': [
    "Sounding calculator: floating roof correction for shore tanks whose roof floats. In Step 3, open Does the tank have a floating roof? and enter the roof weight from the calibration table document. It may be left blank.",
    "If the table already includes the roof correction, choose Included and enter its reference density, so only the difference is calculated.",
    "The roof weight can be saved in Master Data, so it fills in by itself when the tank is chosen. The correction appears in the Calculation Details, the Calculation Report, and the Excel file.",
    "SMARTS warns when the liquid is low, because the roof may still be standing on its legs and the correction does not apply.",
    "Long Calculation Reports printed offline: the QR code can no longer cover the signer's name.",
    "Results, reports, and QR codes already made do not change.",
  ],
  '5.31.0': [
    "On laptops and desktops, the screen no longer shifts when a window such as Display, Prepare, or Help opens, or when you switch menus.",
    "The left menu on laptops opens and closes more smoothly. The icons stay in place while the labels fade.",
    "Draft Survey calculator: list correction for a ship that leans sideways. The port and starboard TPC fields appear in Step 3 when the midship drafts differ by 10 cm or more. They may be left blank, and results of earlier surveys do not change.",
    "If the ship's hydrostatic table is saved, the TPC of both sides is also filled in by the Fill from ship table button, including for moulded draft tables.",
    "The list correction also appears in the Calculation Details, the Ship Weight Report, the Cargo Weight Report, Check Code, and the Excel file.",
  ],
  '5.30.1': [
    "Sounding: if the liquid level or ullage has been measured only once, the app reminds you to measure once more and enter it in Duplo, so a misreading can be noticed. The reminder appears after the entries are complete, and the data can still be saved.",
  ],
  '5.30.0': [
    "New Compare Quantity feature in the BA Report and Cargo Weight Report (button with a scales icon): type the document quantity in MT or KGM, and the difference and percentage appear right away.",
    "A BA Report can also be compared with ship tank soundings before and after loading. The soundings are selected by time and can be changed.",
    "The difference is shown on screen only. Reports, PDFs and QR codes do not change.",
  ],
  '5.29.0': [
    "Draft Survey: LCF can be typed as in ship's books that use plus forward. SMARTS reverses the sign itself, and warns you if the direction looks reversed.",
    "Barge tables with only draft, displacement and TPC can now be used. LCF and MTC difference are required only when there is trim.",
    "Ship tables that use moulded draft: enter the keel plate thickness in Step 3 or in Master Data, and SMARTS shows the draft to read in the table.",
    "Water density can be entered at three depths, and the average is calculated automatically.",
    "Sounding: for water at the tank bottom, just enter its height in mm. The volume is taken from the saved tank table.",
    "Reports and QR codes already made remain valid and their figures do not change.",
  ],
  '5.28.0': [
    "Guide › Quiz: Sounding Cases has three more cases, now 15. New: line empty then full, crude oil with water, and a tanker with both trim and list.",
    "Guide › Quiz: Draft Survey Cases has four more cases, now 19. New: ballast in many tanks, unreadable midship marks (found from the freeboard), a table that uses moulded draft, and a ship with a list.",
    "Draft Survey Cases: the Barge in a river case now uses the box barge formula (÷ 6), the same as the Hull shape option in the ship data.",
    "Full cases: loading into a ship tank is now compared with the PEB, not the PIB, and fuel and fresh water decrease realistically in the final survey. Unfinished cases start over; best scores are kept.",
  ],
  '5.27.2': [
    "Security: all SMARTS pages now block display styles injected from outside, so screens are harder to fake. The look and the way you use the app stay the same.",
  ],
  '5.27.1': [
    "Sharing data: there is now a question, Who can open it?, with a choice of any Employee with the code or only certain emails. The email field appears only when chosen.",
    "A Data Code limited to certain emails now reminds you that SMARTS does not send emails, so you still need to send the code to the recipient.",
    "Sending as a file is now the backup for when there is no internet, with a warning that the file is not locked and cannot be taken back.",
    "Data files are now sent as .txt so they can be shared directly from a phone. Older .json files can still be opened in Receive Data.",
  ],
  '5.27.0': [
    "Reports and Export to Excel: a date range is now chosen in a single calendar. Tap the first date, then the last date.",
    "Yellow dots in the calendar mark dates that have data, and in Reports the button tells you how many records will be shown.",
    "The calendar follows the app language, and weeks start on Monday.",
  ],
  '5.26.1': [
    "Guide › Quiz now follows the learning order: Knowledge, Calculation, Draft Survey, then Mixed.",
    "The Sampling Points game now sits next to Read the Tape, as both are mostly about tanks. Existing scores are unchanged.",
  ],
  '5.26.0': [
    "Sounding: the location can now be added later, just like the service user. The BA Report will ask for it, suggest it from the service user's company, then save it to the opening and closing soundings. For ship tanks, the location is still required.",
    "Small text is larger so it is easier to read in the field, especially the menu names at the bottom of the phone screen.",
    "Reports: on phones, the company name is no longer squeezed beside the weight, and the tank number stays on one line.",
    "Nearly identical font sizes and colors were merged, so all menus look more consistent in light and dark mode.",
  ],
  '5.25.6': [
    "Draft Survey: the Ordinary ship option now also shows its mean draft formula, just like the Box-shaped barge option.",
  ],
  '5.25.5': [
    "Smoother menu switching on phones: the calculator no longer shifts briefly before Draft Survey opens.",
    "Dark mode: text on the active choice, such as Forward and Aft in Draft Survey, is easier to read.",
    "Guide and Quiz: headings are now in proper order, so they are easier to follow with a screen reader.",
    "The Privacy Policy page uses the same typeface as the app.",
  ],
  '5.25.4': [
    "Chinese: the Create Code button on the Share data screen is corrected; it used to read as a recovery code.",
  ],
  '5.25.3': [
    "Guide › Terms: the A–Z letters on phones are larger and easier to tap. Swipe the row sideways to see more letters.",
    "Icon buttons such as edit, share, and delete in the Reports menu are slightly larger.",
  ],
  '5.25.2': [
    "The Share data screen is tidier: the main data and the related data sent with it are now in one card. Tap the card to see the office, company, officer, and other names being sent.",
  ],
  '5.25.1': [
    "Sign In and Sign Up: if the server refuses because the reCAPTCHA check failed, the app now explains the cause and what to do instead of showing a technical message.",
  ],
  '5.25.0': [
    "Reports: after printing, the Share button can send a PDF or SMARTS Data. SMARTS Data contains the report and its related data, so your colleague does not have to retype anything.",
    "Master Data: every officer, tank, ship, company, service user, and goods type can be shared with the icon next to Edit.",
    "Send by 12-letter code, link, QR, or file. A code is valid for 7 days, can be limited to certain emails, and can be stopped.",
    "Receive Data in Reports, Master Data: the contents are shown before saving, and data you already have is not duplicated.",
  ],
  '5.24.0': [
    "Draft Survey: Ship Data now has a Hull shape choice. Pick Box-shaped barge when the width is the same from end to end; its mean draft is (bow + stern + 4 × midship) ÷ 6. Ordinary ships stay at ÷ 8, and results of older data do not change.",
    "The hull shape is saved in Master Data › Ships. Two surveys with different hull shapes cannot be combined into one report.",
    "Draft survey reports, the code check page, and the Excel export state the mean draft formula used.",
  ],
  '5.23.9': [
    "Settings › Info: Check Document Code is now at the top, followed by Reference Regulations, so the items used for work are quicker to find.",
  ],
  '5.23.8': [
    "Draft Survey: the invitation to send a video now has a divider labelled Not part of the calculation, placed below the note about the calculator result.",
    "The Send a Draft Video page explains what DraftVision is.",
  ],
  '5.23.7': [
    "The first page appears faster on a weak signal and uses less mobile data before you sign in. The other menus are prepared after you sign in.",
  ],
  '5.23.6': [
    "The Send a Draft Video page is simpler. The 60-second length is now a suggestion, because shorter videos are welcome too.",
  ],
  '5.23.5': [
    "In Update History, the text for version 5.23.4 no longer shows code marks that should not be visible.",
  ],
  '5.23.4': [
    "The Send a Draft Video page is shorter: just choose your video first, and the other questions appear afterwards.",
    "The permission text on that page is easier to understand. Notes and contact are folded away and optional.",
  ],
  '5.23.3': [
    "The DraftVision video page and the Privacy Policy now explain more fully what your video is used for: development, testing, intellectual property registration, and future commercial use of DraftVision. The rights to the video are not transferred, and the video is not sold.",
  ],
  '5.23.2': [
    "In Draft Survey, the picture of the draft mark positions looks more like a real ship. Draft marks forward of FP and aft of AP now run the full height of the ship, and they slide when you choose Aft or Forward.",
  ],
  '5.23.1': [
    "DraftVision video page (smarts.run/kirim): record for at least 60 seconds so that two or more full waves are captured. Shorter videos can still be sent.",
  ],
  '5.23.0': [
    "The Draft Survey Calculator now has a Send video card at the bottom. Got a draft survey video? Send it to help develop DraftVision, a feature still in development that reads drafts from video. Your draft entries stay as they are.",
    "The Privacy Policy and the Send a Draft Video page now explain what data is recorded, who processes it, how long it is kept, and how to withdraw permission or have a video deleted.",
  ],
  '5.22.6': [
    "Reports menu: report names now match the Finished Sample Reports. Sounding Result is now Calculation Report, and Survey Results is now Ship Weight Report. The Measure 1× and Measure 2× labels were removed from this menu to keep it simple.",
  ],
  '5.22.5': [
    "DraftVision video page (smarts.run/kirim): recordings now only need to be 15 to 20 seconds, or 30 seconds if the waves are high.",
  ],
  '5.22.4': [
    "In the Sounding menu, the space below the Shore Tank and Ship Tank choice now matches the other cards on phones and is no longer too tight.",
  ],
  '5.22.3': [
    "On laptops, the last column of the Reports table is no longer cut off. When space is tight, columns that are also in the detail panel (such as Method, Height, and Temperature) are left out of the table.",
    "The \"Something went wrong\" message no longer appears when the window is resized while the language or theme is changing.",
  ],
  '5.22.2': [
    "The first download when opening the app is slightly smaller, so the Sign-in page appears sooner on a weak signal.",
    "The code has been tidied so future improvements are easier and safer. The display, the calculations, and your data are unchanged.",
  ],
  '5.22.1': [
    "The smarts.run/kirim page: the tool that reads drafts from video is now called DraftVision. Sending a video works the same way as before.",
  ],
  '5.22.0': [
    "New page smarts.run/kirim: anyone can send a draft survey video straight from a phone, without an account, to help develop DraftVision, which reads drafts from video. DraftVision is still in development and is not yet in SMARTS.",
    "If the connection drops while sending, the upload continues from the last part instead of starting over.",
  ],
  '5.21.0': [
    "Sounding, Ship Tank: the Trim and Heel Correction sheet now shows a ship that tilts as you enter the drafts, so you can see why the reading needs correcting.",
    "Stern draft is now on the left and bow draft on the right, matching the ship drawing. The two correction columns are laid out like the table in the ship's book, and the result always stays visible above the Use button.",
    "Tank Data is tidier: boxes and buttons share one size, and the tank choice is no longer cut off.",
  ],
  '5.20.3': [
    "Reports menu: Sounding Result and Survey Results are labelled Measure 1×, BA report and Cargo Weight Report are labelled Measure 2×, the same as in Sample Reports.",
  ],
  '5.20.2': [
    "Sample Reports: the four report types now have pictures and are grouped by cargo: liquid in a tank or dry bulk on a ship. On the left is the report from one measurement, on the right the report from two measurements and their difference.",
  ],
  '5.20.1': [
    "The draft mark pictures now look like the real thing: figures under water cannot be seen, and they appear when the wave drops. This applies to the Read the Draft and Draft in Waves exercises, the Draft Survey Cases, and the simulation in the draft reading help.",
    "The metre mark used as the reference is always above the water, and the explanations count from the figures still showing.",
  ],
  '5.20.0': [
    "Draft Survey Calculator: draft mark positions and draft readings are now tables, one row each for bow, middle, and stern. The wave button moved inside the reading box.",
    "Sounding Calculator: the average box shows how many readings are filled in. At least one is needed, and all three are recommended.",
    "Clearer draft survey report names. The report from one survey is now the Ship Weight Report, and the report from two surveys (formerly Draft Survey Report) is now the Cargo Weight Report. The contents are the same, and older reports can still be checked.",
    "Sample Reports: every sample has a 10-character code you can try in Check Document Code, and the Ship Weight Report is listed before the Cargo Weight Report.",
  ],
  '5.19.3': [
    "More Finished Sample Reports: a Calculation Report and a BA Report for a tank whose table starts at the datum plate, with the plate height set to 0.",
  ],
  '5.19.2': [
    "Calibration tables whose 0 starts at the datum plate are now explained in the Calculator, Tank Data, Guide and Q&A: the datum plate height is not added again, just enter 0.",
    "Quiz: a new case \"Table starts at the datum plate\" in Sounding Cases, plus short questions on the same topic. Sounding questions that use the datum plate height now state the table zero point.",
    "Reports now add a note when the datum plate height is 0, so it is not mistaken for a missing entry.",
  ],
  '5.19.1': [
    "The buttons above the Sounding and Draft Survey calculators are reduced from six to four: Prepare, Display, Help and Clear.",
    "Sample data now opens from Help, then Try Sample Data.",
    "Collapsing or expanding all steps on a phone is now under Display.",
  ],
  '5.19.0': [
    "A sounding can be saved without a service user. The tank number, time, location and officer are enough; the service user can follow later.",
    "If it is still missing, the service user is chosen when making the BA Report, and is also saved to the opening and closing soundings.",
    "The Check button in Sounding and Draft Survey is now called Prepare, and its list is called Field Preparation.",
  ],
  '5.18.0': [
    "Guide: tutorial videos now play right inside the app, with a list of chapters you can tap. The videos still come from YouTube.",
    "The Save for offline button moved into the video player, so the video list is tidier.",
    "Fixed: saving a video on smarts.run always failed with a check-the-internet message even when the connection was fine.",
    "The Privacy Policy now explains YouTube videos played inside the app.",
  ],
  '5.17.3': [
    "The initials on Master Data cards are easier to read because their background colors are slightly darker.",
    "The Sample data mode is no longer called practice, so it is not confused with the Quiz tab in the Guide.",
    "The app code was tidied up: app installation and matching data with Master Data now have their own files. How they work has not changed.",
  ],
  '5.17.2': [
    "The terms datum plate, ullage, simplo-duplo-triplo, volume per cm and weight in air are explained more fully, including the reasons and where the figures come from.",
    "The 0,00068 figure for density correction now shows its source, ISO 6883, and its limit: a temperature difference of at most 5 °C.",
    "Less common Indonesian words were replaced with everyday ones.",
    "Settings › Info now lists Felicitas Lady Faustina Dewi as a developer together with Oki Matra Prakasa.",
  ],
  '5.17.1': [
    "A liquid height that looks like it was typed in metres, such as 12,345, now shows a warning in its field. This applies to heights below 100 mm or with a decimal comma, and to ullage with a decimal comma. You can still save if the number is correct.",
    "With interpolation, V2 may be left empty when the liquid height falls exactly on a table row (0 mm remainder), because V2 is not used. This helps on the last row of the table.",
    "The volume field terms are now the same on every screen: V1 is the cm row, V2 is the next row.",
  ],
  '5.17.0': [
    "New Sample Sheet for taking goods samples. In Reports › Sounding › Sounding Result, tap the flask icon on a tank card. The depth and volume of each draw are already calculated according to PER-24/BC/2024, for homogeneous and non-homogeneous goods.",
    "The Sample Sheet also records the sampling time, containers, seal numbers for the lab test and the officer's archive, and where the archive is stored.",
    "In the BA report form, the Sample Sheet appears in the Sampling BA section and the Sample Quantity is filled in from it. The Sample Quantity field has moved to that section and can still be changed.",
  ],
  '5.16.0': [
    "Tutorial videos in the Guide menu now open on YouTube.",
    "Tap Save on a tutorial video to watch it in the app without internet. You can delete the saved copy at any time.",
  ],
  '5.15.2': [
    "Tapping the print button twice no longer issues two check codes or opens two PDF sheets. This applies to the Calculation Report, BA report, Draft Survey Report, and Survey Result Report.",
  ],
  '5.15.1': [
    "The video \"Learn draft survey from zero\" in the Guide menu now opens directly on YouTube, to keep the app lighter.",
  ],
  '5.15.0': [
    "Guide › Finished Sample Reports is tidier: choose the report type first, then tap a sample. Its PDF opens right away, and each sample title names the goods and the situation.",
    "More sample reports: diesel and crude oil with free water, methanol and ship cargo measured from the top (ullage), a BA report for diesel oil, and a draft survey of a slightly listing ship.",
    "In an empty Reports menu, the samples now open from the same button on every tab.",
  ],
  '5.14.1': [
    "The video \"Learn draft survey from zero\" in the Guide menu now has a \"Watch on YouTube\" button, with Indonesian captions.",
  ],
  '5.14.0': [
    "Guide: the video \"Learn draft survey from zero\" is back, now with a real human narrator (27 minutes, in Indonesian). It explains what each main formula is for, where it comes from, and why it looks the way it does, in 14 chapters you can pick from.",
  ],
  '5.13.0': [
    "The sample Draft Survey Reports and Survey Result Reports now have a QR code you can try scanning. The page that opens shows the report contents, with a notice that all the data is fictional.",
    "More sample reports: four Draft Survey Reports and three Survey Result Reports covering different field situations, such as loading, discharging in brackish water, and a barge. See Guide › Finished Sample Reports.",
    "The Survey Result Reports you print now also have a QR code and check code, like the other reports. If the survey is changed after printing, a mark tells you to print it again.",
  ],
  '5.12.0': [
    "Forgot password: the 6-digit email code is now checked first. The new password fields appear once the code is correct.",
    "Unlock Your Data: tap Choose Code File to use the recovery code file you downloaded earlier, so you do not have to retype the 8 words.",
    "Reports › Draft Survey › Survey Results: each survey can now be printed on its own as a Survey Result Report, with a ship drawing and the calculation steps.",
    "The View Sample Report button in Survey Results now opens a sample Survey Result Report instead of the Draft Survey Report sample.",
  ],
  '5.11.1': [
    "Draft Survey, Step 3: a ? button is added to Displacement, TPC and MTC difference to show their meaning.",
    "Example goods types: petroleum, fuels and liquid chemicals now state, in Indonesian, that the odour was not checked (hazardous material), so the odour is not left blank in the BA.",
  ],
  '5.11.0': [
    "Draft Survey, Waves simulation: choose Midpoint or Two thirds to see which point is taken. The note on the UK P&I Club guide is also corrected: two thirds is the method it calls usual, while SMARTS uses the midpoint.",
    "Sounding and Draft Survey calculators: terms in the explanations can be tapped to see their meaning. P&I Club is added to Terms.",
    "Example goods types grow from 20 to 77: other vegetable oils, petroleum and fuels, liquid chemicals, liquid foods and dry bulk.",
    "Videos in the Guide: speed can be set from 0.75× to 2×. On Android, the three-dot menu that appeared sideways and cut off in full screen is replaced by a speed button.",
    "The video Learn draft survey from zero is withdrawn for now while it is improved.",
    "Edit Officer: the note on name and NIP is shorter, and only Feedback & Bug Report is a link.",
  ],
  '5.10.1': [
    "Install App in Edge (Android): if the SMARTS icon is not detected yet, the steps to check it appear sooner, with an Open in Chrome button.",
    "Install App on iPhone: the steps now match the browser you use, not only Safari.",
  ],
  '5.10.0': [
    "New Display button above the Sounding and Draft Survey calculators: choose Full, Compact (on phones) or Plain, each with a short explanation. This choice used to be inside Help.",
  ],
  '5.9.1': [
    "Read the Draft practice: the draft mark picture now fills the card, for both metre and feet marks, so the figures and the waterline are easier to read on a phone.",
  ],
  '5.9.0': [
    "Guide: a new video, \"Learn draft survey from zero\" (23 minutes, with Indonesian narration). It explains what each main formula is for, where it comes from, and why it looks the way it does, with one sample ship worked through from start to cargo weight.",
    "The video appears under both Phone and Laptop, and you can tap its chapters to jump to the part you need.",
  ],
  '5.8.0': [
    "Install App on Android: a sheet with a progress bar stays open until the app is really installed. If the browser does not report back, you are told how to check.",
    "Install App in Brave, Firefox, and similar browsers: it now explains from the start that Chrome works better, with a button to open it in Chrome.",
    "Draft Survey and Sounding: a View Finished Sample Reports button below the results, also for Public accounts.",
    "Help in the Calculator: a Workflow up to the report option. In Draft Survey, the opening hint now matches your account type.",
  ],
  '5.7.2': [
    "On laptops, the scroll bar beside the Sounding and Draft Survey results column no longer appears when everything already fits on the screen.",
  ],
  '5.7.1': [
    "Ship Booklet practice: a note invites you to swipe the table when its columns do not fit the screen. When you tap the wrong column, the meaning of the column you need is explained, including when that table uses another name, such as MCT for MTC.",
    "Draft Survey practice, explanation in the table: the red line and its draft label no longer cover the figures. The position you are still asked for is no longer given away, and the TPC and LCF figures now always match the answer.",
    "Terms: LBP, FP and AP moved to the Draft Survey group. The full names of HFO, MFO, MDO, MGO and F.S.M. were added.",
    "The Plain view no longer shows the \"First time here?\" card.",
    "On laptops, the \"?\" button next to Liquid Temperature is no longer covered by the input field in English.",
  ],
  '5.7.0': [
    "Plain view for experienced users: Sounding and Draft Survey show only the fields, results and warnings, without pictures or hints. Choose it under Help above the calculator, or in Settings › App.",
    "On a laptop, the side menu can be collapsed to icons with the button next to the logo or Alt+0. Your choice is remembered.",
    "Draft Survey practice, reading draft marks: the value of the nearest metre mark is now written on the picture. Tap Hint to see a line for every 1 cm around the waterline.",
    "Draft Survey practice, MTC difference: tap Hint to see step by step in the table which rows are used and why. The explanation also names the rows.",
    "The full form of abbreviations such as BSW, VCF and TPC is shown in Terms and in the \"?\" explanations.",
    "On Android phones, the full screen button for tutorial videos is now inside the video.",
  ],
  '5.6.11': [
    "The tutorial videos in the Guide now have a \"Watch on YouTube\" button, for all six videos (phone and laptop). Handy for sharing the video with a colleague.",
  ],
  '5.6.10': [
    "New accounts always start in Indonesian with the light theme. Both can still be changed in Settings.",
  ],
  '5.6.9': [
    "Sounding: the \"First time here?\" card is shorter, so the input fields come into view sooner. Close it with ✕.",
    "Tabs in Settings, Reports, and Guide now share one style, on phones and laptops.",
    "The \"Show hints\" link in Draft Survey and the Privacy Policy link in Settings › Info are easier to tap.",
  ],
  '5.6.8': [
    "New PINs are stored with stronger protection. Existing PINs still work; change your PIN in Settings to get the stronger protection too.",
    "Sounding: the message after closing Sample data now says \"Sample closed\", so it is not confused with Practice in the Guide.",
  ],
  '5.6.7': [
    "Sign In and Sign Up pages: more space between the tabs and the form, and the field outlines and example text are easier to see in bright sunlight.",
  ],
  '5.6.6': [
    "Draft Survey Calculator, Step 3: the ? next to LCF is now always shown, even when hints are hidden.",
  ],
  '5.6.5': [
    "Guide › Tutorial videos: the introduction videos (phone and laptop) now match SMARTS version 5.",
  ],
  '5.6.4': [
    "SMARTS is now numbered version 5 because many screens have changed. Updates since 4.15.0 are renumbered in this list; for example, 4.15.0 is now 5.0.0 and 4.21.3 is now 5.6.3. Your data, account, and the calculation methods are unchanged.",
  ],
  '5.6.3': [
    "Guide › Tutorial videos: the draft survey videos (phone and laptop) now show the LBP line and how to check the LCF position on the ship picture. The introduction videos match the new Sign In and Glossary pages.",
  ],
  '5.6.2': [
    "Sign in and Sign up page on phones and tablets: the SMARTS name is now larger and clearer, and the Sign in/Sign up tabs use an underline, so they no longer look like the Sign in button.",
  ],
  '5.6.1': [
    "The welcome text for new accounts is shorter and now mentions draft surveys.",
  ],
  '5.6.0': [
    "Draft Survey Calculator, Step 1: LBP is now marked on the ship drawing, from AP to FP, and its figure follows what you type.",
    "Draft Survey Calculator, Step 3: the From midship and From AP options now have drawings. A yellow triangle shows where the LCF is and moves with the figure, so a wrong plus or minus is easier to spot.",
    "Tap the ? next to LCF to see what it means, with a drawing of the ship rocking on its tipping point.",
  ],
  '5.5.9': [
    "The app description in Settings › Info now also mentions draft surveys and the Draft Survey Report.",
  ],
  '5.5.8': [
    "SMARTS Assistant: the answer on installing the app now gives the address smarts.run.",
  ],
  '5.5.7': [
    "The Check Document Code page is shorter: a small picture shows where the code is, next to the QR on the document.",
  ],
  '5.5.6': [
    "Guide › Terms is now less crowded: the group boxes and icons are smaller so more terms are visible right away, the random term button is now inside the search box, and the list changes smoothly when you choose a group.",
  ],
  '5.5.5': [
    "The Check Document Code page now lists every document whose code can be checked: Calculation Report, Draft Survey Report, Physical Inspection BA, and Sampling BA.",
  ],
  '5.5.4': [
    "If signing out is interrupted by an error, removing the data from the device now continues automatically.",
    "The \"Could not sign out\" message no longer appears after you have signed in successfully.",
  ],
  '5.5.3': [
    "The \"Confirm Your Identity\" question no longer reappears when the account's identity is already saved on the server.",
  ],
  '5.5.2': [
    "Guide: all links to the Palm Product Map website are removed, both inside the palm terms and on the Advanced practice card. The terms and practice questions in the app are unchanged.",
  ],
  '5.5.1': [
    "Guide › Tutorial videos: all six videos for phone and laptop were re-recorded with the current SMARTS screens, including the new Sign In and Sign Up page.",
    "The introduction video now shows how to try the app without signing up and how to save the recovery code. The draft survey video shows how to record waves and see the formula behind each figure.",
  ],
  '5.5.0': [
    "The Sign In and Sign Up pages have a new look: the form comes first, with a gently moving picture of a ship and tanks. The invitation to try is now a small link, \"Just looking around? Try without signing up\".",
    "The terms only need to be accepted once when signing up, above the Sign Up button. The Consent screen only appears if the account was created without the Sign Up page.",
    "Notes that mention another menu can now be tapped and go straight to the button, such as \"change the password\" in Devices & Sessions. Some answers in the Guide also have an Open in Settings button.",
    "The recovery code screen explains when the code is requested: after creating a new password because the old one was forgotten.",
    "When an older account is locked, its settings are now always locked on the server too.",
  ],
  '5.4.1': [
    "Guide › Terms: the general link to the Palm Product Map website is removed because that site only covers palm products. The link remains inside the terms it does cover, such as CPO and olein.",
  ],
  '5.4.0': [
    "Guide: moving demonstrations for measuring the liquid level, taking samples, and measuring water density, plus sliders for interpolation, trim, hull bending, and a tilted ship tank.",
    "Guide: sample hydrostatic tables in six ship booklet styles. Tap a column title to see what it means and whether it is used.",
    "Guide: new sections on Measuring water density, Time-saving features, and Account, data lock, and backup. The SMARTS Assistant can answer questions on these too.",
    "Terms: 57 more, 243 in total, mainly on sounding, draft survey, and ship booklet column names. There are now nine groups.",
    "Quiz: there are now eight short games. New ones: reading drafts in calm water and in waves, reading a hydrometer, and finding figures in a ship booklet. Read the Tape adds ullage and bottom water, and Sampling Points now has six situations.",
  ],
  '5.3.0': [
    "New recovery codes for Employee accounts are now 8 Indonesian words, so they are easier to write down and type again.",
    "While you type the code, word suggestions appear and misspelled words are marked right away.",
    "Older recovery codes still work. To switch to 8 words, open Settings › Account › Recovery code.",
  ],
  '5.2.6': [
    "Sign in and Try SMARTS pages: the text at the bottom is shorter and tidier. Terms, Privacy, and Disclaimer are on one line.",
    "The calculation details and rounding details cards can now be opened by tapping the arrow, and the empty space below their titles is gone.",
  ],
  '5.2.5': [
    "A backup file that someone else has altered can no longer insert fake text or buttons into the Draft Survey and Master Data lists.",
  ],
  '5.2.4': [
    "The sign-up card in the Sounding and Draft Survey calculators during the trial now uses more general wording and no longer names one agency.",
  ],
  '5.2.3': [
    "The invitation for Ministry of Finance employees to sign up while trying SMARTS without an account is now also in Draft Survey.",
  ],
  '5.2.2': [
    "When trying SMARTS without signing up, a card below the Sounding Calculator entries invites Ministry of Finance employees to sign up, so they can save calculations and create BA reports.",
  ],
  '5.2.1': [
    "The Try SMARTS page no longer leaves a long empty space at the bottom.",
    "The Try SMARTS page now has a back button at the top left that returns to the Sign In page. The phone's Back button works there too.",
    "The \"not an official app\" note on the Sign In page, trial page, Check Document Code page and report footers no longer names a single agency, because anyone can use SMARTS, including surveyors.",
    "The Indonesian descriptions of RBDPO and RBDPKO now clearly say the oil has been refined, so it is not mistaken for unprocessed oil.",
  ],
  '5.2.0': [
    "Draft Survey Calculator: tap a row in Calculation Details to see its formula, the figures used, and where they come from.",
    "The Basis of calculation button in the Draft Survey Calculator shows every figure, split into those from the ship's book and those read on site.",
    "Calculation Details now shows the effect of a misreading: height off by 1 mm, temperature off by 1 °C, or draft off by 1 cm.",
  ],
  '5.1.1': [
    "Practice: on phones with a short screen, the Read the Tape answers now sit beside the tape, so the bottom menu no longer covers them.",
    "The screen no longer jumps back to the top when you scroll right after switching menus.",
    "The \"waterline\" label in the draft mark simulation is larger, and the sign-in page states that SMARTS is not an official DJBC application.",
  ],
  '5.1.0': [
    "Calibration tables with many columns, such as one column per trim, now ask you to choose the volume column first. Skipped rows and rows with odd volumes are shown before saving. CSV files can also be opened directly.",
    "A ship tank's trim correction table only needs to be saved once. In Trim and Heel Correction, choose the ship and tank number, and the correction is filled in for the trim and liquid height.",
    "Reports › Master Data › Tank: a Copy button for similar tanks, plus fields for capacity and gauge hatch location. The Sounding Calculator shows how full the tank is and warns when the contents exceed its capacity.",
  ],
  '5.0.0': [
    "Draft Survey: type LCF exactly as in the ship's book. Choose From midship or From AP in Step 3; the choice is remembered for that ship.",
    "Draft Survey: in waves, tap the wave button on a draft field, then tap the highest and lowest water figures. The average is calculated automatically.",
    "Draft Survey: ballast, fresh water, fuel and other weights can be copied from the previous survey. Copied fields stay marked until you change them.",
    "Draft Survey: saved ship tank soundings can be added up straight into the ballast, fresh water, fuel or other field.",
    "Create Draft Survey Report: the ship's constant is compared with the previous report, with a warning if the difference is large.",
  ],
  '4.14.0': [
    "Existing Employee accounts can now lock their data on the server in Settings › Account › Data key. Save the recovery code, enter your account password, then tap Lock Now. The content and how you use it stay the same.",
    "Unsent changes to Master Data and settings are no longer lost when the account is signed out from another device.",
  ],
  '4.13.0': [
    "New Employee accounts can receive a recovery code. On accounts that have one, soundings, reports and Master Data are locked on the phone before being sent, so they cannot be read on the server. You can create a new code in Settings › Account › Recovery code.",
    "Backup files can be locked with a password, which is asked for again when restoring. Older backups can still be restored as usual.",
  ],
  '4.12.0': [
    "New visitors can try SMARTS without signing up. Tap \"New here? Try without signing up\" on the Sign in page to open the calculator with sample data, the simulation, and the games. Entries are not saved and never go into any account.",
    "A ship you can load: add cargo and watch it sink lower. Find it in trial mode and in the Guide, under What is a draft survey?",
  ],
  '4.11.1': [
    "You accept the Terms, Privacy Policy and Disclaimer only once, when you sign up. The sign-in page no longer asks you to tick a box, even on a new phone or browser.",
    "Your consent is requested again only when there is a material change, with a summary of what changed. Minor changes are shown once as a notice.",
    "The consent sentence at sign-up is clearer and states the minimum age of 18.",
  ],
  '4.11.0': [
    "New Share SMARTS button in Settings › Info. Send this app to colleagues via WhatsApp, Telegram, Facebook, X, LINE, Email, or another app on the phone.",
    "Colleagues near you can simply scan the QR code on the screen. The link can also be copied.",
  ],
  '4.10.9': [
    "Info: the copyright year next to the developer's name now follows the current year automatically, for example © 2026–2027 from next year.",
  ],
  '4.10.8': [
    "When you switch tanks in the Sounding Calculator, calibration table values from the previous tank are no longer silently reused. Auto-filled values are replaced from the new tank's table, or cleared if it has none.",
    "Table values you typed yourself are not deleted when you switch tanks, but are flagged so you can read the table again.",
  ],
  '4.10.7': [
    "The bottom of the sign-in page is tidier: the developer's name and app version now share one line, while the reCAPTCHA notice sits on its own line in smaller text.",
  ],
  '4.10.6': [
    "The Disclaimer now explains that results may differ slightly from manual calculations, other apps or surveyor reports because the rounding rules differ, and where to check and set them. Because the text changed, you are asked to agree once more when you open the app. Your data is unchanged.",
  ],
  '4.10.5': [
    "SMARTS now stands for Sounding, Measurement And Reporting for Tanks & Ships. It appears on the sign-in page, under Info in Settings, and in the description when a SMARTS link is shared.",
  ],
  '4.10.4': [
    "The Sounding Calculator now flags calibration table values that still belong to the old row after the liquid level changes. Read the table again, or tap It is correct if the value is right.",
    "Flagged values are not saved to the tank table, so they are not reused in the next sounding.",
  ],
  '4.10.3': [
    "Shared SMARTS links, for example on WhatsApp, now come with a picture, a short description and the developer's name.",
    "Sign-in page: the developer's name now appears at the bottom.",
  ],
  '4.10.2': [
    "Settings: when signing out, an unsaved Draft Survey entry is now clearly described and can be opened right away with the Open Entry button. Empty forms no longer trigger a warning.",
  ],
  '4.10.1': [
    "Sounding and Guide: the fraction method table example now fits phone screens and no longer spills out of its box.",
  ],
  '4.10.0': [
    "QR codes on newly printed reports and official records use a permanent address, so they still open even if the SMARTS address changes.",
    "If the SMARTS address changes, the app tells you and guides you to secure your data before moving.",
  ],
  '4.9.3': [
    "Sounding: the calibration table example now makes clear that you only enter the volumes from the tank table; the rest is calculated automatically. The full formula is still in the Guide.",
  ],
  '4.9.2': [
    "SMARTS is being prepared to also open from a new address. The current address keeps working as usual and your data is unchanged.",
  ],
  '4.9.1': [
    "Sounding Calculator: the duplo, triplo, middle and bottom temperature fields are always shown again. One level reading and one temperature are still enough; the rest may be left empty.",
    "Editing a sounding: changing or clearing readings and then tapping Cancel no longer removes duplo and triplo from the saved data.",
    "Switching to Ullage and back to Liquid level no longer clears the readings already entered.",
  ],
  '4.9.0': [
    "Sounding Calculator: the second and third level readings and the middle and bottom temperatures are now optional. Only one level field and one temperature field are shown; the others open with the \"2nd, 3rd\" and \"Mid, bottom\" buttons, and the choice is remembered on the device.",
    "The \"measured fewer than 3 times\" warning is gone. Warnings for readings more than 3 mm or 5 °C apart remain.",
  ],
  '4.8.14': [
    "Bottom menu on phones: the line marking the open menu is now yellow, matching the SMARTS logo.",
  ],
  '4.8.13': [
    "Bottom menu on phones: the open menu is now marked with a short blue line above its icon, replacing the blue background that was too tight for its label.",
  ],
  '4.8.12': [
    "The Draft Survey menu icon is a ship again, and on phones each menu name now appears in small text under its icon.",
  ],
  '4.8.11': [
    "Bottom menu on phones and side menu on laptops: all five icons now have the same height, so they line up. The menu's position and contents have not changed.",
  ],
  '4.8.10': [
    "Reports and Master Data on phones: the New Sounding, Create BA Report, and Add buttons no longer cover the tank name and KGM. The button is now a full row above the bottom menu; it hides when you scroll down the list and comes back when you scroll up.",
  ],
  '4.8.9': [
    "Draft Survey menu: the icon is now an anchor, so it is simpler and matches the other menu icons. The menu's position and contents have not changed.",
  ],
  '4.8.8': [
    "Sounding and Draft Survey calculators: the “cannot be negative” messages now say how to fix the entry, for example removing the minus sign or copying the number from the calibration table again. The calculation itself has not changed.",
  ],
  '4.8.7': [
    "Reports, Master Data: before deleting, SMARTS now names the data to be deleted and what happens, for example that a tank's calibration table is deleted too. Saved results and reports stay the same.",
    "The Data & Reports page title is now Reports, the same as its menu name. Its contents and location are unchanged.",
  ],
  '4.8.6': [
    "Guide, Practice: the figures on the sounding tape picture are now in millimetres, for example 11.750, the same as the question and the answer. Before, the picture used metres (11,75), which was confusing.",
    "The hint and explanation for reading the tape are rewritten: find the nearest figure below the wet line, then add the small ticks.",
  ],
  '4.8.5': [
    "Sounding Calculator: on phones with a narrow screen, the Liquid temperature and Another temperature buttons under Liquid Density no longer stick out of their card.",
  ],
  '4.8.4': [
    "Field titles in every menu are now darker and bolder, so they are easy to tell apart from the note below them and the sample number inside the box.",
  ],
  '4.8.3': [
    "Ship Master Data and Calculate from Two Rows in the Draft Survey Calculator: when the rise in displacement between rows does not match the TPC, a warning names the rows. You can check again or continue anyway.",
  ],
  '4.8.2': [
    "Draft Survey Calculator: the yellow field numbers now come before their labels, so they line up and are easier to match with the drawing and the sample table.",
  ],
  '4.8.1': [
    "Draft Survey calculator, Position of the draft marks: a tidier layout. The position buttons now fit on one line at equal height, and the fields sit closer to the picture.",
    "Draft Survey calculator: Hide hints now also hides the picture caption, shortens the note about blank distances, and closes the help boxes. Tap a help box to open it.",
  ],
  '4.8.0': [
    "Guide › Draft survey on ships: new topics Types of hydrostatic tables (column names in ship booklets, converting the LCF sign, moulded draft, tables by trim, imperial units) and Reading ship tank tables, with a worked ballast example.",
    "Guide › Terms: 12 new terms about ship tables, such as moulded draft, LCB, KM, deadweight scale, sounding pipe, heel correction and TPI.",
    "Guide › Quiz › Draft Survey: 14 new questions and 5 new calculation types about hydrostatic and ship tank tables.",
  ],
  '4.7.1': [
    "Draft Survey calculator: Hide hints now also hides the explanation of draft under Draft Readings.",
  ],
  '4.7.0': [
    "Guide › Terms: a new Ship & Draft group with 31 terms, such as quarter mean, displacement, TPC, ship's constant and ballast. Goods and Quality are now one group, Goods & Quality.",
    "More terms added: VCF, BSW, density at 15 °C, free water, petroleum and dry bulk. Terms can also be tapped directly in the Guide text and in the question mark explanations.",
    "All terms were rechecked. The explanations of ullage, trim and draft survey now match the current menus, and the olein loading temperature and the SNI edition for CPO were updated.",
  ],
  '4.6.7': [
    "Tutorial videos on Android phones: full screen no longer brings up the Chrome message, and there is now an X button to exit. The Back button works too.",
  ],
  '4.6.6': [
    "The SMARTS icon used when installing on a laptop or phone now points to the latest logo. If the old icon still appears, update or reinstall the app from your browser.",
  ],
  '4.6.5': [
    "Guide › Video tutorials on a laptop: press the left or right arrow key to go back or forward 5 seconds. It works as soon as the video opens, useful if you have not finished reading the text.",
  ],
  '4.6.4': [
    "Guide › Quiz on laptops is more compact: question types are shown in four columns and Full cases in two, so all choices are easier to see at once.",
    "Guide › Terms on laptops: the search box is now on the same row as the Guide, Terms, and Quiz tabs. The link to the Palm Product Map site moved below the list.",
  ],
  '4.6.3': [
    "The video tutorials in the Guide are now sharper and no longer blur when the screen changes, especially on laptops.",
    "All six videos were shortened from about 3.5–4 minutes to about 2.5–3 minutes: still moments were trimmed and repeated typing sped up. The chapter list follows the new times.",
    "The videos have new, more energetic music.",
  ],
  '4.6.2': [
    "Check for Updates now tells you the number of the new version that is ready to install. The new version notice shows the number too.",
    "\"BA Report PIN\" is now simply called \"PIN\", because the same PIN also unlocks the app.",
  ],
  '4.6.1': [
    "Settings on laptops: the Account, App, and Info tabs now share a row with the search box, each aligned with the card column below.",
  ],
  '4.6.0': [
    "Guide › Quiz: a new Draft Survey option with 49 knowledge questions and 21 kinds of calculation for bulk cargo on ships. You type the answers yourself, the numbers are new every time, and each step is explained.",
    "The draft survey full cases grow by 4 to 15: a bent hull (hogging and sagging), layered water density in an estuary, partial discharge, and a ship already carrying other cargo.",
    "Sounding gains 10 knowledge questions and 6 kinds of calculation, including free water, ullage tables, ship tank trim correction, volume at 15 °C, BSW, and weight in air.",
    "The Mixed quiz now covers both sounding and draft survey. The Order the Steps game has a new sequence: draft survey while a ship is loading.",
  ],
  '4.5.3': [
    "Guide on laptops: the search box now sits on the same row as the Guide, Terms, and Quiz tabs, aligned with the content below.",
  ],
  '4.5.2': [
    "The Privacy Policy is now more complete: feedback, bug reports, and technical records remain after an account is deleted, and the IP address is recorded as a hash when you request a code by email. How SMARTS stores data has not changed. You are asked to agree once more because the text changed.",
  ],
  '4.5.1': [
    "Sounding Calculator on phones: the rows in the tank picture (reading, datum height, V1, V2) are taller and easier to tap.",
    "Guide on laptops: the SMARTS Assistant is now a fixed, full-height panel on the right, no longer floating mid-page.",
    "Settings › Account: Account & Sync now sits right below your profile, followed by the BA Report PIN. On laptops the two columns are now balanced.",
  ],
  '4.5.0': [
    "New in Guide › Quiz: Full cases. There are 11 sounding cases and 11 draft survey cases, each worked step by step from start to finish by typing your own answers. The numbers are new every time you start.",
    "The cases differ: upright, horizontal and ship tanks; tables per cm, fraction, course and ullage tables; free water and petroleum; barges up to Panamax; draft marks outside FP and AP; LCF with a different reference and sign; and a negative constant.",
    "There are two ways to work. Learn gives hints, two attempts and an explanation after every part. Exam has no hints, shows the running time and is scored at the end. Unfinished cases can be resumed later on the same device.",
  ],
  '4.4.7': [
    "The Privacy Policy and the steps to delete an account now have their own web page that opens without signing in. The link is at the bottom of Settings › Info.",
  ],
  '4.4.6': [
    "Reloading the app right after closing a pop-up is no longer cancelled.",
  ],
  '4.4.5': [
    "Guide on a phone: the three video tutorials are now listed one below another and all visible at once, with no need to swipe sideways.",
    "SMARTS Assistant: suggested questions are no longer cut off. Tap More topics to see the rest.",
  ],
  '4.4.4': [
    "Numbers in the yellow circles, for example in the Draft Survey Calculator, are now centered.",
  ],
  '4.4.3': [
    "Master Data on a phone: all six data types, including Type of Goods, are now visible at once in two rows. No need to swipe sideways.",
  ],
  '4.4.2': [
    "Dark mode: warnings, error messages and delete buttons are now clearly readable.",
    "Page titles and the Clear button are no longer cut off on phones, also when offline. The connection sign on phones is now just an icon.",
    "The app uses less data on first open.",
  ],
  '4.4.1': [
    "Memory use no longer grows little by little each time the Reports menu or an A–Z list (Terms and Choose Office) is opened.",
  ],
  '4.4.0': [
    "The video tutorials in the Guide now have a laptop version. It appears by default on a laptop, and you can choose Phone or Laptop.",
    "The music in all video tutorials is replaced with a more cheerful tune.",
    "The draft survey video explains how to enter the position of the draft marks.",
    "On a laptop, Guide search results appear in the left column with no empty space, and the hint in Calculation Details is no longer cut off.",
  ],
  '4.3.0': [
    "The position of the draft marks relative to FP, midship and AP now shows right away in Ship Data, with no need to open it first. If the bow or stern distance is blank, a reminder appears.",
    "Just choose whether the marks are ahead of or behind the measuring point. The plus or minus sign is set automatically, and the ship drawing follows your choice.",
    "There is now an explanation of how to recognise FP, AP and midship, and what aft and fwd mean in the stability booklet.",
    "The Draft Survey Report PDF states the position of the marks in words, for example aft of FP. If the distance is blank it says not filled in, instead of claiming the marks are exact.",
  ],
  '4.2.2': [
    "The draft survey and Meet SMARTS video tutorials now match the new picture for reading the draft marks.",
  ],
  '4.2.1': [
    "How to read the draft marks is shorter: the confusing picture of the marks is gone, leaving what draft means and the simulation.",
    "The water in the draft simulation is easier to drag on a phone: hold it anywhere near the waterline, or tap anywhere on the picture.",
  ],
  '4.2.0': [
    "New: three video tutorials at the top of the Guide menu: meet SMARTS, from sounding to the BA report, and from draft survey to the report.",
    "Tap a chapter title below the video to jump straight to that part. The explanations are written on screen in Indonesian, with no voice-over.",
    "Fixed: the sounding time zone on a newly created account now follows the chosen office right away, instead of being set to WIT.",
  ],
  '4.1.6': [
    "The 3D tank drawing in Ullage mode now matches how it is measured: the tape stops at the liquid surface, and the ullage, reference height, and liquid level are drawn separately. This applies to shore tanks and ship tanks.",
    "In Guide › What is sounding?, the tank drawing can be switched between Liquid level and Ullage.",
    "Sample numbers and the next-field hint in Ullage mode now use ullage figures, not the liquid level.",
    "A nearly empty tank is easier to read: its labels and temperature points no longer overlap.",
    "The upper sampling point in the Guide is drawn at the right depth, one tenth below the surface.",
  ],
  '4.1.5': [
    "How to read the draft marks now has a simulation: move the water level yourself and see the reading explained at once.",
    "Choose Waves to watch the water rise and fall. The highest and lowest water are noted over five waves, then averaged into the draft reading. Find it in the Draft Survey calculator and in the Guide.",
  ],
  '4.1.4': [
    "Guide › Using SMARTS: the workflow, how to use, correcting data, and common questions now cover both Sounding and Draft Survey, not just Sounding.",
    "The SMARTS Assistant also explains the Draft Survey workflow, and the \"Read more\" link for table methods now opens the right section.",
    "Finished Sample Reports in the Guide now include a Draft Survey Report.",
    "Fingerprint / Face ID and Auto-lock no longer need to be set up again after signing out: the settings return by themselves when the same account signs in again on that device.",
    "The Sounding menu icon is now a tank with liquid inside, and all menu icons have thinner lines.",
    "On small laptop screens, the Save button and the details in the right column of the Calculator are no longer cut off.",
  ],
  '4.1.3': [
    "The \"Work\" account is now called \"Employee\". Your email, password, data and features stay the same, so there is no need to sign up again.",
    "Calculation Report and Draft Survey Report (PDF): the agency logo in the header has been removed. The contents and results have not changed.",
  ],
  '4.1.2': [
    "Draft Survey: the Indonesian screens, guide and PDF reports now use the word \"draft\" instead of \"sarat\", as is common in the field. The formulas and results have not changed.",
  ],
  '4.1.1': [
    "Small laptop screens: figures in the Sounding and Draft Survey fields are no longer cut off. Before, a level of 12345 could show only as 123. The calculated results were always correct.",
  ],
  '4.1.0': [
    "Sounding: the tank drawing is now 3D and can be rotated. The liquid level, datum plate and temperatures follow your entries. Ship tanks have their own drawing too.",
    "Sounding: there is now an example of how to take figures from the calibration table, for both the interpolation and fraction methods, right above the fields.",
    "Draft Survey: the ship drawing is labelled FRONT (bow) and REAR (stern). The bow is red, and an arrow on the water shows which way is forward.",
    "Draft Survey: a picture explains what draft means and how to read the marks on the hull. Each field has a short note, and the English and Chinese translations have been improved.",
    "Search: matching words are highlighted in yellow, including in Update History, Reference Regulations, Reports, Terms and Master Data. If the match is not shown on the card, such as the officer's name, that entry is written out.",
    "Guide: there is now a search box. Tap a result to open the section that contains the word.",
  ],
  '4.0.2': [
    "Sounding reports show only the readings you filled in. If the level or temperature was measured once, the duplo, triplo, other temperature points and average are not printed. The QR scan page and rounding details follow the same rule.",
    "The limitation of liability in the Disclaimer is simpler: rounding or calculation logic that turns out to be inaccurate is still covered. You will be asked to agree once more.",
  ],
  '4.0.1': [
    "The hints for each field can now be shown and hidden directly from the text above the calculator, in both Sounding and Draft Survey. You no longer need the Help button for this.",
    "The Sounding menu icon is now a tank, and the active menu marker is centred on its icon.",
    "Example numbers in the input boxes are now consistent: just the number. Some untranslated text, such as in Calculate from Two Rows, is now available in English and Chinese.",
    "SMARTS now stands for Survey & Measurement App for Reports, Tanks & Ships.",
    "The limitation of liability in the Disclaimer is clearer and now covers errors in the app's formulas, rounding and logic. Because the text changed, you will be asked to agree once more.",
  ],
  '4.0.0': [
    "The Calculate menu is now two menus at the bottom: Sounding and Draft Survey. The buttons above the calculator are down to a single row, and both have Sample, Check, Collapse, Help and Clear.",
    "A draft survey is filled in like a sounding: the figures for one reading first, then the ship's name, time and other details when saving. The second survey may be on another day; the report is made by choosing the initial and final surveys of the same ship. Old reports are kept.",
    "Input safeguards for draft surveys: twisted readings, displacement from the wrong row, wrong density, or a ship lighter than its empty weight are rejected, with the likely cause.",
    "A three-dimensional ship drawing follows the draft readings: an arrow shows the deeper side, and the drawing can be rotated. The draft mark positions and how to read the hydrostatic table now have illustrated examples.",
    "Rounding Details are now in the draft survey too, from the mean drafts to the net displacement.",
    "Master Data stores ships with their hydrostatic tables. The table figures are then filled in with one tap, even when the draft is between two rows.",
    "The Reports menu is grouped into Sounding, Draft Survey and Master Data, so it is no longer a long row. The check code is now a button with a copy icon.",
    "The number reader shown while typing now floats below the field, so the fields next to it no longer shift. The draft survey guide is also more complete: reading drafts, reading the table, and what the ship's constant means.",
  ],
  '3.27.0': [
    "Draft surveys are now saved to your work account and appear on all your devices, like soundings. Those already on this device are sent automatically.",
    "Draft surveys that have not reached the server are marked in the Reports menu. The sign-out warning only appears if some have not been sent.",
    "The Privacy Policy has been updated: draft surveys are among the data stored on the server, so your consent is requested once more.",
  ],
  '3.26.1': [
    "The logo has changed again: four quarter circles forming the letter S.",
  ],
  '3.26.0': [
    "Draft Survey is now on par with Sounding: choose it at the top of the Calculate menu, fill it in four steps with a ship drawing, and find its own list, summary, and Excel export in the Reports menu.",
    "The Draft Survey Report has the same tidy layout as the Calculation Report, with a QR and check code that can be verified on the Check Code page.",
    "New logo: a tank roof and a ship's hull on one waterline, because SMARTS calculates both.",
    "Cards in the Reports menu are simpler: weight in KGM only, with the check code right below it. The sync and copy buttons are gone.",
    "Data adjusts itself: when a name in Master Data or a sounding figure changes, documents not yet printed change too. Printed documents change only after you approve.",
    "Guide: the box with the tank picture at the top is gone, and there is a new topic, Draft survey on ships.",
    "Laptop: Guide and Settings use the full screen width, with no empty space on the right.",
  ],
  '3.25.1': [
    "The bottom menu on phones is icons only again, because the page name is already shown at the top.",
  ],
  '3.25.0': [
    "Number fix: after saving a Petroleum sounding, the next entry stays Petroleum. Before, it went back to General goods with the 15 °C density, so the result could be wrong. Recheck soundings made since version 3.24.0.",
    "Old entries no longer carry over: VCF and BSW are cleared when you copy a sounding, reference height and free water when you change tanks. Numbers like 12.345 in Draft Survey are now held until they are written clearly.",
    "Calculate on phones: Checklist, Draft Survey, and Try Sample Data are now fully visible. Warning text is darker so it can be read in sunlight.",
    "Reports open faster with hundreds of records: more cards appear as you scroll.",
    "The Assistant can answer about ullage, water at the tank bottom, petroleum, and draft surveys. The Draft Survey form now explains its terms.",
    "Before you sign out, SMARTS warns you if any draft surveys would be lost. Delete All Data now also deletes draft surveys.",
    "The background is back to the bluish color used before version 3.23.0.",
  ],
  '3.24.1': [
    "Lighter first screen: rarely used parts load afterwards. The look and the way it works have not changed.",
  ],
  '3.24.0': [
    "Calculate: if you measured the empty space, choose Ullage in Step 1. The liquid level is worked out from the reference height.",
    "Calculate: water at the tank bottom can be deducted with Free Water Volume in Step 3.",
    "Calculate: for petroleum, enter the 15 °C density, the VCF from ASTM table 54, and BSW. Mass can be in vacuum or in air.",
    "Ship tanks: trim and heel correction can be calculated from the ship's draft and two columns of the ship's table.",
    "New: Draft Survey for dry bulk such as coal and fertilizer, with a PDF report. The data is saved on this device and included in Data Backup.",
  ],
  '3.23.0': [
    "New laptop layout: side menu, two-column Calculate with the result always in view, and Reports as a sortable table. Compact and Collapse all remain on phones.",
    "Keyboard shortcuts on laptops: Alt + 1 to 4 to switch menus, Ctrl + S to save a sounding (Option and Command on Mac), and slash to search.",
    "Phones: the open menu now shows its name, the background is warmer, small text is slightly larger, and switches follow Android or iPhone style.",
    "Settings: a search box finds menus and settings across the app.",
    "Calculate: the last density of the chosen tank is offered, so one tap is enough when the goods are the same.",
    "Sign up: type the password only once, and official emails are set to a Dinas account automatically. The greeting that covered the screen is gone.",
    "A one-question survey appears in Reports, at most once every 90 days on the same device, and can be skipped.",
  ],
  '3.22.1': [
    "Feedback & Bug Report: senders receive a thank-you email as confirmation, at most once a day.",
    "Check Document Code: a Calculation Report opened from a BA Report now goes back to that BA Report first, also with the phone's Back button.",
  ],
  '3.22.0': [
    "Reference Regulations: there is now a search box for the number, title, purpose and status of each regulation.",
    "Sounding: there is now a Recap button, as in BA Reports. It shows the number of soundings and the latest result of each tank per month, and can be exported to Excel.",
    "Export to Excel in Settings: choose the data you need (Soundings, BA Reports, BA Tank Details) and the dates. If you choose nothing, all data is included.",
    "SMARTS Assistant: the conversation now scrolls inside its own box, and earlier questions stay visible without tapping a button.",
    "Delete Account: there is now a Download Data Backup button, and the reference email no longer looks like an input field.",
    "Empty Sounding and BA Report lists now say that sample reports are in the Guide menu. If the samples are hidden, a button opens them again.",
    "Feedback & Bug Report: once sent, a message confirms that your feedback reached the developer's email.",
  ],
  '3.21.1': [
    "Calculator: Calculation Details now shows the numbers behind each result, as on the Check Document Code page. Calculation and Rounding Details open by tapping their titles, like Steps 1–4.",
    "Sample data: the Save button is hidden, because sample data cannot be saved.",
    "Notifications no longer pile up and cover the screen.",
    "BA Report: the button reads Save Changes while editing, and Quantity of Goods appears only after the soundings are chosen.",
    "Narrow screens: 7-digit calibration table values are no longer cut off.",
    "Checklist: a progress bar has been added. The date filter options now fit on one screen.",
  ],
  '3.21.0': [
    "Calculator and BA Report: while editing data or using sample data, a coloured bar stays visible as you scroll. The button now reads Save Changes, and Cancel asks first if anything was changed.",
    "Check Document Code: the result page has been redesigned. Each entry sits below its label, and the calculation runs in order with the numbers it comes from.",
    "Check Document Code: the result is explained more clearly. The data shown is the document's content when it was printed from SMARTS, to be compared with the paper document.",
    "Guide: the eleven sections are grouped into three topics (Using SMARTS, Sounding in the field, Formulas and regulations) without numbers, so the page is shorter.",
    "The back button now takes the place of the logo at the top left, so the title no longer shifts.",
    "Feedback & Bug Report: the Send to GitHub button has been removed. Long notes here and in Devices & Sessions, Rounding, and Data Backup are shorter; open them for the details.",
  ],
  '3.20.0': [
    "Data & Reports: the Sounding and BA Report lists can be filtered by date (today, 7 days, this month, or your own range).",
    "Guide: new section Common mistakes, covering small things that lead to wrong results, document problems or accidents, and how to avoid them.",
    "Calculator: a divider now separates the steps you fill in from the details calculated automatically. Collapse all now folds both detail cards too. Fill Sample Data is now called Try Sample Data.",
    "Check Document Code: the form and result page are redesigned and shorter, and each calculated value shows the formula behind it.",
    "Reference Regulations: PDFs are now actually downloaded to your phone, with their size and where they are saved, so you can open them in a PDF app that can search. The status of each regulation is easier to see.",
    "New look for delete confirmations, Change Password, Devices & Sessions, Delete Account, BA Report PIN and Finished Sample Reports. The hint, copy code and record count options moved to the Convenience card in Settings › App.",
    "The connection indicator at the top right now uses a different icon shape for online, sending, held up and offline, so it no longer relies on colour alone.",
    "Bug Report: device info is included by default so problems can be traced sooner. It stays off for Suggestions and Questions, and you can always change it.",
    "The Guide page no longer gets stuck when you scroll from the SMARTS Assistant box.",
    "Many sentences are shorter and clearer. Sample PDFs are now marked CONTOH - DATA FIKTIF, JANGAN DIPAKAI (sample, fictional data, do not use).",
  ],
  '3.19.1': [
    "Server data is now backed up every week, so it can be restored if the server fails.",
    "Privacy Policy: added that deleted data may remain in server backups for up to 14 days. You are therefore asked to agree once more.",
  ],
  '3.19.0': [
    "Check Code page and QR: some NIP and NPWP digits are now masked, because anyone holding the QR can open that page. PDFs you print from the app still show the full numbers.",
    "When the app hits a problem, its type and location in the code are sent to the developer automatically so it can be fixed sooner. Your data, name and account are not included.",
    "Work account sign-ups are limited per network, and part of the daily email quota is reserved for Forgot password, so fake sign-ups do not affect other users.",
    "The Privacy Policy has been updated to reflect these changes, so you are asked to agree once more.",
    "The Sample label is easier to read in light and dark themes.",
  ],
  '3.18.1': [
    "Sync: changes and deletions are no longer lost when the clock on one of your devices is set too far ahead.",
  ],
  '3.18.0': [
    "Reports › BA Reports: the new Recap button shows the quantity of goods per month, by tank or by company, and can be exported to Excel. The recap is calculated from BA Reports by BA-PFP date.",
  ],
  '3.17.2': [
    "Reference Regulations: PER-14/BC/2024 on testing goods samples at the BLBC was added, with a GitHub Copy.",
  ],
  '3.17.1': [
    "Reference Regulations: the seven newly added regulations now have a GitHub Copy. The Official Site link for PMK 9 of 2026 was corrected because the file on the previous site contained a different regulation.",
  ],
  '3.17.0': [
    "Quiz: four new mini games (Read the Tape, Sampling Points, Order the Steps, Guess the Term), 20 new knowledge questions, and three new kinds of calculation. The glossary has 14 more terms, and its groups are now in alphabetical order.",
    "Guide: a tank simulation with sliders showing how level and temperature affect the weight, and a correction flow for wrong sounding figures or BA Report contents.",
    "Reference Regulations: seven regulations added on import physical inspection, export duty, export levy and the customs laboratories (BLBC). The Guide now calls regulations a reference, not a basis.",
    "Calculator: Compact, Collapse all, Help and Clear are now one row of icon buttons.",
    "Settings › Account was rearranged: PIN first, then sync, with Sign out and Delete account at the very bottom. A name and NIP bound to the account appear as locked text, not as input fields.",
    "Fixes: the Auto-lock time no longer moves when the PIN is cancelled. The sign-in page fits one screen without scrolling. After the install prompt is closed, the app shows where to install later: Settings › App.",
    "Stiff wording in the Indonesian and English interface was improved.",
  ],
  '3.16.0': [
    "Finished sample reports for Work accounts: while the Sounding or BA Report list is still empty, samples from shore and ship tanks are shown, with the interpolation and fraction methods. Their PDFs can be opened and are marked CONTOH (sample) on every page. The data is fictional, is not saved, and can always be seen again from the Guide menu.",
    "For new users the Calculator now starts in Compact view, with an invitation to show hints when needed. The Fill Sample Data button is always visible. Nothing changes for existing users.",
    "The ? button at the top of the Calculator now offers three choices: hints for every field, sample data, or the Guide.",
    "Install App: on Android the \"installed\" message now appears only once, after the app is really on the device. Previously it appeared together with the \"installing\" message.",
    "Appearance: the Terms, Privacy Policy and Disclaimer in Settings are now folding cards with a small arrow instead of a triangle. The note on Check Code results was rearranged to be easier to read. The tank type choices are now written Tangki Darat and Tangki Kapal.",
  ],
  '3.15.1': [
    "Verification code and forgot password: if the server refuses because the reCAPTCHA check failed, the app now explains why and what to do. Bug reports can still be sent in that case.",
  ],
  '3.15.0': [
    "If the server refuses because the reCAPTCHA check failed (for example, blocked by the network), the app can still be used with the data on the device. The sync status shows On hold, and all changes are sent automatically once the check succeeds.",
  ],
  '3.14.2': [
    "Install App: the button now waits briefly for the browser and then opens its install dialog directly. Previously the manual instructions could appear too soon, or after an installation was cancelled.",
    "If the app is already installed, the button says so. The manual instructions, shown only when the browser cannot install automatically, are easier to read.",
  ],
  '3.14.1': [
    "Bug fix: tapping Save twice quickly could store the same Master Data or sounding twice. The second tap is now ignored until saving finishes.",
  ],
  '3.14.0': [
    "App authenticity check: requests to the server are now marked as coming from the genuine SMARTS app, using Firebase App Check and reCAPTCHA by Google. This helps prevent bots and server abuse. You do not need to do anything, and the app keeps working if a network blocks reCAPTCHA.",
    "Privacy Policy: added an explanation of reCAPTCHA and the data Google may process. Consent is requested once more because the content changed.",
  ],
  '3.13.0': [
    "Restoring a backup is safer: the file is checked and summarised first, then you choose Merge, Replace all, or close it without any change. Previously the Cancel button merged the data instead. Merging no longer overwrites newer data, and if a restore fails midway, the old data stays intact.",
    "The sign-in page appears faster: the form can be filled in right away while the account service loads in the background.",
    "More resilient: a lost connection to device storage is reopened automatically. If an unexpected error occurs or storage is full, the app tells you and offers a Report button.",
    "Forgot password: the reply and processing time are now the same for registered and unregistered emails, so it cannot be used to guess who has an account.",
    "Server rules: account records are limited to the kinds and sizes the app uses. Data access rules are now tested automatically with every update.",
    "Accessibility: pop-ups can be fully used with a keyboard and screen reader, the ? button in the Density step can be opened with the keyboard, heading order is tidier, and the contrast of some text is higher. Long messages stay longer so they can be read.",
    "Privacy Policy: added the 3 × 24 hour limit for fulfilling personal data requests (Law 27/2022) and an explanation of error records in bug reports. Consent is requested once more because the content changed.",
  ],
  '3.12.0': [
    "Calculator: step 2 now has a Ship tank option for ballast water, fuel, and ship cargo, including trim/list correction. The result can be saved and printed as a Calculation Report, but is not used in the BA Report.",
    "The Calculation Report has been redesigned to be clearer and tidier: final result, measurement data, calculation steps, and a note on its limits on a single page. It is used for both shore tanks and ship tanks.",
    "Tanks: just choose one in step 2; its number no longer has to be typed again when saving. New tanks and companies can be added directly from the Calculator.",
    "BA Report: choosing a goods type also fills in its physical form. There are 20 common examples of palm oil, palm kernel oil, and their derivatives that can be searched, changed, or saved to Master Data. Other names can still be typed freely.",
    "SMARTS Assistant: can explain how to use the app step by step, understands more everyday words, offers the closest topics when it has no answer, and the conversation can be cleared.",
    "Guide: a new SMARTS workflow at a glance section with raised illustrations, and the sampling point picture is now three-dimensional.",
    "Appearance: letter headings in Terms and Choose Office no longer cover the cards, the sync status is now a badge beside the title, the Check Document Code card no longer looks like a page header, and the add button shrinks to + when scrolling down.",
    "Update History shows the five newest versions first and can be searched by version number or word. The search box in Master Data appears from five entries.",
    "The Terms of Use, Privacy Policy, and Disclaimer are clearer, including document formats, the data controller, withdrawing consent, data breaches, and what the QR means. All three can now also be read on the Check Code page. Consent is requested once more because the text has changed.",
  ],
  '3.11.1': [
    "BA Report: the Physical Form / Colour / Odour field now has a hint to record the condition when the sample is taken. For goods that solidify at room temperature (e.g. RBD Palm Stearin), state the temperature, for example \"Liquid at ±55 °C, yellowish white, characteristic odour\".",
  ],
  '3.11.0': [
    "Calculator: the Table Method choice (Interpolation/Fraction) moved to step 3 Calibration Table Data, right above the fields it affects. When the method changes, the field that switches (next Calibration Table or Fraction Table) is briefly highlighted so the change is visible.",
    "The app opens lighter: rarely used menus (Master Data, BA Reports, Guide, Settings, account, sign-in) now load separately the first time they are opened. Code loaded at start dropped from about 800 KB to 420 KB. All menus still work offline.",
    "Accessibility: every field title is now linked to its field, so screen readers announce the field name and tapping the title focuses the field. The search box in the Data menu has a label, and the method choice is announced as a choice.",
    "Colour contrast raised for easier reading in bright sunlight: green notices, grey hint text and the dark-theme green now meet the WCAG AA readability standard.",
    "Server security: the Cloud Functions libraries are updated to the latest version, and the email library is updated to close several published vulnerabilities.",
    "Automated tests: every update is now tested automatically in Chrome, from 160 calculation tests, sign-in, saving a sounding, printing the Calculation Report, creating and printing a BA Report, Code Check and switching language to offline use, plus tests that the server rejects invalid input.",
  ],
  '3.10.0': [
    "Settings › Devices & Sessions: each other device now has a Sign out button, so you can sign out one device without signing out all of them. That device signs out and its data is erased once it is online. For a lost or stolen phone, still use Sign out the others and change your password.",
    "Document Authenticity Check is renamed Check Document Code, and the result now reads \"Registered in SMARTS — data matches\". A note always appears below the result: the QR and check code only confirm the document was made with SMARTS and its content is unchanged; the document only becomes official when signed by a Customs and Excise official or another authorised official, and the QR does not replace a signature, seal or stamp. The caption beside the QR in PDFs and the Calculation Report footer were updated too.",
    "Calculation Report code check page: the Rounding Used card can now be expanded to show the step-by-step rounding details, recalculated from the server data.",
    "BA Report code check page: each opening/closing sounding shows a link to its Calculation Report (when that report was printed before the BA).",
    "Calculation Report PDF: the space before Acknowledged by and the signature space now adapt to the rest of the page, so the bottom no longer looks mostly empty.",
    "Terms of Use clarified on the QR and check code (not a substitute for a seal or stamp); consent is requested once more.",
    "Reliability: damaged cloud data is skipped without stopping the sync of other data; server services check input more strictly and no longer reveal internal error details.",
    "Info: the © 2026 mark now sits with the developer's name instead of on a separate line.",
  ],
  '3.9.0': [
    "Calculator: the Guide and Clear buttons moved to the Compact view row, so the top bar only holds the online status and theme button (like the other menus) and the Sounding Calculator title is no longer cut off.",
    "Dropdowns (officers, witnesses, opening/closing soundings, tanks, language and more) now open as a picker sheet like Choose Office: large rows, a clear selected mark, notes such as \"already officer 1\" in small text, and a search box when there are many choices. Still light on phones.",
    "Rounding Details is tidier: the rounding rule appears under the title without empty space, and the sentence now reads \"Deciding digit 6 ≥ 5, rounded up to 49,7 °C\".",
    "Document Authenticity Check now opens inside the app. The back button (or the phone's Back button) closes it at once without reloading the app. The verification result has a new look: cards with coloured icons, and simplo/duplo/triplo and top/middle/bottom readings shown in aligned boxes.",
    "PDF: the verification QR is now in the top-right corner of the Calculation Report, the Physical Inspection BA and the Sampling BA, aligned with the letterhead and no longer in the middle of the content or near the signatures. The Calculation Report also shows how to check manually in the footer. The Field Conditions row always appears, showing \"-\" when empty.",
    "Export to Excel: one .xlsx file with Sounding, BA Reports and BA Tank Details sheets (replacing the sounding-only CSV). Numbers are stored as numbers so they can be summed right away.",
    "Sign-in: below the email field there is now a note on Work accounts (@kemenkeu.go.id email) and Public accounts (any email). The \"Employee\" account type is renamed \"Work\". In Settings, the account email moved to the Profile card.",
    "Quiz: 17 new questions on sounding, sampling and CPO.",
    "Terms, Privacy Policy and Disclaimer clarified: SMARTS results and explanations are never a binding basis, the QR is not an endorsement by DJBC, mentioning agency names and formats is not a sign of affiliation, and Feedback & Bug Report content is now listed in Privacy. Consent is asked once more.",
    "The message shown when the daily quota for sign-ups and code emails runs out is clearer, and the app Info shows the copyright.",
  ],
  '3.8.2': [
    "New: a Sync button (two circular arrows) on every Sounding and BA report card. It takes the latest data from Master Data: officer, service user, company, office, and tank data and table (the result is recalculated with that sounding's rounding). For a BA report, the latest data of the soundings it uses is taken too. Before saving, a list of everything that will change (old → new value) appears for confirmation. An orange dot on the button means newer data is available.",
    "Syncing a sounding used in a BA report can update that BA at the same time. After editing a sounding already in a BA, the notice now has a Sync button.",
    "Changing language now uses a true crossfade: the new view appears over the old one without the screen going blank or flickering, and without a full-screen blur that is heavy on phones. The language and theme selector pills keep sliding smoothly during the transition, and the dictionary starts loading as soon as a finger touches the language option.",
    "Sending Feedback & Bug Reports with photos now works directly from the app. All app email addresses are unified to smarts.noreply@gmail.com, including the developer contact in the Terms and Privacy.",
  ],
  '3.8.1': [
    "Lighter: the translation dictionary (about 300 KB) and the English/Chinese Glossary content are now loaded only when that language is used, so the app opens faster in Indonesian. Changing language stays smooth: the dictionary loads first, then the screen fades.",
    "Fixed: if a sounding is changed after being used in a BA report, a notice with an Open BA button now appears, and the BA form shows which soundings changed. Previously the BA silently kept the old numbers until the report was saved again.",
  ],
  '3.8.0': [
    "New: a Rounding Details box in the Calculator (tap Show). Each step is listed in order: formula, value before rounding, deciding digit, up or down, and the result, so surveyors and goods owners can follow where every number comes from.",
    "Settings › App › Rounding now has a step-by-step rounding example: API and Non-API options compared on sample data, with the KGM difference.",
    "Calculation Details and the Density change per °C explanation now start open. With Compact view on they close too, but can still be opened on their own without turning the switch off.",
    "BA Report: if an officer or witness changes in Master Data (for example grade or position), the BA form shows the differences and a Use the latest Master Data switch. On saving, the report and its tank sounding data are updated.",
    "BA Report: Add officer and Add witness buttons to create a new Sampling Officer 2 and Witness 2 right from the form.",
    "BA Report: the PEB/PIB number field now shows a sample entry and explains the 6-digit registration number with its date.",
    "Feedback & Bug Report: attach up to 3 photos or screenshots and send them straight to the developer with the Send button. The destination email is now smarts.noreply@gmail.com.",
    "Check Document Authenticity: a Paste code button. A link from the QR or text containing the code can also be pasted straight into the code field.",
    "Master Data forms that resume unsaved input now have a Clear button (or Restore when editing).",
    "The Disclaimer gains an \"Errors are possible\" item covering formulas, rounding, the guide, glossary and quiz, with how to report them. The Calculator and Guide show a short note with a Report button. Consent is asked once more.",
    "Smoother transitions: changing language and Compact view fade softly, switching light/dark theme spreads out from its button, short messages fade away, and folds open smoothly.",
    "Fixed: editing a BA report whose Officer 2 or Witness 2 was deleted from Master Data no longer removes that person from the report. Editing a sounding whose officer or service user was deleted no longer silently switches to someone else.",
  ],
  '3.7.3': [
    'Settings › Account: the Sign out button now has a color and an icon. Delete account has moved to the very bottom as small text with an explanation, so it is not mistaken for signing out.',
  ],
  '3.7.2': [
    'New: a Compact view switch in the Calculator for experienced users. Hint text and ? buttons are hidden; warnings and results stay visible. The choice is remembered on this device.',
    'The dot and comma rule is now a single sentence at the top of the Calculator that applies to every number box, instead of appearing in each box.',
    'Calculation Details in the Calculator now start hidden. Tap Show to see them.',
    'Fixed: on wide screens (computer or tablet), the contents of the Calculator step cards no longer stick to the card edges.',
  ],
  '3.7.1': [
    'Public accounts can now sign up and sign in with Google, with no password and no verification code. Employee accounts still use a work email and password.',
    'Sign up screen: Employee and Public are now two cards with icons that show the email required and the features included, so they no longer look like the Sign in and Sign up buttons.',
    'The "Your session has ended" message disappears by itself after 4 seconds.',
    'The Repeat Password field on the Sign up screen now has hint text.',
  ],
  '3.7.0': [
    'New: two account types, Employee and Public. Employees sign up with a @kemenkeu.go.id work email and use all features. Public users sign up with any email and go straight in without creating a PIN or entering a name and NIP.',
    'Public accounts have the Calculator, Guide, Quiz and Settings. Sounding data, BA Reports and Master Data are for Employee accounts only.',
    'Email verification at sign-up now uses a 6-digit code typed in the app instead of a link. The email is no longer held by the Ministry email quarantine.',
    'Forgot password also uses a 6-digit code: the new password is created right in the app, and other devices are signed out automatically.',
    'Sign in with Google has been removed. Existing accounts can create a password via "Forgot password?" on the Sign in screen. Accounts with an email other than @kemenkeu.go.id become Public accounts.',
  ],
  '3.6.0': [
    'New: work email verification in Settings › Account. Enter your @kemenkeu.go.id address, then type the 6-digit code sent to it. The email has no link, so it is not held by the Ministry email quarantine. Your account login email does not change.',
    'A verified work email is shown on the Account card with a green "verified" badge. One work email can be used by only one account.',
  ],
  '3.5.3': [
    'Calculator: all four steps are now open right away, so you can check earlier entries just by scrolling up. Any step can still be collapsed by tapping its title.',
    'The icons on each Calculator card are softly coloured again (blue, purple, amber, teal) so the steps are easy to tell apart without being distracting.',
    'The A–Z letter bar in Glossary and the office picker is tidier: only letters with entries are shown, letters have more room, and the active letter is marked with a small underline that no longer covers its neighbours.',
    'The letter bar now sticks right below the title bar with no gap, with a soft fade into the list below.',
    'Sign up with email: the Repeat Password field now also has an eye button to show the password you typed.',
  ],
  '3.5.2': [
    'A calmer, easier Calculator: step cards no longer stick to each other, and the different colours on each step were replaced by a single colour. A finished step is simply marked with a green tick.',
    'The Average boxes for liquid height and temperature are now plain grey instead of blue and pink.',
    'The date badge is back to a calendar style: weekday band on top, large date, and month below.',
    'A Sounding or BA Report whose data has changed now shows clearly how to fix it: the orange line "Data changed. Tap to reprint" makes a new PDF right away, and its PDF button is renamed "Reprint".',
  ],
  '3.5.1': [
    "Tidier Sounding cards: the date is no longer repeated (it is already on the badge at the left), and the measurement time moved into the row with liquid height and temperature, so it no longer collides with the check code. The method label (Interpolation/Fraction) was removed from the card; it is still in the Calculation Report and still searchable.",
    "The check code now has its own row at the bottom of Sounding and BA Report cards, easy to read and tap to copy. A code that is no longer valid is no longer struck through: its row turns orange and says \"Reprint needed\" (tap to copy the old code).",
    "BA Report cards: the date line that repeated the badge was removed to keep the card compact.",
    "A softer date badge (no dark band on top), so the top of the card feels less stiff.",
  ],
  '3.5.0': [
    'New: Product Types master data (Data Master › Product Types): name, physical form, and a density range with its temperature. One tap fills in examples for CPO, Olein, and Stearin.',
    'Calculator: pick a product type under Density to see the normal density range at the liquid temperature. It is only a comparison: the density used in the calculation is always the one you enter.',
    'BA Report: product names and physical forms from the master data appear as suggestions; choosing a product fills in its physical form when that field is still empty.',
    'A calmer Calculator: only the step you are filling in stays open; finished steps fold into one short coloured line with a tick. Explanations, the table picture, and the calculation details open only when tapped.',
    'Step numbers are no longer small numbered circles on the icons (which looked like notifications); they are now a small "Step 1 of 4" label above each title.',
    'Update History now follows the chosen language (Indonesian, English, 中文).',
  ],
  '3.4.0': [
    'New: Calibration Table per tank (Data Master › Tanks › Calibration table). No need to type the whole table: every sounding saved with a selected tank records the V1, V2, or fraction rows it used.',
    'Table rows can also be pasted from Excel (height column in cm, metres, or mm, guessed automatically), or taken at once from older soundings.',
    'Calculator: once a tank is selected and the liquid level is typed, V1, V2, and the fraction fill in by themselves when the row is in the table. Figures you type yourself are never overwritten; if they differ from the table, a warning appears.',
    'Rows whose volume does not increase from the previous row are marked red so typos are easy to find.',
  ],
  '3.3.2': [
    'Terms now follow the chosen language (Indonesian, English, 中文): the stacked pop-ups, the Terms list, and the tappable words in the Guide, the "?" explanations, and the Calculator.',
    'Practice is now available in English and Chinese, including the explanations.',
    'Practice: a Previous button to review answered questions, tappable progress dots (green correct, red wrong), and a Practice menu button to return to the list of practice types.',
    'The A–Z navigation in Terms and the office picker was redesigned: a horizontal A–Z strip that sticks above the list, tappable or draggable with a finger, with a large letter shown above the finger. Chinese is grouped by pinyin.',
    'Calculator: a number reader under the field being filled reads your figure back (thousands and decimals in different colours). When the typing is ambiguous, such as 12.345, just choose "thousands" or "decimal".',
    'The Liquid Level and Liquid Temperature columns now line up even when their headings wrap to two lines.',
    'Fix: a struck-through verification code ("Old code, reprint") now changes to the new code right after reprinting, without pulling the screen to reload. Server data that arrives while a sheet is open also shows as soon as the sheet is closed.',
    'Sounding and BA Report cards have a date badge on the left with the day name, because the day is often easier to remember than the date.',
    'Data Master redesigned: coloured cards with initials or icons, info rows with icons, and tank figures in number boxes. Your own profile is always at the top in a different colour.',
    'Data Backup now also stores the language, unsaved calculator entries, BA Report and Data Master drafts, Checklist ticks, and Practice scores. PIN and fingerprint are deliberately left out for security.',
    'Lighter search fields: smaller placeholder text and a magnifier icon.',
  ],
  '3.3.1': [
    'Fix: a PIN could not be created and "Not connected to the server yet" appeared while the phone was online.',
    'The Create PIN page now fits on one screen without scrolling.',
    'The developer email for Feedback & Bug Report was changed.',
  ],
  '3.3.0': [
    'The name and NIP first registered are now bound to the account email and cannot be changed. Rank, position, and office can still be changed.',
    'Your profile cannot be deleted from Data Master or switched to another officer. Other officers can still be added, changed, and deleted.',
    'Existing users are asked to confirm their name and NIP once before they are locked.',
    'Terms of Use, Privacy Policy, and Disclaimer strengthened: your rights over personal data, who can access it, how long it is kept, and the limits of liability. Consent is asked once more.',
    'Fix: the Interpolation/Fraction selector now slides to the option tapped. The same fix was applied in Feedback & Bug Report.',
    'Reference Regulations: every document has two download options, the official site and a GitHub copy. PER-27/BC/2024 and PER-8/BC/2025 added, plus links to the official seller of API standards.',
    'Reference Regulations: a list of standards other than API that are closer to CPO, including ISO 5555, ISO 6883, and FOSFA.',
    'Info: Check Document Authenticity now stands out on its own, and the other menu icons have different colours. The Palm Product Map link moved above the term search box.',
    'A more colourful Calculator: every section has its own icon and colour, and the liquid level and temperature fields are distinguished too.',
    'Login page: the box grows and shrinks smoothly when switching between Sign in and Register.',
    'Guide: terms inside the text can be tapped and open stacked pop-ups, just like in the Terms menu.',
    'Clearer rounding rule wording: rounded once per stage, 5 and above rounds up, below 5 rounds down.',
    'The "Open / Print" button on PDFs became "Open". PDFs can still be printed after opening.',
  ],
  '3.2.0': [
    'Density entry redesigned: first choose the temperature the density was measured at. If it comes from a laboratory at another temperature, the app corrects it to the liquid temperature right away.',
    'Fields that are easy to misread (calibration temperature, datum plate height, expansion coefficient, calibration table) now have a short note that reads your figure back.',
    'Fix: Signing out now returns straight to the login page without reloading first.',
    'Login page: consent moved below the form and shortened so it fits on one screen again. The "Your session has ended" message can be closed.',
    'Legal Basis became Reference Regulations: documents can be opened or downloaded, with their status, and it is made clear that they are references, not a guarantee.',
    'Terms: a new look with coloured groups, an A–Z index, a random term button, and many more terms.',
    'Practice: a much larger question bank, and a new Calculation type (type your own answer, with hints and worked steps).',
    'Choosing an office is now done from a list with search and an A–Z index.',
    'Data Master: the Customs Officers, Tanks, Companies, and Service Users choices use icons so they differ from the main tabs.',
    'Total counts on tabs are hidden. They can be shown again in Settings › App › Show data counts.',
    'Stiff wording fixed across the app; terms more common in English are written in English, e.g. valve, gauge hatch, and sounding tape.',
    'The Guide & Tutorial button in Settings was removed because there is now a Guide menu.',
  ],
  '3.1.0': [
    'Fix: a long empty space below short pages, e.g. Settings › Account, on phones using "Desktop site" mode.',
    'Term pop-ups: a level mark (L1, L2, …), a Copy button, term groups, and related terms. The "Close all" button stands out more and returns straight to the page.',
    'The Terms list is now in alphabetical order, and the Palm Product Map link moved above the search box.',
    'Calculation Formulas moved from Settings › Info to Guide section 6, together with the worked example.',
    'The version number and Check Update in Settings › Info are now joined in one capsule.',
  ],
  '3.0.0': [
    'New menu: Guide, with how to use the app, Terms (meanings of sounding, sampling, palm oil, quality, and document terms in stacked pop-ups), and Practice questions with explanations.',
    'Data Master is now in the Reports menu, together with Sounding and BA Report.',
    'Swipe left or right to switch menus. Moving between menus, sections, and pop-ups is now smoother.',
    'Fix: the phone Back button no longer exits the app straight away. Back closes the pop-up, then the form, then goes to Calculate; only after that does it exit.',
    'Sounding and BA report cards rearranged for easier reading.',
    'BA of Sample Taking: the base document can be Form 3D, PEB, or PIB; the two not used are struck through automatically.',
    'BA PDF file names are now just the BA number and verification code, without the time. Calculation Reports with a verification code also have no time.',
    'Office names follow one pattern: region first, then office type, e.g. "Banjarmasin · KPPBC Madya" and "Aceh · Kanwil".',
    'Login page: consent now includes a strengthened Disclaimer. Switching between Sign in and Register no longer changes the whole page, and entries are not lost.',
    'The Check Update button moved next to the version number in Settings › Info.',
    'Checklist: a reminder for temperature differences over 5 °C was added, and the density explanation was clarified.',
  ],
  '2.26.0': [
    'New: a "Sync all" button above the Reports tab list, shown when soundings or BA reports have not yet synced to the server. One tap sends everything at once instead of one by one.',
    'When data has been pending for 1 day or more, the same button is in the reminder box, so it does not appear twice.',
    'While syncing the button reads "Syncing…" and cannot be tapped again.',
  ],
  '2.25.0': [
    'A more compact connection badge in the top bar: when Online it is just a green dot without text, so the page title (e.g. Sounding Calculator) is not cut off. "Offline" or "Sending" still shows because it needs attention. Tap the dot for details.',
    'Sounding cards now show the liquid level and temperature (e.g. 8.245 mm · 31,5 °C), making it easier to tell the opening and closing soundings of the same tank apart.',
    'BA Report cards now always show the product and the means of transport; before, only when searching.',
  ],
  '2.24.0': [
    'New: a connection status badge in the top bar of every page. Green "Online", red "Offline", blinking yellow "Sending" while changes are being sent to the server. Tap the badge for details. On narrow screens only the coloured dot shows.',
    'New: the verification code on sounding and BA report cards (Reports tab) is copied with a single tap, without selecting the text and copying it by hand.',
    'This can be turned off in Settings › App › Display › "Copy verification code with one tap"; when off, the code can be selected and copied by hand as before.',
  ],
  '2.23.0': [
    'The office list now follows PMK 58/2026: 22 Regional Offices with new names (e.g. Kanwil Riau and West Sumatra, Kanwil Central and South Kalimantan), 3 KPU, and 108 KPPBC of Madya or Pratama class, e.g. "Belawan · KPPBC Madya".',
    'New offices: KPPBC Selat Panjang, Serang, Pekalongan, and Mamuju, plus Kanwil Special Region of Yogyakarta and Central Java II and Kanwil East Nusa Tenggara.',
    'Changed offices: Teluk Bayur became Padang, Sidoarjo became Surabaya, Sintete became Singkawang, Pantoloan became Palu. Officer profiles at those offices move automatically to the replacement office; Surabaya, Singkawang, and Palu keep the BA number code of the old office.',
    'Office name spellings adjusted: Kualanamu, Tanjungpinang, Pangkalpinang, Palangka Raya.',
    'New: 27 service units of the Customs and Excise Laboratory Centre, e.g. "Lab BC Gresik · Satpel BLBC Surabaya". Their letterhead shows the parent BLBC.',
    'Reports already made keep the office name from when they were made.',
    'A more compact login page: the long text at the top was replaced by two small labels, "Synced in the cloud" and "Works offline"; Check Document Authenticity and Install App are now one stacked card so their labels are not cut off.',
  ],
  '2.22.0': [
    'The office list now includes DJBC units other than KPU and KPPBC: 20 Regional Offices, 3 Customs and Excise Laboratory Centres (Jakarta, Medan, Surabaya), 6 Operational Fleet Bases, and the Secretariat of the Directorate General and 12 Directorates at Head Office.',
    'The letterhead for those units sits directly under the Directorate General of Customs and Excise. Their BA number is typed by hand because there is no unit code yet.',
    'In the office list these units show by name only, e.g. "Kanwil Jawa Timur I", "BLBC Jakarta", "Direktorat Teknis Kepabeanan".',
  ],
  '2.21.0': [
    'New accounts: after the required PIN is created, the app offers fingerprint / Face ID (can be skipped). The PIN and profile pages are marked Step 1 and 2.',
    'New: Weather and Field Notes (optional) when saving a sounding, e.g. strong wind or no pumping. Printed in the Calculation Report as Field Conditions and shown on the authenticity check page.',
    'My Profile rearranged: an initials circle, name and position at the top, NIP, rank, and office in a tidy list. Change the main officer from a list instead of a large select box.',
    'The light/dark theme button is now in the top bar of every page, for a quick switch in glare on top of a tank or during night soundings.',
    'Reminder notifications can be turned off again from Settings › Account (before, once on they could not be turned off).',
    'Sounding cards in the Reports tab no longer show the officer name; the date lines up with the verification code.',
    'Calculation Formulas show right away without opening, the word "Active" on the BA Report PIN was removed (the PIN is required anyway), and the Theme choice got a label.',
    'Login page: the Install App button is now always visible next to Check Document Authenticity, also on short phone screens.',
  ],
  '2.20.0': [
    'Sounding and BA report cards not yet synced to the server are now yellow with a "Not synced" mark, and return to normal once sent.',
    'Settings is split into three parts: Account, App, and Info, so there is no long scrolling.',
    'New: Update History (this page) with the changes in every version since the start.',
    'New: Feedback & Bug Report, sent by email to the developer or as a GitHub issue.',
    'New: Delete account, by retyping the account email, the password or Google account, then the PIN or device biometrics.',
    'About SMARTS rearranged and separated from Legal Basis; Terms, Privacy, and Disclaimer grouped on their own.',
    'The Checklist and Fill Sample Data buttons in the Calculate tab now share one style, so neither looks active.',
    '"Forgot PIN?" in Settings is now a small link under the Change PIN button, not a stacked button.',
    'Only one biometric name is shown, matching the device: Face ID or Touch ID on iPhone, fingerprint on Android, Windows Hello on Windows.',
  ],
  '2.19.1': [
    'Google sign-in guidance on iPhone (the app installed on the home screen) and in in-app browsers of other apps (WhatsApp, Instagram, etc.): use email & password or open in Safari/Chrome.',
  ],
  '2.19.0': [
    'Sign in with a Google account.',
    'Device biometrics (fingerprint, Face ID, or Touch ID) as a replacement for the BA Report PIN and the app lock, set per device.',
    'A framed language button in the top bar; the login page still fits on one screen.',
  ],
  '2.18.1': [
    'The login page fits on one screen also when "Desktop site" is on.',
    'Language choice next to the version number; the offline note is shown again.',
    'Consent to the Terms of Use and Privacy Policy when signing in.',
  ],
  '2.18.0': [
    'The BA Report form has a help button (?) on every field.',
    'Pictures of the tank contents before and after loading, a character count for Form 3D, and a Guide button.',
  ],
  '2.17.2': ['The language choice on the login page moved to the top bar, always visible without scrolling.'],
  '2.17.1': [
    'A more compact login page; language choice and version became small text at the bottom of the screen.',
    'The Register tab fits on one screen.',
  ],
  '2.17.0': [
    'A more compact result bar in the calculator.',
    'One-screen login with language and version choice.',
    'Check Document Authenticity button.',
    'New accounts must create a PIN.',
  ],
  '2.16.1': [
    'Cards in the Reports tab tidied: officer name on its own line, BA number on one full line.',
    'Product and means of transport shown when searching.',
  ],
  '2.16.0': [
    'Calibration table labels aligned; a close button on every notification.',
    'Interactive markers on the tank illustration.',
    'Bottom navigation with icons only; larger page headers.',
    'DJBC office data made fixed (updated through app updates).',
  ],
  '2.15.0': [
    'Check Update button in Settings.',
    'Display language choice: Indonesian, English, and Chinese (PDF documents stay in Indonesian).',
  ],
  '2.14.2': ['The Checklist became a button on the left of the Calculate tab; title case for Checklist and Fill Sample Data.'],
  '2.14.1': ['Icons tidied (Calculate, Reports, Master, Settings, and buttons), with dedicated icons for warnings, checklist, sample data, CSV export, and restore.'],
  '2.14.0': [
    'Practice mode with sample data.',
    'An explanation for every input field (? button).',
    'Field checklist and density correction to the liquid temperature.',
    'Next-step hints after a sounding is saved.',
    'Warnings for misreading the calibration table and for mistyped thousand separators.',
  ],
  '2.13.0': [
    'Passwords of at least 8 characters with upper case, lower case, a number, and a symbol.',
    'Devices & sessions: sign out of all devices; changing the password also signs other devices out.',
    'Lock the app with the PIN after it is left for 1, 5, or 15 minutes.',
    'Rounding choices marked API MPMS or Non-API with their basis.',
    'Extra protection: Content-Security-Policy and checks on backup file contents.',
  ],
  '2.12.0': [
    '6-digit PIN when creating, changing, and deleting BA reports (printing needs no PIN).',
    'Create/change the PIN in Settings; recreate it with the account password if forgotten; 5 wrong tries lock it for 5 minutes.',
    'The PIN works on every device with the same account.',
    'Fix: changing the password and signing in no longer fail when phone storage is slow (DB_TIMEOUT).',
  ],
  '2.11.0': [
    'Change password in Settings, with a reset link by email if the current password is forgotten.',
    'The Guide Assistant answers how to change the password.',
  ],
  '2.10.0': [
    'Phone layout tidied: MT above KGM, time zone, officer/witness 2, Form 3D, and the Master tab rearranged.',
    'Suggestions for means of transport, product, and physical form from earlier reports.',
    'Verification page: Check another code and Print PDF buttons.',
    'The verification code shows on cards and can be searched.',
    'Automatic BA numbers following each office\'s KBC/KPU unit code.',
    'Reminders for unsynced data on day 1, 3, and 7.',
    'Fix: dark mode button contrast and buttons covering the BA form.',
  ],
  '2.9.0': [
    'BA numbers centralised on the server so there are no duplicate numbers.',
    'QR status "changed" or "cancelled" when a report is changed or deleted.',
    'Rounding rules shown on the QR page; a disclaimer was added.',
    'Fix: buttons that could be tapped twice.',
  ],
  '2.8.0': [
    'BA of Sample Taking: NIP under the officer name, position under the witness name, larger signature space.',
    'Officer 2 / Witness 2 cannot be the same as the first.',
    'The Physical Inspection BA QR is on page 1.',
    'Tank correction factor rounded to 5 decimals (API MPMS 12.1.1).',
    'Guide: legal basis & standards, the meaning of the *) mark, and Continuation Sheets.',
  ],
  '2.7.1': [
    'Guide to sampling vegetable oils & fats under PER-24/BC/2024, with a sampling point depth calculator.',
    'PER-24/BC/2024 added to the legal basis; 5 new sampling topics in the Assistant.',
  ],
  '2.7.0': [
    'SMARTS logo and splash screen, page transitions, capsule-style navigation.',
    'Offline question-and-answer Assistant in the Guide.',
    'BA of Sample Taking follows the PER-24/BC/2024 point 3.7 format.',
    'Fix: the display shrinking when Chrome uses "Desktop site".',
  ],
  '2.6.0': [
    'Physical Inspection BA following Appendix II letter D of PER-11/BC/2023.',
    'Authenticity verification QR on both BAs.',
    'BA Report drafts and the Master form are saved automatically.',
    'Fix: the add button adding twice.',
  ],
  '2.5.1': [
    'Unreasonable data is blocked (reversed table volumes, negative values, negative results).',
    'Warnings when the level difference is > 3 mm, the temperature difference > 5 °C, or a value is unusual.',
  ],
  '2.5.0': [
    'Authenticity verification QR for the Calculation Report: the code is checked against the server and anyone can open it without an account.',
    'Offline fallback: when not yet connected, the QR holds the data and is marked unverified.',
  ],
  '2.4.0': ['The Calculation Report QR links to the full web version of the report.'],
  '2.3.0': ['The app was renamed SMARTS (Sounding Mobile Apps Report & Sampling).'],
  '2.2.9': ['Larger text; Field Data in two columns.'],
  '2.2.8': ['The officer email is included in the QR; every verified email may sign in.'],
  '2.2.7': ['Fix: the close button on the install prompt always works.'],
  '2.2.6': ['The install prompt was redesigned.'],
  '2.2.5': ['The office choice is sorted alphabetically without grouping by Regional Office.'],
  '2.2.4': ['Install app button on the login and welcome screens.'],
  '2.2.3': ['Diagnosis of the cause when server access is refused.'],
  '2.2.2': ['Errors sending the verification email are shown.'],
  '2.2.1': ['Sign-in and sync across devices enabled.'],
  '2.2.0': ['Account sign-in and data sync to the cloud (Firebase).'],
  '2.1.0': [
    '3D tank illustration in the calculator.',
    'DJBC office data, a Guide page, and instructions for installing the app.',
  ],
  '2.0.0': [
    'First release of the web app (PWA): an offline sounding calculator.',
    'Calculation Report, Physical Inspection BA, and Sample Taking BA as PDF.',
  ],
};
