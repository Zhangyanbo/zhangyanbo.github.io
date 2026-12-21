const icons = {
  arrow: '<path d="M3 12h17m-7-7 7 7-7 7"/>',
  up: '<path d="M12 21V4m-7 7 7-7 7 7"/>',
  back: '<path d="M21 12H4m7-7-7 7 7 7"/>',
  out: '<path d="M5 19 19 5M6 5h13v13"/>',
  moon: '<path d="M20.8 13.6A9 9 0 0 1 10.4 3.2a9 9 0 1 0 10.4 10.4Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M20 4l-2 2M6 18l-2 2"/>',
  email: '<rect x="2" y="4.5" width="20" height="15" rx="2.5"/><path d="m3 6 9 7 9-7"/>',
  scholar: '<path d="m1.5 9 10.5-6 10.5 6L12 15Z"/><path d="M5.5 11.5v5c4 3.6 9 3.6 13 0v-5m3-1.5v7"/>',
  github:
    '<path fill="currentColor" stroke="none" d="M12 .9a11.4 11.4 0 0 0-3.6 22.2c.58.1.8-.25.8-.56V20.4c-3.2.69-3.88-1.36-3.88-1.36-.53-1.32-1.28-1.67-1.28-1.67-1.04-.71.08-.7.08-.7 1.16.08 1.77 1.18 1.77 1.18 1.02 1.78 2.71 1.27 3.37.97.1-.75.4-1.27.73-1.56-2.57-.29-5.26-1.28-5.26-5.7 0-1.26.45-2.29 1.18-3.1-.11-.29-.51-1.47.11-3.06 0 0 .98-.31 3.16 1.18a11 11 0 0 1 5.76 0c2.19-1.5 3.16-1.18 3.16-1.18.62 1.59.23 2.77.11 3.06.74.81 1.18 1.84 1.18 3.1 0 4.43-2.7 5.4-5.27 5.69.42.36.78 1.05.78 2.13v3.16c0 .31.2.67.8.55A11.4 11.4 0 0 0 12 .9Z"/>',
  x: '<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M2 2h6.5l5.15 7.16L20 2h2l-7.4 8.46L22.8 22h-6.55l-5.72-8L3.5 22H1.35l8.2-9.34Zm3 1.6 12.1 16.8h2.64L7.61 3.6Z"/>',
  linkedin:
    '<rect x="2" y="2" width="20" height="20" rx="3"/><path stroke-width="2.4" d="M7 10v7m0-10.6v.1m4.5 10.5v-7m0 2.5c1-3.7 5.5-3.3 5.5.2V17"/>',
  cv: '<path d="M6 2h8l5 5v15H5V2Zm7 0v6h6M9 12h6m-6 4h5"/>',
  close: '<path d="M5 5l14 14M19 5 5 19"/>',
}
export const icon = (name) =>
  `<svg class="icon ${name}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`
