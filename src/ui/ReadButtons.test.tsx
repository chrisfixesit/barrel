// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ReadButtons } from './ReadButtons'
import type { ReadReply } from '../read/client'

async function readWith(reply: ReadReply) {
  const onItems = vi.fn()
  render(<ReadButtons onItems={onItems} read={async () => reply} />)
  await userEvent.type(screen.getByLabelText('Or say what you are sending'), '4 bags of rice')
  await userEvent.click(screen.getByRole('button', { name: 'Read my list' }))
  return onItems
}

describe('ReadButtons', () => {
  it('says the screenshot is not kept', () => {
    render(<ReadButtons onItems={() => {}} read={async () => ({ items: [], notes: [] })} />)
    expect(screen.getByText("We read the screenshot once and don't keep it.")).toBeInTheDocument()
  })

  it('explains the daily limit and stays usable', async () => {
    const onItems = await readWith({ error: 'daily-cap' })
    expect(screen.getByRole('alert')).toHaveTextContent("Today's reading limit is reached. You can still type items in.")
    expect(screen.getByLabelText('Or say what you are sending')).toBeEnabled()
    expect(onItems).not.toHaveBeenCalled()
  })

  it('explains the per-phone limit the same way', async () => {
    await readWith({ error: 'device-cap' })
    expect(screen.getByRole('alert')).toHaveTextContent("Today's reading limit is reached. You can still type items in.")
  })

  it('says so when the reader cannot be reached', async () => {
    await readWith({ error: 'offline' })
    expect(screen.getByRole('alert')).toHaveTextContent("Couldn't read that just now. You can still type items in.")
  })

  it('hands back what was read and shows each note', async () => {
    const items = [{ name: 'Rice', qty: 4, soft: false, w: 380, d: 250, h: 90, source: 'guess' as const }]
    const onItems = await readWith({ items, notes: ['"Beans" was cut to 200, the most per line.'] })
    expect(onItems).toHaveBeenCalledWith(items)
    expect(screen.getByText('"Beans" was cut to 200, the most per line.')).toBeInTheDocument()
    expect(screen.getByLabelText('Or say what you are sending')).toHaveValue('')
  })

  it('says when nothing could be read', async () => {
    const onItems = await readWith({ items: [], notes: [] })
    expect(screen.getByRole('alert')).toHaveTextContent("We couldn't find any items in that. Try typing them in.")
    expect(onItems).not.toHaveBeenCalled()
  })
})
