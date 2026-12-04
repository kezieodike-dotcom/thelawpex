import React from 'react';

export function ModuleHeader({ title }: { title: string }) {
  return (
    <header className="lawpex-module-hero">
      <div className="mx-auto flex min-h-40 max-w-7xl items-end px-4 py-7 sm:min-h-52 sm:px-6 sm:py-9 lg:min-h-60 lg:px-8">
        <h1 className="max-w-2xl break-words text-balance font-sans text-3xl font-bold leading-tight tracking-tight sm:text-5xl">
          {title}
        </h1>
      </div>
    </header>
  );
}
