import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  PutCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb';

const client = new DynamoDBClient({ region: process.env.AWS_REGION });
const dynamo = DynamoDBDocumentClient.from(client);
const TABLE = process.env.TABLE_NAME;

export const handler = async (event) => {
  const { senderId, receiverId, content, clientTs } = JSON.parse(event.body);

  // Validate
  if (!senderId || !receiverId || !content) {
    return response(400, {
      error: 'senderId, receiverId, content are required',
    });
  }

  const messageId = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const timestamp = new Date().toISOString();
  const PK = conversationKey(senderId, receiverId);

  // Write 1 — store the message
  await dynamo.send(
    new PutCommand({
      TableName: TABLE,
      Item: {
        PK,
        SK: `${timestamp}#${messageId}`,
        messageId,
        senderId,
        receiverId,
        content,
        status: 'DELIVERED',
        clientTs,
        serverTs: timestamp,
      },
    }),
  );

  // Write 2 — add to receiver's unread list
  await dynamo.send(
    new UpdateCommand({
      TableName: TABLE,
      Key: {
        PK: `USER#${receiverId}`,
        SK: 'UNREAD',
      },
      UpdateExpression:
        'SET unreadItems = list_append(if_not_exists(unreadItems, :empty), :newItem)',
      ExpressionAttributeValues: {
        ':newItem': [{ messageId, PK, SK: `${timestamp}#${messageId}` }],
        ':empty': [],
      },
    }),
  );

  return response(201, { messageId, status: 'DELIVERED', serverTs: timestamp });
};

// Always produces the same key regardless of who is sender/receiver
// so CONV#alice#bob and CONV#bob#alice are the same conversation
const conversationKey = (a, b) => `CONV#${[a, b].sort().join('#')}`;

const response = (statusCode, body) => ({
  statusCode,
  headers: {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    'Access-Control-Allow-Methods': 'GET,POST,PATCH,OPTIONS',
  },
  body: JSON.stringify(body),
});
