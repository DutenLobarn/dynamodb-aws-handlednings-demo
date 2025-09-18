import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { GetCommand, PutCommand, DeleteCommand, ScanCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { ddb } from '../db.js';
import { Movie, MovieSchema, NewMovieSchema, PartialMovieSchema } from '../types.js';

const MOVIES_TABLE = process.env.MOVIES_TABLE ?? 'Movies';
export const moviesRouter = Router();

// GET /movies  (small tables only)
moviesRouter.get('/', async (_req, res) => {
  try {
    const out = await ddb.send(new ScanCommand({ TableName: MOVIES_TABLE }));
    res.json(out.Items ?? []);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to scan movies' });
  }
});

// GET /movies/:id
moviesRouter.get('/:id', async (req, res) => {
  try {
    const out = await ddb.send(new GetCommand({ TableName: MOVIES_TABLE, Key: { id: req.params.id } }));
    if (!out.Item) return res.status(404).json({ error: 'Not found' });
    res.json(out.Item);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to get movie' });
  }
});

// POST /movies
moviesRouter.post('/', async (req, res) => {
  try {
    const parsed = NewMovieSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    const now = Date.now();
    const item: Movie = { id: uuid(), title: parsed.data.title, year: parsed.data.year, createdAt: now };
    await ddb.send(new PutCommand({ TableName: MOVIES_TABLE, Item: item, ConditionExpression: 'attribute_not_exists(id)' }));
    res.status(201).json(item);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create movie' });
  }
});

// PUT /movies/:id (partial update)
moviesRouter.put('/:id', async (req, res) => {
  try {
    const parsed = PartialMovieSchema.safeParse(req.body);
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
      TableName: MOVIES_TABLE,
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
    res.status(500).json({ error: 'Failed to update movie' });
  }
});

// DELETE /movies/:id
moviesRouter.delete('/:id', async (req, res) => {
  try {
    const out = await ddb.send(new DeleteCommand({
      TableName: MOVIES_TABLE,
      Key: { id: req.params.id },
      ReturnValues: 'ALL_OLD'
    }));
    if (!out.Attributes) return res.status(404).json({ error: 'Not found' });
    res.json(out.Attributes);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete movie' });
  }
});
