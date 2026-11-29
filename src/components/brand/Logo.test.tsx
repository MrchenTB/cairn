import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Logo, LogoMark } from './Logo'

describe('LogoMark', () => {
  it('is decorative by default, so the visible "Lenva" next to it is read only once', () => {
    const { container } = render(<LogoMark />)
    const svg = container.querySelector('svg')
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(svg).not.toHaveAttribute('role')
  })

  it('becomes a named image when given a title', () => {
    render(<LogoMark title="Lenva" />)
    expect(screen.getByRole('img', { name: 'Lenva' })).toBeInTheDocument()
  })

  it('draws the L and the triangle (no leftover Cairn stones) in a square box', () => {
    const { container } = render(<LogoMark size={18} />)
    const svg = container.querySelector('svg')!
    expect(svg).toHaveAttribute('width', '18')
    expect(svg).toHaveAttribute('height', '18')
    expect(svg.querySelectorAll('path')).toHaveLength(2)
    expect(svg.querySelector('ellipse')).toBeNull()
  })

  it('mono is all currentColor; brand colours the triangle with the --brand-mark token', () => {
    const { container: mono } = render(<LogoMark />)
    expect(mono.querySelectorAll('path')[1]).not.toHaveAttribute('fill')

    const { container: brand } = render(<LogoMark tone="brand" />)
    const svg = brand.querySelector('svg')!
    expect(svg).toHaveClass('text-fg')
    expect(svg.querySelectorAll('path')[1]).toHaveAttribute('fill', 'var(--brand-mark)')
  })
})

describe('Logo', () => {
  it('shows the Lenva wordmark as text and hides the mark from assistive tech', () => {
    const { container } = render(<Logo />)
    expect(screen.getByText('Lenva')).toBeInTheDocument()
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })

  it('without the wordmark, the mark carries the name', () => {
    render(<Logo wordmark={false} />)
    expect(screen.getByRole('img', { name: 'Lenva' })).toBeInTheDocument()
    expect(screen.queryByText('Lenva')).toBeNull()
  })
})
