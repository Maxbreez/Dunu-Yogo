export type ProductFormValues = {
  name: string;
  description: string;
  price: string;
  category: string;
  stock: string;
  isAvailable: boolean;
  imageUrl: string;
};

export type ProductFormErrors = Partial<Record<"name" | "price" | "stock", string>>;

export function validateProductForm(values: ProductFormValues): ProductFormErrors {
  const errors: ProductFormErrors = {};

  if (!values.name.trim()) {
    errors.name = "Product name is required.";
  }

  const price = Number(values.price);
  if (values.price.trim() === "" || Number.isNaN(price) || price < 0) {
    errors.price = "Enter a valid price.";
  }

  const stock = Number(values.stock);
  if (values.stock.trim() === "" || !Number.isInteger(stock) || stock < 0) {
    errors.stock = "Enter a valid whole-number stock quantity.";
  }

  return errors;
}
