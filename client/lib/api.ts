export const API_BASE = process.env.NEXT_PUBLIC_API_URL!;

export async function sendMessage(
  senderId: string,
  receiverId: string,
  content: string,
) {
  const res = await fetch(`${API_BASE}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ senderId, receiverId, content }),
  });
  return res.json();
}

export async function getUnread(userId: string) {
  const res = await fetch(`${API_BASE}/messages/unread?userId=${userId}`);
  return res.json();
}

export async function markRead(
  messageId: string,
  userId: string,
  PK: string,
  SK: string,
) {
  const res = await fetch(`${API_BASE}/messages/${messageId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messageId, userId, PK, SK }),
  });
  return res.json();
}
