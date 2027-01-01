// Сервис: правила хит-парада. Про req и res он не знает
import { HttpError } from "../middleware/errors";
import { songsRepository } from "./songs.repository";

export const songsService = {
  // ▸ 2
  list() {
    const songs = songsRepository.findAll();
    return songs.sort((a, b) => b.fans.length - a.fans.length);
  },
  // ◂

  // ▸ 3
  vote(id: number, guest: string) {
    const song = songsRepository.findById(id);
    if (!song) throw new HttpError(404, "Песни " + id + " нет");
    if (song.fans.includes(guest))
      throw new HttpError(409, "Один гость, один голос");
    return songsRepository.addFan(song, guest);
  },
  // ◂

  add(song: string, guest = "Гость") {
    if (!song) throw new HttpError(400, "Как называется песня?");
    return songsRepository.create(song, guest);
  },
};
