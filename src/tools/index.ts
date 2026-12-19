import type { DrawTool } from '../store/app';
import { createArc } from './arc';
import { createLine } from './line';
import { createNgon } from './ngon';
import { createRect } from './rect';
import type { ToolModule } from './types';

export const TOOL_MODULES: Record<DrawTool, ToolModule> = {
  line: createLine(),
  rect: createRect(),
  circle: createNgon(24),
  arc: createArc(),
  polygon: createNgon(6),
};
