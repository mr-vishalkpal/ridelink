import Notification from '../models/Notification.js'

export async function notify(userId, { type, title, body, link }) {
  try {
    await Notification.create({ userId, type, title, body, link })
  } catch (err) {
    console.error('Could not save notification:', err.message)
  }
}

export async function notifyMany(userIds, { type, title, body, link }) {
  if (!userIds.length) return
  try {
    await Notification.insertMany(userIds.map((userId) => ({ userId, type, title, body, link })))
  } catch (err) {
    console.error('Could not save notifications:', err.message)
  }
}