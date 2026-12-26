# מחברת טיולים

אתר סטטי ב-GitHub Pages: https://charlytaib.github.io/tiulim/

- `index.html` – עמוד המחברת (נבנה אוטומטית).
- `<slug>/index.html` – עמוד מסלול: ניווט לנקודת ההתחלה (Waze / Google / Apple) ומפה עם מיקום עצמי.
- `assets/` – קוד ועיצוב משותפים (Leaflet, route.js, route.css, אייקונים).
- `src/routes/<slug>.json` – קובץ המקור של כל מסלול (טקסטים, נקודת התחלה, תוואי).
- `src/build.py` – בונה את כל העמודים: `python3 src/build.py rows.json`
  (rows.json = הגיליון "אינדקס טיולים", לשונית "מסלולים", עמודות A–M).

לא לערוך ידנית את הקבצים שנבנים (`index.html`, `routes.json`, `<slug>/index.html`) – עורכים את `src/` ובונים מחדש.
