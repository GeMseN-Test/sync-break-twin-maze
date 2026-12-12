// Keyboard and mouse both drive the same moveBoth call, so a click on
// the pad and an arrow key are exactly the same keypress to the game.
const KEY_DIRS = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};

export function bindInput(handlers) {
  window.addEventListener("keydown", (event) => {
    if (KEY_DIRS[event.code]) {
      event.preventDefault();
      handlers.move(...KEY_DIRS[event.code]);
    } else if (event.code === "Space") {
      event.preventDefault();
      handlers.phase();
    } else if (event.code === "KeyZ") handlers.undo();
    else if (event.code === "KeyR") handlers.restart();
    else if (event.code === "Enter") handlers.next();
  });
  document.querySelectorAll("[data-dir]").forEach((button) => {
    button.addEventListener("click", () => {
      const [dx, dy] = button.dataset.dir.split(",").map(Number);
      handlers.move(dx, dy);
    });
  });
  document.getElementById("btn-phase").addEventListener("click", handlers.phase);
  document.getElementById("btn-undo").addEventListener("click", handlers.undo);
  document.getElementById("btn-restart").addEventListener("click", handlers.restart);
  document.getElementById("btn-sound").addEventListener("click", handlers.sound);
  document.getElementById("banner-next").addEventListener("click", handlers.next);
}
