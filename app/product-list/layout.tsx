import React from 'react';

export default function ProductListLayout({
  children,
  featured,
  modal,
}: {
  children: React.ReactNode;
  featured: React.ReactNode;
  modal: React.ReactNode;
}) {
  return (
    <>
      <div className="product-layout">
        <div>{children}</div>
        {featured}
      </div>
      {modal}
    </>
  );
}