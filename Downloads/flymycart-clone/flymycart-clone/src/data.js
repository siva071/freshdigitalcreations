// All values below are taken from the uploaded SingleFile saves of flymycart.com (30 Dec 2026).
export const PHONE = '+91 99457 86417'
export const WA = import.meta.env.VITE_WHATSAPP_NUMBER || '919945786417'
export const EMAIL = 'support@flymycart.com'
export const waLink = (msg = 'Hi FlyMyCart, I want a shipping quote.') => `https://wa.me/${WA}?text=${encodeURIComponent(msg)}`

export const COUNTRIES = ['United States','United Kingdom','Canada','United Arab Emirates','Australia','Germany','Singapore','New Zealand','Saudi Arabia','France','Ireland','Malaysia','Netherlands','Italy','Qatar']
export const CATEGORIES = ['Food Items / Sweets','Documents / Transcripts','Clothing / Garments','Personal Effects','Medicines / Healthcare','Commercial Samples / Goods']
export const RATE_CATEGORIES = ['Electronics','Documents','Clothing','Books','Food Items','Gifts','Medical Supplies','Other']

export const BRANCHES = [
  ['Kammanahalli - Bengaluru','Basement, 28, RHB Pearl, 5th D Main Rd, HRBR Layout 2nd Block, HRBR Layout, Kalyan Nagar, Bengaluru, Karnataka 560043'],
  ['Kalyan Nagar - Bengaluru','No. 405, Sri Ranga 6th A Main, 4th D Cross Rd, HRBR Layout 2nd Block, Kalyan Nagar, Bengaluru, Karnataka 560043'],
  ['Banaswadi - Bengaluru','Shop 5, Building 16, 9th A Main Rd, HRBR Layout 1st Block, Balaji Layout, HRBR Layout, Banaswadi, Bengaluru, Karnataka 560043'],
  ['Hebbal - Bengaluru','2rd Floor, No - 4/1, 5th A Main Rd, adjacent to Bangalore Baptist Hospital, Vinayakanagar, Hebbal, Bengaluru, Karnataka 560032'],
  ['RT Nagar - Bengaluru','3rd Floor, Skanda Arcade, 19/4, Dinnur Main Rd, Ex Servicemen Colony, Dinnur, RT Nagar, Bengaluru, Karnataka 560032'],
  ['Ganganagar - Bengaluru','4th Floor, No.62/1, 1st Cross, 2nd Main Rd, Ganganagar, Bengaluru, Karnataka 560032'],
  ['Indiranagar - Bengaluru','463, 9th main road, hal 2nd stage, indiranagar, bengaluru, karnataka 560038'],
]

export const CARRIERS = [
  { name:'DHL Express', desc:'For urgent documents and freight with a fixed date', transit:'2 to 4 days', tracking:'Scan updates', coverage:'220+ countries', badge:'Fastest transit', img:'/images/dhl.webp', color:'#d40511' },
  { name:'FedEx Priority', desc:'Air network with customs clearance in most countries', transit:'3 to 5 days', tracking:'Scan updates', coverage:'220+ countries', badge:'Most booked', img:'/images/fedex-plane.webp', color:'#4d148c' },
  { name:'UPS Worldwide', desc:'For heavy parcels and student luggage', transit:'3 to 5 days', tracking:'Scan updates', coverage:'200+ countries', badge:'Good for luggage', img:'/images/warehouse.webp', color:'#7a4a12' },
  { name:'Aramex Priority', desc:'Rates for the UAE and other Gulf countries', transit:'2 to 4 days', tracking:'Signature on delivery', coverage:'UAE, Gulf & Global', badge:'Gulf routes', img:'/images/courier-portrait.webp', color:'#e31837' },
  { name:'Blue Dart & Delhivery', desc:'Delivery across India by pincode', transit:'1 to 3 days', tracking:'SMS updates', coverage:'Pan-India', badge:'Inside India', img:'/images/team.webp', color:'#1257d6' },
]

export const REVIEWS = [
  ['Puspraj Yadav','Excellent service from start to finish. The delivery arrived exactly on the promised date and the packaging was good. There were no dents, tears, or damage of any kind.'],
  ['Ramesh rao','They make shipping easy and stress-free. My goods always arrive in perfect condition. Delivery is on time every time.'],
  ['Pavani','I am impressed with the professionalism and speed of this logistics service. My parcel arrived earlier than expected, in perfect condition.'],
  ['Chetan Chauhan','I appreciate their punctual deliveries. The goods are always intact. Tracking is easy to follow.'],
  ['Sai Chandu','This logistics company is incredibly reliable and professional. My package was picked up on time and delivered even earlier than promised.'],
  ['Kavitha','Their professionalism is unmatched. Every shipment is delivered on time. The goods are handled with great care.'],
]

