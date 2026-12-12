Local font files go here (.woff2 / .woff / .ttf).

Right now the app loads the Inter font from Google Fonts, so this folder is optional.
To self-host a font:
1. Download Inter from https://rsms.me/inter/ or https://fonts.google.com/specimen/Inter
2. Copy the .woff2 files into this folder
3. Add to css/style.css:
   @font-face { font-family: 'Inter'; src: url('../fonts/Inter-Regular.woff2') format('woff2'); font-weight: 400; font-display: swap; }
