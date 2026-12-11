# CV Generation

`cv.tex` is the LaTeX source of the full CV linked from the site's "Download CV" buttons. It builds to two A4 pages with LuaLaTeX and the Carlito font, and its PDF title, author, subject and keywords are set through `\hypersetup`.

## Automatic builds

`.github/workflows/generate-cv.yml` runs when files in `cv/` change on `v3` (push or pull request), or by hand from the Actions tab. It:

1. builds `cv.tex` twice with `lualatex`;
2. checks the text layer (`Türkiye`, `Yıldırım`, `AYBÜ`, `Göksu`, `MİMCE`) and the PDF itself: A4 page size, a filled title, at most three pages;
3. replaces the old copy with `Assets/AliHaydarSucu_CV_DD_MM_YYYY.pdf`, points the download buttons in `index.html` and `tr.html` to it, and commits both (on push only, not on pull requests).

The date in the file name shows when the CV was last rebuilt; a link shared elsewhere stops working after the next rebuild, so share the site rather than the PDF.

## Manual build

```bash
sudo apt-get install fonts-crosextra-carlito texlive-latex-extra texlive-fonts-recommended texlive-fonts-extra texlive-luatex poppler-utils
cd cv
lualatex cv.tex
lualatex cv.tex
pdfinfo cv.pdf   # expect A4 (595 x 842 pts), Title "Ali Haydar Sucu - CV", 2 pages
```
