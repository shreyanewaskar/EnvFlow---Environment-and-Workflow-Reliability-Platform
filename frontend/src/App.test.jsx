import { render, screen } from '@testing-library/react'
import App from './App.jsx'

describe('EnvFlow application shell', () => {
  it('renders the EnvFlow landing page', () => {
    render(<App />)

    expect(screen.getByRole('heading', { name: 'EnvFlow' })).toBeInTheDocument()
    expect(screen.getByText(/Understand the Environment/)).toBeInTheDocument()
  })
})
