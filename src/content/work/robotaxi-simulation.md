This is a simulation of two ride-hailing companies competing for the same riders in Manhattan. Each one runs 200 human-driven cars and 200 self-driving cars, and sets its own prices zone by zone every 15 minutes. Each company is a separate learning agent.

I built it as a research project at USC's SIAS Lab in spring 2026. The question behind it: do two competing companies end up with the same strategy, or do they settle into different roles? In the training run saved so far the two split riders close to 50/50, and their learned prices earned about the same as a fixed price.

## The companies | The two companies

The city is 70 Manhattan taxi zones. It began on a 4 by 4 grid of streets with 9 zones and a few cars, and I scaled it to full size in April.

Every 15 minutes each company picks a price multiplier between 0.1 and 2.0 for every zone, one for its human-driven cars and one for its self-driving cars. That is 140 numbers per decision.

Each company learns with PPO on its own, and nothing is shared between them, because real competitors don't train together. A company sees 149 numbers: the time of day, total demand, the flow of trips in and out of each zone, the state of its own fleet, and the other company's average prices. It updates once per simulated day, and it sets prices and nothing else.

## Riders | How riders choose

Each rider compares four options, two companies times two kinds of car, on price, wait and trip time. The fare is $2.50 plus $0.50 a minute, times the company's multiplier for that zone. A cheaper, faster option is more likely to be picked, and it is never certain.

{fig:logit}

Each company then sends its nearest free car. A request that nobody picks up within 15 minutes is dropped. A company's reward is its revenue per completed ride, with penalties for dropped and waiting requests.

## Traffic | Traffic and demand

Traffic can run two ways. One is a fast stand-in with random travel times, for trying things quickly. The other is SUMO, a traffic simulator, on a Manhattan road network of 27,935 road segments, stepped one second at a time.

Demand can be generated, or it can come from New York's public taxi trip records: trips that start and end in Manhattan, grouped into 15-minute windows. The saved run used the stand-in and generated demand.
