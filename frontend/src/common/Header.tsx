interface HeaderProps {
  onLogin?: () => void;
  onSignup?: () => void;
}

const navLinks = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
];

import logoFrame1 from '@assets/png/logo-1-no-bg.png';
import logoFrame2 from '@assets/png/logo-2-no-bg.png';
import { useState } from 'react';




const linkClass = 'px-3 py-1 rounded-lg transition-colors hover:bg-[#c1dbda] text-xl';
const buttonClass = 'px-4 py-1 rounded-lg transition-colors hover:bg-[#c1dbda] bg-[#c8e6e3] font-medium cursor-pointer';

function Header({ onLogin, onSignup }: HeaderProps) {

  const[hovered, setHovered] = useState(false);

  return (
    <header className='bg-[#e0f2f1] font-mono p-4 m-3 flex justify-between items-center rounded-3xl'>
        <div
  className="flex items-center shrink-0 cursor-pointer"
  onMouseEnter={() => setHovered(true)}
  onMouseLeave={() => setHovered(false)}
  >
  {/* Logo swap — fixed size container */}
  <div className="relative h-10 w-14">
    <img
      src={logoFrame1}
      alt="Logo"
      className={`absolute inset-0 h-10 w-auto object-contain transition-opacity duration-800 ${
        hovered ? 'opacity-0' : 'opacity-100'
      }`}
    />
    <img
      src={logoFrame2}
      alt="Logo Hover"
      className={`absolute inset-0 h-10 w-auto object-contain transition-all duration-300 ${
        hovered ? 'opacity-100 scale-100' : 'opacity-0 scale-90'
      }`}
    />
  </div>

  {/* Site name — OUTSIDE the relative div */}
  <span className="text-xl font-black uppercase tracking-widest text-[#022273] font-mono">Nanoprompt</span>
</div>
      <nav className="flex gap-4 items-center">
        {navLinks.map(({ href, label }) => (
          <a key={href} href={href} className={linkClass}>{label}</a>
        ))}
      </nav>
      <div className="flex gap-4 items-center">
        <button onClick={onLogin} className={buttonClass}>Login</button>
        <button onClick={onSignup} className={buttonClass}>Sign Up</button>
      </div>

    </header>
  )
}

export default Header