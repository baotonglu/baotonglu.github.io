# Baotong Lu's homepage

A static academic homepage for GitHub Pages, focused on AI for Systems and
Systems for AI. No build step or external runtime dependencies are required.

## Editing

- `index.html`: two research questions, profile and internship links, selected
  work, research in practice, other recent papers, biography, and awards.
  Lead each project with its design principle, link adoption examples to the
  adopter's account, and omit featured projects from Other recent papers.
- `research.html`: research philosophy, two research questions, and a
  From research to practice section. Keep the questions in sync with `index.html`.
- `publications.html`: selected publications grouped into AI for Systems (Horos
  only), AI & Systems for AI, and Database Management Systems, in that order.
- `service.html`: academic service.
- `css/home.css`: editorial layout, responsive reading widths, and Selected work animations.
- `js/home.js`: pause/resume control for Selected work on the homepage.
- `photos/`: portrait and favicon.
- `fonts/`: self-hosted Inter variable font and its SIL Open Font License.
  Source: https://github.com/rsms/inter.

Edit the corresponding HTML page directly. Each page shares the same navigation;
keep its links consistent and mark the current page with `aria-current="page"`.
The name in the header links back to `index.html`. The legacy `index.jemdoc` is
not the source of the current homepage; running jemdoc against it will overwrite
the homepage with outdated content. Existing project pages and legacy styles
remain independent.

Open `index.html` in a browser, or serve this directory with any static HTTP
server. All homepage content and navigation work without JavaScript. The looping
Selected work animations can be paused and remain static without JavaScript or
when the system's reduced-motion preference is enabled.

Typography is defined by the reading, detail, and metadata size variables in
`css/home.css`. Keep narrative copy at 18-20px and publication authors and other
supporting content at least 16px, using the primary near-black text color.
Reserve the secondary color and smaller type for labels, dates, and captions;
do not shrink reading text at mobile breakpoints.

Keep Research on the shared reading column. Use concrete examples to explain
the design tradeoffs and open problems in each direction. Link papers in context
and close with a documented example of adoption outside the original setting.