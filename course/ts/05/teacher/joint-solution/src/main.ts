// TypeScript #5 · Практика урока · Плейлист на классах: решение
class Song {
  id: number;
  title: string;
  seconds: number;

  constructor(id: number, title: string, seconds: number) {
    this.id = id;
    this.title = title;
    this.seconds = seconds;
  }

  left(played: number): number {
    return this.seconds - played;
  }
}

const morning = new Song(1, "Утро", 200);
console.log(morning.title, morning.seconds);
console.log(morning.left(45));

class Playlist {
  private songs: Song[] = [];

  add(song: Song): void {
    this.songs.push(song);
  }

  get count(): number {
    return this.songs.length;
  }

  total(): number {
    return this.songs.reduce((sum, s) => sum + s.seconds, 0);
  }

  remove(id: number): void {
    this.songs = this.songs.filter((s) => s.id !== id);
  }
}

const evening = new Song(2, "Вечер", 180);
const playlist = new Playlist();
playlist.add(morning);
playlist.add(evening);
console.log(playlist.count);
console.log(playlist.total());
playlist.remove(1);
console.log(playlist.total());

interface Speaker {
  play(text: string): void;
}

class PhoneSpeaker implements Speaker {
  play(text: string): void {
    console.log("Телефон играет: " + text);
  }
}

new PhoneSpeaker().play("Вечер");

class Player {
  constructor(private speaker: Speaker) {}

  start(song: Song): void {
    this.speaker.play(song.title + ", " + song.seconds + " сек");
  }
}

new Player(new PhoneSpeaker()).start(evening);

class SilentSpeaker implements Speaker {
  played: string[] = [];
  play(text: string): void {
    this.played.push(text);
  }
}

const silent = new SilentSpeaker();
new Player(silent).start(evening);
console.log(silent.played.length, silent.played[0]);
