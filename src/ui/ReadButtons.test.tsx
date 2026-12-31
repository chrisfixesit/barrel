// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ReadButtons } from './ReadButtons'
import type { ReadReply } from '../read/client'

async function readWith(reply: ReadReply) {
  const onItems = vi.fn()
  render(<ReadButtons onItems={onItems} read={async () => reply} />)
  await userEvent.type(screen.getByLabelText("Or type what you're sending"), '4 bags of rice')
  await userEvent.click(screen.getByRole('button', { name: 'Add these to my list' }))
  return onItems
}

/** Pretend the device has a mouse or trackpad (fine) or only a touch screen. */
function pointer(fine: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: fine && query === '(pointer: fine)' }))
}

describe('ReadButtons', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('says the screenshot is not kept', () => {
    render(<ReadButtons onItems={() => {}} read={async () => ({ items: [], notes: [] })} />)
    expect(screen.getByText("We read the screenshot once and don't keep it.")).toBeInTheDocument()
  })

  it('says what typing a list does', () => {
    pointer(false)
    render(<ReadButtons onItems={() => {}} read={async () => ({ items: [], notes: [] })} />)
    expect(screen.getByLabelText("Or type what you're sending")).toHaveAccessibleDescription(
      "Write it the way you'd say it. We work out each item and its size, and add them to your list below.",
    )
    expect(screen.getByPlaceholderText(/^For example: /)).toBeInTheDocument()
  })

  it('asks for some words when the button is pressed with nothing typed', async () => {
    const read = vi.fn()
    render(<ReadButtons onItems={() => {}} read={read} />)
    await userEvent.click(screen.getByRole('button', { name: 'Add these to my list' }))
    expect(screen.getByRole('alert')).toHaveTextContent("Type what you're sending first.")
    expect(read).not.toHaveBeenCalled()
    expect(screen.getByLabelText("Or type what you're sending")).toHaveFocus()
  })

  it('explains the daily limit and stays usable', async () => {
    const onItems = await readWith({ error: 'daily-cap' })
    expect(screen.getByRole('alert')).toHaveTextContent("Today's reading limit is reached. You can still add items one at a time below.")
    expect(screen.getByLabelText("Or type what you're sending")).toBeEnabled()
    expect(onItems).not.toHaveBeenCalled()
  })

  it('explains the per-phone limit the same way', async () => {
    await readWith({ error: 'device-cap' })
    expect(screen.getByRole('alert')).toHaveTextContent("Today's reading limit is reached. You can still add items one at a time below.")
  })

  it('says so when the reader cannot be reached', async () => {
    await readWith({ error: 'offline' })
    expect(screen.getByRole('alert')).toHaveTextContent("Couldn't read that just now. You can still add items one at a time below.")
  })

  it('hands back what was read and shows each note', async () => {
    const items = [{ name: 'Rice', qty: 4, soft: false, w: 380, d: 250, h: 90, source: 'guess' as const }]
    const onItems = await readWith({ items, notes: ['"Beans" was cut to 200, the most per line.'] })
    expect(onItems).toHaveBeenCalledWith(items)
    expect(screen.getByText('"Beans" was cut to 200, the most per line.')).toBeInTheDocument()
    expect(screen.getByLabelText("Or type what you're sending")).toHaveValue('')
  })

  it('says when nothing could be read', async () => {
    const onItems = await readWith({ items: [], notes: [] })
    expect(screen.getByRole('alert')).toHaveTextContent("We couldn't find any items in that. Try adding them one at a time below.")
    expect(onItems).not.toHaveBeenCalled()
  })

  it('sends the list when Enter is pressed in the box', async () => {
    pointer(true)
    const onItems = vi.fn()
    const read = vi.fn(async () => ({ items: [{ name: 'Rice', qty: 4, soft: false, w: 380, d: 250, h: 90, source: 'guess' as const }], notes: [] }))
    render(<ReadButtons onItems={onItems} read={read} />)
    await userEvent.type(screen.getByLabelText("Or type what you're sending"), '4 bags of rice{Enter}')
    expect(read).toHaveBeenCalledWith({ text: '4 bags of rice' })
    expect(onItems).toHaveBeenCalledTimes(1)
  })

  it('starts a new line with Shift and Enter, and sends nothing', async () => {
    pointer(true)
    const read = vi.fn()
    render(<ReadButtons onItems={() => {}} read={read} />)
    const box = screen.getByLabelText("Or type what you're sending")
    await userEvent.type(box, 'rice{Shift>}{Enter}{/Shift}oil')
    expect(read).not.toHaveBeenCalled()
    expect(box).toHaveValue('rice\noil')
  })

  it('asks for some words when Enter is pressed with nothing typed', async () => {
    pointer(true)
    const read = vi.fn()
    render(<ReadButtons onItems={() => {}} read={read} />)
    await userEvent.type(screen.getByLabelText("Or type what you're sending"), '{Enter}')
    expect(screen.getByRole('alert')).toHaveTextContent("Type what you're sending first.")
    expect(read).not.toHaveBeenCalled()
  })

  it('offers the screenshot button to the keyboard once, with no unnamed file box before it', async () => {
    render(<ReadButtons onItems={() => {}} />)
    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Add a screenshot of an order' })).toHaveFocus()
  })

  it('opens the photo chooser and reads what was picked', async () => {
    const read = vi.fn(async () => ({ items: [], notes: [] }))
    const { container } = render(<ReadButtons onItems={() => {}} read={read} />)
    const input = container.querySelector<HTMLInputElement>('input[type=file]')!
    const opened = vi.spyOn(input, 'click')
    await userEvent.click(screen.getByRole('button', { name: 'Add a screenshot of an order' }))
    expect(opened).toHaveBeenCalled()
    const shot = new File(['x'], 'order.png', { type: 'image/png' })
    await userEvent.upload(input, shot)
    expect(read).toHaveBeenCalledWith({ files: [shot] })
  })

  it('starts a new line on Enter where there is only a touch screen, and sends nothing', async () => {
    pointer(false)
    const read = vi.fn()
    render(<ReadButtons onItems={() => {}} read={read} />)
    const box = screen.getByLabelText("Or type what you're sending")
    await userEvent.type(box, 'rice{Enter}oil')
    expect(read).not.toHaveBeenCalled()
    expect(box).toHaveValue('rice\noil')
    expect(box).not.toHaveAttribute('enterkeyhint')
    expect(screen.queryByText(/Press Enter to send/)).toBeNull()
  })

  it('says how to send and how to start a new line where Enter sends', () => {
    pointer(true)
    render(<ReadButtons onItems={() => {}} />)
    expect(screen.getByLabelText("Or type what you're sending")).toHaveAccessibleDescription(/Press Enter to send\. Shift and Enter starts a new line\./)
  })
})
