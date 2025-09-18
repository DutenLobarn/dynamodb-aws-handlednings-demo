import { z } from 'zod';

export const MovieSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1),
  year: z.number().int().min(1888).max(3000),
  createdAt: z.number().int(),
});
export type Movie = z.infer<typeof MovieSchema>;

export const NewMovieSchema = MovieSchema.pick({ title: true, year: true });
export type NewMovie = z.infer<typeof NewMovieSchema>;

export const PartialMovieSchema = NewMovieSchema.partial();
export type PartialMovie = z.infer<typeof PartialMovieSchema>;

export const ReviewSchema = z.object({
  id: z.string().uuid(),
  movieId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  text: z.string().min(1),
  createdAt: z.number().int(),
});
export type Review = z.infer<typeof ReviewSchema>;

export const NewReviewSchema = ReviewSchema.pick({ movieId: true, rating: true, text: true });
export type NewReview = z.infer<typeof NewReviewSchema>;

export const PartialReviewSchema = NewReviewSchema.partial();
export type PartialReview = z.infer<typeof PartialReviewSchema>;
