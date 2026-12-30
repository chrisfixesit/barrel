// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SharedLoad } from './SharedLoad'
import { toShareHash } from '../share/link'
import { EXAMPLE } from '../state/example'

const View = () => <div>3D view</div>

describe('SharedLoad', () => {
  it('says so plainly when the link is missing or damaged', () => {
    render(<SharedLoad hash="#d=broken" onCopy={() => {}} View={View} />)
    expect(screen.getByRole('heading', { name: "We couldn't find that barrel" })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Pack your own' })).toHaveAttribute('href', '/')
  })

  it('shows what was shared, the answer and the totals, with nothing to edit', async () => {
    render(<SharedLoad hash={toShareHash(EXAMPLE)} onCopy={() => {}} View={View} />)
    expect(await screen.findByText('Fits, with room to spare')).toBeInTheDocument()
    expect(screen.getByText('Rice, 10 lb bag')).toBeInTheDocument()
    expect(screen.getByText('Clothes for one child')).toBeInTheDocument()
    expect(screen.getByText(/17 things, about/)).toBeInTheDocument()
    expect(screen.getByText('from an order')).toBeInTheDocument()
    expect(screen.queryByText('from your order')).not.toBeInTheDocument()
    expect(screen.queryByText('yours')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Edit/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Remove/ })).not.toBeInTheDocument()
  })

  it('hands the load over when the person makes their own copy', async () => {
    const onCopy = vi.fn()
    render(<SharedLoad hash={toShareHash(EXAMPLE)} onCopy={onCopy} View={View} />)
    await userEvent.click(await screen.findByRole('button', { name: 'Make my own copy' }))
    expect(onCopy).toHaveBeenCalledWith(EXAMPLE)
  })
})
