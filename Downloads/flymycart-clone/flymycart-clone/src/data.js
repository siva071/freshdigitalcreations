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
  { name:'DHL Express', desc:'Best for urgent documents & time-critical freight', transit:'2-4 Days', tracking:'Real-time GPS', coverage:'220+ Countries', badge:'Fastest Transit', img:'/images/dhl.webp', color:'#d40511' },
  { name:'FedEx Priority', desc:'Premier global air network with top customs reliability', transit:'3-5 Days', tracking:'Live Milestones', coverage:'220+ Countries', badge:'Most Popular', img:'/images/fedex-plane.webp', color:'#4d148c' },
  { name:'UPS Worldwide', desc:'Ideal for heavy parcels, student luggage & retail goods', transit:'3-5 Days', tracking:'Full Visibility', coverage:'200+ Countries', badge:'Best for Luggage', img:'/images/warehouse.webp', color:'#7a4a12' },
  { name:'Aramex Priority', desc:'Unbeatable rates and fast transit across Middle East & GCC', transit:'2-4 Days', tracking:'Digital Signature', coverage:'UAE, Gulf & Global', badge:'Best Middle East Rates', img:'/images/courier-portrait.webp', color:'#e31837' },
  { name:'Blue Dart & Delhivery', desc:'Comprehensive express coverage across 28,000+ Indian pincodes', transit:'1-3 Days', tracking:'Instant SMS & OTP', coverage:'Pan-India', badge:'Domestic Leader', img:'/images/team.webp', color:'#1257d6' },
]

export const REVIEWS = [
  ['Puspraj Yadav','Excellent service from start to finish. The delivery arrived exactly on the promised date and the packaging was top-notch — no dents, tears, or damage of any kind.'],
  ['Ramesh rao','They make shipping easy and stress-free. My goods always arrive in perfect condition. Delivery is on time every time.'],
  ['Pavani','I’m impressed with the professionalism and speed of this logistics service. My parcel arrived earlier than expected, in perfect condition.'],
  ['Chetan Chauhan','I appreciate their punctual deliveries. The goods are always intact. Tracking is easy to follow.'],
  ['Sai Chandu','This logistics company is incredibly reliable and professional. My package was picked up on time and delivered even earlier than promised.'],
  ['Kavitha','Their professionalism is unmatched. Every shipment is delivered on time. The goods are handled with great care.'],
]

export const FAQS = [
  ['Can I send homemade snacks, sweets, and pickles internationally?','Yes, absolutely! FlyMyCart specializes in shipping homemade Indian foods, sweets (like laddoos, Mysore pak, and kaju katli), snacks, spices, and pickles to the USA, UK, Canada, Australia, UAE, and Europe. We provide professional multi-layer vacuum packaging and handle all required export declarations so your food reaches fresh and intact.'],
  ['How does volumetric weight calculation work, and how does FlyMyCart save money?','Chargeable weight = max(actual weight, dimensional weight), where dimensional weight = (L × W × H in cm) ÷ 5000. Minimum billing weight is 0.5 kg. Smart repacking can save up to 40% on volume.'],
  ['Is doorstep pickup really free, and where is it available?','Yes — free doorstep pickup is included in Bangalore, with pan-India pickup available. Your parcel is re-weighed accurately at pickup.'],
  ['Can I ship prescription medicines abroad for family or students?','Medicines / Healthcare is one of our shipping categories. Keep the prescription and invoice ready; our team helps with customs-compliant packaging and documentation.'],
  ['How do I track my shipment once it has departed?','Use the Track page with your AWB number for live milestone updates, or message us on WhatsApp (+91 9945786417).'],
  ['Are there any hidden charges or unexpected surprise fees?','Zero hidden fees — direct seller pricing, zero product commission, and complete documentation & AWB included.'],
]

export const PRODUCTS = [
  { name:'Kaju Katli', tag:'Signature', desc:'Signature cashew sweet with a smooth, luxurious finish.', rating:'5.0 (120)', price:127, mrp:134, off:'5% off', per:'₹1,272 / kg', img:'/images/kaju-katli.webp', sizes:['100 g · ₹127','250 g · ₹318','500 g · ₹636','1 kg · ₹1,272'] },
  { name:'Motichoor Laddu', tag:'Festive pick', desc:'Soft saffron-infused pearls, delicately crafted in pure ghee.', rating:'', price:4500, mrp:5000, off:'10% off', per:'500g', img:'/images/sweets-box.webp', sizes:['500g'] },
  { name:'Mysore Pak', tag:'Traditional', desc:'Rich golden fudge with a buttery texture and traditional flavour.', rating:'4.5 (50)', price:150, mrp:200, off:'25% off', per:'₹300 / kg', img:'/images/festive.webp', sizes:['500 g · ₹150','1 kg · ₹300'] },
  { name:'Ghee Laddu', tag:'Classic', desc:'Traditional Ghee Ladoo from Kanti Sweets, with a rich ghee flavour and delightful sweetness.', rating:'4.5 (120)', price:78, mrp:82, off:'5% off', per:'₹780 / kg', img:'/images/ghee-laddu.webp', sizes:['100 g · ₹78','250 g · ₹195','500 g · ₹390','1 kg · ₹780'] },
]

export const BRANDS = [
  ['Kanti Sweets','Authentic Indian sweets & delicacies','Explore sweets'],['Anand Sweets','Traditional sweets & savouries','Explore range'],
  ['MTR','Authentic masalas, mixes & ready-to-cook','Buy spices & mixes'],['Tata','Trusted range of teas & daily essentials','Tea & staples'],
  ['Bikanervala','Classic sweets, namkeen & gift packs','Sweets & namkeen'],['Haldiram’s','Iconic Indian snacks & namkeens','Snacks & namkeen'],
  ['FirstCry','Kids fashion, toys & daily care','Kids festive wear'],['Patanjali','Ayurveda & wellness essentials','Ayurveda essentials'],
  ['Fabindia','Handcrafted apparel & home décor','Shop handcrafted'],['Everest Spices','A world of flavour, rooted in tradition.','Shop Spices & Masalas'],
]

export const VIDEOS = [
  'Welcome to FlyMyCart — grand opening of our brand-new office!',
  'Your Guide to a Smooth Checkout on Flymycart.',
  'One app, endless possibilities! Track, book, and manage your shipments easily with FlyMyCart.',
  'Customer Success Stories — hear from our satisfied customers worldwide',
  'Bring your blooms to life, anywhere! Bulk artificial flowers shipped to 240+ countries',
  'Shop smart, shop fast with FlyMyCart. Delivering the latest trends to 240+ countries.',
  'From bulk T-shirt printing to delivery across 240+ countries',
  'From Maggi to medicines – if it’s Indian, we’ll fly it to you!',
  'Fly My Cart makes it easy to Shop & Ship — Dubai, UAE and beyond',
  'We Make Gifting Easy — from one to thousands across 240+ countries',
  'Hassle-Free Gifting with FlyMyCart',
  'Sweet gifts, sweeter smiles! From India to the world',
  'Leather bags shipped in bulk to 240+ destinations',
  'Bulk candy delivery — from one box to the world',
]
