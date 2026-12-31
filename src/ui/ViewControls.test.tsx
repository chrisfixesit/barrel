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

  it('offers Pause while the view turns, and Play once it is still', () => {
    const { rerender } = render(<ViewControls onTurn={() => {}} spin={{ turning: true, toggle: () => {} }} />)
    expect(screen.getByRole('button', { name: 'Pause the turning' })).toBeInTheDocument()
    rerender(<ViewControls onTurn={() => {}} spin={{ turning: false, toggle: () => {} }} />)
    expect(screen.getByRole('button', { name: 'Play the turning' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Play the turning' })).not.toHaveAttribute('aria-pressed')
  })

  it('comes first and works from the keyboard', async () => {
    const toggle = vi.fn()
    render(<ViewControls onTurn={() => {}} spin={{ turning: true, toggle }} />)
    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Pause the turning' })).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    expect(toggle).toHaveBeenCalledTimes(1)
  })

  it('turns the view one step each way', async () => {
    const onTurn = vi.fn()
    render(<ViewControls onTurn={onTurn} />)
    await userEvent.click(screen.getByRole('button', { name: 'Turn left' }))
    await userEvent.click(screen.getByRole('button', { name: 'Turn right' }))
    expect(onTurn.mock.calls).toEqual([[-1], [1]])
  })
})
