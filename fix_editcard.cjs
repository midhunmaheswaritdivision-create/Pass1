const fs = require('fs');
let code = fs.readFileSync('src/pages/EditCard.tsx', 'utf8');

code = code.replace(/bg-white p-6 sm:p-8 rounded-xl shadow-sm border border-gray-200/g, 'glass-card p-6 sm:p-8');
code = code.replace(/mt-1 block w-full pl-3 pr-10 py-2 text-base border border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md shadow-sm/g, 'glass-input mt-1 block w-full pl-3 pr-10 py-2 text-base sm:text-sm');
code = code.replace(/shadow-sm focus:ring-blue-500 focus:border-blue-500 block w-full sm:text-sm border-gray-300 border rounded-md p-2/g, 'glass-input block w-full sm:text-sm p-2');
code = code.replace(/shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md p-2/g, 'glass-input block w-full sm:text-sm p-2');
code = code.replace(/text-gray-900 border-b pb-2 mb-4/g, 'text-slate-800 border-b border-white/30 pb-2 mb-4');
code = code.replace(/text-gray-700 mb-1/g, 'text-slate-800 font-medium mb-1');
code = code.replace(/text-gray-900/g, 'text-slate-800');
code = code.replace(/text-gray-500/g, 'text-slate-500');
code = code.replace(/text-gray-700/g, 'text-slate-700');
code = code.replace(/border-gray-200/g, 'border-white/30');

// Also update buttons?
code = code.replace(/bg-blue-600 hover:bg-blue-700/g, 'bg-indigo-600 hover:bg-indigo-700');
code = code.replace(/text-blue-600/g, 'text-indigo-600');
code = code.replace(/focus:ring-blue-500/g, 'focus:ring-indigo-500');

code = code.replace(/text-slate-500 hover:text-slate-800 bg-gray-100 p-2 rounded-lg transition-colors/g, 'text-slate-500 hover:text-slate-800 bg-white/50 hover:bg-white/80 p-2 rounded-lg transition-colors');
code = code.replace(/inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium rounded-lg transition-colors disabled:opacity-50/g, 'glass-button inline-flex items-center gap-1.5 px-3 py-2 text-slate-700 text-sm font-medium transition-colors disabled:opacity-50');
code = code.replace(/flex flex-col flex-1 items-center justify-center w-full min-h-\[160px\] border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100 transition-colors/g, 'flex flex-col flex-1 items-center justify-center w-full min-h-[160px] border-2 border-white/40 border-dashed rounded-lg cursor-pointer bg-white/20 hover:bg-white/30 transition-colors');
code = code.replace(/block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-blue-500 sm:text-sm bg-white/g, 'glass-input block w-full p-2 sm:text-sm');
code = code.replace(/px-6 py-2\.5 bg-white border border-gray-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-gray-50 transition-colors/g, 'glass-button px-6 py-2.5 text-sm');
code = code.replace(/border-gray-300/g, 'border-white/40');

fs.writeFileSync('src/pages/EditCard.tsx', code);
