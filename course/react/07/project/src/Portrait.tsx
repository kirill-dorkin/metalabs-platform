import type { ReactNode } from "react";
import Player from "./Player";
import type { Person } from "./band";

export default function Portrait({ person, children }: { person: Person; children: ReactNode }) {
  return (
    <article className={"portrait " + person.id}>
      <div className="spot"><Player id={person.id} /></div>
      <div>
        <h1>{person.name}</h1>
        <p className="role">{person.role}</p>
        <p>{person.about}</p>
        {children}
      </div>
    </article>
  );
}
