import { useParams } from '@tanstack/react-router';

export const ProductDetailsPage = () => {
  const { productId } = useParams({
    from: '/products/$productId',
  });

  return (
    <section>
      <h1>Product Details</h1>
      <p>Product ID: {productId}</p>
    </section>
  );
};
