export async function request(url, token, body) {
  const response = await fetch(url, {
    method: body ? 'POST' : 'GET',
    headers: { authorization: `Bearer ${token}` },
    body: body && JSON.stringify(body),
  })
  if (!response.ok) throw new Error(`${response.status} on ${url}: ${await response.text()}`)
  return response.json()
}
