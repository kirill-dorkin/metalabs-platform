// Готовый игровой движок: рисует то, что пришло с сервера. Другой картридж это другие данные, а код тот же
import { useEffect, useRef, useState } from "react";
import type { GameData, Paint } from "./api";
import { press } from "./Console";

const W = 128, H = 80, GROUND = 68, GRAVITY = 0.3, JUMP = 5;

function sprite(ctx: CanvasRenderingContext2D, rows: string[], paint: Paint, left: number, top: number) {
  rows.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c === ".") return;
      ctx.fillStyle = paint[c];
      ctx.fillRect(Math.round(left) + x, Math.round(top) + y, 1, 1);
    })
  );
}

export default function Game({ game }: { game: GameData }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<"ready" | "play" | "over">("ready");
  const [score, setScore] = useState(0);

  useEffect(() => {
    const ctx = canvas.current!.getContext("2d")!;
    let now: "ready" | "play" | "over" = "ready";
    let high = 0, fall = 0, way = 0, points = 0, frame = 0, last = 0, rest = 0, ended = 0;
    let blocks: { x: number; passed: boolean }[] = [];
    setPhase("ready");
    setScore(0);

    function draw() {
      const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
      sky.addColorStop(0, game.sky[0]);
      sky.addColorStop(1, game.sky[1]);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = game.sun;
      ctx.beginPath();
      ctx.arc(108, 36, 8, 0, 7);
      ctx.fill();
      ctx.fillStyle = game.hills;
      for (let x = 0; x < W; x++) {
        const far = x + way * 0.3;
        const top = 54 + Math.sin(far / 17) * 7 + Math.sin(far / 7) * 2;
        ctx.fillRect(x, Math.round(top), 1, GROUND - Math.round(top));
      }
      ctx.fillStyle = game.ground;
      ctx.fillRect(0, GROUND, W, H - GROUND);
      ctx.fillStyle = "rgb(0 0 0 / 0.16)";
      for (let i = 0; i < 9; i++) ctx.fillRect(Math.round((((i * 23 - way) % 184) + 184) % 184) - 12, GROUND + 5 + (i % 3) * 3, 6, 1);
      for (const b of blocks) sprite(ctx, game.block, game.blockPaint, b.x, GROUND - game.block.length + 1);
      const hero = game.hero[now === "play" && high === 0 && Math.floor(way / 9) % 2 ? 1 : 0];
      sprite(ctx, hero, game.paint, 12, GROUND - hero.length + 2 - high);
    }

    function step() {
      const speed = game.speed + Math.min(points, 20) * 0.05;
      way += speed;
      if (high > 0 || fall > 0) {
        high = Math.max(0, high + fall);
        fall = high === 0 ? 0 : fall - GRAVITY;
      }
      const lastX = blocks.length ? blocks[blocks.length - 1].x : 0;
      if (lastX < W - 60 - speed * 14) blocks.push({ x: W + 10 + Math.random() * 60, passed: false });
      for (const b of blocks) {
        b.x -= speed;
        const near = b.x < 12 + game.hero[0][0].length - 5 && b.x + game.block[0].length > 17;
        if (near && high < game.block.length - 3) {
          now = "over";
          ended = performance.now();
          setPhase("over");
        }
        if (!b.passed && b.x + game.block[0].length < 12) {
          b.passed = true;
          setScore(++points);
        }
      }
      blocks = blocks.filter((b) => b.x > -20);
    }

    function tick(time: number) {
      rest = Math.min(rest + time - last, 100);
      last = time;
      for (; rest >= 16 && now === "play"; rest -= 16) step();
      draw();
      if (now === "play") frame = requestAnimationFrame(tick);
    }

    function onPress() {
      if (now === "play") {
        if (high === 0) fall = JUMP;
        return;
      }
      if (performance.now() - ended < 500 && now === "over") return; // дать увидеть счёт
      now = "play";
      high = fall = points = rest = 0;
      blocks = [];
      last = performance.now();
      setPhase("play");
      setScore(0);
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(tick);
    }

    function onKey(e: KeyboardEvent) {
      if (e.repeat || (e.code !== "KeyA" && e.code !== "ArrowUp")) return;
      e.preventDefault();
      onPress();
    }

    draw();
    window.addEventListener("press-a", onPress);
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("press-a", onPress);
      window.removeEventListener("keydown", onKey);
    };
  }, [game.id]); // обновилось число игроков: игру не прерываем

  return (
    <div className="screen game" onPointerDown={press}>
      <canvas ref={canvas} width={W} height={H} role="img" aria-label={"Игра «" + game.title + "»"} />
      {phase === "play" && <p className="score">{score}</p>}
      {phase !== "play" && (
        <div className="title">
          <h2>{phase === "ready" ? game.title : "Счёт: " + score}</h2>
          <p>{phase === "ready" ? game.hint + ". Старт: кнопка A" : "Ещё раз: кнопка A"}</p>
        </div>
      )}
    </div>
  );
}
