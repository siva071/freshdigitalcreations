import { Inter_400Regular, Inter_500Medium, Inter_700Bold } from '@expo-google-fonts/inter'
import { Lexend_700Bold, Lexend_800ExtraBold } from '@expo-google-fonts/lexend'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { DefaultTheme, NavigationContainer } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { useFonts } from 'expo-font'
import { StatusBar } from 'expo-status-bar'
import { Calculator, House, MessageCircle, PackageSearch, Phone, ShoppingBag, UserRound, type LucideIcon } from 'lucide-react-native'
import React, { useEffect, useState } from 'react'
import { AppState, Linking, Pressable, View } from 'react-native'
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context'
import { brand } from './src/brand'
import { contact, useNav, type Stack as StackParams, type Tabs as TabParams } from './src/nav'
import { Account, Ask, Article, Blog, Branches, Guide, Help, Legal, Offers, Profile, Sell, SignIn, SignUp, Videos } from './src/screens/account'
import { Book, Booked, Bookings, Rates, Results, Track } from './src/screens/courier'
import { Home, Logo } from './src/screens/home'
import { Cart, Checkout, Orders, OrderScreen } from './src/screens/checkout'
import { Shop } from './src/screens/shop'
import { loadSaved, loadSite } from './src/remote'
import { live, useSite } from './src/site'
import { StoreProvider, useStore } from './src/store'
import { c, f, readable } from './src/theme'
import { Loading, T } from './src/ui'

const Tab = createBottomTabNavigator<TabParams>()
const Stack = createNativeStackNavigator<StackParams>()
const icon = (Icon: LucideIcon) => ({ focused }: { focused: boolean }) => <View style={{ width: 52, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: focused ? c.yellow : 'transparent' }}><Icon color={focused ? c.onYellow : c.muted} size={22} /></View>

/** The website's header: notice strip, dark line, then the logo on white */
function TopBar() {
  useSite()
  const inset = useSafeAreaInsets()
  const nav = useNav()
  const { signedIn } = useStore()
  const round = { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' } as const
  return (
    <View style={{ backgroundColor: c.top, paddingTop: inset.top }}>
      {brand.notice ? <View style={{ backgroundColor: c.strip, padding: 6 }}><T k="small" color={c.stripText} style={{ textAlign: 'center' }}>{brand.notice}</T></View> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 8, gap: 12 }}><T k="small" numberOfLines={1} color={c.topText} style={{ flex: 1 }}>{live.site.topline.split('\n')[0]}</T>
        {brand.phone ? <Pressable accessibilityRole="button" accessibilityLabel={`Call ${brand.phone}`} hitSlop={10} onPress={() => { Linking.openURL(`tel:${brand.phone.replace(/[^+\d]/g, '')}`).catch(() => {}) }} style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}><Phone size={13} color={c.topText} /><T k="small" color={c.topText}>{brand.phone}</T></Pressable> : null}</View>
      <View style={{ height: 62, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.header, borderBottomWidth: 1, borderColor: c.line }}><View style={{ flex: 1 }}><Logo /></View>
        <Pressable accessibilityRole="button" accessibilityLabel="Chat with us" onPress={() => contact(nav, 'Help', `Hi ${brand.name}, I need help.`)} style={{ ...round, backgroundColor: '#e8f7ee' }}><MessageCircle size={21} color="#15803d" /></Pressable>
        {signedIn ? null : <Pressable accessibilityRole="button" onPress={() => nav.navigate('SignIn')} style={{ ...round, width: undefined, paddingHorizontal: 14, backgroundColor: c.blue }}><T b style={{ fontSize: 15 }} color={c.onBlue}>Sign in</T></Pressable>}</View>
    </View>
  )
}

