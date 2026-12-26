import type { ComponentType } from 'react'

import type { DemoProps } from './stage'

/** The interactive opening of each project page, by project slug. */
export const DEMOS: Record<string, ComponentType<DemoProps>> = {}
