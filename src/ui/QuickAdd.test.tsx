// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { QuickAdd } from './QuickAdd'
import { PRESETS } from '../catalogue/items'

describe('QuickAdd', () => {
  it('keeps the choices folded away until asked for', async () => {
    render(<QuickAdd onPick={() => {}} />)
    expect(screen.queryByRole('button', { name: 'Add Rice, 10 lb bag' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Pick from common items' }))
    expect(screen.getAllByRole('button', { name: /^Add / })).toHaveLength(PRESETS.length)
  })

  it('hands back the one that was picked and says so', async () => {
    const onPick = vi.fn()
    render(<QuickAdd onPick={onPick} />)
    await userEvent.click(screen.getByRole('button', { name: 'Pick from common items' }))
    await userEvent.click(screen.getByRole('button', { name: 'Add Rice, 10 lb bag' }))
    expect(onPick).toHaveBeenCalledWith(PRESETS.find((p) => p.id === 'rice-10lb'))
    expect(screen.getByRole('status')).toHaveTextContent('Added Rice, 10 lb bag. Typical size: change it in the list if yours differs.')
  })
})
