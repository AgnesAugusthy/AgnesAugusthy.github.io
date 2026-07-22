# Agnes Portfolio Build - Project Context

**Goal:** Create a high-performance, maintainable portfolio website for Agnes.

**Architecture Overview:**
* **Frontend (Public Site):** Astro (static output) + Vue 3 + Tailwind CSS.
* **Content Management:** Git-native via Keystatic (writes raw Markdown to `/src/content/`).
* **Deployment:** GitHub Pages (main site) + Vercel (Admin dashboard SSR).
* **Repository Structure:**
  * `src/content/articles/` (Markdown collection)
  * `src/content/portfolio/` (Markdown collection)
  * `public/images/articles/` (Asset storage)
  * `public/images/portfolio/` (Asset storage)

**The Full 5-Step Roadmap:**
1. **Frontend Foundation:** Establish Astro/Vue/Tailwind structure and content collections.
2. **Automation Pipeline:** Setup GitHub Actions to enforce `output: 'static'` and auto-deploy to GH Pages.
3. **Legacy Data Ingestion:** Migration of WordPress XML to `src/content/` (using Bun scripts).
4. **Local Administrative Engineering:** Building the `agnes-portfolio-editor` (Next.js) standalone repository.
5. **Production Headless Dashboard:** Hooking the admin panel into the main repo via GitHub Apps/Webhooks to allow remote editing for AgnesAugusthy.com.

**Agent Rules:**
* **Always plan before editing:** Draft an `implementation_plan.md` before applying changes.
* **File Paths:** Strictly adhere to the `/src/content/` and `/public/images/` structure for all asset and content writing.
* **Verification:** Run build/test commands locally after any significant file generation to confirm no breaking changes.
* **Split-Deployment Architecture:** The site is a static entity (GitHub Pages), managed by a remote, headless admin dashboard (Vercel).
* **Schema Consistency:** The Astro content collections defined must be perfectly compatible with Keystatic. Ensure file paths and frontmatter structures are predictable for the CMS. Keep frontmatter fields: `title`, `date`, `coverImage`, `description`. The body is reserved for markdown `content`.
