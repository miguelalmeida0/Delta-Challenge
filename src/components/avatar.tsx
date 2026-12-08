  function hash(s: string) { let h = 2166136261; for (const c of s) { h ^= (c.codePointAt(0) ?? 0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed: number) { return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const SKIN = ['#F2C9A5', '#E0A47A', '#C98157', '#9C5E3C', '#6E3F27', '#F5D6BC', '#B9754E'];
  const HAIR = ['#1E1A17', '#3B2A20', '#6B4226', '#A8693A', '#D9B26F', '#8C8C8C', '#2A1B3D'];
  export function avatar(name: string, bg: string) {
    const r = rng(hash(name));
    const skin = SKIN[Math.floor(r() * SKIN.length)];
    const hair = HAIR[Math.floor(r() * HAIR.length)];
    const style = Math.floor(r() * 5);
    const tilt = (r() - 0.5) * 10;
    const eyeY = 47 + r() * 4, eyeGap = 9 + r() * 3;
    const smile = r();
    const glasses = r() > 0.78;
    const id = 'a' + hash(name + (bg || '')).toString(36);
    let hairPath = '';
    if (style === 0) hairPath = `<path d="M26 46 C 24 22, 76 18, 76 44 C 70 34, 40 30, 26 46Z" fill="${hair}"/>`;
    if (style === 1) hairPath = `<path d="M24 50 C 20 16, 80 14, 78 52 C 82 70, 76 86, 70 92 L 72 50 C 60 36, 40 34, 30 50 L 30 92 C 22 84, 20 66, 24 50Z" fill="${hair}"/>`;
    if (style === 2) hairPath = `<circle cx="50" cy="30" r="15" fill="${hair}"/><path d="M27 46 C 26 28, 74 26, 74 46 C 64 38, 36 38, 27 46Z" fill="${hair}"/>`;
    if (style === 3) hairPath = `<path d="M28 44 C 30 30, 70 28, 73 42 C 66 40, 50 34, 28 44Z" fill="${hair}"/>`;
    if (style === 4) hairPath = `<path d="M22 54 C 14 30, 40 14, 56 20 C 78 18, 90 40, 78 60 C 80 46, 70 36, 50 36 C 34 36, 26 44, 22 54Z" fill="${hair}"/>`;
    const mouth = smile > 0.5
      ? `<path d="M${50 - 7} 66 Q 50 ${72 + smile * 3} ${50 + 7} 66" stroke="#2B1A12" stroke-width="2.6" fill="none" stroke-linecap="round"/>`
      : `<path d="M${50 - 5} 67 L ${50 + 5} 67" stroke="#2B1A12" stroke-width="2.6" stroke-linecap="round"/>`;
    const gl = glasses ? `<g fill="none" stroke="#1E1A17" stroke-width="2"><circle cx="${50 - eyeGap}" cy="${eyeY}" r="6"/><circle cx="${50 + eyeGap}" cy="${eyeY}" r="6"/><path d="M${50 - eyeGap + 6} ${eyeY} H ${50 + eyeGap - 6}"/></g>` : '';
    return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Illustrated avatar">
      <defs><clipPath id="${id}"><circle cx="50" cy="50" r="50"/></clipPath></defs>
      <g clip-path="url(#${id})">
        <rect width="100" height="100" fill="${bg || '#ddd'}"/>
        <g transform="rotate(${tilt} 50 60)">
          <path d="M18 112 C 20 84, 80 84, 82 112Z" fill="${hair === '#8C8C8C' ? '#3D5A80' : hair}" opacity=".9"/>
          <rect x="43" y="70" width="14" height="14" rx="4" fill="${skin}"/>
          <ellipse cx="50" cy="52" rx="23" ry="26" fill="${skin}"/>
          ${hairPath}
          <circle cx="${50 - eyeGap}" cy="${eyeY}" r="2.6" fill="#1E1A17"/>
          <circle cx="${50 + eyeGap}" cy="${eyeY}" r="2.6" fill="#1E1A17"/>
          ${gl}
          <circle cx="${50 - eyeGap - 4}" cy="${eyeY + 9}" r="3.6" fill="#E77B6B" opacity=".25"/>
          <circle cx="${50 + eyeGap + 4}" cy="${eyeY + 9}" r="3.6" fill="#E77B6B" opacity=".25"/>
          ${mouth}
        </g>
      </g></svg>`;
  };

export function Avatar({name,bg="#2A2738",className=""}:{name:string;bg?:string;className?:string}) { return <span aria-hidden="true" className={className} dangerouslySetInnerHTML={{__html:avatar(name,bg)}} />; }
