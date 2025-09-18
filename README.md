# DynamoDB + Express + TypeScript Starter

A minimal starter that exposes CRUD endpoints for **/movies** and **/reviews** using AWS SDK v3 and DynamoDB.

## Quick Start

```bash
# 1) Install deps
npm i

# 2) Copy env and fill in your AWS keys (or use AWS CLI profiles)
cp .env.example .env

# 3) Run in dev
npm run dev
```

## Endpoints

- `GET /` health
- `/movies`:
  - `GET /movies` list all (small tables only)
  - `GET /movies/:id` get by id
  - `POST /movies` create `{ title, year }`
  - `PUT /movies/:id` update subset `{ title?, year? }`
  - `DELETE /movies/:id`
- `/reviews` analogous: `{ movieId, rating (1-5), text }`

## DynamoDB Tables (simple version)

Create **two tables** in `eu-north-1`:

- `Movies` with **Partition key**: `id (String)`
- `Reviews` with **Partition key**: `id (String)`

> Optional (recommended for real apps): add a GSI on `Reviews` with partition key `movieId` so you can query by movie efficiently. This starter uses `Scan` for simplicity.

## Local Dev (optional)

You can use **DynamoDB Local** via Docker and set `DYNAMODB_ENDPOINT=http://localhost:8000` in `.env`. The client will auto‑detect and skip auth when an endpoint is provided.
