import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import LoginPage from './LoginPage.jsx'
import RegisterPage from './RegisterPage.jsx'
import { loginAccount, registerAccount, saveSession } from '../services/authApi.js'

jest.mock('../services/authApi.js', () => ({
  loginAccount: jest.fn(),
  registerAccount: jest.fn(),
  saveSession: jest.fn(),
}))

describe('authentication pages', () => {
  beforeEach(() => jest.clearAllMocks())

  it('submits sign-in credentials and saves the returned session', async () => {
    const session = { accessToken: 'signed-token', user: { id: 'user-id', name: 'Taylor' } }
    loginAccount.mockResolvedValue(session)
    render(<MemoryRouter><LoginPage /></MemoryRouter>)

    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'taylor@example.test' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'correct horse battery staple' } })
    fireEvent.click(screen.getByRole('button', { name: /Sign in/ }))

    await waitFor(() => expect(loginAccount).toHaveBeenCalledWith({ email: 'taylor@example.test', password: 'correct horse battery staple' }))
    expect(saveSession).toHaveBeenCalledWith(session)
  })

  it('requires matching passwords before account creation', async () => {
    render(<MemoryRouter><RegisterPage /></MemoryRouter>)
    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Taylor' } })
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'taylor@example.test' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'correct horse battery staple' } })
    fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'not-the-same-password' } })
    fireEvent.click(screen.getByRole('button', { name: /Create account/ }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Passwords do not match.')
    expect(registerAccount).not.toHaveBeenCalled()
  })

  it('registers new accounts without a client-selected role', async () => {
    registerAccount.mockResolvedValue({ accessToken: 'signed-token', user: { id: 'user-id' } })
    render(<MemoryRouter><RegisterPage /></MemoryRouter>)
    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Taylor' } })
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'taylor@example.test' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'correct horse battery staple' } })
    fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'correct horse battery staple' } })
    fireEvent.click(screen.getByRole('button', { name: /Create account/ }))

    await waitFor(() => expect(registerAccount).toHaveBeenCalledWith({ name: 'Taylor', email: 'taylor@example.test', password: 'correct horse battery staple' }))
    expect(saveSession).toHaveBeenCalledWith({ accessToken: 'signed-token', user: { id: 'user-id' } })
  })
})
