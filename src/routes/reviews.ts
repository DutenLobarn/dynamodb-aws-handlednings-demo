import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { GetCommand, PutCommand, DeleteCommand, ScanCommand, UpdateCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { ddb } from '../db.js';
import { Review, ReviewSchema, NewReviewSchema, PartialReviewSchema } from '../types.js';

const REVIEWS_TABLE = process.env.REVIEWS_TABLE ?? 'Reviews';
export const reviewsRouter = Router();

// GET /reviews  (small tables only)
reviewsRouter.get('/', async (_req, res) => {
  try {
    const out = await ddb.send(new ScanCommand({ TableName: REVIEWS_TABLE }));
    res.json(out.Items ?? []);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to scan reviews' });
  }
});

// GET /reviews/:id
reviewsRouter.get('/:id', async (req, res) => {
  try {
    const out = await ddb.send(new GetCommand({ TableName: REVIEWS_TABLE, Key: { id: req.params.id } }));
    if (!out.Item) return res.status(404).json({ error: 'Not found' });
    res.json(out.Item);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to get review' });
  }
});

// Optional: GET /reviews/movie/:movieId (efficient if you add a GSI with PK = movieId)
reviewsRouter.get('/movie/:movieId', async (req, res) => {
  const movieId = req.params.movieId;
  try {
    // This will only be efficient if you add a GSI named "GSI_movieId"
    const out = await ddb.send(new QueryCommand({
      TableName: REVIEWS_TABLE,
      IndexName: 'GSI_movieId',
      KeyConditionExpression: 'movieId = :m',
      ExpressionAttributeValues: { ':m': movieId }
    }));
    res.json(out.Items ?? []);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to query by movieId (add GSI_movieId or remove this route)' });
  }
});

// POST /reviews
reviewsRouter.post('/', async (req, res) => {
  try {
    const parsed = NewReviewSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    const now = Date.now();
    const item: Review = { id: uuid(), createdAt: now, ...parsed.data };
    await ddb.send(new PutCommand({ TableName: REVIEWS_TABLE, Item: item, ConditionExpression: 'attribute_not_exists(id)' }));
    res.status(201).json(item);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create review' });
  }
});

// PUT /reviews/:id
reviewsRouter.put('/:id', async (req, res) => {
  try {
    const parsed = PartialReviewSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    const updates = parsed.data;
    if (Object.keys(updates).length === 0) return res.status(400).json({ error: 'Nothing to update' });

    const exprNames: Record<string, string> = {};
    const exprValues: Record<string, any> = {};
    const sets: string[] = [];
    let i = 0;
    for (const [k, v] of Object.entries(updates)) {
      i++;
      const nameKey = `#k${i}`;
      const valueKey = `:v${i}`;
      exprNames[nameKey] = k;
      exprValues[valueKey] = v;
      sets.push(`${nameKey} = ${valueKey}`);
    }

    const out = await ddb.send(new UpdateCommand({
      TableName: REVIEWS_TABLE,
      Key: { id: req.params.id },
      UpdateExpression: `SET ${sets.join(', ')}`,
      ExpressionAttributeNames: exprNames,
      ExpressionAttributeValues: exprValues,
      ReturnValues: 'ALL_NEW'
    }));
    if (!out.Attributes) return res.status(404).json({ error: 'Not found' });
    res.json(out.Attributes);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update review' });
  }
});

// DELETE /reviews/:id
reviewsRouter.delete('/:id', async (req, res) => {
  try {
    const out = await ddb.send(new DeleteCommand({
      TableName: REVIEWS_TABLE,
      Key: { id: req.params.id },
      ReturnValues: 'ALL_OLD'
    }));
    if (!out.Attributes) return res.status(404).json({ error: 'Not found' });
    res.json(out.Attributes);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete review' });
  }
});
