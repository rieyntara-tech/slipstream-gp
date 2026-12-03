window.Keys = {
  up: false,
  down: false,
  left: false,
  right: false,
  space: false,
  restartPressed: false
};

window.initInput = function () {
  function setKey(e, down) {
    var handled = true;
    switch (e.code) {
      case "ArrowUp":
      case "KeyW":
        window.Keys.up = down;
        break;
      case "ArrowDown":
      case "KeyS":
        window.Keys.down = down;
        break;
      case "ArrowLeft":
      case "KeyA":
        window.Keys.left = down;
        break;
      case "ArrowRight":
      case "KeyD":
        window.Keys.right = down;
        break;
      case "Space":
        window.Keys.space = down;
        break;
      case "KeyR":
        if (down) window.Keys.restartPressed = true;
        break;
      default:
        handled = false;
    }
    if (handled) e.preventDefault();
  }

  window.addEventListener("keydown", function (e) {
    setKey(e, true);
  });

  window.addEventListener("keyup", function (e) {
    setKey(e, false);
  });
};

window.initInput();
