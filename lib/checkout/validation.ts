export type CheckoutFormValues = {
  name: string;
  email: string;
  phone: string;
  address: string;
};

export type CheckoutFormErrors = Partial<Record<keyof CheckoutFormValues, string>>;

/** Accepts 0XXXXXXXXX or +233/233 XXXXXXXXX Ghana-style mobile numbers. */
const GHANA_PHONE_PATTERN = /^(?:\+233|233|0)\d{9}$/;

/** Kept simple on purpose — matches the same loose check place_order() does. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateCheckoutForm(values: CheckoutFormValues): CheckoutFormErrors {
  const errors: CheckoutFormErrors = {};

  const name = values.name.trim();
  if (!name) {
    errors.name = "Full name is required.";
  } else if (name.length < 2) {
    errors.name = "Enter your full name.";
  }

  const email = values.email.trim();
  if (!email) {
    errors.email = "Email is required, so we can send you order updates.";
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = "Enter a valid email address.";
  }

  const phone = values.phone.trim();
  const normalizedPhone = phone.replace(/[\s-]/g, "");
  if (!phone) {
    errors.phone = "Phone number is required.";
  } else if (!GHANA_PHONE_PATTERN.test(normalizedPhone)) {
    errors.phone = "Enter a valid phone number, e.g. 024 123 4567.";
  }

  const address = values.address.trim();
  if (!address) {
    errors.address = "Delivery address is required.";
  } else if (address.length < 5) {
    errors.address = "Enter a more complete delivery address.";
  }

  return errors;
}

export const ALLOWED_RECEIPT_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_RECEIPT_BYTES = 6 * 1024 * 1024; // ~6 MB, matches the storage bucket's limit

export function validateReceiptFile(file: File | null): string | null {
  if (!file) return "Please upload a screenshot of your payment receipt.";
  if (!ALLOWED_RECEIPT_TYPES.includes(file.type)) {
    return "Receipt must be a JPG, PNG or WebP image.";
  }
  if (file.size > MAX_RECEIPT_BYTES) {
    return "Receipt image must be smaller than 6MB.";
  }
  return null;
}
