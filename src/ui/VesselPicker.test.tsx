// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { vesselById } from '../catalogue/vessels'
import { VesselPicker } from './VesselPicker'

const barrel = vesselById('barrel-55')
const show = (chosen: boolean | undefined, onChange = vi.fn()) =>
  render(<VesselPicker vessel={barrel} units="imperial" chosen={chosen} onUnits={() => {}} onChange={onChange} />)

describe('VesselPicker', () => {
  it('asks for a choice, and stands out, until one is made', () => {
    const { container } = show(false)
    const select = screen.getByLabelText('What are you packing into?') as HTMLSelectElement
    expect(select.value).toBe('')
    expect(select.selectedOptions[0].textContent).toBe('Choose a barrel or box')
    expect(container.querySelector('.vessel')!.className).toContain('vessel-choose')
    expect(screen.getByText(/Choose one to start/)).toBeTruthy()
  })

  it('takes the barrel that is already shown as a choice', async () => {
    const onChange = vi.fn()
    show(false, onChange)
    await userEvent.selectOptions(screen.getByLabelText('What are you packing into?'), 'Barrel, 55 gallon')
    expect(onChange).toHaveBeenCalledWith(barrel)
  })

  it('shows the chosen one plainly once it is made', () => {
    const { container } = show(true)
    const select = screen.getByLabelText('What are you packing into?') as HTMLSelectElement
    expect(select.value).toBe('barrel-55')
    expect(screen.queryByText('Choose a barrel or box')).toBeNull()
    expect(container.querySelector('.vessel')!.className).not.toContain('vessel-choose')
    expect(screen.getByText(/Inside it is/)).toBeTruthy()
  })
})
