// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ItemForm } from './ItemForm'
import type { RigidItem } from '../packing/types'

async function fill(label: string, value: string) {
  const input = screen.getByLabelText(label)
  await userEvent.clear(input)
  if (value) await userEvent.type(input, value)
}

async function fillGood() {
  await fill('What is it?', 'Box of books')
  await fill('Long', '12')
  await fill('Wide', '10')
  await fill('Tall', '8')
  await fill('How many', '2')
}

describe('ItemForm', () => {
  for (const bad of ['0', '-5', 'abc']) {
    it(`refuses a size of "${bad}"`, async () => {
      const onSubmit = vi.fn()
      render(<ItemForm units="imperial" onSubmit={onSubmit} />)
      await fillGood()
      await fill('Wide', bad)
      await userEvent.click(screen.getByRole('button', { name: 'Add item' }))
      expect(screen.getByRole('alert')).toHaveTextContent('Enter a size above zero')
      expect(onSubmit).not.toHaveBeenCalled()
    })
  }

  it('refuses more than 200 on one line', async () => {
    const onSubmit = vi.fn()
    render(<ItemForm units="imperial" onSubmit={onSubmit} />)
    await fillGood()
    await fill('How many', '500')
    await userEvent.click(screen.getByRole('button', { name: 'Add item' }))
    expect(screen.getByRole('alert')).toHaveTextContent('200 is the most per line')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('adds a typed item in millimetres, marked as yours', async () => {
    const onSubmit = vi.fn()
    render(<ItemForm units="imperial" onSubmit={onSubmit} />)
    await fillGood()
    await userEvent.click(screen.getByRole('button', { name: 'Add item' }))
    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(onSubmit.mock.calls[0][0]).toMatchObject({ name: 'Box of books', w: 304.8, d: 254, h: 203.2, qty: 2, source: 'yours' })
  })

  const guessed: RigidItem = { id: 'r1', name: 'Rice', w: 380, d: 250, h: 90, weight: 4536, qty: 4, source: 'guess' }

  it('marks a line as yours once its size is edited', async () => {
    const onSubmit = vi.fn()
    render(<ItemForm units="metric" initial={guessed} onSubmit={onSubmit} />)
    await fill('Tall', '12')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(onSubmit.mock.calls[0][0]).toMatchObject({ id: 'r1', h: 120, source: 'yours' })
  })

  it('keeps a guess a guess when only the quantity changes', async () => {
    const onSubmit = vi.fn()
    render(<ItemForm units="metric" initial={guessed} onSubmit={onSubmit} />)
    await fill('How many', '6')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(onSubmit.mock.calls[0][0]).toMatchObject({ id: 'r1', qty: 6, h: 90, source: 'guess' })
  })
})
