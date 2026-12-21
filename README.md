# Brandon's Rentals website

Live at https://gabe-oceansidetech.github.io/brandons-rentals-site/

- `index.html` is the whole site (homes, how renting works, apply, repairs, FAQ, contact).
- The **Request a repair** form is drawn live from the tenant Google Form through the
  "form reader" web app in the Repair log's Apps Script (`FORM_READER_URL` in index.html).
  Edit the Google Form and the site follows within about 5 minutes. Answers are posted to the
  real Google Form, so the sheet, emails and alerts all still run.
- If the form reader can't be reached, the site shows a button to the normal Google Form.
