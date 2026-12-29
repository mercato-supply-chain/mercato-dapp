/**
 * Categories shared by supplier companies and purchase orders.
 * Stored as lowercase with hyphens; labels are for display.
 */
export const PRODUCT_CATEGORIES = [
  { value: 'food-beverage', label: 'Food & Beverage' },
  { value: 'ingredients', label: 'Ingredients' },
  { value: 'packaging', label: 'Packaging' },
  { value: 'equipment-machinery', label: 'Equipment & Machinery' },
  { value: 'raw-materials', label: 'Raw Materials' },
  { value: 'electronics', label: 'Electronics' },
  { value: 'textiles-apparel', label: 'Textiles & Apparel' },
  { value: 'chemicals', label: 'Chemicals' },
  { value: 'office-supplies', label: 'Office Supplies' },
  { value: 'agriculture', label: 'Agriculture' },
  { value: 'construction', label: 'Construction' },
  { value: 'healthcare', label: 'Healthcare' },
  { value: 'other', label: 'Other' },
] as const

export type ProductCategoryValue = (typeof PRODUCT_CATEGORIES)[number]['value']

export function getCategoryLabel(value: string): string {
  const found = PRODUCT_CATEGORIES.find((c) => c.value === value)
  return found ? found.label : value
}

/** Messages slice with optional `productCategories` map (see extended-*.json). */
export type ProductCategoryMessages = {
  productCategories?: Record<string, string>
}

export function getLocalizedCategoryLabel(
  value: string,
  messages: ProductCategoryMessages,
): string {
  const normalized = value.trim().toLowerCase()
  const translated = messages.productCategories?.[normalized]
  if (translated) return translated
  return getCategoryLabel(normalized)
}
