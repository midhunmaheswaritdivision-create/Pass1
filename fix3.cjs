const fs = require('fs');
let c = fs.readFileSync('src/pages/NewCard.tsx', 'utf8');
c = c.replace(/className="w-full h-full object-contain bg-white"/g, 'className="w-full h-full object-contain bg-white/50 backdrop-blur-sm"');
fs.writeFileSync('src/pages/NewCard.tsx', c);
