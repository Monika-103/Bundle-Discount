import {
  DiscountClass,
  OrderDiscountSelectionStrategy,
  ProductDiscountSelectionStrategy,
} from '../generated/api';


/**
  * @typedef {import("../generated/api").CartInput} RunInput
  * @typedef {import("../generated/api").CartLinesDiscountsGenerateRunResult} CartLinesDiscountsGenerateRunResult
  */

/**
  * @param {RunInput} input
  * @returns {CartLinesDiscountsGenerateRunResult}
  */

export function cartLinesDiscountsGenerateRun(input) {
  
  console.log("input sunil", JSON.stringify(input));
  
  if (!input.cart.lines.length) {
    throw new Error('No cart lines found');
  }

  const hasOrderDiscountClass = input.discount.discountClasses.includes(
    DiscountClass.Order,
  );
  const hasProductDiscountClass = input.discount.discountClasses.includes(
    DiscountClass.Product,
  );

  if (!hasOrderDiscountClass && !hasProductDiscountClass) {
    return {operations: []};
  }

  const maxCartLine = input.cart.lines.reduce((maxLine, line) => {
    if (line.cost.subtotalAmount.amount > maxLine.cost.subtotalAmount.amount) {
      return line;
    }
    return maxLine;
  }, input.cart.lines[0]);

  const operations = [];

  if (hasOrderDiscountClass) {
    operations.push({
      orderDiscountsAdd: {
        candidates: [
          {
            message: '10% OFF ORDER',
            targets: [
              {
                orderSubtotal: {
                  excludedCartLineIds: [],
                },
              },
            ],
            value: {
              percentage: {
                value: 10,
              },
            },
          },
        ],
        selectionStrategy: OrderDiscountSelectionStrategy.First,
      },
    });
  }

  let allLineTargets = [];
if (hasProductDiscountClass) {
  allLineTargets = input.cart.lines
    .filter(cartLineItem => cartLineItem.attribute?.value === "true")
    .map(cartLineItem => ({
      cartLine: { id: cartLineItem.id }
    }));

  console.log("Filtered line targets:", JSON.stringify(allLineTargets, null, 2));
}



const totalCartQuantity = input.cart.lines.reduce((sum, line) => {
  if (line.attribute?.value === "true") {
    const qty = Number(line.quantity) || 0;
    return sum + qty;
  }
  return sum;
}, 0);

  let discountPercentage = 0;

  if (totalCartQuantity >= 5) {
    discountPercentage = 25;
  } else if (totalCartQuantity === 4) {
    discountPercentage = 23;
  } else if (totalCartQuantity === 3) {
    discountPercentage = 20;
  }

  if (totalCartQuantity >= 3 && discountPercentage > 0) {
    operations.push({
      productDiscountsAdd: {
        candidates: [
          {
            message: `${discountPercentage}% OFF based on quantity`,
            targets: allLineTargets,
            value: {
              percentage: {
                value: discountPercentage,
              },
            },
          },
        ],
        selectionStrategy: ProductDiscountSelectionStrategy.First,
      },
    });
  }

  return {
    operations,
  };
}