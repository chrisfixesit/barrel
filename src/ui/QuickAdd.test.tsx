// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { QuickAdd } from './QuickAdd'
import { PRESETS } from '../catalogue/items'

describe('QuickAdd', () => {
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
    expect(screen.getByRole('status')).toHaveTextContent('Added Rice, 10 lb bag. Typical size: change it in the list if yours differs.')
  })

  it('says something new when the same one is picked again', async () => {
    let qty = 0
    render(<QuickAdd onPick={() => ({ qty: ++qty, full: false })} />)
    await userEvent.click(screen.getByRole('button', { name: 'Pick from common items' }))
    const rice = screen.getByRole('button', { name: 'Add Rice, 10 lb bag' })
    await userEvent.click(rice)
    const first = screen.getByRole('status').textContent
    await userEvent.click(rice)
    expect(screen.getByRole('status')).toHaveTextContent('Added Rice, 10 lb bag. That makes 2.')
    expect(screen.getByRole('status').textContent).not.toBe(first)
  })

  it('does not claim an addition when the line is full', async () => {
    render(<QuickAdd onPick={() => ({ qty: 200, full: true })} />)
    await userEvent.click(screen.getByRole('button', { name: 'Pick from common items' }))
    await userEvent.click(screen.getByRole('button', { name: 'Add Rice, 10 lb bag' }))
    expect(screen.getByRole('status')).toHaveTextContent('Rice, 10 lb bag is already at 200, the most per line. Nothing was added.')
  })
})
