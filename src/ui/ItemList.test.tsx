// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import type { RigidItem, SoftItem } from '../packing/types'
import { ItemList } from './ItemList'

const rice: RigidItem = { id: 'rice', name: 'Rice, 10 lb bag', w: 380, d: 250, h: 90, weight: 4536, qty: 3, source: 'guess' }
const beans: RigidItem = { id: 'beans', name: 'Beans', w: 200, d: 200, h: 100, weight: 900, qty: 1, source: 'guess' }
const clothes: SoftItem = { id: 'clothes', name: 'Clothes', volume: 15_000_000, weight: 3000, qty: 2, source: 'guess' }

function Editable({ rigid = [rice] }: { rigid?: RigidItem[] }) {
  const [list, setList] = useState({ rigid, soft: [clothes] })
  return <ItemList {...list} units="imperial" colourOf={() => '#C8102E'} inkOf={() => '#FFFFFF'} letterOf={() => 'A'} onChange={setList} />
}

const editRice = () => screen.getByRole('button', { name: /^Edit\s*Rice/ })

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

  it('goes back to the Edit button of the same line when an edit is cancelled', async () => {
    render(<Editable />)
    await userEvent.click(editRice())
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(editRice()).toHaveFocus()
  })

  it('goes back to the Edit button of the same line when an edit is saved', async () => {
    render(<Editable />)
    await userEvent.click(editRice())
    await userEvent.type(screen.getByLabelText('How many'), '{Backspace}5{Enter}')
    expect(screen.getByText('5 ×')).toBeInTheDocument()
    expect(editRice()).toHaveFocus()
  })

  it('follows the line when saving it as soft moves it down the list', async () => {
    render(<Editable rigid={[rice, beans]} />)
    await userEvent.click(editRice())
    await userEvent.click(screen.getByLabelText(/^Soft/))
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    const lines = screen.getAllByRole('listitem')
    expect(lines[0]).toHaveTextContent('Beans')
    expect(lines[1]).toHaveTextContent('Rice, 10 lb bag')
    expect(lines[1]).toHaveTextContent('Fills the gaps')
    expect(editRice()).toHaveFocus()
  })
})
