const paths:Record<string,string>={
  scan:'<path d="M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m8 0h3a2 2 0 0 0 2-2v-3"/><circle cx="12" cy="12" r="4"/>',
  history:'<path d="M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v6l4 2"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9.3 8.7a2.8 2.8 0 0 1 5.4.8c0 2-2.7 2.3-2.7 4.4m0 3h.01"/>',
  photo:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="1.5"/><path d="m4 18 5-5 3 3 4-6 5 7"/>',
  stillCamera:'<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="3.5"/>',
  camera:'<rect x="3" y="6.5" width="13" height="11" rx="2.5"/><path d="m16 10 4.3-2.4a.5.5 0 0 1 .7.5v7.8a.5.5 0 0 1-.7.5L16 14"/>',
  table:'<rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="m5 8 2 2m10 4 2 2"/><circle cx="14.5" cy="9.5" r="1"/>',
  expand:'<path d="M8.5 4H4v4.5M15.5 4H20v4.5M4 15.5V20h4.5m7 0H20v-4.5"/>',
  target:'<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.5"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/>',
  pocket:'<path d="M4 19V7a3 3 0 0 1 3-3h12M8 16l9-9m-6 0h6v6"/>',
  angle:'<path d="M3 18h18M4 18 18 5m-7 13a7 7 0 0 0-2-4"/>',
  power:'<path d="M4 19v-3m5 3v-6m5 6V9m5 10V5"/>',
  play:'<path d="m8 4 11 8-11 8z"/>',
  shuffle:'<path d="M3 6h3c4 0 8 12 12 12h3m-4-4 4 4-4 4M3 18h3c1.8 0 3.5-2.2 5-4.4m2.7-4.2C15.2 7.4 16.6 6 18 6h3m-4-4 4 4-4 4"/>',
  sliders:'<path d="M4 7h7m5 0h4M4 17h3m5 0h8"/><circle cx="13.5" cy="7" r="2.5"/><circle cx="9.5" cy="17" r="2.5"/>',
  balls:'<circle cx="8" cy="15.5" r="4.5"/><path d="M14 12a4.5 4.5 0 1 1 .3 7.6M9 9a4.5 4.5 0 1 1 8 0"/>',
  shield:'<path d="M12 3 4 6v5c0 5 4 8 8 10 4-2 8-5 8-10V6z"/><path d="m8.7 11.7 2.2 2.2 4.5-4.5"/>',
  x:'<path d="m6 6 12 12m0-12L6 18"/>',check:'<path d="m4 12 5 5L20 6"/>',
  arrow:'<path d="M4 12h15m-5-5 5 5-5 5"/>', bulb:'<path d="M9 17c0-2.5-3-3.5-3-7a6 6 0 0 1 12 0c0 3.5-3 4.5-3 7zm1 4h4"/>',
  eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/>',
  layers:'<path d="m12 3 9 5-9 5-9-5zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
  cursor:'<path d="m5 3 14 9-7 1-3 7z"/>',
  stop:'<rect x="6" y="6" width="12" height="12" rx="2"/>',trash:'<path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15"/>',
  flash:'<path d="m13 2-9 12h7l-1 8 10-13h-8z"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'
}
export function icon(name:string,size=18){return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+paths[name]+'</svg>'}
export const brandMark='<svg aria-hidden="true" viewBox="0 0 36 36" width="36" height="36"><rect x="1" y="1" width="34" height="34" rx="10" fill="#b4f47b"/><g fill="#172018"><circle cx="11.7" cy="21.5" r="4.9"/><circle cx="22.8" cy="11.8" r="3.6"/><path d="m15.5 28.2 12-13.8 1.4 1.1-11.1 14.5z"/></g><circle cx="10.5" cy="20" r="1" fill="#bcfa8a"/></svg>'
