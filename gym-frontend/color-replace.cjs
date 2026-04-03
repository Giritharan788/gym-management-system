// Color Replace Script for Gym Management System
// Replaces old monochrome colors with new soft black + silver theme
const fs = require('fs');
const path = require('path');

const replacements = [
  // Background colors
  ['bg-[#0B0B0B]', 'bg-[#0F1115]'],
  ['bg-[#121212]', 'bg-[#161A20]'],
  ['bg-[#1A1A1A]', 'bg-[#1C2128]'],
  ['bg-black', 'bg-[#0F1115]'],
  ['bg-surface-raised', 'bg-[#0F1115]'],
  
  // Border colors
  ['border-[#2A2A2A]', 'border-[#2A2F36]'],
  ['border-[#333333]', 'border-[#363C45]'],
  ['border-gray-100', 'border-[#2A2F36]'],
  ['border-gray-200', 'border-[#2A2F36]'],
  
  // Text colors
  ['text-white', 'text-[#E6E8EB]'],
  ['text-black', 'text-[#0F1115]'],
  ['text-[#A1A1AA]', 'text-[#A1A7B3]'],
  ['text-gray-400', 'text-[#6B7280]'],
  ['text-gray-500', 'text-[#6B7280]'],
  
  // Placeholder colors
  ['placeholder:text-[#A1A1AA]', 'placeholder:text-[#6B7280]'],
  ['placeholder:text-gray-400', 'placeholder:text-[#6B7280]'],
  ['placeholder:text-gray-300', 'placeholder:text-[#6B7280]'],
  
  // White element variations (accents, buttons)
  ['bg-white text-[#0F1115]', 'bg-[#C0C6CF] text-[#0F1115]'],
  ['bg-white/10', 'bg-[#1C2128]'],
  ['border-white/20', 'border-[#2A2F36]'],
  ['border-white', 'border-[#C0C6CF]'],
  
  // Focus states
  ['focus:border-white', 'focus:border-[#C0C6CF]'],
  ['focus:ring-white/20', 'focus:ring-[#C0C6CF]/20'],
  ['focus:ring-black/10', 'focus:ring-[#C0C6CF]/20'],
  ['focus:ring-black/20', 'focus:ring-[#C0C6CF]/20'],
  ['focus:border-black', 'focus:border-[#C0C6CF]'],
  ['focus:bg-[#121212]', 'focus:bg-[#161A20]'],
  
  // Hover states
  ['hover:bg-[#1A1A1A]', 'hover:bg-[#1C2128]'],
  ['hover:border-[#333333]', 'hover:border-[#363C45]'],
  ['hover:bg-[#2A2A2A]', 'hover:bg-[#2A2F36]'],
  ['hover:text-black', 'hover:text-[#E6E8EB]'],
  ['hover:text-white', 'hover:text-[#E6E8EB]'],
  ['hover:bg-gray-50', 'hover:bg-[#1C2128]'],
  ['hover:bg-gray-100', 'hover:bg-[#1C2128]'],
  ['hover:bg-gray-800', 'hover:bg-[#1C2128]'],
  ['hover:bg-white/10', 'hover:bg-[#1C2128]'],
  ['hover:border-gray-300', 'hover:border-[#363C45]'],
  ['hover:border-gray-400', 'hover:border-[#363C45]'],
  
  // Shadows
  ['shadow-black/10', 'shadow-[#0F1115]/30'],
  ['shadow-[#FFFFFF]/20', 'shadow-[#C0C6CF]/20'],
  ['shadow-[#000000]/20', 'shadow-[#0F1115]/40'],
  ['shadow-black/10', 'shadow-[#0F1115]/30'],
  ['shadow-red-200', 'shadow-[#EF4444]/20'],
  ['shadow-red-100/40', 'shadow-[#EF4444]/20'],
  ['shadow-emerald-100/40', 'shadow-[#22C55E]/20'],
  ['shadow-gray-200/60', 'shadow-[#0F1115]/30'],
  ['shadow-gray-100', 'shadow-[#0F1115]/20'],
  ['shadow-gray-200', 'shadow-[#0F1115]/20'],
  
  // Divide colors
  ['divide-[#2A2A2A]', 'divide-[#2A2F36]'],
  ['divide-gray-100', 'divide-[#2A2F36]'],
  
  // Ring colors
  ['ring-gray-200', 'ring-[#2A2F36]'],
  ['ring-1 ring-gray-200', 'ring-1 ring-[#2A2F36]'],
  
  // Emerald / success colors
  ['text-emerald-600', 'text-[#22C55E]'],
  ['text-emerald-500', 'text-[#22C55E]'],
  ['text-emerald-900', 'text-[#22C55E]'],
  ['bg-emerald-100', 'bg-[#22C55E]/10'],
  ['hover:bg-emerald-100', 'hover:bg-[#22C55E]/10'],
  
  // Red / error colors
  ['text-red-800', 'text-[#EF4444]'],
  ['text-red-900', 'text-[#EF4444]'],
  ['border-red-400', 'border-[#EF4444]/40'],
  ['focus:border-red-500', 'focus:border-[#EF4444]'],
  ['focus:ring-red-500/15', 'focus:ring-[#EF4444]/15'],
  ['hover:bg-red-100', 'hover:bg-[#EF4444]/10'],
  
  // Amber / warning
  ['text-amber-800', 'text-[#F59E0B]'],
  ['text-amber-400', 'text-[#C0C6CF]'],
  
  // Blue / info
  ['text-blue-800', 'text-[#C0C6CF]'],
  ['text-blue-700', 'text-[#A1A7B3]'],
  ['bg-blue-50', 'bg-[#1C2128]'],
  ['border-blue-200', 'border-[#2A2F36]'],
  
  // Gray shades
  ['bg-gray-50', 'bg-[#1C2128]'],
  ['bg-gray-100', 'bg-[#1C2128]'],
  ['bg-gray-200', 'bg-[#2A2F36]'],
  ['text-gray-600', 'text-[#A1A7B3]'],
  ['text-gray-700', 'text-[#A1A7B3]'],
  ['border-gray-100', 'border-[#2A2F36]'],
  
  // Specific overrides
  ['border-l-[#FFFFFF]', 'border-l-[#C0C6CF]'],
  ['border-t-[#FFFFFF]', 'border-t-[#C0C6CF]'],
  
  // Black/white misc
  ['text-black/70', 'text-[#A1A7B3]'],
  ['bg-black/40', 'bg-[#0F1115]/60'],
  ['bg-black/50', 'bg-[#0F1115]/60'],
  
  // Gradient colors
  ['from-white', 'from-[#0F1115]'],
  ['via-white', 'via-[#0F1115]'],
  ['to-gray-50/90', 'to-[#161A20]/90'],
  
  // Disabled states
  ['disabled:bg-[#2A2A2A]', 'disabled:bg-[#2A2F36]'],
  ['disabled:text-[#A1A1AA]', 'disabled:text-[#6B7280]'],
  ['disabled:bg-gray-200', 'disabled:bg-[#2A2F36]'],
  ['disabled:text-gray-400', 'disabled:text-[#6B7280]'],
  ['disabled:bg-gray-100', 'disabled:bg-[#2A2F36]'],
  
  // Brightness
  ['hover:brightness-110', 'hover:bg-[#D1D5DB]'],
  
  // Grid bg
  ['background-color: #ffffff', 'background-color: #0F1115'],
  ['rgba(0, 0, 0, 0.03)', 'rgba(192, 198, 207, 0.04)'],
];

