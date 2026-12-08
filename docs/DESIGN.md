# Design rules

## Principles
- **Gains green, losses red** in every theme (`--gain`, `--loss`; checked by `tests/themecontrast.test.js`: gain has more green than red/blue, loss more red, both ≥ 4.2:1 on cards).
- **Readable contrast**: main text ≥ 7:1 on cards, muted text ≥ 4.5:1 on cards and page, accent ≥ 3:1. High Contrast meets AAA.
- **Default theme unchanged** (`auto`, "Classic"): light or dark following the phone.
- **Fonts offline only**: bundled `css/fonts/*.woff2` as `"DP <Name>"` families (Inter, Roboto, Manrope, Poppins, DM Sans, Outfit, Plus Jakarta Sans, Nunito, Montserrat, Lora, IBM Plex Sans, Source Sans 3, JetBrains Mono, Mukta / Noto Sans Devanagari for Hindi, Rajdhani, Jost). No Google Fonts or external CSS.
- Indian formatting: ₹, lakh / crore (`Core.fmtINR`, `Core.fmtShort`), IST dates.
- Mask sensitive identifiers (PAN, Aadhaar, bank / DP / client IDs, folio) in UI and PDFs.

## Theme system
- A theme is an id in `THEMES` (`js/app/shell.js`: `[id, label, dark?, statusBarColour, [preview swatches]]`) plus a picker entry in `THEME_KITS` (`js/app/themes.js`).
- CSS: `html[data-theme="<id>"] { --bg; --card; --card2; --text; --muted; --line; --accent; --accent2; --gain; --loss; --warn; --radius; --shadow; --font }` followed by component overrides. Files: `css/app.css` (base + classic), `css/themes2.css`, `css/kits-2-18.css`, `css/kits-3-15.css`, `css/kits-3-16.css`, `css/kits-4-02.css` (loaded in that order).
- `dark?` = `true`/`false` fixes the base; `null` (Classic) follows the system. `html.dark` is set for dark bases.
- Picker preview: `.thp-<id> .thp-m / .h / .c / .l1 / .l2 / .s`.
- New ids go in `NEW_THEMES` (`js/app/common.js`) so they appear under "✨ New themes" with an orange "new" dot.
- Theme options (font, pattern, card style, carved title) are separate: `js/themeopts.js`.

## 4.02 kits (`css/kits-4-02.css`)
| Theme | id | Base | Look |
|---|---|---|---|
| Mint Neu | `mintneu` | light | neumorphic grey surfaces, mint `#8EE0C4` pill buttons with glow, inset fields, mint focus ring, Inter |
| Frost Glass | `frostglass` | light | frosted blue-grey glass cards, navy drawer `#2c3e56`, teal `#1f6f7a` buttons, teal / frost / ice / lavender KPI tiles, Plus Jakarta Sans |
| Graphite Glow | `grglow` | dark | graphite `#2a2d33` raised pills, blue glow buttons, toggles glow red off / blue on, Roboto |
| Clay Icons | `clay` | light | white clay cards, quick tiles as round icon discs with soft long shadows, charcoal pill buttons, Manrope |
| Neon Ring | `neonring` | dark | navy `#1e2130`, rounded-square tiles and KPI cards with gradient rings (purple, lime-teal, pink, orange), Outfit |
| Lavender Dusk | `dusk` | dark | dark-to-lavender gradient, frosted glass cards, pale lavender hero and selected chips, blue glow, DM Sans |
| Charcoal Gold | `chgold` | dark | charcoal glass, navy buttons with gold hairline and blue glow on hover, gold selected outlines, Inter |

## Soft Glass kits (`css/softglass.css`, 4.17; in the picker since 4.18)
| Theme | id | Base | Look |
|---|---|---|---|
| Soft Glass Frost | `softglass` / `softglassnight` | light / dark | frosted translucent cards, blue-grey and teal, lavender accent tiles |
| Soft Glass Rose | `softglassrose` / `softglassrosenight` | light / dark | rose and peach, plum glass in the dark theme |
| Soft Glass Jade | `softglassjade` / `softglassjadenight` | light / dark | emerald and sage, deep green glass in the dark theme |

- Shared rules use `html[data-theme^="softglass"]`; light / dark values sit under `html:not(.dark)[...]` / `html.dark[...]`. `--gain` / `--loss` are set per base (darker on light, lighter on dark) so they stay readable on the translucent cards.
- Cards are `rgba` over `--bg` and the `--sg-b1..4` gradient stops, so `tests/softglass.test.js` blends them before checking contrast (text ≥ 7:1, muted ≥ 4.5:1, accent ≥ 3:1, gain / loss ≥ 4.2:1).
- All six are in `THEME_KITS` and `NEW_THEMES` (✨ New themes, orange "new" dot) and have `.thp-<id>` previews.

## Components (what a kit restyles)
- **Buttons** `.btn` (primary), `.btn.ghost`, `.btn.danger`, `.fab`: 4.02 kits use pill shape (`border-radius: 999px`), a glow on `:hover` / `:focus-visible`, an inset "pressed" shadow on `:active`, faded and shadowless when `:disabled`.
- **Chips** `.chip`, `.chip.on`, `.ds-chip.on`; **tabs / segmented** `.seg`, `.seg button.on`; **bottom bar** `.bottom-nav button.on`; **drawer** `.drawer`, `.drawer-nav button.active` (only when no menu colour override `menu-dark/light/custom`).
- **Toggles** `.switch span` (track), `span:before` (knob), `input:checked + span`.
- **Cards** `.card`, `.hero`, `.kpi.k1–k4`, `.qtile` (quick icon tiles, `.qi` icon), `.lq-tile`, `.sheet`, `.tbl th`, `.field input`, `.search`.
- Touch feedback: `:active { transform: scale(.97) }`.

## Layouts
- **Mobile first.** Phones and tablets: top bar + chosen menu style (side drawer, grid, tab bar, FAB, bottom sheet, three dots, rail, rudder). A wide window always shows the sidebar.
- Layouts (`S.settings.layout`): Classic, Compact, Cards / grid.
- Long lists live in compact scroll boxes (`cboxHtml`) with a full-list arrow; settings are grouped in closed blocks (`blockHtml`).
