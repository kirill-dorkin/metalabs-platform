// Как считать сумму — подменяемая часть (токен PRICING)
import { Injectable } from "@nestjs/common";

export const PRICING = "PRICING";
export interface Pricing { total(price: number, qty: number): number }

@Injectable()
export class RegularPricing implements Pricing {
  total(price: number, qty: number) { return price * qty; }
}

// От 3 штук — скидка 10%
@Injectable()
export class SalePricing implements Pricing {
  total(price: number, qty: number) {
    const sum = price * qty;
    return qty >= 3 ? Math.round(sum * 0.9) : sum;
  }
}
