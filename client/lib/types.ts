export type MessageStatus = 'PENDING' | 'DELIVERED' | 'READ';

export interface Message {
  messageId: string;
  PK: string;
  SK: string;
  senderId: string;
  receiverId: string;
  content: string;
  status: MessageStatus;
  serverTs: string;
}

export type User = 'alice' | 'bob';
