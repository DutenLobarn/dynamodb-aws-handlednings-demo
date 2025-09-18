// Centralized DynamoDB DocumentClient
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';

const {
  AWS_REGION = 'eu-north-1',
  DYNAMODB_ENDPOINT,
} = process.env;

const baseClient = new DynamoDBClient({
  region: AWS_REGION,
  ...(DYNAMODB_ENDPOINT
    ? { endpoint: DYNAMODB_ENDPOINT, credentials: { accessKeyId: 'dummy', secretAccessKey: 'dummy' } }
    : {}),
});

export const ddb = DynamoDBDocumentClient.from(baseClient, {
  marshallOptions: { removeUndefinedValues: true },
});
