import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  TransactWriteCommand,
  GetCommand,
} from '@aws-sdk/lib-dynamodb';

const client = new DynamoDBClient({ region: process.env.AWS_REGION });
const dynamo = DynamoDBDocumentClient.from(client);
const TABLE = process.env.TABLE_NAME;

export const handler = async (event) => {
  const { messageId, userId, PK, SK } = JSON.parse(event.body);

  if (!messageId || !userId || !PK || !SK) {
    return response(400, { error: 'messageId, userId, PK, SK are required' });
  }

  // Fetch Bob's current unread list so we can remove this messageId
  const { Item } = await dynamo.send(
    new GetCommand({
      TableName: TABLE,
      Key: { PK: `USER#${userId}`, SK: 'UNREAD' },
    }),
  );

  const currentList = Item?.messageIds ?? [];
  const updatedList = currentList.filter((id) => id !== messageId);

  // Atomic transaction — both succeed or both fail
  await dynamo.send(
    new TransactWriteCommand({
      TransactItems: [
        {
          // Update 1 — mark message as READ
          Update: {
            TableName: TABLE,
            Key: { PK, SK },
            UpdateExpression: 'SET #s = :read',
            ExpressionAttributeNames: { '#s': 'status' },
            ExpressionAttributeValues: { ':read': 'READ' },
          },
        },
        {
          // Update 2 — replace unread list without this messageId
          Update: {
            TableName: TABLE,
            Key: { PK: `USER#${userId}`, SK: 'UNREAD' },
            UpdateExpression: 'SET messageIds = :updated',
            ExpressionAttributeValues: { ':updated': updatedList },
          },
        },
      ],
    }),
  );

  return response(200, { messageId, status: 'READ' });
};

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
