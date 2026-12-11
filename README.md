
<div align="center">
   <img src="Images/Icons/icon.svg" alt="Logo" width="120">
   <h1>Ali Haydar Sucu</h1>
   <p>Computer Engineering Student | Embedded & AI Enthusiast</p>
</div>

- [Project Overview](#project-overview)
- [Features](#features)
- [Photos Gallery](#photos-gallery)
- [CV Generation](#cv-generation)
- [Tech & Structure](#tech--structure)
- [Responsive Design](#responsive-design)
- [Getting Started](#getting-started)
- [Contact](#contact)


## Project Overview

This repository contains my personal portfolio website, featuring a fully automated CV generation system and bilingual content. The site is designed for professional presentation with a modern, responsive UI and seamless English/Turkish support.


## Logo

The mark is a **lambda** with an orange pulse: a navy (or light) Λ over a heartbeat-style heading line, used as both app icon and wordmark companion.

- `Images/Icons/icon.svg` — app icon with circular field, used as the favicon and apple-touch icon
- `Images/Icons/icon-mark.svg` — transparent mark for the header on light backgrounds
- `Images/Icons/icon-mark-dark.svg` — transparent mark for the header on dark backgrounds
- `Images/Icons/logo-lockup.svg` — horizontal lockup for light backgrounds
- `Images/Icons/logo-lockup-dark.svg` — horizontal lockup for dark backgrounds


## Features

- **Bilingual Website**: Every page exists in English and Turkish (`index`/`tr`, `skills`/`yetenekler`, `projects`/`projeler`, `experience`/`deneyim`, `photos`/`fotograflar`), with a language switch in the header.
- **Responsive Design**: Grid-based layouts, hamburger navigation on small screens, and breakpoints at roughly 1180px, 920px, 720px and 420px.
- **Dark/Light Mode**: Automatic system detection and manual toggle, with persistent user preference.
- **Modern UI/UX**: Accessible, semantic HTML, ARIA labels, and visually appealing design.
- **Automated CV Generation**: LaTeX-based, ATS-optimized, Oxford-style CV, auto-built and versioned via GitHub Actions.
- **Photos Gallery**: Interactive photo gallery with search, category filtering, pagination (10 items/page), lightbox viewer with keyboard navigation, and bilingual support.
- **Clean URLs**: GitHub Pages serves `projects.html` at `/projects` on its own, so links use extensionless paths. Old `/hakkimda` links forward to `/tr` through `hakkimda.html`.
- **Social & SEO**: Open Graph, Twitter Card, and SEO meta tags; social links including Chess.com, LinkedIn, GitHub.

---

## Photos Gallery

- **Photo Storage**: Photos live in `/Images/Uploads/Photos/` (with thumbnails in `thumbs/`) and are listed in `/data/photos.json`.
- **Data Structure**: JSON file contains bilingual metadata (titles, descriptions) with category tags and filenames.
- **Features**:
  - **Search**: Real-time search by title, description, or category tag
  - **Category Filtering**: Filter photos by tags (Flag, Landscape, Cat, Building, etc.) with bilingual labels
  - **Pagination**: 10 photos per page with next/previous navigation and page number buttons
  - **Lightbox Viewer**: Fixed-position modal with 80% zoom level, smooth animations, and keyboard navigation (Arrow keys, Escape)
  - **Scroll Lock**: Page scrolling is disabled when lightbox is open for better UX
  - **Responsive Grid**: Adaptive layout with 280px tile height on desktop, 200px on mobile
- **Multilingual UI**: All gallery labels (search, filters, pagination) are translated to English and Turkish
- **Clean URLs**: Gallery accessible via `/photos` (EN) and `/fotograflar` (TR), with language-specific navigation

---

## CV Generation

- **LaTeX Engine**: CV is written in LaTeX (`cv/cv.tex`) and built with LuaLaTeX.
- **Automation**: A GitHub Actions workflow rebuilds the CV whenever `cv/` changes on the `v3` branch, saves it as `Assets/AliHaydarSucu_CV_DD_MM_YYYY.pdf`, and updates the download link in `index.html` and `tr.html`.
- **ATS-Optimized**: Layout and content are designed for applicant tracking systems.
- **Downloadable**: Latest CV is always available for download on the site.

---


## Tech & Structure

<details>
<summary>🛠️ Technology Stack & 📁 Project Structure (click to expand)</summary>
<br>
<div align="center">
   <img src="https://skillicons.dev/icons?i=html,css,js,latex,githubactions" alt="Skill Icons" height="40">
</div>

<br>

**Frontend:** HTML5, CSS3 (Flexbox/Grid), JavaScript (ES6+), Font Awesome 6<br>
**Automation:** GitHub Actions (CV workflow)<br>
**Other:** LaTeX (LuaLaTeX)<br>
**Hosting:** Static site on GitHub Pages, deployed from the `v3` branch. There is no server in production; the only backend is the optional local admin server below.

```text
.
├── .github/workflows/         # CV automation
│   └── generate-cv.yml        # CV generation
├── Assets/                    # Generated CV PDFs
├── cv/                        # CV source files (LaTeX)
├── data/                      # Gallery data
│   └── photos.json            # Photo metadata (bilingual)
├── Images/                    # Icons, profile, project images, uploaded photos
├── Screenshots/               # README screenshots
├── index.html, tr.html        # Home (EN / TR)
├── skills.html, yetenekler.html
├── projects.html, projeler.html
├── experience.html, deneyim.html
├── photos.html, fotograflar.html
├── hakkimda.html              # Redirects old /hakkimda links to /tr
├── 404.html                   # Not-found page
├── admin.html, yonetim.html   # Local admin panel (EN / TR), not usable on Pages
├── style.css                  # Main stylesheet
├── script.js                  # Main JavaScript (UI, navigation, theme)
├── photos.js                  # Photos gallery (search, filter, pagination, lightbox)
├── admin-panel.js             # Admin panel front end
├── admin-server.js            # Local admin API server (Express)
├── PRODUCT.md, DESIGN.md      # Audience and design notes
└── sitemap.xml, robots.txt
```
</details>

<details>
<summary>🖼️ Visual Showcase (click to expand)</summary>

<div align="center">
   <h3>Desktop View (Dark Mode)</h3>
   <img src="Screenshots/desktop-home.png" alt="Desktop Homepage" width="90%">
   <p>Homepage on Desktop</p>
   <h3>Mobile Views</h3>
   <table>
      <tr>
         <td align="center">
            <img src="Screenshots/mobile-experience-dark.png" alt="Mobile Experience (Dark Mode) Page" width="200">
            <p>Experience (Dark Mode)</p>
         </td>
         <td align="center">
            <img src="Screenshots/mobile-projects-light.png" alt="Mobile Projects (Light Mode) Page" width="200">
            <p>Projects (Light Mode)</p>
         </td>
         <td align="center">
            <img src="Screenshots/mobile-skills-dark.png" alt="Mobile Skills (Dark Mode) Page" width="200">
            <p>Skills (Dark Mode)</p>
         </td>
      </tr>
   </table>
</div>
</details>

## Responsive Design

- **Grid Layouts**: Home and content pages use adaptive grid layouts (3-col, 2-col, 1-col) based on breakpoints.
- **Hamburger Menu**: Navigation switches to a mobile menu below 920px, with the logo on the left and the menu button on the right.
- **Mobile Optimizations**: Touch targets, font scaling, and single-column layouts for small screens.

---

## Getting Started

### Prerequisites

- Modern web browser
- GitHub account (for development)
- Node.js (for local admin server)
- LaTeX distribution (for local CV generation)

### Local Development

1. Clone the repository:
   ```bash
   git clone https://github.com/alihaydarsucu/alihaydarsucu.github.io.git
   ```
2. Serve the folder with any static server so that root-relative paths work, for example:
   ```bash
   python3 -m http.server 8000
   ```
   Then open `http://localhost:8000`. Extensionless URLs such as `/projects` only work on GitHub Pages; locally use `/projects.html`.

### Local Admin Panel

The admin panel adds, edits and removes gallery photos by writing to `data/photos.json` and `Images/Uploads/Photos/`. It runs only on your machine and only listens on `127.0.0.1`.

```bash
npm install
npm run admin
```

Open `http://localhost:8787/admin` (or `/yonetim` for Turkish), then commit and push the changed files.

### Building the CV Locally

1. Install a full LaTeX distribution (e.g., TeX Live)
2. Navigate to the `cv` directory
3. Run:
   ```bash
   lualatex cv.tex
   ```
4. The compiled PDF will be available as `cv.pdf` in the `cv` directory

---

## Contact

- GitHub: [@alihaydarsucu](https://github.com/alihaydarsucu)
- Email: [alihaydarsucu@gmail.com](mailto:alihaydarsucu@gmail.com)
- LinkedIn: [ali-haydar-sucu](https://linkedin.com/in/ali-haydar-sucu)
- Website: [alihaydarsucu.github.io](https://alihaydarsucu.github.io)

---

<div align="center">
  Made with ❤️ by Ali Haydar Sucu
</div>


