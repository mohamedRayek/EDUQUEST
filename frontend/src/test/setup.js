import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Unmount between tests so a rendered guard cannot leak into the next one.
afterEach(() => cleanup());
