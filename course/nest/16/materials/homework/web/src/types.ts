// Типы — как отвечает API «Кинотеки»
export type Role = "user" | "admin";
export type User = { id: number; email: string; name: string; role: Role };
export type Genre = "drama" | "comedy" | "cartoon" | "scifi";
export type Movie = { id: number; title: string; year: number; genre: Genre };
export type NewMovie = Pick<Movie, "title" | "year" | "genre">;
export type Login = { accessToken: string; user: User };
export type Review = { id: number; text: string; rating: number; userId: number; user: { name: string } };
export type MoviePage = { movie: Movie; avg: number | null; items: Review[] };
export type Stats = { movies: number; reviews: number; users: number; top: { title: string; avg: number } | null };
