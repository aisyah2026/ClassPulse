// Teacher auth token storage (in-memory module singleton).
// Kept out of localStorage per project rules; a page refresh clears it,
// and the backend invalidates tokens on restart anyway.

let currentToken = null

export function setAuthToken(token) {
  currentToken = token
}

export function getAuthToken() {
  return currentToken
}

export function clearAuthToken() {
  currentToken = null
}
