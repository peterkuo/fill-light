// Match the sixteen round-ended rays in the header at all three icon sizes.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}
function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length),input,number(crc32(input))]);
}
mkdirSync('icons',{recursive:true});
for (const n of [180,192,512]) {
  const data = Buffer.alloc((n*3+1)*n);
  for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
    const dx = (x+.5)/n-.5, dy = (y+.5)/n-.5;
    const step = Math.PI/8;
    const angle = Math.round(Math.atan2(dy,dx)/step)*step;
    const u = Math.cos(angle), v = Math.sin(angle);
    const t = Math.min(.336, Math.max(.188, dx*u + dy*v));
    const distance = Math.hypot(dx-t*u, dy-t*v);
    const coverage = Math.max(0,Math.min(1,(.025-distance)*n+.5));
    const offset = y*(n*3+1)+1+x*3;
    for (const [i, channel] of [255,239,216].entries()) {
      data[offset+i] = Math.round(channel*(1-coverage) + [40,39,37][i]*coverage);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',Buffer.concat([number(n),number(n),Buffer.from([8,2,0,0,0])])),
    chunk('IDAT',deflateSync(data)),chunk('IEND',Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-'+n+'.png',png);
}
