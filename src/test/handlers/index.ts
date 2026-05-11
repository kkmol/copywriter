import { agentHandlers } from './agents'
import { selectionHandlers } from './selections'
import { collectionHandlers } from './collections'

export const handlers = [...agentHandlers, ...selectionHandlers, ...collectionHandlers]
