// Interface icons, drawn as text so they stay as chunky as everything else.
const ICONS = {
  paw: ['..#..#..', '.##..##.', '........', '#..##..#', '#.####.#', '..####..', '.######.', '..#..#..'],
  sound: ['...#....', '..##..#.', '####.#.#', '####.#.#', '####.#.#', '####.#.#', '..##..#.', '...#....'],
  muted: ['...#....', '..##....', '####.#.#', '####.#.#', '####..#.', '####.#.#', '..##.#.#', '...#....'],
  pause: ['........', '.##..##.', '.##..##.', '.##..##.', '.##..##.', '.##..##.', '.##..##.', '........'],
  claw: ['.....#.#', '...#.#.#', '.#.#.#.#', '.#.#.##.', '.#.##.#.', '.##.#.#.', '.#.#.#..', '#.#.#...'],
  dash: ['........', '....##..', '###..##.', '......##', '.####.##', '......##', '###..##.', '....##..'],
  rage: ['...#....', '..##..#.', '.###.##.', '.######.', '########', '###..###', '.##..##.', '..####..'],
  fish: ['........', '#...###.', '##.#####', '.####.##', '.#######', '##.#####', '#...###.', '........'],
  swap: ['..#.....', '.#######', '..#.....', '........', '........', '.....#..', '#######.', '.....#..'],
} as const;

export type IconName = keyof typeof ICONS;

export function icon(name: IconName): SVGSVGElement {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 8 8');
  svg.setAttribute('class', 'icon');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('shape-rendering', 'crispEdges');
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', ICONS[name].flatMap((row, y) => [...row].map((dot, x) => (dot === '#' ? `M${x} ${y}h1v1h-1z` : ''))).join(''));
  path.setAttribute('fill', 'currentColor');
  svg.append(path);
  return svg;
}
