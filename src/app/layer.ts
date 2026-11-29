import { createPortal } from 'react-dom';
import type { ReactNode } from 'react';

/**
 * Dialogs open from inside sheets and panels, whose stacking would trap them
 * under the tab bar, so they render at the app's top level instead.
 */
export const layer = (node: ReactNode) => createPortal(node, document.getElementById('hop-layer') ?? document.body);
