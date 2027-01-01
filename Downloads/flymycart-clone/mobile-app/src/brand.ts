// Everything that identifies the business lives in this one file.
export const brand = {
  nameStart: 'Fly', nameAccent: 'My', nameEnd: 'Cart',
  name: 'FlyMyCart',
  shopName: 'Shopza',
  whatsapp: '919945786417', // digits only, with country code
  phone: '+91 99457 86417',
  email: 'support@flymycart.com',
  // Website address, used to load pictures the backend stores as "/images/..."
  imageBaseUrl: 'https://flymycart-clone.vercel.app',
  instagram: 'https://www.instagram.com/flymycart/',
  // Strip at the top of the app, for example 'Closed for Diwali on 29 October'. Empty hides it.
  notice: '',
  shopAddress: 'Fly My Cart, Basement, 28, RHB Pearl, 5th D Main Rd, HRBR Layout 2nd Block, Kalyan Nagar, Bengaluru, Karnataka 560043',
  // [branch name, full address]
  branches: [
    [
        "Kammanahalli",
        "Basement, 28, RHB Pearl, 5th D Main Rd, HRBR Layout 2nd Block, HRBR Layout, Kalyan Nagar, Bengaluru, Karnataka 560043"
    ],
    [
        "Kalyan Nagar",
        "No. 405, Sri Ranga 6th A Main, 4th D Cross Rd, HRBR Layout 2nd Block, Kalyan Nagar, Bengaluru, Karnataka 560043"
    ],
    [
        "Banaswadi",
        "Shop 5, Building 16, 9th A Main Rd, HRBR Layout 1st Block, Balaji Layout, HRBR Layout, Banaswadi, Bengaluru, Karnataka 560043"
    ],
    [
        "Hebbal",
        "2rd Floor, No - 4/1, 5th A Main Rd, adjacent to Bangalore Baptist Hospital, Vinayakanagar, Hebbal, Bengaluru, Karnataka 560032"
    ],
    [
        "RT Nagar",
        "3rd Floor, Skanda Arcade, 19/4, Dinnur Main Rd, Ex Servicemen Colony, Dinnur, RT Nagar, Bengaluru, Karnataka 560032"
    ],
    [
        "Ganganagar",
        "4th Floor, No.62/1, 1st Cross, 2nd Main Rd, Ganganagar, Bengaluru, Karnataka 560032"
    ],
    [
        "Indiranagar",
        "463, 9th main road, hal 2nd stage, indiranagar, bengaluru, karnataka 560038"
    ]
] as [string, string][],
}
