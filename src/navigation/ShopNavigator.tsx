import React from 'react';
import { View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import type { ShopStackParamList, ShopTabsParamList } from './types';
import { useTheme } from '../theme';
import { ShopProvider, useShop } from '../store/shop';
import { Loading } from '../components';
import { makeTabBar } from './AppTabBar';
import {
  IncomingScreen, MyRepliesScreen, ActiveScreen, EarningsScreen, ShopSettingsScreen,
  RegisterScreen, ReplyScreen, OrderControlScreen, VerifyPickupScreen,
  MyCatalogScreen, AddCatalogItemScreen, ReplyListQuoteScreen, ShopInsightsScreen,
  ChatWithCustomerScreen, BoostPromoteScreen,
} from '../screens/shop';

const Tab = createBottomTabNavigator<ShopTabsParamList>();
const Stack = createNativeStackNavigator<ShopStackParamList>();

const SHOP_TABS = {
  Incoming: { icon: 'menu', label: 'Requests' },
  MyReplies: { icon: 'send', label: 'Replies' },
  Active: { icon: 'box', label: 'Orders' },
  Earnings: { icon: 'rupee', label: 'Earnings' },
  Settings: { icon: 'user', label: 'Profile' },
};

const ShopTabBar = makeTabBar(SHOP_TABS);

function ShopTabs() {
  return (
    <Tab.Navigator screenOptions={{ headerShown: false }} tabBar={props => <ShopTabBar {...props} />}>
      <Tab.Screen name="Incoming" component={IncomingScreen} />
      <Tab.Screen name="MyReplies" component={MyRepliesScreen} />
      <Tab.Screen name="Active" component={ActiveScreen} />
      <Tab.Screen name="Earnings" component={EarningsScreen} />
      <Tab.Screen name="Settings" component={ShopSettingsScreen} />
    </Tab.Navigator>
  );
}

function ShopStack() {
  const t = useTheme();
  const { shop, loading } = useShop();

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
        <Loading label="Loading your shop…" />
      </View>
    );
  }

  const needsSetup = !shop || shop.kycStatus !== 'verified';
  return (
    <Stack.Navigator initialRouteName={needsSetup ? 'Register' : 'Tabs'} screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Tabs" component={ShopTabs} />
      <Stack.Screen name="Register" component={RegisterScreen} />
      <Stack.Screen name="Reply" component={ReplyScreen} />
      <Stack.Screen name="OrderControl" component={OrderControlScreen} />
      <Stack.Screen name="VerifyPickup" component={VerifyPickupScreen} />
      <Stack.Screen name="MyCatalog" component={MyCatalogScreen} />
      <Stack.Screen name="AddCatalogItem" component={AddCatalogItemScreen} />
      <Stack.Screen name="ReplyListQuote" component={ReplyListQuoteScreen} />
      <Stack.Screen name="ShopInsights" component={ShopInsightsScreen} />
      <Stack.Screen name="ChatWithCustomer" component={ChatWithCustomerScreen} />
      <Stack.Screen name="BoostPromote" component={BoostPromoteScreen} />
    </Stack.Navigator>
  );
}

export function ShopNavigator() {
  return (
    <ShopProvider>
      <ShopStack />
    </ShopProvider>
  );
}
