import Avatar from "./Avatar";
import Photo, { type PhotoName } from "./Photo";
import styles from "./Post.module.css";

// ▸ 1
type AuthorProps = { name: string; time?: string };

function Author({ name, time = "только что" }: AuthorProps) {
  return (
    <header>
      <Avatar name={name} />
      <h2>{name}</h2>
      <span>{time}</span>
    </header>
  );
}
// ◂

type PostProps = {
  author: string;
  photo: PhotoName;
  time?: string;
  children: React.ReactNode;
  onLike: (author: string) => void;
};

export default function Post({ author, photo, time, children, onLike }: PostProps) {
  return (
    <article className={styles.post}>
      // ▸ 2
      <Author name={author} time={time} />
      <Photo name={photo} />
      // ◂
      // ▸ 3
      <p className={styles.text}>{children}</p>
      // ◂
      // ▸ 4
      <button className={styles.like} onClick={() => onLike(author)}>
        Нравится
      </button>
      // ◂
    </article>
  );
}
