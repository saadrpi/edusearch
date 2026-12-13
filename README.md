# EduSearch

A search website for choosing Bangladeshi private universities and subjects by tuition fee.

- Enter SSC and HSC GPA to apply each university's own published result-based waiver (rules and sources in `waivers.js`)
- Filter programmes by subject, fee range, city and area
- See what each subject costs across universities
- Compare up to three universities side by side
- English and বাংলা interface

Plain HTML, CSS and JavaScript with no build step: open `index.html` in a browser, or serve the folder with any static host such as GitHub Pages.

## Data

- `data.js`: universities and programme fees. Each programme is `[subjectCode, totalCredits, totalFeeBDT, kind, sourceUrl?]`, where `kind` is `t` (total published on the university's website), `r` (official per-credit rate × credits) or `e` (offered, but no fee published: fee is null and the programme is not listed). `feeSrc` and `feeNote` record each university's fee page and caveats.
- `waivers.js`: each university's published SSC/HSC result-based waiver rules, with source links.
- `i18n.js`: interface text in English and Bangla.

Figures were collected from official university websites in December 2026. Fees and waivers change every intake, so check the linked pages before relying on them.
