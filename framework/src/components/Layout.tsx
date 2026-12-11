import type { ReactNode } from 'react';

interface LayoutProps {
  children: ReactNode;
  controls: ReactNode;
}
export function Layout({ children, controls }: LayoutProps) {
  return (
    <>
      <header>
        <p>Пусть сбудется самое заветное...</p>
      </header>
      <main>
        <h1>Привет!</h1>
        {children}
        <div className="effects-controls">{controls}</div>
      </main>
      <footer>
        <p>Сделано с новогодним настроением ♡</p>
      </footer>
    </>
  );
}
