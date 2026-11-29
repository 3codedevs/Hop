# Colour

Colour is the second thing visitors judge, after type. AI-made sites go wrong in two ways:

- **too many colours:** a pastel for every card, gradient blobs
- **trend colours that have nothing to do with the product:** purple-to-blue gradients on everything

A human designer picks a few colours for a reason and uses them consistently.

## Build the palette in this order

1. **Start from the site profile** (`site-types.md`). It sets the mood: calm for a clinic, appetising for a restaurant, institutional for a school.
2. **Find the accent in the subject's own world**, not in a trend:
   - an existing brand, logo, crest or uniform: use it
   - Lagos transport: danfo yellow, traffic-light orange
   - a Nigerian restaurant: palm-oil orange, pepper red, plantain yellow
   - a clinic: the deep teal of scrubs
   - a law firm: the oxblood of old leather book spines
   - the main subject of the photography
3. **Build the neutrals.** Most of the page is neutral:
   - **Paper:** the page background. Warm off-white (`#F3F1EC`, `#F7F4EE`) for warm brands. Cool off-white (`#F5F6F7`) for clinical or tech brands. Plain white for e-commerce and dashboards, where product photos need a true white.
   - **Surface:** cards and inputs, usually `#FFFFFF` on paper.
   - **Ink:** text, never pure black. Near-black with a slight tint toward the accent's temperature (`#0E0F0C`, `#14161A`).
   - **Muted:** secondary text. It must still pass 4.5:1 on paper (for example `#6B6B65` on `#F3F1EC`).
   - **Line:** hairlines, ink at 10–14% opacity.
4. **Add semantic colours only if the product needs them:** success or savings green, warning amber, error red. Keep them out of decoration.
5. **Dark sections and dark mode** get their own pair: **night** (`#0B0B0A`, not `#000`) and **chalk** (`#EDEBE6`, not `#FFF`).

## How much of each

Use roughly **60–30–10**:

- **60%:** paper or neutral background
- **30%:** ink, text and images
- **10% or less:** the accent

The accent goes on:

- the primary button
- one signal element, such as a progress bar, a route line or the "best option" marker
- links, if it passes contrast

It does **not** go on:

- headings
- section backgrounds
- icons everywhere
- more than one button per screen

When everything is the accent, nothing is.

**Brand-colour sections:** for a big full-bleed colour block (a restaurant's red section, a school's navy footer), use a deep, slightly muted version of the brand colour, and limit it to one or two sections per page.

## Contrast: non-negotiable

| What | Minimum ratio (WCAG 2.2 AA) |
|---|---|
| Body text, under 24px (or under 18.7px bold) | 4.5:1 |
| Large text, 24px+ (or 18.7px+ bold) | 3:1 |
| Buttons, input borders, icons that carry meaning | 3:1 against what's next to them |
| Health, government and education profiles | Aim for 7:1 on body text |

- Bright accents (orange, yellow, light green) usually **fail** as text colour on white. Keep a darker "deep" version for small text and links (for example `#FF5A1F` for buttons and `#C93C0A` for text), or put ink-coloured text on the bright accent.
- White text on a yellow or orange button usually fails. Use ink text on bright buttons.
- Check every pair with a contrast tool, or compute it in the browser during step 10 of SKILL.md. Don't guess.
- Never use colour as the only signal (red or green alone). Add an icon or a word, because about 1 in 12 men have a colour vision deficiency.

## Palettes by mood

Starting points to adapt, not copy. Each is paper, ink, accent and an optional second colour.

| Mood | Paper | Ink | Accent | Note |
|---|---|---|---|---|
| Warm editorial (startups, transport, food tech) | `#F3F1EC` | `#0E0F0C` | `#FF5A1F` orange | The Hop palette |
| Calm care (clinic, pharmacy, therapy) | `#F6F7F5` | `#13201D` | `#0F766E` teal | Red only for emergencies |
| Trusted institution (school, university) | `#F7F5F0` | `#151A23` | `#1C2D5A` navy (or the crest colour) | A warm highlight such as `#E8B931` for small marks only |
| Serious counsel (law, accounting) | `#F4F1EA` | `#16130F` | `#6B1E23` oxblood | Pair with a classic serif |
| Appetite (restaurant, food) | `#FBF6EE` | `#1A120B` | `#C8361D` pepper red | Second colour: `#E9A23B` palm orange |
| Fresh commerce (general store) | `#FFFFFF` | `#111111` | `#111111`, with sale red `#D92D20` | Let products carry colour |
| Faith and community | `#F8F4EC` | `#1B1712` | `#7A4E2D` warm brown or the organisation's colour | Warm and soft |
| Night and cinema (portfolio, music, gaming) | `#0B0B0A` | `#EDEBE6` | One vivid colour: `#C6F432` lime or `#FF3B30` red | For dark-first sites |

## Dark mode

- Don't just invert colours. Use night (`#0B0B0A` to `#121212`) for the background, slightly lighter surfaces for cards (`#1A1A18`), and chalk for text.
- Lower the accent's saturation a little, because bright colours glow on dark backgrounds.
- Keep shadows minimal. On dark backgrounds, use a lighter surface or a hairline border to show elevation.
- Re-check contrast. Muted greys that pass on paper often fail on night.
- Photos may need a slight darkening overlay so they don't glare.

## Tells to avoid

- Purple-to-blue or pink-to-orange gradients as a default.
- A different pastel for each feature card.
- Gradient text on headings.
- Pure `#000` on pure `#FFF` for long reading.
- Neon glows, inner shadows and glassmorphism tints used for decoration.
- Hex values scattered through components. Put every colour in the token file (`tokens.css`) and use only those names.
