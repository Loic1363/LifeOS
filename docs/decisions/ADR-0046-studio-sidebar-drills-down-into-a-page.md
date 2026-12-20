# ADR-0046 — In Studio, the sidebar drills down into a page

## Status
Accepted. Amends ADR-0045 for the Studio style.

## Context
ADR-0045 kept the app sidebar identical in every style. In Studio, pages with many sub-pages showed them in a second column beside the sidebar, which cost width and needed a button to hide it. The project lead chose the drill-down navigation of system settings apps.

## Decision
In Studio, when a page has sub-pages, the app sidebar slides to show that page's navigation in the same column and style: a back control to the main menu, the page title with a menu to jump to another area, then the sub-pages. The content takes the full remaining width. The top bar, the logo, the phone layout and the sidebar of every other style and page do not change.

## Consequences
Studio pages gain width and show two backgrounds. Moving between two areas takes one more step, eased by the area menu. Every new Studio page with sub-pages uses this pattern instead of its own sub-page column.
