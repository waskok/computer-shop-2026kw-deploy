export type ProductType = 'cpu' | 'gpu' | 'ram' | 'disk';

export interface Product {
  id: number;
  code: string;
  name: string;
  type: ProductType;
  price: number; // grosze
  amount: number; 
  description: string;
  date: string; // YYYY-MM-DDTHH:mm:ss.sssZ
  image: string;
}

export interface ProductCriteria {
  type?: ProductType;
  stock?: 'available' | 'unavailable';
  sort?: 'name' | 'newest';
}

export interface ProductRepository {
  getProducts(criteria?: ProductCriteria): Promise<Product[]>;
  getProductById(id: number): Promise<Product | null>;
}