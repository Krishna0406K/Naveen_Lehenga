export type PaymentQr = {
  imageUrl: string;
  payeeName: string;
  payeeUpiId?: string;
  updatedAt?: string;
};

export const defaultPaymentQr: PaymentQr = {
  imageUrl: "/payment/naveen-upi.png",
  payeeName: "Naveen Gupta",
};
