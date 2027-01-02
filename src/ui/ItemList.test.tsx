// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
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

  it('shows only the lines a search finds', () => {
    render(<ItemList rigid={[rice, beans]} soft={[clothes]} units="imperial" colourOf={() => '#C8102E'} inkOf={() => '#FFFFFF'} letterOf={() => 'A'} query="bean" />)
    expect(screen.getAllByRole('listitem')).toHaveLength(1)
    expect(screen.getByText('Beans')).toBeInTheDocument()
  })

  it('keeps the list in place, empty, when a search finds nothing', () => {
    render(<ItemList rigid={[rice]} soft={[clothes]} units="imperial" colourOf={() => '#C8102E'} inkOf={() => '#FFFFFF'} letterOf={() => 'A'} query="zzz" />)
    expect(screen.queryAllByRole('listitem')).toHaveLength(0)
    expect(screen.queryByText(/Nothing on the list yet/)).not.toBeInTheDocument()
  })

  const editable = (onChange = vi.fn(), r = [rice]) =>
    render(<ItemList rigid={r} soft={[clothes]} units="imperial" colourOf={() => '#C8102E'} inkOf={() => '#FFFFFF'} letterOf={() => 'A'} onChange={onChange} />)

  it('counts a line up and down with one tap', async () => {
    const onChange = vi.fn()
    editable(onChange)
    await userEvent.click(screen.getByRole('button', { name: 'One more Rice, 10 lb bag' }))
    expect(onChange).toHaveBeenLastCalledWith({ rigid: [{ ...rice, qty: 4 }], soft: [clothes] })
    await userEvent.click(screen.getByRole('button', { name: 'One fewer Clothes' }))
    expect(onChange).toHaveBeenLastCalledWith({ rigid: [rice], soft: [{ ...clothes, qty: 1 }] })
  })

  it('takes the line off the list when the last one is counted down', async () => {
    const onChange = vi.fn()
    editable(onChange, [{ ...rice, qty: 1 }])
    await userEvent.click(screen.getByRole('button', { name: 'Remove Rice, 10 lb bag, the last one' }))
    expect(onChange).toHaveBeenLastCalledWith({ rigid: [], soft: [clothes] })
  })

  it('keeps plus reachable at the most a line can hold, and ignores the press', async () => {
    const onChange = vi.fn()
    editable(onChange, [{ ...rice, qty: 200 }])
    const plus = screen.getByRole('button', { name: 'One more Rice, 10 lb bag' })
    expect(plus).toHaveAttribute('aria-disabled', 'true')
    expect(plus).not.toBeDisabled()
    await userEvent.click(plus)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('has no counting buttons on a list that cannot be changed', () => {
    render(<ItemList rigid={[rice]} soft={[]} units="imperial" colourOf={() => '#C8102E'} inkOf={() => '#FFFFFF'} letterOf={() => 'A'} />)
    expect(screen.queryByRole('button', { name: /One more/ })).toBeNull()
  })

  it('says where each line ended up', () => {
    render(
      <ItemList rigid={[rice]} soft={[clothes]} units="imperial" colourOf={() => '#C8102E'} inkOf={() => '#FFFFFF'} letterOf={() => 'A'}
        whereOf={(id) => (id === 'rice' ? { text: '2 in the barrel, 1 left out', out: true } : { text: 'Both in the barrel', out: false })} />,
    )
    expect(screen.getByText('Rice, 10 lb bag').closest('li')!).toHaveTextContent('2 in the barrel, 1 left out')
    expect(screen.getByText('2 in the barrel, 1 left out').className).toContain('line-where-out')
    expect(screen.getByText('Both in the barrel').className).not.toContain('line-where-out')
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
