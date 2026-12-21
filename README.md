# Baotong Lu's homepage

A static academic homepage for GitHub Pages, focused on AI for Systems and
Systems for AI. No build step or external runtime dependencies are required.

## Editing

- `index.html`: introduction, profile links, research internships, biography,
  academic background, and awards.
- `research.html`: research directions and landscape illustration.
- `publications.html`: selected publications grouped into AI for Systems (ACES
  only), AI & Systems for AI, and Database Management Systems, in that order.
- `service.html`: academic service.
- `css/home.css`: editorial layout, responsive reading widths, and the research
  landscape animation.
- `js/home.js`: pause/resume controls for the looping Selected work and research animations.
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
server. All homepage content and navigation work without JavaScript. Animations
respect the system's reduced-motion preference and can be paused in Selected
work or below the research diagram. Without JavaScript, the diagrams are static.

Typography is defined by the reading, detail, and metadata size variables in
`css/home.css`. Keep narrative copy at 18-20px and publication authors and other
supporting content at least 16px, using the primary near-black text color.
Reserve the secondary color and smaller type for labels, dates, and captions;
do not shrink reading text at mobile breakpoints.

The opening landscape is a conceptual map of related research directions, not
an architecture diagram of a combined system. Desktop and mobile have separate
SVG compositions so labels remain legible instead of scaling a wide figure down.
The research section contains the two broad research directions; the highlighted
internship notice is on the homepage. Individual papers are listed under publications.
Keep these sections on the shared reading column, with the wider layout reserved
for the opening research illustration.