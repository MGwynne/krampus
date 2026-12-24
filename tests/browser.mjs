import { chromium } from 'playwright';
export const BASE = process.env.BASE || 'http://localhost:8123';
// "gl-egl" uses the computer's own OpenGL, much quicker than Chromium's built-in software renderer.
export const launch = () => chromium.launch({ channel: 'chromium', args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist'] });
