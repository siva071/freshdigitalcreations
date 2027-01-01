"""Sample products and categories for a new shop. They are added once and marked as samples.

The owner changes the prices in Admin > Store, or removes all samples with one button there.
"""
import re

CATEGORIES = [  # name, colour of the tile, picture
    ('Sweets & Snacks', '#fff1d6', "/images/shop/besan-laddu.webp"),
    ('Pickles & Papad', '#ffe9dc', "/images/shop/mango-pickle.webp"),
    ('Spices & Masala', '#ffe3d3', "/images/shop/red-chilli-powder.webp"),
    ('Rice, Atta & Dal', '#f6efd9', "/images/shop/basmati-rice.webp"),
    ('Tea, Coffee & Health', '#e5f3e1', "/images/shop/assam-tea.webp"),
    ('Ethnic Wear', '#fce7f0', "/images/shop/silk-blend-saree.webp"),
    ('Pooja Needs', '#fff0cc', "/images/shop/brass-diya.webp"),
    ('Kitchen & Steel', '#e6edf5', "/images/shop/stainless-steel-kadhai.webp"),
    ('Beauty & Care', '#e4f4ef', "/images/shop/coconut-hair-oil.webp"),
    ('Gifts, Decor & Toys', '#ece8fb', "/images/shop/festive-gift-hamper.webp"),
]

