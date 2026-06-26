const fs = require('fs');
let code = fs.readFileSync('src/pages/NewCard.tsx', 'utf8');

code = code.replace(/text-slate-500 hover:text-slate-800 bg-gray-100 p-2 rounded-lg transition-colors/g, 'text-slate-500 hover:text-slate-800 bg-white/50 hover:bg-white/80 p-2 rounded-lg transition-colors');
code = code.replace(/inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium rounded-lg transition-colors disabled:opacity-50/g, 'glass-button inline-flex items-center gap-1.5 px-3 py-2 text-slate-700 text-sm font-medium transition-colors disabled:opacity-50');
code = code.replace(/flex flex-col flex-1 items-center justify-center w-full min-h-\[160px\] border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100 transition-colors/g, 'flex flex-col flex-1 items-center justify-center w-full min-h-[160px] border-2 border-white/40 border-dashed rounded-lg cursor-pointer bg-white/20 hover:bg-white/30 transition-colors');
code = code.replace(/block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-blue-500 sm:text-sm bg-white/g, 'glass-input block w-full p-2 sm:text-sm');
code = code.replace(/px-6 py-2\.5 bg-white border border-gray-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-gray-50 transition-colors/g, 'glass-button px-6 py-2.5 text-sm');
code = code.replace(/border-gray-300/g, 'border-white/40');

fs.writeFileSync('src/pages/NewCard.tsx', code);
