import { Order } from "../../models/Order.ts";
import { Product } from "../../models/Product.ts";
import { User } from "../../models/User.ts";
import mongoose from 'mongoose';
import type { OrderItem } from "../../type.ts";
import { getTotalAmount } from "../../utils/getTotalAmount.ts";

const abortAttempt = async (session: mongoose.mongo.ClientSession) => {
  await session.abortTransaction();
  session.endSession()
}


export const resolvers = {
  Query: {
    products: async (_parent, args, context) => {
      console.log('context', context)
      const search = typeof args.search === 'string' ? args.search : undefined;

      if (search) {
        const pattern = new RegExp(search, 'i')
        try {
          const filteredProducts = await Product.find({
            $or: [{ title: pattern }, { description: pattern }]
          })

          if (filteredProducts.length === 0) {
            return {
              code: 200,
              success: false,
              message: 'No products found',
              products: null,
            };
          }

          return ({ filteredProducts: filteredProducts });
        } catch (error) {
          return {
            code: 500,
            success: false,
            message: `There was an error - ${error}`,
            products: null,
          };
        }

      }
      const allProducts = await Product.find({});

      return ({ products: allProducts });
    },
    product: async (_parent, args, context) => {
      const productCode = args?.input?.id

      if (productCode) {
        try {
          const aProduct = await Product.findById(productCode)

          if (aProduct) {
            return ({ product: aProduct });
          }

          return {
            code: 200,
            success: false,
            message: 'No products found',
            products: null,
          };

        } catch (error) {
          return {
            code: 500,
            success: false,
            message: `There was an error - ${error}`,
            products: null,
          };
        }
      }

      return {
        code: 200,
        success: false,
        message: 'Product code missing',
        products: null,
      };
    },
    myOrders: async (_parent, args, context) => {
      const userIdToFind = args.input.id

      if (userIdToFind) {
        try {
          const aUser = await User.findById(userIdToFind)

          if (aUser) {
            const foundId = aUser._id;
            const userOrders = await Order.find({ userId: foundId });
            return ({ orders: userOrders });
          }

          return {
            code: 200,
            success: false,
            message: 'No user found',
            products: null,
          };

        } catch (error) {
          return {
            code: 500,
            success: false,
            message: `There was an error - ${error}`,
            products: null,
          };
        }
      }

      return {
        code: 200,
        success: false,
        message: 'User id missing',
        products: null,
      };
    },
  },
  Mutation: {
    createOrder: async (_parent, args, context) => {
      const session = await mongoose.startSession();
      await session.startTransaction();

      console.log('context', context)

      const orderDetails = args.input.order;

      if (!orderDetails) {
        await session.abortTransaction();
        session.endSession()
        return {
          code: 200,
          success: false,
          message: 'There were no order details',
          order: null,
        };
      }
      let allHaveStock = true;

      for (const orderItem of orderDetails.items as OrderItem[]) {
        const productCode = orderItem.productId;
        const productQuanity = orderItem.quantity;
        if (productCode) {
          try {
            const aProduct = await Product.findById(productCode).session(session)

            if (!aProduct) {
              await abortAttempt(session)
              return {
                code: 200,
                success: false,
                message: 'No products were found',
                order: null,
              };
            }

            if (aProduct?.stockQuantity && aProduct?.stockQuantity < productQuanity) {
              allHaveStock = false;
            }

          } catch (error) {
            await abortAttempt(session)
            return {
              code: 500,
              success: false,
              message: `There was an error - ${error}`,
              order: null,
            };
          }
        }
      }

      console.log('context?.currentUser?.userId', context?.currentUser?.userId)

      if (allHaveStock) {
        const finalOrderDetails = {
          ...orderDetails,
          status: 'pending',
          userId: context?.currentUser?.userId || '',
          totalAmount: getTotalAmount(orderDetails.items)
        }

        const newOrder = await Order.create([finalOrderDetails], { session })
        if (newOrder) {
          for (const orderItem of orderDetails.items as OrderItem[]) {
            const productCode = orderItem.productId;
            const productQuanity = orderItem.quantity;
            await Product.updateOne({ _id: productCode }, { $inc: { stockQuantity: -productQuanity } }, { session })
          }
          await session.commitTransaction();
          return {
            order: newOrder[0],
          };
        }
        else {
          await session.abortTransaction();
        }
      }
      else {
        await abortAttempt(session)
        return {
          code: 500,
          success: false,
          message: `There was not enough stock available`,
          order: null,
        };
      }
    }
  },
};