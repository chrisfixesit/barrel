// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { act } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { QuickAdd } from './QuickAdd'
import { PRESETS } from '../catalogue/items'

describe('QuickAdd', () => {
  afterEach(() => vi.useRealTimers())

  it('keeps the choices folded away until asked for', async () => {
    render(<QuickAdd onPick={() => ({ qty: 1, full: false })} />)
    expect(screen.queryByRole('button', { name: 'Add Rice, 10 lb bag' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Pick from common items' }))
    expect(screen.getAllByRole('button', { name: /^Add / })).toHaveLength(PRESETS.length)
  })

  it('hands back the one that was picked and says so', async () => {
    const onPick = vi.fn(() => ({ qty: 1, full: false }))
    render(<QuickAdd onPick={onPick} />)
    await userEvent.click(screen.getByRole('button', { name: 'Pick from common items' }))
    await userEvent.click(screen.getByRole('button', { name: 'Add Rice, 10 lb bag' }))
    expect(onPick).toHaveBeenCalledWith(PRESETS.find((p) => p.id === 'rice-10lb'))
    expect(screen.getByRole('status')).toHaveTextContent('Added Rice, 10 lb bag.')
  })

  it('says something new when the same one is picked again', async () => {
    let qty = 0
    render(<QuickAdd onPick={() => ({ qty: ++qty, full: false })} />)
    await userEvent.click(screen.getByRole('button', { name: 'Pick from common items' }))
    const rice = screen.getByRole('button', { name: 'Add Rice, 10 lb bag' })
    await userEvent.click(rice)
    const first = screen.getByRole('status').textContent
    await userEvent.click(rice)
    expect(screen.getByRole('status')).toHaveTextContent('Added Rice, 10 lb bag. 2 on your list.')
    expect(screen.getByRole('status').textContent).not.toBe(first)
  })

  it('does not claim an addition when the line is full', async () => {
    render(<QuickAdd onPick={() => ({ qty: 200, full: true })} />)
    await userEvent.click(screen.getByRole('button', { name: 'Pick from common items' }))
    await userEvent.click(screen.getByRole('button', { name: 'Add Rice, 10 lb bag' }))
    expect(screen.getByRole('status')).toHaveTextContent('Rice, 10 lb bag is already at 200, the most per line. Nothing was added.')
  })

  it('shows on the item itself how many are on the list, and says so in its name', async () => {
    const rice = PRESETS.find((p) => p.id === 'rice-10lb')!
    render(<QuickAdd onPick={() => ({ qty: 2, full: false })} countOf={(preset) => (preset === rice ? 2 : 0)} />)
    await userEvent.click(screen.getByRole('button', { name: 'Pick from common items' }))
    expect(screen.getByRole('button', { name: 'Add Rice, 10 lb bag, 2 on your list' })).toHaveTextContent('Rice, 10 lb bag×2')
    expect(screen.getByRole('button', { name: 'Add Flour, 5 lb bag' })).toHaveTextContent(/^Flour, 5 lb bag$/)
  })

  it('says once, up front, that the sizes are typical', async () => {
    render(<QuickAdd onPick={() => ({ qty: 1, full: false })} />)
    await userEvent.click(screen.getByRole('button', { name: 'Pick from common items' }))
    expect(screen.getByText('Tap one to add it. Sizes are typical: change one in your list if yours differs.')).toBeInTheDocument()
  })

  it('marks the note as showing only once there is something to say', async () => {
    render(<QuickAdd onPick={() => ({ qty: 1, full: false })} />)
    expect(screen.getByRole('status')).not.toHaveClass('picked-shown')
    await userEvent.click(screen.getByRole('button', { name: 'Pick from common items' }))
    await userEvent.click(screen.getByRole('button', { name: 'Add Rice, 10 lb bag' }))
    expect(screen.getByRole('status')).toHaveClass('picked-shown')
  })

  it('takes the note off the screen after a few seconds, so it never sits over the choices, and keeps its words for a screen reader', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<QuickAdd onPick={() => ({ qty: 1, full: false })} />)
    await user.click(screen.getByRole('button', { name: 'Pick from common items' }))
    await user.click(screen.getByRole('button', { name: 'Add Rice, 10 lb bag' }))
    act(() => { vi.advanceTimersByTime(3000) })
    expect(screen.getByRole('status')).toHaveClass('picked-shown')
    await user.click(screen.getByRole('button', { name: 'Add Rice, 10 lb bag' }))
    act(() => { vi.advanceTimersByTime(3000) })
    expect(screen.getByRole('status')).toHaveClass('picked-shown')
    act(() => { vi.advanceTimersByTime(2000) })
    expect(screen.getByRole('status')).not.toHaveClass('picked-shown')
    expect(screen.getByRole('status')).toHaveTextContent('Added Rice, 10 lb bag.')
  })

  it('keeps the choice the keyboard is on clear of the note, on the way to it and after each pick', async () => {
    const moved: Element[] = []
    Element.prototype.scrollIntoView = function () { moved.push(this) }
    render(<QuickAdd onPick={() => ({ qty: 1, full: false })} />)
    await userEvent.tab()
    await userEvent.keyboard('{Enter}')
    await userEvent.tab()
    const first = screen.getAllByRole('button', { name: /^Add / })[0]
    expect(first).toHaveFocus()
    expect(moved).toEqual([first])
    await userEvent.keyboard('{Enter}')
    expect(moved).toEqual([first, first])
    Reflect.deleteProperty(Element.prototype, 'scrollIntoView')
  })
})
