import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  GetCommand,
  BatchGetCommand,
} from '@aws-sdk/lib-dynamodb';

const client = new DynamoDBClient({ region: process.env.AWS_REGION });
const dynamo = DynamoDBDocumentClient.from(client);
const TABLE = process.env.TABLE_NAME;

export const handler = async (event) => {
  const userId = event.queryStringParameters?.userId;

  if (!userId) {
    return response(400, { error: 'userId query param required' });
  }

  const { Item } = await dynamo.send(
    new GetCommand({
      TableName: TABLE,
      Key: { PK: `USER#${userId}`, SK: 'UNREAD' },
    }),
  );

  const unreadItems = Item?.unreadItems ?? [];

  if (unreadItems.length === 0) {
    return response(200, { messages: [] });
  }

  const { Responses } = await dynamo.send(
    new BatchGetCommand({
      RequestItems: {
        [TABLE]: {
          Keys: unreadItems.map((item) => ({ PK: item.PK, SK: item.SK })),
        },
      },
    }),
  );

  const messages = Responses?.[TABLE] ?? [];

  return response(200, { messages });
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
