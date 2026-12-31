// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { UndoBar } from './UndoBar'

describe('UndoBar', () => {
  it('says what was removed, puts the keyboard on Undo, and undoes on a press', async () => {
    const onUndo = vi.fn()
    render(<UndoBar removal={{ words: 'Removed Rice, 10 lb bag.' }} onUndo={onUndo} />)
    expect(screen.getByRole('status')).toHaveTextContent('Removed Rice, 10 lb bag.')
    const undo = screen.getByRole('button', { name: 'Undo' })
    expect(undo).toHaveFocus()
    await userEvent.click(undo)
    expect(onUndo).toHaveBeenCalledOnce()
  })

  it('takes the focus again when a second removal reads the same', () => {
    const { rerender } = render(<UndoBar removal={{ words: 'Removed Rice.' }} onUndo={() => {}} />)
    screen.getByRole('button', { name: 'Undo' }).blur()
    rerender(<UndoBar removal={{ words: 'Removed Rice.' }} onUndo={() => {}} />)
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveFocus()
  })

  it('shows no button when there is nothing to undo', () => {
    render(<UndoBar removal={null} onUndo={() => {}} />)
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })
})
