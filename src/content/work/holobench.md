HoloBench lets you build LEGO on a screen or a projector with your bare hands. A camera watches both hands, and there is nothing to wear or hold. You can build freely, or pick one of 15 LEGO sets and put it together piece by piece.

It was a team project with USC Makers, shown at the club's showcase in December 2026. I built most of the app: the hand tracking and gesture reading, the 3D scene, the building rules, the sets, and the link to the LED panels. A teammate built moving bricks and stacks, the grasp gesture and the minifigure model.

## Hand tracking | Hand tracking

MediaPipe finds 21 points on each hand in every camera frame. The app reads gestures from the distances between fingertips, divided by the length of the palm. That way a small hand and a large one, or a hand near the camera and one far from it, read the same. Close your hand around a brick to pick it up. Pinch with an empty hand to turn, tilt and zoom the view.

A single camera only gives a rough idea of how far away a hand is, so the hand moves a flat cursor that snaps to the grid of studs, and the brick drops to the lowest height where it fits.

Hand detection took about 15 ms a frame, with spikes to 54 ms, on the same thread that draws the scene, and the picture stalled. I moved detection to a web worker.

## The sets | The sets

The sets come from the LDraw library, which holds fan-made digital models of official LEGO sets. The smallest is a 25-piece lighthouse and the largest is the 1,065-piece Imperial AT-ST. Twelve of the 15 come with building steps and are assembled in that order.

The first piece can go anywhere, and it anchors the set. Each later piece follows your hand at its final height and snaps in when it is close to where it belongs.

## LED panels | The LED panels

{fig:led}

An ESP32 drives two 64×64 LED panels. With most sets they play an idle loop. With the minifigure, when you pick up one of its five pieces, the browser sends the piece's name over USB and the ESP32 draws that piece on the panels.
