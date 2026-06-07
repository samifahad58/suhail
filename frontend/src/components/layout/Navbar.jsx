import React from 'react';

function Navbar({ title, subtitle }) {
  return (
    <header
      className="flex h-16 shrink-0 items-center justify-between border-b border-slate-700/50 bg-slate-900 px-6 md:px-8"
      role="banner"
    >
      <div className="flex flex-col gap-0.5">
        <h2 className="text-lg font-bold text-slate-100">{title}</h2>
        {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
      </div>
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sky-600 text-sm font-semibold text-white">
        Admin
      </div>
    </header>
  );
}

export default Navbar;
