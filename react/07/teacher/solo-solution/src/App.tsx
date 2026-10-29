// React #7 · Самостоятельно · Блог — решение
import { useEffect } from "react";
import { Link, NavLink, Outlet, Route, Routes, useParams, useSearchParams } from "react-router-dom";
import { posts } from "./data";

function Layout() {
  return (
    <main>
      <header>
        <span className="logo">Блог</span>
        <nav>
          <NavLink to="/" end>Статьи</NavLink>
          <NavLink to="/about">О блоге</NavLink>
        </nav>
      </header>
      <Outlet />
    </main>
  );
}

const TAGS: [string | null, string][] = [
  [null, "Все"],
  ["react", "react"],
  ["ts", "ts"],
];

function PostList() {
  const [params, setParams] = useSearchParams();
  const tag = params.get("tag");
  const visible = tag ? posts.filter((p) => p.tag === tag) : posts;

  return (
    <>
      <h1>Статьи</h1>
      <div className="row">
        {TAGS.map(([value, label]) => (
          <button key={label} className={tag === value ? "active" : ""} onClick={() => setParams(value ? { tag: value } : {})}>
            {label}
          </button>
        ))}
      </div>
      <ul>
        {visible.map((p) => (
          <li key={p.slug}>
            <Link to={"/posts/" + p.slug}>{p.title}</Link>
          </li>
        ))}
      </ul>
    </>
  );
}

function PostPage() {
  const { slug } = useParams();
  const index = posts.findIndex((p) => p.slug === slug);
  const post = posts[index];

  useEffect(() => {
    if (post) console.log("Читаем: " + post.title);
  }, [post]);

  if (!post) return <p className="muted">Статья не найдена</p>;
  const next = posts[index + 1];

  return (
    <>
      <h2>{post.title}</h2>
      <Link className="tag" to={"/?tag=" + post.tag}>#{post.tag}</Link>
      <p>{post.text}</p>
      {next && <Link to={"/posts/" + next.slug}>Дальше: {next.title} →</Link>}
    </>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<PostList />} />
        <Route path="about" element={<h1>О блоге</h1>} />
        <Route path="posts/:slug" element={<PostPage />} />
        <Route
          path="*"
          element={
            <>
              <h2>404</h2>
              <Link to="/">К статьям</Link>
            </>
          }
        />
      </Route>
    </Routes>
  );
}
