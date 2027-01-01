import { useNavigate, useParams } from "react-router-dom";
import NoPage from "./NoPage";
import Portrait from "./Portrait";
import { band } from "./band";

export default function Member() {
  // ▸ 4
  const { id } = useParams();
  const navigate = useNavigate();
  const person = band.find((m) => m.id === id);
  if (person) return (
    <Portrait person={person}>
      <button onClick={() => navigate(-1)}>Назад</button>
    </Portrait>
  );
  // ◂
  return <NoPage />;
}
