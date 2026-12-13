// The mechanical fauna of the flooded machine trench. Every species is an
// original salvage-bot: a hull shape, a depth band it patrols, a fight
// profile (stamina, surge strength, temper) and a scrap value.
export const SPECIES = [
  { id:'sprat',   name:'Copper Sprat',    band:[0.18,0.34], size:0.55, kg:[0.4,1.2],  value:6,   parts:1, stamina:26,  surge:0.5, temper:0.4, hue:'#e08a4c', glow:'#ffd28a', fins:2, gear:5 },
  { id:'eel',     name:'Volt Eel MK-II',  band:[0.30,0.52], size:0.85, kg:[1.5,3.4],  value:14,  parts:2, stamina:44,  surge:0.8, temper:0.7, hue:'#37d67a', glow:'#c6ffd8', fins:3, gear:6 },
  { id:'koi',     name:'Lantern Koi',     band:[0.24,0.44], size:0.8,  kg:[2.0,4.5],  value:22,  parts:2, stamina:52,  surge:0.7, temper:0.5, hue:'#ff7ab6', glow:'#ffe3f1', fins:4, gear:6 },
  { id:'pike',    name:'Rivet Pike',      band:[0.45,0.66], size:1.05, kg:[3.5,7.0],  value:34,  parts:3, stamina:78,  surge:1.1, temper:0.9, hue:'#5aa7ff', glow:'#cfe8ff', fins:3, gear:7 },
  { id:'turtle',  name:'Boilerback',      band:[0.55,0.78], size:1.25, kg:[8.0,15.0], value:52,  parts:5, stamina:130, surge:0.9, temper:0.6, hue:'#b08968', glow:'#ffe0b3', fins:2, gear:8 },
  { id:'shark',   name:'Sawfin Shark',    band:[0.62,0.85], size:1.45, kg:[12,24],    value:85,  parts:6, stamina:165, surge:1.5, temper:1.2, hue:'#8d9bb5', glow:'#ff5d5d', fins:4, gear:9 },
  { id:'angler',  name:'Neon Angler',     band:[0.78,0.95], size:1.3,  kg:[9,18],     value:120, parts:8, stamina:190, surge:1.4, temper:1.1, hue:'#7c5cff', glow:'#4df3ff', fins:5, gear:9 },
  { id:'levi',    name:'ABYSS LEVIATHAN', band:[0.85,1.0],  size:2.1,  kg:[40,80],    value:300, parts:16,stamina:340, surge:2.0, temper:1.5, hue:'#26324a', glow:'#ffb300', fins:6, gear:12 },
];
export const MUTATIONS = [
  { id:'none',    name:'',              chance:0.72, valueMul:1,   tint:null },
  { id:'gilded',  name:'GILDED ',       chance:0.14, valueMul:2.2, tint:'#ffd54a' },
  { id:'overclk', name:'OVERCLOCKED ',  chance:0.09, valueMul:2.8, tint:'#ff5d8f' },
  { id:'ghost',   name:'GHOST-SIGNAL ', chance:0.05, valueMul:4.5, tint:'#b8fff4' },
];
export const UPGRADES = [
  { id:'rod',  name:'Carbon Rod',   desc:'+reel power, faster landing',   base:30, icon:'ROD' },
  { id:'line', name:'Titan Line',   desc:'+line integrity, safer red zone', base:30, icon:'LINE' },
  { id:'lure', name:'Pheromone Lure', desc:'fish notice you sooner, bite faster', base:25, icon:'LURE' },
  { id:'reel', name:'Servo Reel',   desc:'hold tension sweet-spot wider', base:35, icon:'REEL' },
];
export function pickMutation(rng) {
  let r = rng();
  for (const m of MUTATIONS) { if (r < m.chance) return m; r -= m.chance; }
  return MUTATIONS[0];
}
