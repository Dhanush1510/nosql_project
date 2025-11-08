import Dexie, { Table } from 'dexie';  // Library which lets browser to store data on indexedDB - Basically the cart details
import { CartItem, Order } from '../types';

// Lets indexedDB to store the details of cart
export class CartDB extends Dexie {
  cartItems!: Table<CartItem>;
  orders!: Table<Order>;

  constructor() {
    super('EcommerceDB');   // Creates a DB named "EcommerceDB"
    this.version(1).stores({
      cartItems: 'id, name, price, quantity',   // table to store details
      orders: 'id, totalAmount, status, createdAt'   // table to store details
    });
  }

  // Adding details to the table
  async addItem(item: CartItem) {
    return await this.cartItems.put(item);
  }

  async getAllItems() {
    return await this.cartItems.toArray();
  }

  async clearItems() {
    return await this.cartItems.clear();
  }

  async addOrder(order: Order) {
    return await this.orders.put(order);
  }

  async getAllOrders() {
    return await this.orders.toArray();
  }
}