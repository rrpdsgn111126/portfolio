# Product presentation design library

Independent from the public portfolio and short visual case pages. Do not import /shared/*.css, home.css, styles.css, or case carousel controllers in a presentation. The palette is explicitly mirrored from the Finam case; there is no runtime dependency.

| File | Responsibility |
|---|---|
| tokens.css | Scoped colors, spacing, presentation typography, content width |
| base.css | Heading hierarchy, canvas, section metadata, key takeaways |
| components.css | KPI strips, cards, funnel, comparison bars, task matrix, process map, audit grid, tables |
| deck.css | Viewport slide layouts, motion, controls, adaptive and print behavior |
| deck.js | Keyboard, mouse-wheel, touch and controls; overflow scrolls inside the current slide |

## Design language
The approved visual baseline is the Finam slide deck before the Pinterest-inspired restyling (commit 991894ff64fce6cbe2d9527fd16e55571a7fada2). Use Unbounded headings, Poppins body text, the original #15131a / #212228 palette, lavender chart accent, original rounded filled cards and full-width chart/table compositions. The separate library remains independent; do not import shared case styles or reintroduce the rejected Manrope/Inter redesign without explicit approval.

Use body.presentation, .presentation-stage, .slide.presentation-container, .slide-content and .deck-controls. Load the four stylesheets in the order above. Include /presentation/deck.js with defer. New slides must have unique IDs and an h1 or h2; keep visible counts and accessible status in sync with the controller. Keep demo-data labels visible and never substitute made-up research for actual results. Existing Finam deck is /cases/finam/discovery/; do not add public links to it. Keep noindex,nofollow,noarchive. A direct link is not authentication.

## Agent routing
For detailed product cases, research presentations, analytics and hypotheses, work in product-presentations (or a task branch derived from it) and read presentation/AGENTS.md. For homepage and standard visual cases use portfolio-cases. main remains the integration/deployment branch. Before starting synchronize the appropriate branch with main without force push; merge or rebase safely, review scope, and stop on conflicts. Publish only reviewed changes to main. Do not make cross-layer visual changes without explicit instruction.
