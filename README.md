# EduSearch

A search website for choosing Bangladeshi private universities and subjects by tuition fee.

- Enter SSC and HSC GPA to apply each university's own published result-based waiver (rules and sources in `waivers.js`)
- Filter programmes by subject, fee range, city and area
- See what each subject costs across universities
- Compare up to three universities side by side
- English and বাংলা interface

Plain HTML, CSS and JavaScript with no build step: open `index.html` in a browser, or serve the folder with any static host such as GitHub Pages.

## Data

All universities and fees live in `data.js`. Each programme is `[subjectCode, totalCredits, totalFeeBDT]`.
The fees are approximate estimates for planning and must be checked against each university's official fee page.
Interface text for both languages lives in `i18n.js`.
