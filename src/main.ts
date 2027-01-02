import Phaser from "phaser";
import { GameScene } from "./game/scenes/GameScene";

new Phaser.Game({
  type: Phaser.CANVAS,
  parent: "game",
  width: 360,
  height: 640,
  backgroundColor: "#081023",
  scale: { mode: Phaser.Scale.RESIZE, expandParent: false },
  scene: GameScene,
  audio: { noAudio: true },
  disableContextMenu: true,
  banner: false,
});
