export const FONTS = {
  inter: {
    id: 'inter',
    name: 'Modern Sans (Default)',
    family: "'Segoe UI Variable', 'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif",
  },
  segoe: {
    id: 'segoe',
    name: 'Segoe Classic',
    family: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
  },
  clean: {
    id: 'clean',
    name: 'Clean Grotesk',
    family: "'Helvetica Neue', Arial, system-ui, sans-serif",
  },
  mono: {
    id: 'mono',
    name: 'Developer Mono',
    family: "'Cascadia Code', 'Consolas', 'Courier New', monospace",
  },
};

export const THEMES = {
  fusion: {
    id: 'fusion',
    name: 'Olive & Coral (Default)',
    appBg: 'bg-[#1f281a]', // Deep olive-forest outer frame
    topBarBg: 'bg-[#fdfcf9]', // Crisp warm ivory top bar
    sidebarBg: 'bg-[#1f281a]', // Deep olive-forest left rail
    panelBg: 'bg-[#fdfcf9]', // Crisp warm ivory cards
    inputBg: 'bg-[#f4f1ea]', // Warm sand input/bubbles
    cardBorder: 'border-[1.5px] border-[#1f281a]', // Crisp 1.5px dark ink border
    border: 'border-[#1f281a]/20',
    textPrimary: 'text-[#181b15]',
    textSecondary: 'text-[#6c7065]',
    accentBg: 'bg-[#f25c3b] hover:bg-[#df4c2c]', // Coral-orange send & badge accent
    accentText: 'text-emerald-600', // Crisp "Active" emerald text
    accentSoft: 'bg-[#f1fa9c] text-[#181b15] border border-[#1f281a]', // Soft lime-yellow pill
    activeChat: 'bg-[#f1fa9c] border-[1.5px] border-[#1f281a]', // Soft lime-yellow active chat card
    myBubble: 'bg-[#f3f0ea] text-[#181b15] border border-[#1f281a]/15', // Warm sand bubble
    otherBubble: 'bg-[#f3f0ea] text-[#181b15] border border-[#1f281a]/15',
  },
  studio: {
    id: 'studio',
    name: 'Studio Clean',
    appBg: 'bg-[#f4f1ea]',
    topBarBg: 'bg-[#fdfcf9]',
    sidebarBg: 'bg-[#1f281a]',
    panelBg: 'bg-[#fdfcf9]',
    inputBg: 'bg-[#f4f1ea]',
    cardBorder: 'border border-[#1f281a]/25',
    border: 'border-[#1f281a]/20',
    textPrimary: 'text-[#181b15]',
    textSecondary: 'text-[#6c7065]',
    accentBg: 'bg-[#1f281a] hover:bg-[#2c3825]',
    accentText: 'text-emerald-700',
    accentSoft: 'bg-[#f1fa9c] text-[#181b15] border border-[#1f281a]/40',
    activeChat: 'bg-[#f1fa9c] border border-[#1f281a]',
    myBubble: 'bg-[#e7efe2] text-[#181b15] border border-[#1f281a]/20',
    otherBubble: 'bg-[#f3f0ea] text-[#181b15] border border-[#1f281a]/15',
  },
  aurora: {
    id: 'aurora',
    name: 'Midnight Aurora',
    appBg: 'bg-[#050914]',
    topBarBg: 'bg-[#0b1325]',
    sidebarBg: 'bg-[#080f1e]/90 backdrop-blur-2xl',
    panelBg: 'bg-[#0b1325]/85 backdrop-blur-xl',
    inputBg: 'bg-[#121e36]/90',
    cardBorder: 'border border-white/15',
    border: 'border-white/15',
    textPrimary: 'text-slate-50',
    textSecondary: 'text-slate-300/80',
    accentBg: 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 shadow-lg',
    accentText: 'text-cyan-300',
    accentSoft: 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/30',
    activeChat: 'bg-gradient-to-r from-cyan-500/20 to-blue-600/20 border border-cyan-400/40',
    myBubble: 'bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-lg',
    otherBubble: 'bg-[#131f38]/95 text-slate-50 border border-white/12',
  },
  sunset: {
    id: 'sunset',
    name: 'Sunset Coral',
    appBg: 'bg-[#100811]',
    topBarBg: 'bg-[#1c0f1f]',
    sidebarBg: 'bg-[#170b18]/90 backdrop-blur-2xl',
    panelBg: 'bg-[#1c0f1f]/85 backdrop-blur-xl',
    inputBg: 'bg-[#2a1730]/90',
    cardBorder: 'border border-rose-300/15',
    border: 'border-rose-300/15',
    textPrimary: 'text-rose-50',
    textSecondary: 'text-rose-200/75',
    accentBg: 'bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-400 hover:to-amber-400 shadow-lg',
    accentText: 'text-rose-300',
    accentSoft: 'bg-rose-500/20 text-rose-200 border border-rose-400/30',
    activeChat: 'bg-gradient-to-r from-rose-500/20 to-amber-500/15 border border-rose-400/40',
    myBubble: 'bg-gradient-to-br from-rose-500 to-orange-500 text-white shadow-lg',
    otherBubble: 'bg-[#25142b]/95 text-rose-50 border border-white/12',
  },
};
