// art/tiles/themes.js — terrain palettes and walkability table
// Warm, saturated 16-bit palettes: sunlit greens, honeyed timber and
// terracotta roofs. Even the darker maps keep amber torchlight in the mix so
// the world still feels cosy rather than cold and blue.
export const THEMES = {
  village: {
    grass:'#67a84d', grass2:'#7abc5a', grassDark:'#4c853d', blade:'#97d46a', flower:'#ffe9a0', flower2:'#f2a8c8',
    path:'#c8a76a', path2:'#b8945a', pathDark:'#8f6f46', pebble:'#e6cfa0',
    water:'#3d8fbd', water2:'#55a8d2', waterLight:'#c2f0ff',
    stone:'#a99e8a', stone2:'#857a68', wood:'#9a6438', wood2:'#72482a',
    wall:'#b49c78', wall2:'#8a7458', roof:'#b34a3e', roof2:'#7c2f2a', plaster:'#f2ddb4', accent:'#ffd27a',
    sky:'#8ecae6',
  },
  forest: {
    grass:'#4f8a43', grass2:'#5f9e4f', grassDark:'#376b31', blade:'#83c063', flower:'#dcecac', flower2:'#9cc8ec',
    path:'#9a7a54', path2:'#856742', pathDark:'#675034', pebble:'#be9f76',
    water:'#327a9a', water2:'#4294b4', waterLight:'#a8e0f0',
    stone:'#7c8088', stone2:'#62666e', wood:'#7c5434', wood2:'#5c3c24',
    wall:'#6e5a44', wall2:'#544434', roof:'#7c3a30', roof2:'#562622', plaster:'#a89470', accent:'#c8dc8a',
    sky:'#5a8a6a',
  },
  night: {
    grass:'#3c5a48', grass2:'#466a54', grassDark:'#2c4436', blade:'#5c8466', flower:'#e8d8a0', flower2:'#c8a0d8',
    path:'#6a6258', path2:'#5a534a', pathDark:'#463f38', pebble:'#8a7f70',
    water:'#2e5570', water2:'#3a6a8a', waterLight:'#8ac0d8',
    stone:'#5e6068', stone2:'#4a4c54', wood:'#5e4430', wood2:'#463022',
    wall:'#5e5048', wall2:'#463a34', roof:'#5a3038', roof2:'#3c2028', plaster:'#8a7a64', accent:'#ffd27a',
    sky:'#1a2438', dark:true,
  },
  snow: {
    grass:'#e8e2d4', grass2:'#f2ece0', grassDark:'#c8c4b8', blade:'#ffffff', flower:'#ffffff', flower2:'#b8d8ec',
    path:'#b8b0a0', path2:'#a89f8e', pathDark:'#8e8576', pebble:'#d8d0c0',
    water:'#4a86a8', water2:'#5a9abc', waterLight:'#d8f4ff',
    stone:'#8a8a86', stone2:'#6e6e6a', wood:'#7a5a40', wood2:'#5c4230',
    wall:'#9a9488', wall2:'#7a7468', roof:'#6a5a6a', roof2:'#4c3e4e', plaster:'#c8c0b0', accent:'#b8e0f8',
    sky:'#d8ecf8',
  },
  prison: {
    grass:'#4a4238', grass2:'#564c40', grassDark:'#3a342c', blade:'#5e5446', flower:'#8a7a5a', flower2:'#6a5e4a',
    path:'#5a5248', path2:'#4c453c', pathDark:'#3a352e', pebble:'#6e6454',
    water:'#3a4a52', water2:'#465a64', waterLight:'#7aa0ac',
    stone:'#5e5a54', stone2:'#4a4642', wood:'#6a4e34', wood2:'#4c3826',
    wall:'#564c42', wall2:'#3e3630', roof:'#4a3a34', roof2:'#332824', plaster:'#6a5e50', accent:'#d8a060',
    sky:'#1c1814', dark:true,
  },
  shrine: {
    grass:'#3e4e4a', grass2:'#485a54', grassDark:'#2e3c38', blade:'#58706a', flower:'#a8d8c8', flower2:'#88b8b0',
    path:'#5e5a54', path2:'#504c46', pathDark:'#3e3a36', pebble:'#7a746a',
    water:'#2e5a64', water2:'#3a6e7a', waterLight:'#a0e0e0',
    stone:'#66625c', stone2:'#504c48', wood:'#6a4e38', wood2:'#4c3828',
    wall:'#56504a', wall2:'#3e3a36', roof:'#4a4440', roof2:'#332f2c', plaster:'#7a7268', accent:'#8ae8d8',
    sky:'#142028', dark:true,
  },
  temple: {
    grass:'#a89a7c', grass2:'#b8aa8c', grassDark:'#8e8068', blade:'#c8ba9c', flower:'#ffe0a0', flower2:'#e8c088',
    path:'#d8c4a0', path2:'#c8b490', pathDark:'#a89474', pebble:'#e8d8b8',
    water:'#4a7a8a', water2:'#5a8e9e', waterLight:'#c8f0f0',
    stone:'#c0b298', stone2:'#a2947c', wood:'#8a6440', wood2:'#68482e',
    wall:'#b0a080', wall2:'#8e7e62', roof:'#9a7450', roof2:'#745438', plaster:'#e0cfa8', accent:'#ffd27a',
    sky:'#f0d8a8',
  },
  castle: {
    grass:'#4a3e42', grass2:'#56484c', grassDark:'#3a3034', blade:'#5e5054', flower:'#a87a88', flower2:'#8a6a7a',
    path:'#564a50', path2:'#4a3e44', pathDark:'#3a3036', pebble:'#6a5a60',
    water:'#343444', water2:'#404054', waterLight:'#8a7aa8',
    stone:'#5a4c58', stone2:'#463a44', wood:'#6a4242', wood2:'#4c2e30',
    wall:'#544450', wall2:'#3e323c', roof:'#5a2434', roof2:'#3e1824', plaster:'#6a5866', accent:'#ff8a7a',
    sky:'#20101c', dark:true,
  },
  // Warm timber-and-plaster interiors used by the enterable village houses.
  interior: {
    grass:'#6a543c', grass2:'#7a6246', grassDark:'#54422e', blade:'#8a7050', flower:'#e0b85a', flower2:'#c89a60',
    path:'#a87848', path2:'#96683c', pathDark:'#74502e', pebble:'#c89a68',
    water:'#4a6a7a', water2:'#5a7a8a', waterLight:'#b8d8e0',
    stone:'#a89880', stone2:'#84745e', wood:'#9a6c3e', wood2:'#6a4828',
    wall:'#6a4a32', wall2:'#4a3222', roof:'#8a5440', roof2:'#663c2c', plaster:'#e0cfa8', accent:'#ffd27a',
    sky:'#241a12',
  },
};

const WALK = new Set(['.', ',', '"', 'p', 's', 'w', 'W', 'b', 'S', 'i', 'c', '=', 'u', 'd', 'f', 'g']);
export function tileWalkable(ch) { return WALK.has(ch); }
export function tileIsWater(ch) { return ch === '~'; }
export function tileIsEncounter(ch) { return ch === '"'; }
