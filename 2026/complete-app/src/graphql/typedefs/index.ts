
export const typeDefs = `#graphql
  type User {
    role: String,
    userId: String,
  }

  type ProductItem {
    productId: String,
    quantity: Int,
    unitPrice: Float,
  }

  type OrderItem {
    userId: String,
    items: [ProductItem],
    totalAmount: Int,
    status: String,
  }

  type ValidProduct {
    title: String,
    description: String,
    price: Int,
    stockQuantity: Int,
    category: String
  }

  type ReturnedProductsData {
    products: [ValidProduct]
  }

  input ProductInput {
    id: String!
  }

  input MyOrdersInput {
    id: String!
  }

  type ReturnedProductData {
    product: ValidProduct
  }

  type ReturnedUserOrderData {
    orders: [OrderItem]
  }

  input OrderItemInput {
    productId: String,
    quantity: Int,
    unitPrice: Float,
  }

  input OrderItemsListInput {
    items: [OrderItemInput]
  }

  input CreateOrderInput {
     order: OrderItemsListInput
  }

  type Order {
    userId: String,
    status: String,
    productId: String,
    quantity: Int,
    unitPrice: Float,
    totalAmount: Int
  }

  type ReturnedCreateOrderData {
    order: Order
  }
  

  type Query { 
    products: ReturnedProductsData,
    product(input: ProductInput) : ReturnedProductData,
    myOrders(input: MyOrdersInput) : ReturnedUserOrderData
  }

  type Mutation {
    createOrder(input: CreateOrderInput): ReturnedCreateOrderData
  }
`;