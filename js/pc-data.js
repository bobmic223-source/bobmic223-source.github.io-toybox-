// price = US launch price for CPUs and GPUs, a rough guide for everything else. Not live prices.
export const SLOTS = [['cpu', 'Processor'], ['cooler', 'CPU cooler'], ['board', 'Motherboard'], ['ram', 'Memory'], ['gpu', 'Graphics card'], ['ssd', 'Storage'], ['psu', 'Power supply'], ['case', 'Case']];
export const PARTS = {
  cpu: [
    { id: 'r5-5600', name: 'AMD Ryzen 5 5600', price: 199, socket: 'AM4', ddr: [4], watts: 76, note: '6 cores' },
    { id: 'i5-12400f', name: 'Intel Core i5-12400F', price: 167, socket: 'LGA1700', ddr: [4, 5], watts: 117, note: '6 cores' },
    { id: 'r5-7600', name: 'AMD Ryzen 5 7600', price: 229, socket: 'AM5', ddr: [5], watts: 88, igpu: 1, note: '6 cores' },
    { id: 'r5-9600x', name: 'AMD Ryzen 5 9600X', price: 279, socket: 'AM5', ddr: [5], watts: 88, igpu: 1, note: '6 cores' },
    { id: 'i5-14600k', name: 'Intel Core i5-14600K', price: 319, socket: 'LGA1700', ddr: [4, 5], watts: 181, igpu: 1, note: '14 cores' },
    { id: 'u7-265k', name: 'Intel Core Ultra 7 265K', price: 394, socket: 'LGA1851', ddr: [5], watts: 250, igpu: 1, note: '20 cores' },
    { id: 'r7-9800x3d', name: 'AMD Ryzen 7 9800X3D', price: 479, socket: 'AM5', ddr: [5], watts: 162, igpu: 1, note: '8 cores, top gaming chip' },
    { id: 'r9-9950x', name: 'AMD Ryzen 9 9950X', price: 649, socket: 'AM5', ddr: [5], watts: 230, igpu: 1, note: '16 cores' }],
  cooler: [
    { id: 'low', name: 'Low-profile air cooler', price: 45, cools: 95, mm: 47, type: 'low', note: '47 mm tall' },
    { id: 'tower', name: '120 mm tower cooler', price: 35, cools: 180, mm: 155, type: 'tower', note: '155 mm tall' },
    { id: 'dual', name: '140 mm dual-tower cooler', price: 90, cools: 250, mm: 165, type: 'dual', note: '165 mm tall' },
    { id: 'aio240', name: '240 mm liquid cooler', price: 90, cools: 230, rad: 240, type: 'aio', note: 'two fans' },
    { id: 'aio360', name: '360 mm liquid cooler', price: 130, cools: 300, rad: 360, type: 'aio', note: 'three fans' }],
  board: [
    { id: 'b550', name: 'B550 ATX, AM4', price: 120, socket: 'AM4', ddr: 4, form: 'ATX', slots: 4, note: 'DDR4' },
    { id: 'b760m', name: 'B760 Micro-ATX, LGA1700', price: 110, socket: 'LGA1700', ddr: 4, form: 'mATX', slots: 2, note: 'DDR4' },
    { id: 'b760', name: 'B760 ATX, LGA1700', price: 160, socket: 'LGA1700', ddr: 5, form: 'ATX', slots: 4, note: 'DDR5' },
    { id: 'b650m', name: 'B650 Micro-ATX, AM5', price: 130, socket: 'AM5', ddr: 5, form: 'mATX', slots: 2, note: 'DDR5' },
    { id: 'b650i', name: 'B650 Mini-ITX, AM5', price: 220, socket: 'AM5', ddr: 5, form: 'ITX', slots: 2, note: 'DDR5' },
    { id: 'b850', name: 'B850 ATX, AM5', price: 200, socket: 'AM5', ddr: 5, form: 'ATX', slots: 4, note: 'DDR5' },
    { id: 'z890', name: 'Z890 ATX, LGA1851', price: 250, socket: 'LGA1851', ddr: 5, form: 'ATX', slots: 4, note: 'DDR5' }],
  ram: [
    { id: 'd4-16', name: '16 GB DDR4-3200 (2 × 8)', price: 45, ddr: 4, sticks: 2, note: 'enough for older games' },
    { id: 'd4-32', name: '32 GB DDR4-3600 (2 × 16)', price: 75, ddr: 4, sticks: 2, note: '' },
    { id: 'd5-16', name: '16 GB DDR5-5600 (2 × 8)', price: 60, ddr: 5, sticks: 2, note: '' },
    { id: 'd5-32', name: '32 GB DDR5-6000 (2 × 16)', price: 105, ddr: 5, sticks: 2, note: 'good default' },
    { id: 'd5-64', name: '64 GB DDR5-6000 (2 × 32)', price: 200, ddr: 5, sticks: 2, note: 'video editing, big projects' }],
  gpu: [
    { id: 'none', name: 'No graphics card', price: 0, watts: 0, mm: 0, note: 'uses the processor’s graphics' },
    { id: 'b580', name: 'Intel Arc B580 12 GB', price: 249, watts: 190, mm: 272, note: '1080p and light 1440p' },
    { id: 'rtx5060', name: 'NVIDIA RTX 5060 8 GB', price: 299, watts: 145, mm: 245, note: '1080p' },
    { id: 'rx9060xt', name: 'AMD RX 9060 XT 16 GB', price: 349, watts: 160, mm: 280, note: '1080p and 1440p' },
    { id: 'rtx5070', name: 'NVIDIA RTX 5070 12 GB', price: 549, watts: 250, mm: 242, note: '1440p' },
    { id: 'rx9070xt', name: 'AMD RX 9070 XT 16 GB', price: 599, watts: 304, mm: 320, note: '1440p and 4K' },
    { id: 'rtx5080', name: 'NVIDIA RTX 5080 16 GB', price: 999, watts: 360, mm: 304, note: '4K' },
    { id: 'rtx5090', name: 'NVIDIA RTX 5090 32 GB', price: 1999, watts: 575, mm: 304, note: '4K, no compromises' }],
  ssd: [
    { id: 's1', name: '1 TB NVMe SSD', price: 70, note: 'about 8 to 10 big games' },
    { id: 's2', name: '2 TB NVMe SSD', price: 130, note: '' },
    { id: 's4', name: '4 TB NVMe SSD', price: 270, note: '' }],
  psu: [
    { id: 'p550', name: '550 W Bronze', price: 55, out: 550, note: '' },
    { id: 'p650', name: '650 W Gold', price: 80, out: 650, note: '' },
    { id: 'p750', name: '750 W Gold', price: 100, out: 750, note: '' },
    { id: 'p850', name: '850 W Gold', price: 120, out: 850, note: '' },
    { id: 'p1000', name: '1000 W Gold', price: 170, out: 1000, note: '' }],
  case: [
    { id: 'itx', name: 'Mini-ITX case', price: 110, fits: ['ITX'], gpuMm: 325, coolMm: 70, rad: 0, dim: [3.8, 2.9, 2.0], note: 'tiny' },
    { id: 'matx', name: 'Micro-ATX tower', price: 70, fits: ['ITX', 'mATX'], gpuMm: 310, coolMm: 160, rad: 240, dim: [4.1, 4.0, 2.1], note: 'compact' },
    { id: 'mid', name: 'ATX mid tower', price: 90, fits: ['ITX', 'mATX', 'ATX'], gpuMm: 360, coolMm: 170, rad: 360, dim: [4.6, 4.7, 2.2], note: 'fits most things' },
    { id: 'full', name: 'ATX full tower', price: 170, fits: ['ITX', 'mATX', 'ATX'], gpuMm: 450, coolMm: 185, rad: 360, dim: [5.4, 5.4, 2.4], note: 'lots of room' }],
};
export const PRESETS = {
  Budget: { cpu: 'r5-5600', cooler: 'tower', board: 'b550', ram: 'd4-16', gpu: 'rtx5060', ssd: 's1', psu: 'p550', case: 'mid' },
  'Good at 1440p': { cpu: 'r5-9600x', cooler: 'tower', board: 'b850', ram: 'd5-32', gpu: 'rtx5070', ssd: 's2', psu: 'p750', case: 'mid' },
  'No limits': { cpu: 'r7-9800x3d', cooler: 'aio360', board: 'b850', ram: 'd5-64', gpu: 'rtx5090', ssd: 's4', psu: 'p1000', case: 'full' },
  Tiny: { cpu: 'r5-7600', cooler: 'low', board: 'b650i', ram: 'd5-32', gpu: 'rx9060xt', ssd: 's1', psu: 'p650', case: 'itx' },
};
export const partOf = (slot, id) => PARTS[slot].find(p => p.id === id);
const FORM = { ATX: 'ATX', mATX: 'Micro-ATX', ITX: 'Mini-ITX' };

