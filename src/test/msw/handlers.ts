import { http, HttpResponse } from 'msw/http';
import { PRODUCTS_API_URL } from '../../api/productsApi';
import { mockProducts } from '../fixtures/products';

export const handlers = [
  http.get(PRODUCTS_API_URL, () => {
    return HttpResponse.json(mockProducts);
  }),

  http.get(`${PRODUCTS_API_URL}/:id`, ({ params }) => {
    const product = mockProducts.find((item) => item.id === Number(params.id));

    if (!product) {
      return new HttpResponse(null, { status: 404 });
    }

    return HttpResponse.json(product);
  }),
];
