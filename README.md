<h1 align="center">Nikhil Meshram — Personal Portfolio</h1>

<p align="center">
  <strong>Computer Science Student &amp; Web Developer</strong><br>
  Minimal, monochrome, Apple-inspired personal profile built with zero dependencies for instant loading on GitHub Pages.
</p>

<p align="center">
  <a href="https://nikhilmeshram2006.github.io/">
    <img src="https://img.shields.io/badge/Live%20Site-nikhilmeshram2006.github.io-111111?style=for-the-badge" alt="Live Site">
  </a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/HTML5-1d1d1f?style=flat-square&logo=html5&logoColor=white" alt="HTML5">
  <img src="https://img.shields.io/badge/CSS3-1d1d1f?style=flat-square&logo=css3&logoColor=white" alt="CSS3">
  <img src="https://img.shields.io/badge/JavaScript-1d1d1f?style=flat-square&logo=javascript&logoColor=white" alt="JavaScript">
  <img src="https://img.shields.io/badge/WebGL2-1d1d1f?style=flat-square&logo=webgl&logoColor=white" alt="WebGL2">
  <img src="https://img.shields.io/badge/Zero%20Dependencies-1d1d1f?style=flat-square" alt="Zero Dependencies">
</p>

---

## About

Personal portfolio website for **Nikhil Meshram**, designed around a minimal, monochrome light/dark palette inspired by Apple's editorial typography and clean surfaces. Built purely with semantic HTML5, modern CSS3, and modular vanilla JavaScript with zero external frameworks or build steps.

## Sections & Features

- **Six Core Sections:** Hero, About Me, Technical Skills, Featured Projects, Education, and Contact.
- **Light & Dark Themes:** Persistent monochrome theme toggle with system color-scheme awareness (`#ffffff` / `#f5f5f7` light and `#000000` / `#0d0d0f` dark surfaces).
- **Navigation & Scroll Feedback:** Sticky frosted-glass navbar with active-section scrollspy, a static glowing top scroll-progress bar, and a pixelated opening/closing mobile menu drawer.
- **Custom Zero-Dependency Interactive Effects:**
  - **Hero Wordmark (`tech-text.js`)** — High-DPI canvas wordmark (`TechText`) for `"Nikhil Meshram"` with letter-outline reveal, selection frame, specks, drag spring physics, and click-kick ripple.
  - **Section Headings (`shiny-text.js`)** — Metallic light-sweep sheen (`ShinyText`) with pointer tracking across all five section headings.
  - **Featured Project Cards (`specular-border.js`)** — WebGL2 cursor-tracking specular rim-light border (`SpecularButton`) with press flash.
  - **Education Card (`border-glow.js`)** — Pointer-reactive directional mesh gradient and edge glow (`BorderGlow`).
  - **Contact Cards (`star-border.js`)** — Clock-synchronized perimeter star trails (`StarBorder`) moving in unison rhythm across Email, LinkedIn, GitHub, Phone, and X cards, with hover lap and click pulse.
- **Utilities & Accessibility:** One-click email copy action, full keyboard accessibility, and `prefers-reduced-motion` support across all animated and canvas effects.

## Project Structure

| File | Purpose |
|---|---|
| `index.html` | Semantic markup across Hero, About Me, Technical Skills, Featured Projects, Education, and Contact sections |
| `styles.css` | Monochrome light/dark design tokens, responsive grids, frosted-glass navigation, pixelated drawer, and reduced-motion rules |
| `script.js` | Theme persistence, mobile drawer controller, scroll progress, scrollspy, intersection reveals, email copy, and component initialization |
| `tech-text.js` | Interactive canvas wordmark (`TechText`) for the Hero heading |
| `shiny-text.js` | Metallic sheen effect (`ShinyText`) for section headings |
| `specular-border.js` | WebGL2 specular rim-light border (`SpecularButton`) for Featured Project cards |
| `border-glow.js` | Directional mesh gradient & edge glow (`BorderGlow`) for the Education card |
| `star-border.js` | Clock-synchronized perimeter star border (`StarBorder`) for Contact cards |

## Featured Projects

- **F1 Telemetry Analyzer** — Python lap telemetry comparison and visualization using the OpenF1 API ([GitHub](https://github.com/nikhilmeshram2006/f1-telemetry-analyzer))
- **Shorekeeper Store** — Fast-loading online clothing storefront ([GitHub](https://github.com/nikhilmeshram2006/shorekeeper-store) · [Live Demo](https://nikhilmeshram2006.github.io/shorekeeper-store/))
- **AUREL** — Ad-free personal music streaming web application ([GitHub](https://github.com/nikhilmeshram2006/AUREL) · [Website](https://aurel.antideploy.app))
- **Nikflix** — Responsive streaming web app with custom theater video player and live search ([GitHub](https://github.com/nikhilmeshram2006/Nikflix) · [Website](https://nikflix.wasmer.app))

## Technical Skills

| Technology | Focus |
|---|---|
| HTML5 | Semantic structure and accessibility |
| CSS3 | Responsive layout, design tokens, and transitions |
| JavaScript | Interactive UI, Canvas 2D, and WebGL2 effects |
| Python | Scripting, data analysis, and telemetry tooling |
| Node.js | JavaScript runtime and backend tooling |
| Kotlin | Android application development |
| SQL | Relational database queries and modeling |
| Git & GitHub | Version control and GitHub Pages workflows |

## Education

- **B.Tech in Computer Science and Engineering** — Ballarpur Institute of Technology (`2024 – Present · Third Year`)

## Local Preview & Deployment

This is a pure static site with no build step or package installation required:

```bash
python -m http.server 8080
```

Then open `http://localhost:8080/` in a browser. Pushing to the `main` branch automatically publishes updates via GitHub Pages at [https://nikhilmeshram2006.github.io/](https://nikhilmeshram2006.github.io/).

## Connect

- **LinkedIn:** [Nikhil Meshram](https://www.linkedin.com/in/nikhil-meshram-a8588b32b/)
- **GitHub:** [nikhilmeshram2006](https://github.com/nikhilmeshram2006)
- **Phone:** [+91 7796734970](tel:+917796734970)
- **X (Twitter):** [@nikhilmesh323](https://x.com/nikhilmesh323)
- **Email:** [nikhilmeshram894@gmail.com](mailto:nikhilmeshram894@gmail.com)