const srcDir = path.join(__dirname, 'src');

function getJsxFiles(dir) {
  let results = [];
  const items = fs.readdirSync(dir, { withFileTypes: true });
  for (const item of items) {
    const fullPath = path.join(dir, item.name);
    if (item.isDirectory() && item.name !== 'node_modules') {
      results = results.concat(getJsxFiles(fullPath));
    } else if (item.name.endsWith('.jsx') || item.name.endsWith('.js')) {
      results.push(fullPath);
    }
  }
  return results;
}

// Files already updated manually - skip them
const skipFiles = [
  'Sidebar.jsx', 'Navbar.jsx', 'DashboardLayout.jsx',
  'index.jsx', 'Pagination.jsx', 'PasswordInput.jsx',
  'Login.jsx'
].map(f => f.toLowerCase());

const files = getJsxFiles(srcDir);
let totalReplacements = 0;

for (const file of files) {
  const basename = path.basename(file).toLowerCase();
  if (skipFiles.includes(basename)) continue;
  
  let content = fs.readFileSync(file, 'utf-8');
  let fileReplacements = 0;
  
  for (const [from, to] of replacements) {
    const count = content.split(from).length - 1;
    if (count > 0) {
      content = content.split(from).join(to);
      fileReplacements += count;
    }
  }
  
  if (fileReplacements > 0) {
    fs.writeFileSync(file, content, 'utf-8');
    console.log(`${path.relative(srcDir, file)}: ${fileReplacements} replacements`);
    totalReplacements += fileReplacements;
  }
}

console.log(`\nTotal: ${totalReplacements} replacements across ${files.length} files`);
