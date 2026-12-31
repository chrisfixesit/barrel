# Where the sizes come from

Every barrel and box size in `src/catalogue/vessels.ts` is an inside size. This page says where each one comes from. The full research, with every item size and its source, is in [research/barrel-electronics-and-amazon-item-sizes.md](research/barrel-electronics-and-amazon-item-sizes.md).

| Container | Inside size in the app | Source | How sure |
|---|---|---|---|
| Barrel, 55 gallon | 21.5 in across, 34.5 in tall (546 x 876 mm) | [The Cary Company](https://www.thecarycompany.com/55-gallon-fiber-drums-26w55f), maker's spec for a fibre drum, stated as inside | The only inside measurement found. The often-quoted 22.5 in is an outside figure. |
| E-container | 42 x 29 x 25.5 in (1067 x 737 x 648 mm) | [Laparkan](https://laparkan.com/standard-packages/) and [Air Sea Containers](https://airseacontainers.com/eh-container-bulk-box.html) | Two sources agree; the supplier labels it internal. |
| EH container | 36 x 22 x 22 in (914 x 559 x 559 mm) | [Air Sea Containers](https://airseacontainers.com/eh-container-bulk-box.html) | One supplier, stated as internal. |
| EO container | 30 x 17 x 17 in (762 x 432 x 432 mm) | None | A working figure. No shipper publishes one. |

## What follows from that

- **Barrels differ by about an inch.** The app treats 21.5 in as the width it can promise. Anything within an inch of that, either way, gets a "Measure your barrel" note.
- **Measure the opening.** A plastic barrel's rolled rim is narrower than its body, and no source gives the opening.
- **Shippers' cubic feet are for billing.** They overstate the room inside by about 40%, which is why the app works from inside sizes.
- **Weight limits are mostly unpublished.** The app leaves the limit blank and mentions the common 250 lb figure once a barrel passes about 225 lb.

## Item sizes

The quick-add sizes in `src/catalogue/items.ts` are retailer or maker listings from the research note. Soft goods have no published pack size anywhere, so they use a typical garment weight at 0.20 kg a litre, the density of a hand-packed suitcase.

How close the reader's own guesses come is measured in [accuracy/](accuracy/).