export const FAQS = [
  ['Can I send homemade snacks, sweets, and pickles internationally?','Yes. We ship homemade food, sweets, snacks, spices and pickles abroad. We vacuum pack the food and prepare the export declaration. Tell us the destination first, because some countries restrict meat, dairy and seeds.'],
  ['How does volumetric weight work?','Carriers bill the higher of actual weight and dimensional weight. Dimensional weight is length times width times height in cm, divided by 5000. The minimum billed weight is 0.5 kg. A smaller box lowers the dimensional weight.'],
  ['Is doorstep pickup free, and where is it available?','Pickup is free in Bengaluru, where we have 7 branches. Outside Bengaluru, send us your pincode on WhatsApp and we confirm the pickup slot and price. We re-weigh the parcel at pickup.'],
  ['Can I ship prescription medicines abroad for family or students?','Yes, for many destinations. Keep the prescription and the purchase invoice ready. We check the medicine name against destination rules before pickup.'],
  ['How do I track my shipment once it has departed?','Enter your AWB number on the track page. You can also message us on WhatsApp at +91 99457 86417.'],
  ['Are there charges beyond the quote?','The quote shows the carrier price for your chargeable weight. Shopza adds no product commission. Customs duty at the destination is extra when the destination charges it.'],
]

export const PRODUCTS = [
  { name:'Kaju Katli', tag:'Signature', desc:'Cashew sweet with a smooth finish.', rating:'5.0 (120)', price:127, mrp:134, off:'5% off', per:'₹1,272 / kg', img:'/images/kaju-katli.webp', sizes:['100 g · ₹127','250 g · ₹318','500 g · ₹636','1 kg · ₹1,272'] },
  { name:'Motichoor Laddu', tag:'Festive pick', desc:'Soft laddu pearls made with ghee and saffron.', rating:'', price:4500, mrp:5000, off:'10% off', per:'500g', img:'/images/sweets-box.webp', sizes:['500g'] },
  { name:'Mysore Pak', tag:'Traditional', desc:'Golden fudge with a butter texture.', rating:'4.5 (50)', price:150, mrp:200, off:'25% off', per:'₹300 / kg', img:'/images/festive.webp', sizes:['500 g · ₹150','1 kg · ₹300'] },
  { name:'Ghee Laddu', tag:'Classic', desc:'Ghee laddu from Kanti Sweets.', rating:'4.5 (120)', price:78, mrp:82, off:'5% off', per:'₹780 / kg', img:'/images/ghee-laddu.webp', sizes:['100 g · ₹78','250 g · ₹195','500 g · ₹390','1 kg · ₹780'] },
]

export const BRANDS = [
  ['Kanti Sweets','Indian sweets','See sweets'],['Anand Sweets','Sweets and savouries','See the range'],
  ['MTR','Masalas and ready mixes','Buy spices and mixes'],['Tata','Tea and daily staples','Tea and staples'],
  ['Bikanervala','Sweets, namkeen and gift packs','Sweets and namkeen'],['Haldiram','Indian snacks and namkeen','Snacks and namkeen'],
  ['FirstCry','Kids clothes, toys and daily care','Kids festive wear'],['Patanjali','Ayurveda products','Ayurveda products'],
  ['Fabindia','Clothes and home decor','Shop Fabindia'],['Everest Spices','Spices and masalas','Shop spices'],
]

export const VIDEOS = [
  'Welcome to FlyMyCart. A look at our new office',
  'How checkout works on FlyMyCart',
  'Track, book and manage your shipments with FlyMyCart',
  'Customers talk about their shipments',
  'Bulk artificial flowers shipped abroad',
  'Shopping with FlyMyCart, delivered abroad',
  'Bulk T-shirt printing, delivered abroad',
  'From Maggi to medicines. We ship Indian products to you',
  'Shop and ship to Dubai and other UAE cities',
  'Gifting from India, one box or a bulk order',
  'Gifting with FlyMyCart',
  'Sweet gifts sent from India',
  'Leather bags shipped in bulk',
  'Bulk candy delivery from India',
]
