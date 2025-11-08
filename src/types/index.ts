export interface Product {
  id: string;
  name: string;
  price: number;
  description: string;
  image: string;
  images: string[];
  options: ProductOption[];
  specifications: Specification[];
}

export interface ProductOption {
  name: string;
  values: string[];
}

export interface Specification {
  name: string;
  value: string;
}

export interface CartItem {
  id: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
  selectedOptions: Record<string, string>;
}

export interface CustomerDetails {
  name: string;
  phone: string;
  email: string;
  address: string;
  landmark?: string;
  city: string;
  state: string;
  zipCode: string;
}

export interface Order {
  id: string;
  items: CartItem[];
  customerDetails: CustomerDetails;
  totalAmount: number;
  status: string;
  createdAt: Date;
}

export interface User {
  id: string;
  username: string;
  email: string;
}

export interface StoredUser {
  id: string;
  username: string;
  email: string;
  password: string;
}
