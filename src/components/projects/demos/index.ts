import type { ComponentType } from 'react'

import AlignDemo from './AlignDemo'
import CafeDemo from './CafeDemo'
import CarsDemo from './CarsDemo'
import DogsDemo from './DogsDemo'
import LegoDemo from './LegoDemo'
import RocketDemo from './RocketDemo'
import ScrubDemo from './ScrubDemo'
import SkyDemo from './SkyDemo'
import WrappedDemo from './WrappedDemo'
import type { DemoProps } from './stage'

/** The interactive opening of each project page, by project slug. */
export const DEMOS: Record<string, ComponentType<DemoProps>> = {
  'halo-scrubber': ScrubDemo,
  'fast-mafft': AlignDemo,
  universe: SkyDemo,
  rewardsmith: DogsDemo,
  trove: CafeDemo,
  'claude-code-wrapped': WrappedDemo,
  holobench: LegoDemo,
  'robotaxi-simulation': CarsDemo,
  'rocket-robot': RocketDemo,
}
