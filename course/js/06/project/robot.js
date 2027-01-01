// Готовая часть: сам робот. Команды встают в очередь и идут по порядку, одна за другой
const robot = {
  at: 1, steps: 0, queue: [], run: null, said: 0,
  el: (id) => document.getElementById(id),
  wait: (ms) => new Promise((done) => setTimeout(done, ms)),
  add(action) {
    robot.queue.push(action);
    robot.run ??= robot.play();
  },
  async play() {
    await null;
    while (robot.queue.length) await robot.queue.shift()();
    robot.run = null;
  },
  // поставить класс на время движения
  async pose(name, ms) {
    robot.el("robot").classList.add(name);
    await robot.wait(ms);
    robot.el("robot").classList.remove(name);
  },
  // дать дочитать прошлую фразу
  read: () => robot.wait(Math.max(0, robot.said + 900 - Date.now())),
  // заряд считает функция getCharge из script.js. Её ещё нет: едем без счёта
  left: (steps) => (typeof getCharge === "function" ? getCharge(steps) : 100),
  draw() {
    robot.el("room").style.setProperty("--part", robot.at / 6);
    robot.el("robot").dataset.at = robot.at;
    if (typeof getCharge !== "function") return;
    const charge = robot.left(robot.steps);
    robot.el("charge").textContent = charge + "%";
    robot.el("level").style.width = Math.min(100, Math.max(0, Number(charge) || 0)) + "%";
    robot.el("battery").dataset.low = charge < 50;
  },
};

function say(text) {
  robot.add(async () => {
    await robot.read();
    robot.el("bubble").textContent = text;
    robot.said = Date.now();
  });
}

function wave() {
  robot.add(() => { robot.pose("wave", 1200); });
}

function go(side, steps) {
  robot.add(async () => {
    const shift = side === "влево" ? -1 : 1;
    robot.el("robot").classList.add("ride");
    for (let i = 0; i < steps; i++) {
      const next = robot.at + shift;
      if (next < 0 || next > 6) break;
      if (robot.left(robot.steps + 1) < 0) { robot.el("bubble").textContent = "Батарея села"; break; }
      robot.at = next;
      robot.steps++;
      robot.draw();
      await robot.wait(200);
    }
    robot.el("robot").classList.remove("ride");
  });
}

function hop(height) {
  robot.add(async () => {
    await robot.read();
    robot.el("bubble").textContent = "";
    robot.el("robot").style.setProperty("--high", Math.min(4, Number(height) || 0) * -14 + "%");
    await robot.pose("hop", 600);
  });
}

function spin() {
  robot.add(() => robot.pose("spin", 900));
}

function take() {
  robot.add(async () => {
    await robot.read();
    robot.el("gift").style.opacity = 0;
    robot.el("robot").classList.add("carry");
    await robot.wait(300);
  });
}

function confetti() {
  robot.add(() => {
    const colors = ["#e5446d", "#ffd75e", "#23b5bf", "#6c5ce0", "#3fb36b"];
    for (let i = 0; i < 60; i++) {
      const bit = document.createElement("i");
      bit.className = "bit";
      bit.style.cssText = `left:${Math.random() * 100}%;background:${colors[i % 5]};animation-delay:${Math.random() * 0.9}s;--side:${Math.random() * 120 - 60}px`;
      robot.el("room").append(bit);
      setTimeout(() => bit.remove(), 4000);
    }
  });
}
