export const COUNTRIES = ['United States', 'United Kingdom', 'Canada', 'United Arab Emirates', 'Australia', 'Germany', 'Singapore', 'New Zealand', 'Saudi Arabia', 'France', 'Ireland', 'Malaysia', 'Netherlands', 'Italy', 'Qatar']
// Same category names the website sends to the backend
export const CATEGORIES = ['Electronics', 'Documents', 'Clothing', 'Books', 'Food Items', 'Gifts', 'Medical Supplies', 'Other']

export const CARRIERS = [
  { name: 'DHL Express', transit: '2 to 4 days', best: 'Urgent documents', color: '#d40511' },
  { name: 'FedEx Priority', transit: '3 to 5 days', best: 'Most countries', color: '#4d148c' },
  { name: 'UPS Worldwide', transit: '3 to 5 days', best: 'Heavy parcels and luggage', color: '#7a4a12' },
  { name: 'Aramex Priority', transit: '2 to 4 days', best: 'UAE and Gulf countries', color: '#c2410c' },
  { name: 'Blue Dart and Delhivery', transit: '1 to 4 days', best: 'Addresses in India', color: '#1257d6' },
]

export const FAQS: [string, string][] = [
  ['Can I send homemade food abroad?', 'Usually yes. Seal it well and label every item. Some countries stop meat, dairy and seeds, so ask us about your destination first.'],
  ['Why is my parcel billed above its actual weight?', 'Large, light boxes are billed by size. Multiply length, width and height in cm and divide by 5000. The higher of that number and the actual weight is used, with a minimum of 0.5 kg.'],
  ['Can I send prescription medicines?', 'Many countries allow a personal supply. Keep the prescription, the pharmacy bill and the original packing ready, and ask us before you book.'],
  ['Is the price shown final?', 'No, it is an estimate. Our team confirms the final price after weighing your parcel at pickup.'],
  ['Who pays customs duty?', 'The destination country may charge duty or tax. It is not part of the courier price.'],
]

export const GUIDES: { title: string; mins: number; points: string[] }[] = [
  { title: 'Pack a parcel for a long trip', mins: 1, points: ['Use a new, strong box that fits the items closely.', 'Wrap fragile items one by one and fill every gap.', 'Put liquids and pickles in leak-proof bags, then bag them again.', 'Write the receiver name, phone number and full address on a paper inside the box too.'] },
  { title: 'Papers to keep ready', mins: 1, points: ['A photo ID of the sender.', 'A list of every item with its quantity and a realistic value.', 'The purchase bill for new or costly items.', 'The prescription and pharmacy bill for medicines.', 'Rules differ by country, so confirm the full list with us before pickup.'] },
  { title: 'Make your parcel cheaper', mins: 1, points: ['Choose the smallest box that protects the items, because size can raise the billed weight.', 'Remove shop packaging you do not need.', 'Compare all carriers. The cheapest one changes with the country and weight.', 'If it is not urgent, pick a slower service.'] },
  { title: 'Ask before you send these', mins: 1, points: ['Batteries and power banks.', 'Perfumes, sprays and other flammable liquids.', 'Medicines, meat, dairy, seeds and plants.', 'Cash, jewellery and original identity documents.', 'Some of these are banned on certain routes, so check with us first.'] },
]

export const STATUS_LABEL: Record<string, string> = {
  booked: 'Booked', pickup_scheduled: 'Pickup scheduled', picked_up: 'Picked up', in_transit: 'In transit',
  out_for_delivery: 'Out for delivery', delivered: 'Delivered', cancelled: 'Cancelled',
  placed: 'Placed', pending: 'Pending', paid: 'Paid', failed: 'Failed', refunded: 'Refunded',
  confirmed: 'Confirmed', packed: 'Packed', shipped: 'Shipped',
}
export const statusLabel = (s: string) => STATUS_LABEL[s] ?? s.replace(/_/g, ' ').replace(/^./, x => x.toUpperCase())
export const rupees = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN')
export const day = (s: string) => {
  const d = new Date(s.length === 10 ? s + 'T00:00:00' : s)
  const m = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  return isNaN(d.getTime()) ? '' : `${d.getDate()} ${m[d.getMonth()]} ${d.getFullYear()}`
}
export const validPhone = (p: string) => /^[6-9]\d{9}$/.test(p)
export const validPin = (p: string) => /^[1-9]\d{5}$/.test(p)
export const validEmail = (e: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e.trim())
