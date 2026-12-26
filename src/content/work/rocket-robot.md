Rocket is a small two-legged robot built by a team at USC Makers. He has six joints, a motion sensor and a Jetson for a brain, and his legs are driven by stepper motors. The plan was to teach him to balance and walk in simulation, then run what he learned on the real hardware.

I worked on both halves. In simulation I gave the policy its sense of balance and co-trained it with two teammates. On the robot I wired the electronics and wrote the code that reads the real sensor.

## Training | Training in simulation

We trained in Isaac Lab, with 512 copies of the robot at once and later 1,024. In the full setup each copy gets pushed, has its weight and motor strength changed a little, and has noise added to its sensors, so a policy can't depend on the simulation being exact. An attempt lasts 10 seconds and ends early if he tips too far.

The environment began as Isaac Lab's starter template, whose policy saw 4 numbers. I added the motion sensor to the simulated robot and fed its readings to the policy: how fast he is turning, how he is accelerating, and which way he is facing. Those readings are 10 of the 18 numbers the policy sees today. The other 8 are the positions and speeds of the four stepper joints.

I also wrote the measure of how far he is from upright. It takes his up direction from the sensor and measures its distance from straight up. It started as the first balance reward, and it is now the test that ends an attempt when he tips too far.

From there the three of us trained together, and two teammates took the reward shaping further. Over the April 26 run, the time an average copy stayed on his feet went from about half a second to almost nine.

{fig:curve}

## The robot | On the robot

I wired the Jetson, the motion sensor, the stepper drivers and the ATmega1284P board that drove the motors. On the Jetson I wrote the code that reads the real motion sensor, a BNO055, so the policy gets the same readings on the robot that it trained on. I also wrote the first link that carries the policy's commands to the motors: the Jetson sends six numbers, one per joint, and the motor board turns four of them into step pulses and two into servo angles.

The exported policies run on the robot's Jetson, where one pass through the loop takes much longer than running the network.

| step | time |
| reading the motion sensor | 13.3 ms |
| running the policy | 3.6 ms |
| sending motor commands | 34.6 ms |
| the whole loop | 91.1 ms |
^ Measured on the robot's Jetson, with a 0.05 second delay after each action.

That is about 11 decisions a second. So the simulation was retuned for a policy that decides 10 times a second, and policies were exported at 5, 10, 25 and 50 decisions a second to try on the robot.
