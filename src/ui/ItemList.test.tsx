// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { RigidItem, SoftItem } from '../packing/types'
import { ItemList } from './ItemList'

const rice: RigidItem = { id: 'rice', name: 'Rice, 10 lb bag', w: 380, d: 250, h: 90, weight: 4536, qty: 3, source: 'guess' }
const clothes: SoftItem = { id: 'clothes', name: 'Clothes', volume: 15_000_000, weight: 3000, qty: 2, source: 'guess' }

describe('ItemList', () => {
  it('marks each boxed line with the letter its boxes carry in the 3D view, and says how many', () => {
    render(<ItemList rigid={[rice]} soft={[clothes]} units="imperial" colourOf={() => '#C8102E'} inkOf={() => '#FFFFFF'} letterOf={() => 'A'} />)
    const line = screen.getByText('Rice, 10 lb bag').closest('li')!
    expect(line).toHaveTextContent('Box A')
    expect(line).toHaveTextContent('3 × Rice, 10 lb bag')
  })

  it('gives no letter to things that only fill the gaps', () => {
    render(<ItemList rigid={[rice]} soft={[clothes]} units="imperial" colourOf={() => '#C8102E'} inkOf={() => '#FFFFFF'} letterOf={() => 'A'} />)
    const line = screen.getByText('Clothes').closest('li')!
    expect(line).not.toHaveTextContent('Box')
    expect(line).toHaveTextContent('2 × Clothes')
  })
})
