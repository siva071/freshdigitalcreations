// Everything that identifies the business lives in this one file.
// Change these values (and the name/icon in app.json) to rebrand the whole app.
export const brand = {
  nameStart: 'My',
  nameAccent: 'Courier',
  name: 'MyCourier',
  shopName: 'Shop',
  tagline: 'International and domestic courier from India',
  // Digits only with country code, e.g. '919876543210'. Empty = the app uses the enquiry form instead.
  whatsapp: '',
  // e.g. '+91 98765 43210'. Empty hides the call button.
  phone: '',
  email: '',
  // Used to load product and offer pictures that the backend stores as "/images/...".
  // Empty = the app shows an icon instead.
  imageBaseUrl: '',
  // [branch name, full address]
  branches: [] as [string, string][],
  // Yellow strip at the top. Set to '' when the service is live.
  notice: 'Demo app - rates are estimates',
}
