import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { DefaultTheme, NavigationContainer } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { StatusBar } from 'expo-status-bar'
import { Calculator, House, PackageSearch, ShoppingBag, UserRound, type LucideIcon } from 'lucide-react-native'
import React from 'react'
import { Text, View } from 'react-native'
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context'
import { brand } from './src/brand'
import type { Stack as StackParams, Tabs as TabParams } from './src/nav'
import { Account, Ask, Branches, Guide, Guides, Help, Legal, Offers, Profile, Sell, SignIn, SignUp } from './src/screens/account'
import { Book, Booked, Bookings, Rates, Results, Track } from './src/screens/courier'
import { Home } from './src/screens/home'
import { Cart, Orders, Shop } from './src/screens/shop'
import { StoreProvider, useStore } from './src/store'
import { c } from './src/theme'
import { Loading } from './src/ui'

const Tab = createBottomTabNavigator<TabParams>()
const Stack = createNativeStackNavigator<StackParams>()
const icon = (Icon: LucideIcon) => ({ color, size }: { color: string; size: number }) => <Icon color={color} size={size} />

function TopBar({ title }: { title: string }) {
  const inset = useSafeAreaInsets()
  return (
    <View style={{ backgroundColor: c.navy, paddingTop: inset.top }}>
      {brand.notice ? <View style={{ backgroundColor: c.amber, paddingVertical: 4 }}><Text style={{ textAlign: 'center', fontSize: 12, fontWeight: '700', color: c.navy }}>{brand.notice}</Text></View> : null}
      <View style={{ height: 52, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ fontSize: 21, fontWeight: '900', color: '#fff' }}>{brand.nameStart}<Text style={{ color: c.yellow }}>{brand.nameAccent}</Text></Text>
        {title === 'Home' ? null : <Text accessibilityRole="header" style={{ color: '#cdd8f0', fontWeight: '700' }}>{title}</Text>}
      </View>
    </View>
  )
}

function Main() {
  const { cartCount } = useStore()
  const inset = useSafeAreaInsets()
  return (
    <Tab.Navigator screenOptions={({ route }) => ({ header: ({ options }) => <TopBar title={options.title ?? route.name} />, tabBarActiveTintColor: c.blue, tabBarInactiveTintColor: c.muted, tabBarStyle: { height: 64 + inset.bottom, paddingTop: 4, paddingBottom: 6 + inset.bottom }, tabBarLabelStyle: { fontSize: 12, fontWeight: '600' } })}>
      <Tab.Screen name="Home" component={Home} options={{ tabBarIcon: icon(House) }} />
      <Tab.Screen name="Rates" component={Rates} options={{ tabBarIcon: icon(Calculator) }} />
      <Tab.Screen name="Shop" component={Shop} options={{ title: brand.shopName, tabBarIcon: icon(ShoppingBag), tabBarBadge: cartCount || undefined }} />
      <Tab.Screen name="Track" component={Track} options={{ tabBarIcon: icon(PackageSearch) }} />
      <Tab.Screen name="Account" component={Account} options={{ tabBarIcon: icon(UserRound) }} />
    </Tab.Navigator>
  )
}

function Root() {
  const { ready } = useStore()
  if (!ready) return <Loading />
  return (
    <NavigationContainer theme={{ ...DefaultTheme, colors: { ...DefaultTheme.colors, background: c.bg, primary: c.blue } }} documentTitle={{ formatter: () => brand.name }}>
      <Stack.Navigator screenOptions={{ headerStyle: { backgroundColor: c.navy }, headerTintColor: '#fff', headerTitleStyle: { fontWeight: '700' }, headerBackButtonDisplayMode: 'minimal' }}>
        <Stack.Screen name="Main" component={Main} options={{ headerShown: false }} />
        <Stack.Screen name="Results" component={Results} options={{ title: 'Carrier rates' }} />
        <Stack.Screen name="Book" component={Book} options={{ title: 'Book a pickup' }} />
        <Stack.Screen name="Booked" component={Booked} options={{ title: 'Booking' }} />
        <Stack.Screen name="Cart" component={Cart} options={{ title: 'Your cart' }} />
        <Stack.Screen name="SignIn" component={SignIn} options={{ title: 'Sign in' }} />
        <Stack.Screen name="SignUp" component={SignUp} options={{ title: 'Create account' }} />
        <Stack.Screen name="Bookings" component={Bookings} options={{ title: 'My bookings' }} />
        <Stack.Screen name="Orders" component={Orders} options={{ title: 'My orders' }} />
        <Stack.Screen name="Profile" component={Profile} options={{ title: 'My details' }} />
        <Stack.Screen name="Offers" component={Offers} />
        <Stack.Screen name="Guides" component={Guides} options={{ title: 'Courier guides' }} />
        <Stack.Screen name="Guide" component={Guide} options={{ title: 'Guide' }} />
        <Stack.Screen name="Help" component={Help} />
        <Stack.Screen name="Branches" component={Branches} />
        <Stack.Screen name="Ask" component={Ask} options={{ title: 'Contact us' }} />
        <Stack.Screen name="Sell" component={Sell} options={{ title: 'Sell with us' }} />
        <Stack.Screen name="Legal" component={Legal} options={({ route }) => ({ title: route.params.page === 'terms' ? 'Terms' : 'Privacy' })} />
      </Stack.Navigator>
    </NavigationContainer>
  )
}

export default function App() {
  return <SafeAreaProvider><StatusBar style="light" /><StoreProvider><Root /></StoreProvider></SafeAreaProvider>
}
