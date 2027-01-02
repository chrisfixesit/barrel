// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { ListSearch } from './ListSearch'

function Box({ found = 2, boxed = found, start = '' }: { found?: number; boxed?: number; start?: string }) {
  const [value, setValue] = useState(start)
  return <ListSearch value={value} onChange={setValue} found={found} boxed={boxed} total={7} />
}

describe('ListSearch', () => {
  it('is a labelled search box', async () => {
    render(<Box />)
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search your list' }), 'rice')
    expect(screen.getByRole('searchbox')).toHaveValue('rice')
  })

  it('says nothing about matches until something is typed', () => {
    render(<Box />)
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
    expect(screen.queryByRole('button', { name: 'Clear search' })).not.toBeInTheDocument()
  })

  it('says how many lines match, and that they stand out in the 3D view', () => {
    render(<Box start="rice" />)
    expect(screen.getByRole('status')).toHaveTextContent('2 of 7 match, and stand out in 3D.')
  })

  it('does not promise a box for things that have none, such as clothes that fill the gaps', () => {
    render(<Box start="clothes" found={1} boxed={0} />)
    expect(screen.getByRole('status')).toHaveTextContent('1 of 7 match. No box to show in 3D.')
  })

  it('says so when nothing matches', () => {
    render(<Box start="zzz" found={0} />)
    expect(screen.getByRole('status')).toHaveTextContent('Nothing on your list matches.')
  })

  it('clears with one tap and hands the keyboard back to the box', async () => {
    render(<Box start="rice" />)
    await userEvent.click(screen.getByRole('button', { name: 'Clear search' }))
    expect(screen.getByRole('searchbox')).toHaveValue('')
    expect(screen.getByRole('searchbox')).toHaveFocus()
  })
})

describe('ListSearch on paper', () => {
  it('drops the search before printing, so the whole list is printed', () => {
    render(<Box start="rice" />)
    window.dispatchEvent(new Event('beforeprint'))
    expect(screen.getByRole('searchbox')).toHaveValue('')
  })
})
