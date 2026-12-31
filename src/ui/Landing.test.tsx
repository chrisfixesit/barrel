// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { encodeLoad } from '../share/codec'
import { EXAMPLE } from '../state/example'
import { STORAGE_KEY } from '../state/storage'
import { Landing } from './Landing'

vi.mock('./PackView', () => ({ default: () => <div>3D view</div> }))

const show = () => render(<MemoryRouter><Landing /></MemoryRouter>)

describe('Landing', () => {
  beforeEach(() => window.localStorage.clear())

  it('asks the question and leads to the packer', () => {
    show()
    expect(screen.getByRole('heading', { level: 1, name: 'Will it all fit?' })).toBeInTheDocument()
    for (const link of screen.getAllByRole('link', { name: 'Pack my barrel' })) expect(link).toHaveAttribute('href', '/pack')
  })

  it('welcomes someone back to a list of their own', () => {
    window.localStorage.setItem(STORAGE_KEY, encodeLoad({ ...EXAMPLE, rigid: [{ ...EXAMPLE.rigid[0], id: 'mine' }], soft: [] }))
    show()
    expect(screen.getAllByRole('link', { name: 'Open my list' })).toHaveLength(2)
  })

  it('turns the sentence into a full line for each thing it names', () => {
    show()
    const lines = [...document.querySelectorAll('.said .line')].map((line) => line.textContent)
    expect(lines).toHaveLength(3)
    for (const name of ['3 × Rice, 10 lb bag', '2 × Luncheon meat, case of 12 tins', '2 × Clothes for one child']) {
      expect(lines.some((line) => line?.includes(name))).toBe(true)
    }
    expect(lines.join()).not.toMatch(/undefined|NaN/)
  })

  it('really repacks the example when something is added, and never saves it', async () => {
    show()
    expect(await screen.findByText('Fits, with room to spare')).toBeInTheDocument()
    const tv = screen.getByRole('button', { name: '32 inch TV' })
    await userEvent.click(tv)
    expect(await screen.findByText("Doesn't all fit")).toBeInTheDocument()
    expect(screen.getByText(/things stay behind/)).toBeInTheDocument()
    await userEvent.click(tv)
    expect(await screen.findByText('Fits, with room to spare')).toBeInTheDocument()
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull()
  })
})
