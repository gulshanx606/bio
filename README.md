# Gulshan Kumar — Data Engineer Portfolio

A premium, modern, fully responsive Data Engineer portfolio website with a luxury dark red-black theme.

## Tech Stack
- HTML5, CSS3, Bootstrap 5
- Vanilla JavaScript (no frameworks)
- GitHub Pages compatible

## Setup

1. Open `index.html` in a browser (requires a local server for JSON loading)
2. Use VS Code Live Server, Python's `http.server`, or similar

```bash
# Quick local server
python3 -m http.server 8080
# Then visit: http://localhost:8080
```

## Customize

All portfolio content is driven from **`data/resume.json`** — edit that file to update name, experience, projects, skills, and certifications.

## Admin Panel

Visit `/admin.html` (hidden link in footer). Default password: **`gk_admin_2024`**

Features:
- Edit all resume fields via a clean UI
- Live preview of changes
- Export updated `resume.json`
- Download PDF / TXT resume

## File Structure

```
/
├── index.html              Main portfolio page
├── admin.html              Hidden admin panel
├── css/style.css           Premium dark theme CSS
├── js/
│   ├── app.js              Animations, scroll, typing, counters
│   ├── resume-renderer.js  JSON → DOM rendering
│   ├── pdf-generator.js    PDF/TXT export
│   └── admin.js            Admin panel logic
├── data/
│   └── resume.json         All portfolio content
└── assets/
    ├── images/profile.PNG  Profile photo
    └── documents/          Resume PDF/DOCX files
```

## GitHub Pages Deployment

1. Push repo to GitHub
2. Go to Settings → Pages → Deploy from branch (main / root)
3. Your portfolio is live at `https://username.github.io/repo-name/`

## Color Palette

| Variable | Color | Use |
|----------|-------|-----|
| `#050505` | Background | Page background |
| `#0D0D0D` | Card BG | Glass cards |
| `#FF2B2B` | Red Primary | Accents, glows |
| `#8B0000` | Red Secondary | Gradients |
| `#FFFFFF` | Text Primary | Headings |
| `#B5B5B5` | Text Secondary | Body text |
