// Gets a token for the review app that lasts an hour, works only in the calling
// repository, and can only write to pull requests and set commit statuses.
import { sign } from 'node:crypto'
import { appendFileSync } from 'node:fs'
import { request } from './request.mjs'

const { TOKEN, SECRETS, APP_CLIENT_ID, GITHUB_API_URL, GITHUB_REPOSITORY, GITHUB_OUTPUT } = process.env

const secret = await request(`${SECRETS}/code-review-app-key/versions/latest:access`, TOKEN)
const key = Buffer.from(secret.payload.data, 'base64')

const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url')
const now = Math.floor(Date.now() / 1000)
const unsigned = `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode({ iss: APP_CLIENT_ID, iat: now - 60, exp: now + 300 })}`
const jwt = `${unsigned}.${sign('sha256', unsigned, key).toString('base64url')}`

const installation = await request(`${GITHUB_API_URL}/repos/${GITHUB_REPOSITORY}/installation`, jwt)
const { token } = await request(`${GITHUB_API_URL}/app/installations/${installation.id}/access_tokens`, jwt, {
  repositories: [GITHUB_REPOSITORY.split('/')[1]],
  permissions: { pull_requests: 'write', statuses: 'write' },
})
console.log(`::add-mask::${token}`)
appendFileSync(GITHUB_OUTPUT, `token=${token}\nbot=${installation.app_slug}[bot]\n`)
