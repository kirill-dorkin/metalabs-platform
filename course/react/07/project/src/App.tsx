import { Route, Routes } from "react-router-dom";
import Layout from "./Layout";
import Home from "./Home";
import Tour from "./Tour";
import Member from "./Member";
import NoPage from "./NoPage";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        // ▸ 2
        <Route index element={<Home />} />
        <Route path="tour" element={<Tour />} />
        <Route path="band/:id" element={<Member />} />
        // ◂
        <Route path="*" element={<NoPage />} />
      </Route>
    </Routes>
  );
}
