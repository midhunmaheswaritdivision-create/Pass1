const fs = require('fs');
let code = fs.readFileSync('src/pages/Dashboard.tsx', 'utf8');

code = code.replace(/bg-white rounded-lg shadow-2xl p-6/g, 'glass-card p-6 border-white/40');
code = code.replace(/p-2 bg-white rounded-full shadow hover:bg-gray-100/g, 'p-2 glass-button rounded-full shadow hover:bg-white/50');
code = code.replace(/object-contain rounded bg-white/g, 'object-contain rounded bg-white/50 backdrop-blur-sm');
// And fix any other bg-gray or text-gray
code = code.replace(/text-gray-/g, 'text-slate-');
code = code.replace(/border-gray-200/g, 'border-white/30');
code = code.replace(/border-gray-300/g, 'border-white/40');

fs.writeFileSync('src/pages/Dashboard.tsx', code);
