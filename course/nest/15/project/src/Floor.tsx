// Этаж: спрашиваем отель, можно ли войти. Ответил: двери лифта открываются
import { useQuery } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import { ask } from "./api";
import { Cinema, Pool, Roof } from "./Art";

const SCENES: Record<string, () => JSX.Element> = { pool: Pool, cinema: Cinema, roof: Roof };

export default function Floor() {
  const { id = "" } = useParams();
  return <Lift key={id} id={id} />;
}

function Lift({ id }: { id: string }) {
  const floor = useQuery({ queryKey: ["floor", id], queryFn: () => ask<{ text: string }>("/floors/" + id) });
  const open = !!floor.data && !floor.isError;
  const Scene = SCENES[id];
  return (
    <section className={open ? "lift open" : "lift"}>
      {open && Scene && <Scene />}
      {open && <p className="hello">{floor.data.text}</p>}
      <i className="door" /><i className="door" />
      {!open && (
        <p className={floor.isError ? "sign no" : "sign"} role="status">
          {floor.isError ? floor.error.message : "Лифт едет…"}
        </p>
      )}
    </section>
  );
}
