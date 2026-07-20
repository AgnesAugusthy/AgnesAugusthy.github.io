# Agnes Portfolio

A high-performance, maintainable portfolio website built for Agnes Augusthy. 

## 🏗️ Architecture Overview

This project uses a **Split-Deployment Architecture**:
- **Frontend (Public Site):** Built with [Astro](https://astro.build/) (static output), [Vue 3](https://vuejs.org/), and [Tailwind CSS](https://tailwindcss.com/).
- **Deployment:** Hosted as a static site on GitHub Pages.
- **Content Management:** Content will be managed via a headless Keystatic admin dashboard (deployed separately on Vercel), which writes raw Markdown directly to this repository's `src/content/` directories.

## 🚀 Getting Started

### Prerequisites
- You need to have [Bun](https://bun.sh/) installed on your machine.

### Installation
1. Clone the repository and navigate into it.
2. Install the dependencies:
   ```bash
   bun install
   ```

### Running Locally
To start the local development server:
```bash
bun run dev
```
The site will be available at `http://localhost:4321`.

### Build for Production
To build the static site (output will be in the `./dist/` folder):
```bash
bun run build
```

### Serve Production Build
To preview the compiled static site locally (after building):
```bash
bun run preview
```

## 📁 Repository Structure

- `src/pages/`: Contains the Astro routing pages.
- `src/content/articles/`: Markdown collection for articles.
- `src/content/portfolio/`: Markdown collection for portfolio items.
- `src/content.config.ts`: Defines the schema for the Astro content collections to ensure compatibility with Keystatic.
- `public/images/`: Contains static assets like article and portfolio cover images.
