// Ambient details belong to the setting; there is no minimum number of effects.
const green=['#9bd36a','#c8e07a','#e8b04a'],gold=['#ffd24a','#ffb23e','#ffe9a0'];
export const HOME_PARTICLES={
  ants:[['pollen',10],['puff',8]],
  sunflower:[['pollen',10],['petal',5,{colors:gold}],['puff',8]],
  games:[['spray',10,{coastal:true,dr:32}],['sparkle',3]],
  retro:[['pixel',8,{colors:['#ff75d0','#64e9f4','#ffd666'],dr:18}],['sparkle',3,{colors:['#ffb6e5','#a5f7ff','#ffe59a']}]],
  house:[], // The can supplies its own hole-anchored fizz, so no second ambient source.
  snacks:[['pollen',6],['petal',4,{colors:green}]],
  town:[['petal',5,{colors:green}],['pollen',4]],
  corgi:[['petal',8,{colors:green}],['pollen',6]],
  'cat-room':[['mote',10]],
  gadgets:[['petal',5,{colors:green}],['pollen',8]],
  bedroom:[['ember',6,{area:{x:[26,40],y:[67,72]},local:true,travel:42,duration:[4,7]}]],
  wild:[['petal',5,{colors:green}],['pollen',5]],
  'birds-bugs':[['pollen',8],['petal',4,{colors:green}]],
  jungle:[['petal',9,{colors:['#7ca841','#9fbd4d','#4c953f'],dr:135}]],
  wheels:[['steam',5,{area:{x:[25,48],y:[75,79]},local:true,travel:58,duration:[4,7]}]],
  lighthouse:[['spray',10,{coastal:true,dr:32}],['sparkle',3]],
  underwater:[['bubble',24],['caustic',6]],
  'toy-box':[['mote',7,{area:{x:[8,90],y:[40,78]}}]],
  penguin:[['snow',24],['crystal',7]],
  cactus:[['sand',16],['heat',4]],
  giraffe:[['petal',7,{colors:green}],['feather',5]],
  dragon:[['sparkle',5,{colors:gold}],['mist',7]],
  space:[['star',28],['shoot',1]],
  'make-believe':[['sparkle',12,{colors:['#ffb8eb','#bceaff','#ffe08a']}],['rune',6],['mist',7]],
  'holiday-mix':[['snow',18],['heart',5],['confetti',5]],
};
export const RISING_PARTICLES=new Set(['pixel','mote','ember','bubble','pollen','seed','fizz','steam','smoke','spray','caustic','music','heat','rune']);
export const FALLING_PARTICLES=new Set(['snow','petal','confetti','sugar','heart','paper','crystal','feather','ash','puff']);
export const SIDEWAYS_PARTICLES=new Set(['sand','mist']);
