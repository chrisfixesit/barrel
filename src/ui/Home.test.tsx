// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { EXAMPLE } from '../state/example'
import { STORAGE_KEY } from '../state/storage'
import { encodeLoad } from '../share/codec'
import { Home } from './Home'

// The 3D view needs a real graphics context, which the test page does not have.
vi.mock('./PackView', () => ({ default: () => null }))

const picker = () => screen.getByLabelText('What are you packing into?') as HTMLSelectElement
const shown = () => picker().selectedOptions[0].textContent
const reload = () => {
  cleanup()
  render(<Home />)
}
const addRice = async () => {
  await userEvent.click(screen.getByRole('button', { name: 'Pick from common items' }))
  await userEvent.click(screen.getByRole('button', { name: 'Add Rice, 10 lb bag' }))
}

describe('the choice of barrel or box', () => {
  beforeEach(() => {
    window.localStorage.clear()
    vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} })
  })

  it('still asks after a reload when only an item was added', async () => {
    render(<Home />)
    await addRice()
    reload()
    expect(screen.getByRole('button', { name: /^Edit\s*Rice/ })).toBeInTheDocument()
    expect(shown()).toBe('Choose a barrel or box')
  })

  it('is not made by changing the units', async () => {
    render(<Home />)
    await userEvent.click(screen.getByRole('button', { name: 'cm, kg' }))
    expect(shown()).toBe('Choose a barrel or box')
    reload()
    expect(screen.getByRole('button', { name: 'cm, kg' })).toHaveAttribute('aria-pressed', 'true')
    expect(shown()).toBe('Choose a barrel or box')
  })

  it('stays made after a reload, even when it is the one already shown', async () => {
    render(<Home />)
    await userEvent.selectOptions(picker(), 'Barrel, 55 gallon')
    reload()
    expect(shown()).toBe('Barrel, 55 gallon')
  })

  it('counts as made for a list saved before the page asked', () => {
    window.localStorage.setItem(STORAGE_KEY, encodeLoad(EXAMPLE))
    render(<Home />)
    expect(shown()).toBe('Barrel, 55 gallon')
  })
})
