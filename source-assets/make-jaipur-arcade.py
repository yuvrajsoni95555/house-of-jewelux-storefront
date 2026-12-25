# Draws the soft Jaipur arcade + satin backdrop used behind the hero.
arch=lambda x,y,w,h:f'<path d="M{x} {y+h}V{y+w*.55}Q{x} {y+w*.3} {x+w*.22} {y+w*.26}Q{x+w*.36} {y+w*.2} {x+w/2} {y}Q{x+w*.64} {y+w*.2} {x+w*.78} {y+w*.26}Q{x+w} {y+w*.3} {x+w} {y+w*.55}V{y+h}Z"/>'
dome=lambda x,s:f'<path d="M{x-s} 92Q{x-s} {92-s*1.1} {x} {92-s*1.5}Q{x+s} {92-s*1.1} {x+s} 92Z"/><path d="M{x} {92-s*2.1}v{s*.7}" stroke="#d8ab84" stroke-width="4"/>'
up=''.join(arch(x,170,62,120) for x in range(30,1400,100)); low=''.join(arch(x,345,120,190) for x in range(20,1400,200))
domes=''.join(dome(x,s) for x,s in[(120,34),(420,46),(760,34),(1060,46),(1320,34)])
open('jaipur-arcade.svg','w').write(f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1400 620" preserveAspectRatio="xMidYMax slice"><defs>
<linearGradient id="w" x2="0" y2="1"><stop stop-color="#f3d9b6"/><stop offset="1" stop-color="#e6bd94"/></linearGradient>
<linearGradient id="s" x2="1" y2="1"><stop stop-color="#fffaf2"/><stop offset=".35" stop-color="#f6e6d2"/><stop offset=".6" stop-color="#fffaf3"/><stop offset="1" stop-color="#f0dac0"/></linearGradient>
<linearGradient id="f"><stop offset=".28" stop-color="#fff" stop-opacity="0"/><stop offset=".62" stop-color="#fff"/></linearGradient><mask id="m"><path fill="url(#f)" d="M0 0h1400v620H0z"/></mask>
<filter id="b" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="4"/></filter></defs>
<g mask="url(#m)" opacity=".8"><g filter="url(#b)"><g fill="#ecc79f">{domes}</g><path fill="url(#w)" d="M0 92h1400v528H0z"/><path fill="#fbead2" d="M0 92h1400v16H0zM0 134h1400v10H0zM0 306h1400v14H0z"/><g fill="#cf9f78" opacity=".62">{up}{low}</g></g></g>
<path fill="url(#s)" d="M0 548C260 470 470 600 760 560S1180 452 1400 520V620H0Z"/><path fill="#fffdf8" opacity=".75" d="M0 580C300 520 520 628 820 588S1220 500 1400 556V620H0Z"/></svg>''')