_ROWS = [  # category number, name, unit, price, MRP, tag, description
    (0, 'Besan Laddu', '500 g', 249, 299, 'Made with ghee', 'Roasted gram flour laddus with ghee and cardamom.'),
    (0, 'Soan Papdi', '500 g', 179, 220, 'Gift box', 'Flaky, light sweet with cardamom and pistachio.'),
    (0, 'Milk Cake', '400 g', 289, 340, '', 'Grainy milk sweet, slow cooked and cut in squares.'),
    (0, 'Aloo Bhujia', '400 g', 110, 125, 'Best with tea', 'Crisp potato and gram flour noodles with mild spice.'),
    (0, 'Banana Chips', '250 g', 95, 120, 'Kerala style', 'Thin banana chips fried in coconut oil and salted.'),
    (0, 'Roasted Makhana', '100 g', 149, 199, 'Light snack', 'Fox nuts roasted with a little salt and pepper.'),
    (1, 'Mango Pickle', '500 g', 165, 199, 'Homestyle', 'Raw mango pieces in mustard oil and spices.'),
    (1, 'Lemon Pickle', '500 g', 149, 180, '', 'Tangy lemon pickle with red chilli.'),
    (1, 'Garlic Pickle', '300 g', 139, 175, '', 'Whole garlic cloves in a hot and sour masala.'),
    (1, 'Gongura Pickle', '300 g', 159, 189, 'Andhra style', 'Sorrel leaf pickle with garlic and chilli.'),
    (1, 'Urad Papad', '200 g', 85, 99, '', 'Sun-dried lentil papad with black pepper.'),
    (2, 'Turmeric Powder', '200 g', 62, 75, '', 'Ground turmeric for daily cooking.'),
    (2, 'Red Chilli Powder', '200 g', 98, 120, '', 'Bright red chilli powder, medium heat.'),
    (2, 'Garam Masala', '100 g', 89, 105, '', 'Blend of cinnamon, clove, cardamom and pepper.'),
    (2, 'Sambar Powder', '200 g', 105, 130, 'South Indian', 'Roasted lentil and chilli mix for sambar.'),
    (2, 'Cumin Seeds', '200 g', 119, 145, '', 'Whole jeera, cleaned and sorted.'),
    (2, 'Green Cardamom', '50 g', 239, 290, '', 'Whole green cardamom pods for tea and sweets.'),
    (3, 'Basmati Rice', '5 kg', 649, 799, 'Long grain', 'Aged long grain rice for biryani and pulao.'),
    (3, 'Sona Masoori Rice', '5 kg', 399, 475, '', 'Light medium grain rice for daily meals.'),
    (3, 'Whole Wheat Atta', '5 kg', 265, 310, '', 'Stone ground wheat flour for soft rotis.'),
    (3, 'Toor Dal', '1 kg', 169, 199, '', 'Split pigeon peas, unpolished.'),
    (3, 'Moong Dal', '1 kg', 149, 175, '', 'Split yellow moong, easy to cook.'),
    (3, 'Jaggery Powder', '500 g', 85, 110, 'No white sugar', 'Powdered cane jaggery for tea and sweets.'),
    (4, 'Assam Tea', '500 g', 245, 290, 'Strong', 'Strong CTC tea leaves for milk tea.'),
    (4, 'Filter Coffee Powder', '500 g', 299, 349, '80% coffee', 'Coffee and chicory blend for South Indian filter coffee.'),
    (4, 'Masala Chai Mix', '250 g', 179, 225, '', 'Tea with ginger, cardamom and clove.'),
    (4, 'Pure Honey', '500 g', 275, 350, '', 'Filtered flower honey in a glass jar.'),
    (4, 'Cow Ghee', '500 ml', 399, 450, '', 'Clarified butter from cow milk.'),
    (5, 'Cotton Saree', '6.3 m', 1299, 1999, 'With blouse piece', 'Soft cotton saree with a woven border.'),
    (5, 'Silk Blend Saree', '6.3 m', 2799, 3999, 'Festive', 'Silk blend saree with a wide gold border.'),
    (5, 'Men Cotton Kurta', 'Size M to XXL', 799, 1299, '', 'Straight cut cotton kurta with full sleeves. Tell us the size in the order.'),
    (5, 'Women Printed Kurti', 'Size S to XXL', 699, 1199, '', 'Knee length printed kurti. Tell us the size in the order.'),
    (5, 'Block Print Dupatta', '2.5 m', 449, 699, '', 'Light cotton dupatta with block print.'),
    (5, 'Glass Bangles', 'Set of 24', 249, 399, '', 'Colourful glass bangles. Tell us the size in the order.'),
    (6, 'Brass Diya', 'Set of 2', 349, 499, 'Brass', 'Small brass oil lamps for daily pooja.'),
    (6, 'Incense Sticks', '100 sticks', 99, 130, 'Sandal', 'Slow burning sandal incense sticks.'),
    (6, 'Pooja Thali Set', '7 pieces', 649, 899, '', 'Steel thali with diya, bell, kumkum cups and spoon.'),
    (6, 'Camphor Tablets', '100 g', 139, 175, '', 'Camphor tablets for aarti.'),
    (6, 'Kumkum and Haldi', '2 x 50 g', 79, 99, '', 'Kumkum and turmeric for pooja.'),
    (7, 'Stainless Steel Kadhai', '2.5 litre', 1149, 1599, 'Works on induction', 'Deep steel pan with two handles and a flat base.'),
    (7, 'Steel Tiffin Box', '3 tier', 749, 999, '', 'Three steel boxes with a side lock.'),
    (7, 'Steel Water Bottle', '1 litre', 349, 499, '', 'Single wall steel bottle with a screw cap.'),
    (7, 'Cast Iron Tawa', '26 cm', 899, 1249, '', 'Pre-seasoned tawa for dosa and roti.'),
    (7, 'Masala Dabba', '7 cups', 699, 950, '', 'Round steel spice box with seven cups and a spoon.'),
    (8, 'Coconut Hair Oil', '500 ml', 189, 225, '', 'Cold pressed coconut oil for hair.'),
    (8, 'Neem Soap', 'Pack of 4', 140, 180, '', 'Bath soap with neem extract.'),
    (8, 'Aloe Vera Gel', '200 ml', 149, 199, '', 'Light gel for skin and hair.'),
    (8, 'Henna Powder', '200 g', 95, 125, '', 'Natural henna leaf powder for hair.'),
    (8, 'Rose Water', '250 ml', 110, 145, '', 'Steam distilled rose water.'),
    (9, 'Festive Gift Hamper', '1 box', 1499, 1999, 'Ready to gift', 'Sweets, dry fruits, a candle and a greeting card in one box.'),
    (9, 'Door Toran', '1 m', 399, 599, '', 'Marigold style door hanging for festivals.'),
    (9, 'Dry Fruit Box', '400 g', 799, 999, '', 'Almonds, cashews, raisins and pistachios in a gift box.'),
    (9, 'Wooden Building Blocks', '50 pieces', 649, 899, 'Age 3+', 'Smooth wooden blocks in bright colours.'),
    (9, 'Scented Candles', 'Set of 3', 349, 499, '', 'Soy wax candles in glass cups.'),
]


def _picture(name: str) -> str:
    return "/images/shop/" + re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-") + ".webp"


SAMPLES = [dict(category=CATEGORIES[c][0], name=n, unit=u, price=p, mrp=m, tag=t, description=d, brand="", image=_picture(n), sample=True)
           for c, n, u, p, m, t, d in _ROWS]
