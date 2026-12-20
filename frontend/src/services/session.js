export function saveSession({ accessToken, user }) {
  if (localStorage.getItem('envflow.ownerId') !== user.id) localStorage.removeItem('envflow.projectId')
  sessionStorage.setItem('envflow.accessToken', accessToken)
  localStorage.setItem('envflow.user', JSON.stringify(user))
  localStorage.setItem('envflow.ownerId', user.id)
  localStorage.setItem('envflow.displayName', user.name)
}

export function clearSession() {
  sessionStorage.removeItem('envflow.accessToken')
  localStorage.removeItem('envflow.accessToken')
  for (const key of ['envflow.user', 'envflow.ownerId', 'envflow.displayName', 'envflow.projectId']) {
    localStorage.removeItem(key)
  }
}
