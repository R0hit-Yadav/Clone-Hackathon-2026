/**
 * Tracklane mark, drawn as strokes so the intro can animate it.
 * Three lanes on the left run into a ribbon that climbs, turns across the top,
 * loops round the bowl and drops back down; the middle lane ends at the dot.
 * Returned as a string so the same markup serves the intro (plain DOM) and React.
 */
export function logoSvg(id: string, className = ''): string {
  const g = (n: string) => `${id}-${n}`;
  return `<svg class="${className}" viewBox="190 190 670 650" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="${g('bar')}" gradientUnits="userSpaceOnUse" x1="230" y1="0" x2="640" y2="0">
      <stop class="tl-deep" offset="0" stop-color="#0d2142"/><stop offset="1" stop-color="#1450c8"/>
    </linearGradient>
    <linearGradient id="${g('a')}" gradientUnits="userSpaceOnUse" x1="432" y1="800" x2="830" y2="250">
      <stop class="tl-deep" offset="0" stop-color="#0b1d3a"/><stop offset=".42" stop-color="#0d5ef0"/>
      <stop offset=".78" stop-color="#0bc4d8"/><stop offset="1" stop-color="#14f0cb"/>
    </linearGradient>
    <linearGradient id="${g('c')}" gradientUnits="userSpaceOnUse" x1="0" y1="400" x2="0" y2="800">
      <stop offset="0" stop-color="#16d6c9"/><stop offset=".5" stop-color="#0db4cc"/><stop offset="1" stop-color="#1287b8"/>
    </linearGradient>
    <linearGradient id="${g('b')}" gradientUnits="userSpaceOnUse" x1="516" y1="800" x2="700" y2="315">
      <stop offset="0" stop-color="#103a8c"/><stop offset=".6" stop-color="#0a66ff"/><stop offset="1" stop-color="#0aa6e6"/>
    </linearGradient>
    <radialGradient id="${g('glow')}"><stop offset="0" stop-color="#14f0cb" stop-opacity=".55"/><stop offset="1" stop-color="#14f0cb" stop-opacity="0"/></radialGradient>
  </defs>
  <g fill="none" stroke-linecap="round" stroke-width="52">
    <path class="tl-bar" d="M232 232H630" stroke="url(#${g('bar')})" pathLength="1"/>
    <path class="tl-bar" d="M232 315H468" stroke="url(#${g('bar')})" pathLength="1"/>
    <path class="tl-bar" d="M232 397H428" stroke="url(#${g('bar')})" pathLength="1"/>
    <path class="tl-ribbon" d="M432 792V430A198 198 0 0 1 630 232H737A82.5 82.5 0 0 1 737 397" stroke="url(#${g('a')})" pathLength="1"/>
    <path class="tl-tail" d="M737 397H650A50 50 0 0 0 600 447V792" stroke="url(#${g('c')})" pathLength="1"/>
    <path class="tl-mid" d="M516 792V402A87 87 0 0 1 603 315H676" stroke="url(#${g('b')})" pathLength="1"/>
  </g>
  <circle class="tl-glow" cx="740" cy="315" r="60" fill="url(#${g('glow')})"/>
  <circle class="tl-dot" cx="740" cy="315" r="25" fill="#14f0cb"/>
</svg>`;
}
