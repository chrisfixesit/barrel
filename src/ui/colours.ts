// One colour per rigid line of the list, shared by the list's swatches and the 3D view.
const ITEM_COLOURS = ['#E0A526', '#2E8B6E', '#C8553D', '#6C5BA7', '#3F88C5', '#B98A4E', '#7A9E3B', '#D17BA5']

export const colourFor = (index: number) => ITEM_COLOURS[((index % ITEM_COLOURS.length) + ITEM_COLOURS.length) % ITEM_COLOURS.length]
