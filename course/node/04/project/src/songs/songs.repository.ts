// Хранилище: только хранит песни. fans это гости, которые отдали песне голос
export type Song = { id: number; song: string; guest: string; fans: string[] };

const songs: Song[] = [
  { id: 1, song: "🌴 Лето не кончится", guest: "Айдана", fans: ["Айдана", "Тимур"] },
  { id: 2, song: "🚀 Ракета до луны", guest: "Тимур", fans: ["Тимур"] },
  { id: 3, song: "🕺 Танцы до утра", guest: "Нурбек", fans: ["Нурбек", "Айдана"] },
];

export const songsRepository = {
  findAll: () => [...songs],
  findById: (id: number) => songs.find((s) => s.id === id),
  create(song: string, guest: string) {
    const added: Song = { id: songs.length + 1, song, guest, fans: [guest] };
    songs.push(added);
    return added;
  },
  addFan(song: Song, guest: string) {
    song.fans.push(guest);
    return song;
  },
};
