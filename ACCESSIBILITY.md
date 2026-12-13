# Accessibility

This page states what LifeOS supports today. Every statement here is backed by the code or its tests.

## What LifeOS supports

### Keyboard

- Menus, lists and suggestion pickers move with the arrow keys, and menus also with Home and End. Enter chooses and Escape closes.
- Panels and dialogs take the focus when they open, keep Tab and Shift+Tab inside, close with Escape and give the focus back to what opened them.
- In the daily entry panel, the + and - keys add and remove on a focused row, and Escape closes the panel and gives the focus back to the card it was opened from.
- The points of a line chart and the bars of a bar chart can be reached with the arrow keys, which show the date and value of each.
- The Files page works from the keyboard: arrows, Space and Shift to select, Enter to open, F2 to rename, Delete, cut, copy and paste, and the menu key.
- On a narrow screen, the navigation drawer closes with Escape.

### Visible focus

- An element focused with the keyboard shows an outline in the focus ring colour of the theme, from one rule that applies to the whole interface.
- Where a card or a row is opened through a link inside it, the outline is drawn around the whole card or row instead.
- The focus ring colour is part of the contrast checks below.

### Reduced motion

When the system asks for reduced motion:

- every animation and transition of the interface runs in no time;
- numbers that count up show their value at once, rings are drawn at their final share, and the entrance of the Today page does not play;
- the pixel character rests on one still frame;
- a reward card shows at once, with the chest open and the final figures.

### Contrast

LifeOS ships two themes, Default and Default Dark. The tests check every registered theme:

- every text colour against each surface it is used on, at 4.5 : 1 or more;
- every colour square, chart mark, icon and the focus ring against their surfaces, at 3 : 1 or more, except the marks listed under "Known limits".

### Phone layouts

- Below 768 px wide, the sidebar becomes a drawer, opened with the "Open navigation" button.
- Side panels fill the screen on a narrow screen.
- Several pages have their own narrow layout, such as the month calendar with the chosen day listed under it, series as a list with small covers, and vocabulary rows in a single column at 390 px.

## Known limits

- In the Default theme, five marks stay below 3 : 1 on some surfaces, to keep its look: the Body square on the sidebar and on its tint, the chart bars, the two softest segments of stacked bars, and the reference line of charts. The tests list these ten pairs by name, so no other mark can drop below 3 : 1 unnoticed. Default Dark has no such exception.
- The checks run no automated accessibility audit, and nothing in the repository tests LifeOS with a screen reader.
- The interface is in English only.

## Reporting a problem

Open a [bug report](https://github.com/Loic1363/LifeOS/issues/new/choose) and describe the problem, the page, and the browser, device and assistive technology you use. See [CONTRIBUTING.md](CONTRIBUTING.md) for how issues are handled.
