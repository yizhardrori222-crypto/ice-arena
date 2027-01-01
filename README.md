# זירת הרובוטים

משחק קרבות תלת־ממדי בדפדפן, עם דמויות, מפלצות וכוחות מיוחדים. עדיין בפיתוח.

הרצה: `python3 -m http.server 8080` ואז לפתוח את http://localhost:8080

- `index.html`: המשחק עצמו, הממשק והלווייתן
- `chars/`: הדמויות
- `wolf/`, `medusa/`, `priest/`, `grave/`, `grd/` וקובצי `*-model.js`: מפלצות וכוחות
- `moves.js`: תנועות, `audio.js`: צלילים, `tex.js`: טקסטורות, `pics.js`: תמונות לתפריט

three.js, three-vrm והגופנים נטענים מהרשת, ולכן צריך חיבור לאינטרנט.

מקור: https://claude.ai/artifact/3zg3Ud1qC78QR3fxW1Gdnb (גרסה 1798830358-462a)
