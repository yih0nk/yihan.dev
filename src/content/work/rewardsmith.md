Rewardsmith turns a sentence like "push the ball into the goal" into a trained robot. You type what you want a four-legged robot to do, Claude writes the reward that training will chase, a GPU trains on it for a few minutes, and you get a video of the result with a score.

Four of us built it at Cal Hacks 13.0 in October 2026. I built the training core: putting Claude's reward into the simulator, the compile-and-rollout gate, training, rendering and the measurements. My teammates worked on the agent loop, the server and the board, and on keeping the GPU running.

## Rewards | Why rewards are hard

A robot in simulation learns by trial and error, chasing a number called the reward. Someone has to write the code that computes that number, and a reward that reads correctly can still train the wrong behavior.

One of our own runs shows it. Asked to stand on its hind legs, the robot learned to rear up, drop back down, and rear up again. The reward paid for progress toward upright, and it could collect that payment over and over.

Having a language model write rewards is not our idea. Eureka did it in 2023, and there are others. What we built is the loop around it.

## The test | The pass/fail test

Before any training, Claude writes a pass/fail check for the request, and the check never changes afterwards. It is measured over 32 fresh episodes of up to 10 seconds. By default the robot has to do the thing in at least 80% of them and fall in at most 10%.

Then Claude writes several candidate rewards. Each one is compiled and run for a short rollout, and any error goes back to Claude to fix. The ones that survive train at the same time, one process each.

{fig:code}

## The critic | The critic

Each trained robot is rendered to video and measured. A critic, also Claude, looks at frames from the video and the measurements and gives a score from 0 to 10. The code limits what the critic can give: a robot that fell gets 3 at most, one that gamed its reward gets 3 at most, and one that missed part of the request gets 4 at most.

A request succeeds only if the check passes and the critic gives 8 or more. The two don't always agree. Walking sideways and walking on rough ground scored 7 or 8 from the critic and missed their checks. We added a humanoid on the last morning, and its walk passed the check with a 7 from the critic, one point short.

## Training | Starting from a walker

Training from nothing spends its minutes relearning how to walk. So every request starts from a walker trained in advance, 200 million steps in five and a half minutes.

The first way I used it failed. I kept training the walker on each new reward, and on the ball task every candidate ended up standing still. The ball was reached in 0% of episodes, where training from nothing reached it in 28 to 100%. What worked was freezing the walker and training a small policy on top of it that outputs a walking command of three numbers. The walker turns that command into leg movements.

Two early failures turned out to be bugs and had nothing to do with the rewards. A default setting in the training library reset every robot after 40 steps, which is 0.8 seconds. And the ball was being shuffled at the start of every episode as if it were one of the robot's joints.

## Results | Results

On one RTX 4090, three requests passed both the check and the critic: hop, trot fast, and move the ball to a target. The winning hop held up on 10 of 10 randomized robots and 4 of 4 pushes. The winning ball policy got the ball to the goal in 96.9% of episodes and never fell.

At the hackathon the best reward was also rewritten for a second round of four, which took a request to about nine minutes. In nine recorded runs the second round beat the first in three, so the default is now one round.
