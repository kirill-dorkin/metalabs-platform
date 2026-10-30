// Клиент API «Кинотеки»: токен из localStorage уходит в каждом запросе (урок 15)
import type { Login, Movie, MoviePage, NewMovie, Stats, User } from "./types";

const API = import.meta.env.VITE_API_URL ?? "http://localhost:3000/api";
const TOKEN = "token";

export const getToken = () => localStorage.getItem(TOKEN);
export const setToken = (token: string | null) => (token ? localStorage.setItem(TOKEN, token) : localStorage.removeItem(TOKEN));

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = "Bearer " + token;
  const res = await fetch(API + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  console.log("API: " + method + " " + path + " → " + res.status);
  if (res.status === 401 && token) {
    setToken(null);
    window.dispatchEvent(new Event("auth:expired"));
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json();
  if (!res.ok) throw new ApiError(res.status, [data.message].flat().join("; "));
  return data as T;
}

export const api = {
  login: (email: string, password: string) => request<Login>("POST", "/auth/login", { email, password }),
  me: () => request<User>("GET", "/auth/me"),
  movies: () => request<Movie[]>("GET", "/movies"),
  addMovie: (movie: NewMovie) => request<Movie>("POST", "/movies", movie),
  moviePage: (id: number) => request<MoviePage>("GET", "/movies/" + id + "/reviews"),
  addReview: (movieId: number, text: string, rating: number) => request<unknown>("POST", "/movies/" + movieId + "/reviews", { text, rating }),
  removeReview: (id: number) => request<void>("DELETE", "/reviews/" + id),
  removeMovie: (id: number) => request<void>("DELETE", "/movies/" + id),
  favorites: () => request<Movie[]>("GET", "/favorites"),
  addFavorite: (movieId: number) => request<{ count: number }>("POST", "/favorites/" + movieId),
  removeFavorite: (movieId: number) => request<void>("DELETE", "/favorites/" + movieId),
  stats: () => request<Stats>("GET", "/stats"),
};