/** Returns {total, watts, need, problems[], missing[]} for a build of {slot: id}. */
export function check(build) {
  const b = Object.fromEntries(SLOTS.map(([s]) => [s, build[s] && partOf(s, build[s])])), bad = [], P = (slot, text) => bad.push({ slot, text });
  const { cpu, cooler, board, ram, gpu, psu, case: box } = b;
  if (cpu && board && cpu.socket !== board.socket) P('board', `The processor needs an ${cpu.socket} motherboard. This one is ${board.socket}.`);
  if (ram && board && ram.ddr !== board.ddr) P('ram', `This motherboard takes DDR${board.ddr} memory, not DDR${ram.ddr}.`);
  if (cpu && cooler && cooler.cools < cpu.watts) P('cooler', `The cooler handles about ${cooler.cools} W, but the processor can use ${cpu.watts} W.`);
  if (box && board && !box.fits.includes(board.form)) P('case', `A ${FORM[board.form]} motherboard doesn’t fit in this case.`);
  if (box && gpu && gpu.mm > box.gpuMm) P('gpu', `The graphics card is ${gpu.mm} mm long. This case has room for ${box.gpuMm} mm.`);
  if (box && cooler?.mm > box.coolMm) P('cooler', `The cooler is ${cooler.mm} mm tall. This case has room for ${box.coolMm} mm.`);
  if (box && cooler?.rad > box.rad) P('cooler', box.rad ? `This case holds a ${box.rad} mm radiator at most, not ${cooler.rad} mm.` : 'This case has no room for a radiator.');
  if (cpu && !cpu.igpu && gpu?.id === 'none') P('gpu', 'This processor has no graphics of its own, so you need a graphics card to see anything.');
  const watts = cpu || gpu ? (cpu?.watts ?? 0) + (gpu?.watts ?? 0) + 60 : 0, need = Math.ceil(watts * 1.2 / 50) * 50;
  if (psu && watts && psu.out < need) P('psu', `Parts can draw about ${watts} W. Get at least ${need} W so there is some headroom.`);
  return { total: Object.values(b).reduce((s, p) => s + (p?.price ?? 0), 0), watts, need, problems: bad, missing: SLOTS.filter(([s]) => !b[s]).map(([, n]) => n) };
}
