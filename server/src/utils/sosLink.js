import crypto from 'node:crypto'

function secret() {
  const value = process.env.SOS_LINK_SECRET
  if (!value || value.length < 32) {
    throw new Error('SOS_LINK_SECRET must be set in .env (at least 32 characters)')
  }
  return value
}

function sign(alertId) {
  return crypto.createHmac('sha256', secret()).update(String(alertId)).digest('hex')
}

export function makeLinkToken(alertId) {
  return `${alertId}.${sign(alertId)}`
}

// Returns the alert id if the token is genuine, otherwise null
export function readLinkToken(token) {
  const [id, signature] = String(token).split('.')
  if (!id || !signature) return null
  if (!/^[0-9a-f]{24}$/i.test(id) || !/^[0-9a-f]{64}$/i.test(signature)) return null

  const expected = Buffer.from(sign(id), 'hex')
  const given = Buffer.from(signature, 'hex')
  if (expected.length !== given.length) return null

  return crypto.timingSafeEqual(expected, given) ? id : null
}