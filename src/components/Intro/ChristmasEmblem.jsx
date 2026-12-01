import Puppet from '../Puppet/Puppet.jsx';
import { SANTA } from '../Puppet/puppets.js';

// Corona navideña con lazo, bayas y luces; Santa, animado, asoma delante de ella.
const LEAVES = Array.from({ length: 44 }, (_, index) => {
  const angle = (index / 44) * Math.PI * 2;
  const radius = index % 2 ? 72 : 62;
  return {
    x: 100 + Math.cos(angle) * radius,
    y: 100 + Math.sin(angle) * radius,
    rotate: (angle * 180) / Math.PI + (index % 2 ? 60 : -50),
    fill: ['#1f7a4c', '#155c39', '#2b8f5a', '#0f4a2d'][index % 4],
  };
});

const BERRIES = Array.from({ length: 9 }, (_, index) => {
  const angle = (index / 9) * Math.PI * 2 - Math.PI / 2;
  return [-4, 3, 0].map((offset, berry) => ({
    x: 100 + Math.cos(angle) * 68 + offset,
    y: 100 + Math.sin(angle) * 68 + (berry === 2 ? -5 : 2),
  }));
}).flat();

const LIGHTS = Array.from({ length: 14 }, (_, index) => {
  const angle = (index / 14) * Math.PI * 2 + 0.2;
  return { x: 100 + Math.cos(angle) * 80, y: 100 + Math.sin(angle) * 80, delay: (index * 0.31) % 2.2, color: ['#ffd36b', '#ff6b78', '#fff3c4'][index % 3] };
});

export default function ChristmasEmblem() {
  return (
    <div className="xmas-emblem">
      <span className="xmas-emblem__glow" aria-hidden="true" />
      <svg className="xmas-emblem__wreath" viewBox="0 0 200 200" aria-hidden="true">
        {LEAVES.map((leaf, index) => (
          <ellipse key={index} cx={leaf.x} cy={leaf.y} rx="15" ry="6.5" fill={leaf.fill} transform={`rotate(${leaf.rotate} ${leaf.x} ${leaf.y})`} />
        ))}
        {LEAVES.filter((_, index) => index % 3 === 0).map((leaf, index) => (
          <ellipse key={`snow-${index}`} cx={leaf.x} cy={leaf.y - 4} rx="6" ry="2.4" fill="#f4f8ff" opacity=".85" transform={`rotate(${leaf.rotate / 4} ${leaf.x} ${leaf.y})`} />
        ))}
        {BERRIES.map((berry, index) => <circle key={`berry-${index}`} cx={berry.x} cy={berry.y} r="3.6" fill="#d6203a" stroke="#7a0b1b" strokeWidth=".8" />)}
        {LIGHTS.map((light, index) => (
          <circle className="xmas-light" key={`light-${index}`} cx={light.x} cy={light.y} r="2.6" fill={light.color} style={{ '--delay': `${light.delay}s`, '--glow': light.color }} />
        ))}
        <g transform="translate(100 31)">
          <path d="M-4 0-22 34l9-2 5 8L0 6ZM4 0l18 34-9-2-5 8L0 6Z" fill="#a50f22" />
          <path d="M0 0C-12-16-36-14-30 0c4 9 20 6 30 0ZM0 0C12-16 36-14 30 0c-4 9-20 6-30 0Z" fill="#d6203a" stroke="#8c0c1d" strokeWidth="1.2" />
          <ellipse rx="7" ry="6" fill="#b3172d" />
        </g>
      </svg>
      <Puppet rig={SANTA} className="xmas-emblem__santa" label="Santa con el pulgar arriba y su saco de regalos. Tócalo para que se ría" />
    </div>
  );
}
