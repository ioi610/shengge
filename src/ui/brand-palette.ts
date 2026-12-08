/** Shared brand colors sampled from the approved mint / coral / violet logo. */
export const brandPalette={
 '--brand-mint':'#98f0c6','--brand-teal':'#68d8d3','--brand-violet':'#c6a1ff','--brand-coral':'#ff96a5',
 '--brand-ink':'#101725','--brand-text':'#edf3fa','--brand-muted':'#aab6c8',
 '--brand-bg':'#0d121d','--brand-panel':'#171f2e','--brand-button':'#253044','--brand-hover':'#33415a',
 '--brand-primary':'linear-gradient(120deg,#98f0c6,#68d8d3)',
 '--brand-primary-hover':'linear-gradient(120deg,#b0f7d8,#8ce5e0)',
 '--brand-progress':'linear-gradient(90deg,#98f0c6 0%,#ff96a5 50%,#c6a1ff 100%)',
 '--brand-selected':'linear-gradient(120deg,#c6a1ff,#acafff)',
 '--brand-coral-fill':'linear-gradient(120deg,#ffc277,#ff96a5)',
 '--brand-soft':'#98f0c618','--brand-soft-hover':'#98f0c62c',
 '--brand-violet-soft':'#c6a1ff18','--brand-coral-soft':'#ff96a518'
} as const;
export function applyBrandPalette(root:HTMLElement){for(const [key,value] of Object.entries(brandPalette))root.style.setProperty(key,value);}
