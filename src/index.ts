import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { moviesRouter } from './routes/movies.js';
import { reviewsRouter } from './routes/reviews.js';

const app = express();
app.use(cors());
app.use(express.json());

app.get('/', (_req, res) => {
  res.json({ ok: true, service: 'dynamodb-aws-starter' });
});

app.use('/movies', moviesRouter);
app.use('/reviews', reviewsRouter);

const PORT = Number(process.env.PORT ?? 1337);
app.listen(PORT, () => {
  console.log(`[server] http://localhost:${PORT}`);
});
