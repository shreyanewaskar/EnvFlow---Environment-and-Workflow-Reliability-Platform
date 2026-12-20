import * as auth from '../services/authService.js'

export const register = async (request, response) => response.status(201).json({ data: await auth.registerUser(request.body) })
export const login = async (request, response) => response.json({ data: await auth.loginUser(request.body) })
export const me = async (request, response) => response.json({ data: await auth.getAuthenticatedUser(request.user.id) })
export const logout = async (request, response) => {
	await auth.revokeUserSessions(request.user.id, request.user.tokenVersion)
	response.json({ data: { message: 'Signed out successfully.' } })
}
