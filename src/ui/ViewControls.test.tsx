// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ViewControls } from './ViewControls'

describe('ViewControls', () => {
  it('has only the two turn buttons where the view does not turn by itself', () => {
    render(<ViewControls onTurn={() => {}} />)
    expect(screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(['Turn left', 'Turn right'])
  })

  it('offers to stop while the view turns, and to start once it is still', () => {
    const { rerender } = render(<ViewControls onTurn={() => {}} spin={{ turning: true, toggle: () => {} }} />)
    expect(screen.getByRole('button', { name: 'Stop turning' })).toBeInTheDocument()
    rerender(<ViewControls onTurn={() => {}} spin={{ turning: false, toggle: () => {} }} />)
    expect(screen.getByRole('button', { name: 'Start turning' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Start turning' })).not.toHaveAttribute('aria-pressed')
  })

  it('comes first and works from the keyboard', async () => {
    const toggle = vi.fn()
    render(<ViewControls onTurn={() => {}} spin={{ turning: true, toggle }} />)
    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Stop turning' })).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    expect(toggle).toHaveBeenCalledTimes(1)
  })

  it('zooms one step each way', async () => {
    const step = vi.fn()
    render(<ViewControls onTurn={() => {}} zoom={{ canIn: true, canOut: true, step }} />)
    await userEvent.click(screen.getByRole('button', { name: 'Zoom in' }))
    await userEvent.click(screen.getByRole('button', { name: 'Zoom out' }))
    expect(step.mock.calls).toEqual([[1], [-1]])
  })

  it('says when it can zoom no further, and keeps the button where the keyboard can find it', async () => {
    const step = vi.fn()
    render(<ViewControls onTurn={() => {}} zoom={{ canIn: false, canOut: true, step }} />)
    const zoomIn = screen.getByRole('button', { name: 'Zoom in' })
    expect(zoomIn).toHaveAttribute('aria-disabled', 'true')
    expect(zoomIn).not.toBeDisabled()
    expect(screen.getByRole('button', { name: 'Zoom out' })).not.toHaveAttribute('aria-disabled')
    await userEvent.click(zoomIn)
    expect(step).not.toHaveBeenCalled()
  })

  it('turns the view one step each way', async () => {
    const onTurn = vi.fn()
    render(<ViewControls onTurn={onTurn} />)
    await userEvent.click(screen.getByRole('button', { name: 'Turn left' }))
    await userEvent.click(screen.getByRole('button', { name: 'Turn right' }))
    expect(onTurn.mock.calls).toEqual([[-1], [1]])
  })
})
