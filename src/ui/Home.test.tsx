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
  await userEvent.click(screen.getByRole('button', { name: /^Add Rice, 10 lb bag/ }))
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

describe('a search, when the list changes under it', () => {
  const search = () => screen.queryByRole('searchbox', { name: 'Search your list' }) as HTMLInputElement | null
  const line = (name: RegExp) => screen.queryByRole('button', { name })

  beforeEach(() => {
    window.localStorage.clear()
    window.localStorage.setItem(STORAGE_KEY, encodeLoad(EXAMPLE))
    vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} })
    render(<Home />)
  })

  const rename = async (to: string) => {
    await userEvent.click(line(/^Edit\s*Powdered milk/)!)
    const name = screen.getByLabelText('What is it?')
    await userEvent.clear(name)
    await userEvent.type(name, to)
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
  }

  it('is dropped when something added would be hidden by it', async () => {
    await userEvent.type(search()!, 'sneakers')
    expect(line(/^Edit\s*Rice/)).toBeNull()
    await addRice()
    expect(search()).toHaveValue('')
    expect(line(/^Edit\s*Rice/)).toBeInTheDocument()
  })

  it('stays when something added is found by it', async () => {
    await userEvent.type(search()!, 'rice')
    await addRice()
    expect(search()).toHaveValue('rice')
  })

  it('is dropped when a line is renamed out of it, and the keyboard stays on that line', async () => {
    await userEvent.type(search()!, 'milk')
    await rename('Formula')
    expect(search()).toHaveValue('')
    expect(line(/^Edit\s*Formula/)).toHaveFocus()
  })

  it('brings a renamed line back on screen when the rest of the list returns above it', async () => {
    const shown: Element[] = []
    Element.prototype.scrollIntoView = function () { shown.push(this) }
    await userEvent.type(search()!, 'milk')
    await rename('Formula')
    expect(shown).toEqual([line(/^Edit\s*Formula/)])
    Reflect.deleteProperty(Element.prototype, 'scrollIntoView')
  })

  it('stays when a renamed line is still found', async () => {
    await userEvent.type(search()!, 'milk')
    await rename('Oat milk')
    expect(search()).toHaveValue('milk')
    expect(line(/^Edit\s*Oat milk/)).toHaveFocus()
  })

  it('goes with the list when the list is cleared', async () => {
    await userEvent.type(search()!, 'milk')
    await userEvent.click(screen.getByRole('button', { name: 'Start my own list' }))
    expect(search()).toBeNull()
    expect(screen.queryByText('Nothing on your list matches.')).toBeNull()
  })

  it('is dropped when Undo brings back a line it would hide, and the keyboard goes to that line', async () => {
    await userEvent.click(line(/^Remove\s*Powdered milk, large tin$/)!)
    await userEvent.type(search()!, 'sneakers')
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(search()).toHaveValue('')
    expect(line(/^Remove\s*Powdered milk, large tin$/)).toHaveFocus()
  })
})