function Main() {
  useSite()
  const { cartCount } = useStore()
  const inset = useSafeAreaInsets()
  return (
    <Tab.Navigator screenOptions={{ header: () => <TopBar />, tabBarActiveTintColor: c.head, tabBarInactiveTintColor: c.muted, tabBarStyle: { backgroundColor: c.card, height: 70 + inset.bottom, paddingTop: 6, paddingBottom: 8 + inset.bottom, borderTopColor: c.line }, tabBarLabelStyle: { fontSize: 12.5, fontFamily: f.bold }, tabBarBadgeStyle: { backgroundColor: c.blue, color: c.onBlue, fontFamily: f.bold } }}>
      <Tab.Screen name="Home" component={Home} options={{ tabBarIcon: icon(House) }} />
      <Tab.Screen name="Rates" component={Rates} options={{ title: 'Prices', tabBarIcon: icon(Calculator) }} />
      <Tab.Screen name="Shop" component={Shop} options={{ title: brand.shopName, tabBarIcon: icon(ShoppingBag), tabBarBadge: cartCount || undefined }} />
      <Tab.Screen name="Track" component={Track} options={{ tabBarIcon: icon(PackageSearch) }} />
      <Tab.Screen name="Account" component={Account} options={{ tabBarIcon: icon(UserRound) }} />
    </Tab.Navigator>
  )
}

function Root() {
  const { ready } = useStore()
  const [site, setSite] = useState(false)
  useEffect(() => {
    // Open with the last saved copy. On the very first start, wait up to 3 seconds for the admin panel's content.
    const timer = setTimeout(() => setSite(true), 3000)
    void loadSaved().then(loadSite).finally(() => { clearTimeout(timer); setSite(true) })
    const watch = AppState.addEventListener('change', state => { if (state === 'active') void loadSite() })
    return () => { clearTimeout(timer); watch.remove() }
  }, [])
  const [fonts, fontError] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_700Bold, Lexend_700Bold, Lexend_800ExtraBold })
  if (!ready || !site || (!fonts && !fontError)) return <Loading />
  return (
    <NavigationContainer theme={{ ...DefaultTheme, colors: { ...DefaultTheme.colors, background: c.bg, primary: c.blue } }} documentTitle={{ formatter: () => brand.name }}>
      <Stack.Navigator screenOptions={{ headerStyle: { backgroundColor: c.navy }, headerTintColor: readable('#ffffff', c.navy), headerTitleStyle: { fontFamily: f.bold, fontSize: 18 }, headerShadowVisible: false, headerBackButtonDisplayMode: 'minimal' }}>
        <Stack.Screen name="Main" component={Main} options={{ headerShown: false }} />
        <Stack.Screen name="Results" component={Results} options={{ title: 'Prices' }} />
        <Stack.Screen name="Book" component={Book} options={{ title: 'Book a pickup' }} />
        <Stack.Screen name="Booked" component={Booked} options={{ title: 'Booking' }} />
        <Stack.Screen name="Cart" component={Cart} options={{ title: 'Your cart' }} />
        <Stack.Screen name="Checkout" component={Checkout} />
        <Stack.Screen name="Order" component={OrderScreen} options={({ route }) => ({ title: `Order #${route.params.id}` })} />
        <Stack.Screen name="SignIn" component={SignIn} options={{ title: 'Sign in' }} />
        <Stack.Screen name="SignUp" component={SignUp} options={{ title: 'Create account' }} />
        <Stack.Screen name="Bookings" component={Bookings} options={{ title: 'My bookings' }} />
        <Stack.Screen name="Orders" component={Orders} options={{ title: 'My orders' }} />
        <Stack.Screen name="Profile" component={Profile} options={{ title: 'My details' }} />
        <Stack.Screen name="Offers" component={Offers} />
        <Stack.Screen name="Blog" component={Blog} />
        <Stack.Screen name="Article" component={Article} options={{ title: 'Blog' }} />
        <Stack.Screen name="Guide" component={Guide} options={{ title: 'Blog' }} />
        <Stack.Screen name="Help" component={Help} />
        <Stack.Screen name="Branches" component={Branches} />
        <Stack.Screen name="Ask" component={Ask} options={{ title: 'Contact us' }} />
        <Stack.Screen name="Sell" component={Sell} options={{ title: 'Sell with us' }} />
        <Stack.Screen name="Videos" component={Videos} />
        <Stack.Screen name="Legal" component={Legal} options={({ route }) => ({ title: route.params.page === 'terms' ? 'Terms' : 'Privacy' })} />
      </Stack.Navigator>
    </NavigationContainer>
  )
}

export default function App() {
  return <SafeAreaProvider><StatusBar style="light" /><StoreProvider><Root /></StoreProvider></SafeAreaProvider>
}
