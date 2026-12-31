// Real bodies and systems. re = radius in Earth radii, day = orbital period in days.
// Radii marked est are not measured directly (found by the star's wobble), so they are estimates.
const P = (id, name, re, day, kind, colors, fact, more = {}) => ({ id, name, re, day, kind, colors, fact, ...more });
const rock = ['#5a4a42', '#8d7566', '#c9b3a0'], warm = ['#4a1c14', '#a3452b', '#e2a06a'], hot = ['#2a0a08', '#8f1d10', '#ff8a2e'],
  sea = ['#14406e', '#2f7f9e', '#b9d9c8'], ice = ['#6f9fb5', '#b5d5df', '#f3fbff'], gas = ['#7d5a86', '#c99bb0', '#f2dccb'], blue = ['#23508f', '#4f8fc9', '#a9d8ee'];

export const SYSTEMS = [
  { id: 'sol', name: 'Solar System', ly: 0, ra: 0, dec: 0, stars: [{ name: 'Sun', color: '#ffd27a', size: 2.6 }], fact: 'Home. One star, eight planets, and Pluto, which was reclassified as a dwarf planet in 2006.', planets: [
    P('mercury', 'Mercury', .383, 88, 'rock', rock, 'The smallest planet. One day there, from sunrise to sunrise, lasts 176 Earth days.'),
    P('venus', 'Venus', .95, 224.7, 'cloud', ['#b98a4a', '#dcb878', '#f6e6bd'], 'The hottest planet, about 465 °C all over, because its thick carbon dioxide air traps heat.'),
    P('earth', 'Earth', 1, 365.25, 'earth', ['#12407a', '#2c7a3f', '#c8b27a'], 'The only place we know of with life. About 71% of the surface is ocean.', { moons: [
      P('moon', 'Moon', .273, 27.3, 'rock', ['#6b6b70', '#9a9a9e', '#d5d4d0'], 'Twelve people have walked on it, all between 1969 and 1972.')] }),
    P('mars', 'Mars', .532, 687, 'rock', ['#6e2a16', '#b8562f', '#e3a06d'], 'Has the tallest volcano known in the Solar System, Olympus Mons, about 22 km high.', { caps: true }),
    P('jupiter', 'Jupiter', 11.2, 4333, 'gas', ['#8a5a3c', '#d8b48a', '#f5e9d6'], 'More than twice as heavy as all the other planets combined. Its Great Red Spot is a storm wider than Earth.', { spot: '#b5452c', moons: [
      P('io', 'Io', .286, 1.77, 'rock', ['#8a5a12', '#d9b23a', '#f6ec9a'], 'The most volcanic place in the Solar System.'),
      P('europa', 'Europa', .245, 3.55, 'ice', ['#8a6a55', '#d8cdbd', '#fbf8f0'], 'Probably hides a salty ocean under its ice shell.'),
      P('ganymede', 'Ganymede', .413, 7.15, 'rock', ['#5d5248', '#8f8273', '#c9c0b2'], 'The biggest moon of all, larger than Mercury.'),
      P('callisto', 'Callisto', .378, 16.7, 'rock', ['#352e28', '#61564c', '#a89a8a'], 'One of the most heavily cratered surfaces known.')] }),
    P('saturn', 'Saturn', 9.45, 10759, 'gas', ['#b08d57', '#dcc08a', '#f4e6c1'], 'Its rings are mostly water ice and reach far out, but are typically only about 10 metres thick.', { ring: ['#d8c094', 1.25, 2.25], moons: [
      P('titan', 'Titan', .404, 15.9, 'cloud', ['#a8701c', '#d29a3c', '#ecc878'], 'Has lakes and rain, but of liquid methane rather than water.'),
      P('enceladus', 'Enceladus', .04, 1.37, 'ice', ice, 'Sprays water from an ocean under its ice into space.')] }),
    P('uranus', 'Uranus', 4.01, 30687, 'cloud', ['#7fc4cc', '#a5dce0', '#d3f1f0'], 'Rolls around the Sun on its side, tilted about 98°.', { ring: ['#8fb8bf', 1.7, 1.78] }),
    P('neptune', 'Neptune', 3.88, 60190, 'gas', ['#24479c', '#3f6fd0', '#8fb7f0'], 'Has the fastest winds measured on any planet here, up to about 2,000 km/h.', { moons: [
      P('triton', 'Triton', .212, 5.88, 'ice', ['#b09a94', '#d9c9c2', '#f5efec'], 'Orbits backwards, so it was probably captured.')] }),
    P('pluto', 'Pluto', .187, 90560, 'ice', ['#6b4a38', '#c2a184', '#f3e6d4'], 'A dwarf planet. New Horizons flew past in 2015 and found a heart-shaped glacier.')] },
  { id: 'proxima', name: 'Proxima Centauri', ly: 4.25, ra: 217.4, dec: -62.7, stars: [{ name: 'Proxima Centauri', color: '#ff7a4a', size: 1.7 }], fact: 'The closest star to the Sun. It is a small red dwarf, far too dim to see without a telescope.', planets: [
    P('proxima-d', 'Proxima d', .8, 5.12, 'rock', warm, 'One of the lightest exoplanets found, at least a quarter of Earth’s mass.', { est: 1 }),
    P('proxima-b', 'Proxima b', 1.1, 11.19, 'rock', sea, 'The nearest known planet that could have liquid water, though flares from its star may have stripped its air.', { est: 1 })] },
  { id: 'barnard', name: 'Barnard’s Star', ly: 5.96, ra: 269.5, dec: 4.7, stars: [{ name: 'Barnard’s Star', color: '#ff8250', size: 1.8 }], fact: 'Moves across our sky faster than any other star. Four small planets were confirmed in 2025.', planets: [
    P('barnard-d', 'Barnard d', .7, 2.34, 'rock', hot, 'Circles its star in under two and a half days.', { est: 1 }),
    P('barnard-b', 'Barnard b', .75, 3.15, 'rock', warm, 'Announced in 2024, the first of the four to be found.', { est: 1 }),
    P('barnard-c', 'Barnard c', .76, 4.12, 'rock', rock, 'About a third of Earth’s mass, at least.', { est: 1 }),
    P('barnard-e', 'Barnard e', .65, 6.74, 'rock', ['#4b3a4d', '#8b6d86', '#cdb3c3'], 'The outermost of the four, and still too hot for liquid water.', { est: 1 })] },
  { id: 'trappist-1', name: 'TRAPPIST-1', ly: 40.7, ra: 346.6, dec: -5, stars: [{ name: 'TRAPPIST-1', color: '#ff6238', size: 1.6 }], fact: 'Seven rocky planets packed closer to their star than Mercury is to the Sun.', planets: [
    P('trappist-1b', 'TRAPPIST-1 b', 1.116, 1.51, 'rock', hot, 'Its year lasts a day and a half. Webb measurements suggest it has little or no air.'),
    P('trappist-1c', 'TRAPPIST-1 c', 1.097, 2.42, 'rock', warm, 'Gets about as much starlight as Venus.'),
    P('trappist-1d', 'TRAPPIST-1 d', .788, 4.05, 'rock', rock, 'Sits near the inner edge of the habitable zone.'),
    P('trappist-1e', 'TRAPPIST-1 e', .92, 6.1, 'rock', sea, 'Often called the best place in this system to look for liquid water.'),
    P('trappist-1f', 'TRAPPIST-1 f', 1.045, 9.21, 'ice', blue, 'In the habitable zone, but probably cold.'),
    P('trappist-1g', 'TRAPPIST-1 g', 1.129, 12.35, 'ice', ice, 'The biggest of the seven.'),
    P('trappist-1h', 'TRAPPIST-1 h', .755, 18.77, 'ice', ['#8b98a8', '#c3ced8', '#f5f8fb'], 'The smallest and coldest of the seven.')] },
  { id: '55-cancri', name: '55 Cancri', ly: 41, ra: 133.15, dec: 28.3, stars: [{ name: '55 Cancri A', color: '#ffd99a', size: 2.4 }], fact: 'A Sun-like star with five known planets. A dim red companion star orbits much farther out.', planets: [
    P('55-cancri-e', '55 Cancri e', 1.88, .737, 'rock', hot, 'A lava world whose year is under 18 hours.'),
    P('55-cancri-b', '55 Cancri b', 13, 14.65, 'gas', ['#8d4a2c', '#d68e55', '#f5d3a0'], 'A gas giant with most of Jupiter’s mass.', { est: 1 }),
    P('55-cancri-c', '55 Cancri c', 8, 44.4, 'gas', gas, 'At least about half of Saturn’s mass.', { est: 1 }),
    P('55-cancri-f', '55 Cancri f', 6, 260, 'cloud', blue, 'Spends time in the habitable zone, but is likely a gas planet.', { est: 1 }),
    P('55-cancri-d', '55 Cancri d', 12, 5000, 'gas', ['#6f5540', '#b9966e', '#ecd9b8'], 'About four times Jupiter’s mass, on a slow orbit of roughly 14 years.', { est: 1 })] },
  { id: '51-pegasi', name: '51 Pegasi', ly: 50, ra: 344.4, dec: 20.8, stars: [{ name: '51 Pegasi', color: '#ffdf9e', size: 2.7 }], fact: 'Where the first planet around a Sun-like star was found, in 1995. The discovery won a share of the 2019 Nobel Prize.', planets: [
    P('51-pegasi-b', '51 Pegasi b', 13, 4.23, 'gas', ['#8a2f1c', '#d9683a', '#ffc585'], 'Also called Dimidium. A giant about half as heavy as Jupiter, closer to its star than Mercury is to ours.', { est: 1 })] },
  { id: 'hr-8799', name: 'HR 8799', ly: 133, ra: 346.9, dec: 21.1, stars: [{ name: 'HR 8799', color: '#dfe8ff', size: 2.7 }], fact: 'One of the few systems where we have real photos of the planets. All four are heavier than Jupiter.', planets: [
    P('hr-8799-e', 'HR 8799 e', 13, 16500, 'gas', ['#6b2742', '#b5506a', '#f0a99a'], 'The innermost of the four, with a year of about 45 Earth years.'),
    P('hr-8799-d', 'HR 8799 d', 13, 36500, 'gas', ['#5a2a5e', '#9c5795', '#e3a9c9'], 'Takes about a century to go round.'),
    P('hr-8799-c', 'HR 8799 c', 13, 69000, 'gas', ['#4a3270', '#8465ab', '#ccb3e0'], 'Water and carbon monoxide have been detected in its air.'),
    P('hr-8799-b', 'HR 8799 b', 13, 168000, 'gas', ['#2d3f78', '#5f7fb8', '#b5cfec'], 'The farthest out. One year there is around 460 of ours.')] },
  { id: 'kepler-16', name: 'Kepler-16', ly: 245, ra: 289.1, dec: 51.8, stars: [{ name: 'Kepler-16 A', color: '#ffb066', size: 2.1 }, { name: 'Kepler-16 B', color: '#ff6238', size: 1.1 }], fact: 'Two stars circling each other every 41 days, with a planet going round both.', planets: [
    P('kepler-16b', 'Kepler-16 b', 8.45, 229, 'gas', ['#8b7a5a', '#c9b690', '#efe5cb'], 'Has double sunsets, like Tatooine, but is a cold giant about the size of Saturn.')] },
  { id: 'kepler-90', name: 'Kepler-90', ly: 2800, ra: 284.4, dec: 49.3, stars: [{ name: 'Kepler-90', color: '#fff0c4', size: 2.7 }], fact: 'Ties the Solar System with eight known planets, all closer to their star than Earth is to the Sun or about as close.', planets: [
    P('kepler-90b', 'Kepler-90 b', 1.31, 7, 'rock', hot, 'A year here is one week.'),
    P('kepler-90c', 'Kepler-90 c', 1.18, 8.7, 'rock', warm, 'A scorched rocky world.'),
    P('kepler-90i', 'Kepler-90 i', 1.32, 14.4, 'rock', rock, 'Found in 2017 by a neural network trained on Kepler data.'),
    P('kepler-90d', 'Kepler-90 d', 2.88, 59.7, 'cloud', ['#4a7f8c', '#83b5b8', '#d2e8dd'], 'Smaller than Neptune, probably with a thick atmosphere.'),
    P('kepler-90e', 'Kepler-90 e', 2.67, 91.9, 'cloud', blue, 'Has an orbit close in length to Mercury’s.'),
    P('kepler-90f', 'Kepler-90 f', 2.89, 124.9, 'cloud', ['#66528f', '#9a86bf', '#dccdea'], 'The sixth planet out.'),
    P('kepler-90g', 'Kepler-90 g', 8.13, 210.6, 'gas', gas, 'A gas giant a little smaller than Saturn.'),
    P('kepler-90h', 'Kepler-90 h', 11.3, 331.6, 'gas', ['#8a5a3c', '#d8b48a', '#f5e9d6'], 'About Jupiter’s size, on an orbit about as long as Earth’s.')] },
];

const norm = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
export const bodiesOf = s => s.planets.flatMap(p => [p, ...(p.moons ?? [])]);
export function findBody(name) {
  for (const system of SYSTEMS) for (const body of bodiesOf(system)) if (norm(body.name) === norm(name) || norm(body.id) === norm(name)) return { system, body };
}
