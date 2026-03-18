import React from 'react';

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mobile-container flex flex-col">
      {children}
    </div>
  );
}
