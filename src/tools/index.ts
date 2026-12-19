import type { ModelTool } from '../store/app';
import { createArc } from './arc';
import { createEraser } from './eraser';
import { createFollowMe } from './followme';
import { createLine } from './line';
import { createMove } from './move';
import { createNgon } from './ngon';
import { createOffset } from './offset';
import { createPaint } from './paint';
import { createProtractor } from './protractor';
import { createPushPull } from './pushpull';
import { createRect } from './rect';
import { createRotate } from './rotate';
import { createScale } from './scale';
import { createSection } from './section';
import { createSelect } from './select';
import { createTape } from './tape';
import type { ToolModule } from './types';

export const TOOL_MODULES: Record<ModelTool, ToolModule> = {
  select: createSelect(),
  line: createLine(),
  rect: createRect(),
  circle: createNgon(24),
  arc: createArc(),
  polygon: createNgon(6),
  pushpull: createPushPull(),
  move: createMove(),
  rotate: createRotate(),
  scale: createScale(),
  offset: createOffset(),
  followme: createFollowMe(),
  eraser: createEraser(),
  tape: createTape(),
  protractor: createProtractor(),
  paint: createPaint(),
  section: createSection(),
};
