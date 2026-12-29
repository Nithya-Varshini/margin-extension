MARGIN
Don't lose the things worth remembering.

RUN IT ON YOUR COMPUTER
1. Unzip this folder somewhere you will keep it. Chrome runs Margin from here, so do not delete it.
2. In Chrome, open  chrome://extensions
3. Turn on "Developer mode" (top right).
4. Click "Load unpacked" and choose the "margin-extension" folder (the one with manifest.json in it).
5. The setup page opens. Pick a look, allow Margin on websites, and name your first book.
6. Click the puzzle icon in the toolbar and pin Margin.
Needs Chrome 116 or newer. Pages that were open before you installed may need a reload.

USE IT
- Select text on a page. Click Save, or a flag to save and flag it in one go.
- Click the Margin icon, or press Alt+M, for the sidebar. Alt+S saves the selection.
- In the sidebar, press Screenshot, then click a section of the page or drag a box.
- In a book's ... menu, Download as PDF. Chrome briefly says Margin is debugging the browser:
  that is how the file is made. If a print window opens instead, choose "Save as PDF".
  The mark at the foot of each page opens that book in Margin.
- Click under a clip to write a note. Select words in a clip to underline them.
- In a book, drag a clip by its top line, or use its ... menu.
- Click the page title on a clip to go back to where you found it.

YOUR DATA
Everything stays in this browser on this computer. Nothing is sent anywhere.
Removing Margin from Chrome deletes your clips, so use Settings > Export backup.

FILES
manifest.json   what Chrome reads first
background.js   opens the sidebar, saves clips, returns to sources
content.js/css  the Save bar, flags and highlights on web pages
panel.*         the sidebar
app.*           the full page: books, search, settings, setup
cards.js        the clip card (note, underline, flag, menu)
ui.js, ui.css   shared pieces and the four themes
db.js           the local database and backup
print.js        lays out a book for saving as PDF
After changing a file, press the reload arrow on Margin's card in chrome://extensions.

Fonts: Outfit and Gochi Hand, both under the SIL Open Font License (see the fonts folder).
