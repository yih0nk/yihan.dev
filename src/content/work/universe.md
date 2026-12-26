Universe is a benchmark for scientific discovery by AI models. The model is given observations of a sky: points of light, and nothing else. Nothing is labeled. It is not told which points are planets, how many bodies there are, or how any of them move.

I lead the project at USC's FORTIS Lab. It is research in progress and unreleased, so there is no code or results here yet.

## The task | The task

From the lights, the model has to work out what it is looking at: the planetary system behind them. Then it has to predict what the sky will look like later.

Every system is randomly generated. A model can answer questions about our own solar system from memory, because the answers are all over its training data. A generated system is not written down anywhere, so there is no known answer to recall. The only way to get it right is to work it out from the observations.

## The renderer | The renderer

I built the renderer in Python. It turns a planetary system into what an observer would see, in about 10 ms per observation.

It models four effects. Light takes time to travel, so a planet appears where it was when the light left it. Light that passes close to a massive body bends, which moves where its source appears to be. Light from a body moving toward the observer arrives bluer, and redder when it is moving away. And one body passing in front of another dims it or hides it.

## The benchmark | The benchmark

The benchmark is 50 randomly generated planetary systems. A run is scored by how much of each system the model recovered.

I also wrote the evaluation harness. One adapter runs any model's API. A sandbox keeps the code the model writes off the network and away from the answer key.
