import Image from 'next/image';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { getProductByRawId } from '@/lib/product-queries';
import ImageModal from '../../ImageModal';

interface InterceptedPhotoModalProps {
  params: Promise<{ id: string }>;
}

export default async function InterceptedProductPhotoModal({
  params,
}: InterceptedPhotoModalProps) {
  await connection();
  const { id } = await params;
  const product = await getProductByRawId(id);

  if (!product) {
    notFound();
  }

  return (
    <ImageModal title={product.name}>
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '60vh',
          backgroundColor: '#ffffff',
          borderRadius: '8px',
          border: '1px solid #cbd5e1',
        }}
      >
        <Image
          src={product.image}
          alt={`Powiększone zdjęcie produktu ${product.name}`}
          fill
          sizes="(max-width: 768px) 90vw, 680px"
          style={{ objectFit: 'contain', padding: '1rem' }}
        />
      </div>
    </ImageModal>
  );
}