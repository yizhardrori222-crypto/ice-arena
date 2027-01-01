# זירת הרובוטים

משחק קרבות תלת־ממדי בדפדפן, עם דמויות, מפלצות וכוחות מיוחדים. עדיין בפיתוח.

**לשחק:** https://yizhardrori222-crypto.github.io/ice-arena/

הרצה: `python3 -m http.server 8080` ואז לפתוח את http://localhost:8080

- `index.html`: המשחק עצמו, הממשק והלווייתן
- `chars/`: הדמויות
- `wolf/`, `medusa/`, `priest/`, `grave/`, `grd/`, `ice/` (מלכת הקרח) וקובצי `*-model.js`: מפלצות וכוחות
- `moves.js`: תנועות, `audio.js`: צלילים, `tex.js`: טקסטורות, `pics.js`: תמונות לתפריט

- `models/`: דפי המודלים המקוריים: `new-fighters` (13 לוחמים), `guardian` (השומר), `phoenix` (פיניקס), `dawn-whale` (לווייתן השחר)
- `images/`: תמונות הדמויות והכוחות כקבצים נפרדים
- `IDEAS.md`: לוחמים, כוחות ומה נשאר להכניס

המשחק עצמו לא משתמש ב-`models/` וב-`images/`. הם כאן להמשך הפיתוח.

three.js, three-vrm והגופנים נטענים מהרשת, ולכן צריך חיבור לאינטרנט.

קרדיטים: הדמויות הן דמויות לדוגמה של VRoid (CC0), התנועות מ-Mesh2Motion (CC0), הצלילים מהקלטות CC0, והסימנים המצריים מ-Noto Sans Egyptian Hieroglyphs (SIL OFL 1.1).
