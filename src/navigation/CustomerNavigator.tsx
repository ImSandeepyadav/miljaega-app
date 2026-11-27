import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useNavigation } from '@react-navigation/native';
import type { CustomerStackParamList, CustomerTabsParamList } from './types';
import { makeTabBar } from './AppTabBar';
import {
  HomeScreen, OrdersScreen, NotificationsScreen, ProfileScreen,
  CreateRequestScreen, SearchingScreen, CompareScreen, ShopProfileScreen,
  PayScreen, TrackingScreen, PickupCodeScreen, ConfirmRateScreen,
  OrderDetailScreen, RefundStatusScreen, InvoiceScreen,
  ChatWithShopScreen, CompareListQuotesScreen, SavedShopsScreen, OrderAgainScreen,
  CancelOrderScreen, ReportIssueScreen, WalletScreen, ReferEarnScreen,
  SetupSubscriptionScreen, MySubscriptionsScreen,
} from '../screens/customer';
import { DesignGalleryScreen } from '../screens/dev/DesignGallery';

const Tab = createBottomTabNavigator<CustomerTabsParamList>();
const Stack = createNativeStackNavigator<CustomerStackParamList>();

const CUSTOMER_TABS = {
  Home: { icon: 'home', label: 'Home' },
  Orders: { icon: 'box-line', label: 'Orders' },
  Notifications: { icon: 'bell', label: 'Alerts' },
  Profile: { icon: 'user', label: 'Profile' },
};

function CustomerTabs() {
  const nav = useNavigation<any>();
  const TabBar = React.useMemo(
    () => makeTabBar(CUSTOMER_TABS, { icon: 'search', onPress: () => nav.navigate('CreateRequest') }),
    [nav],
  );
  return (
    <Tab.Navigator screenOptions={{ headerShown: false }} tabBar={props => <TabBar {...props} />}>
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Orders" component={OrdersScreen} />
      <Tab.Screen name="Notifications" component={NotificationsScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export function CustomerNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Tabs" component={CustomerTabs} />
      <Stack.Screen name="CreateRequest" component={CreateRequestScreen} />
      <Stack.Screen name="Searching" component={SearchingScreen} />
      <Stack.Screen name="Compare" component={CompareScreen} />
      <Stack.Screen name="ShopProfile" component={ShopProfileScreen} />
      <Stack.Screen name="Pay" component={PayScreen} />
      <Stack.Screen name="Tracking" component={TrackingScreen} />
      <Stack.Screen name="PickupCode" component={PickupCodeScreen} />
      <Stack.Screen name="ConfirmRate" component={ConfirmRateScreen} />
      <Stack.Screen name="OrderDetail" component={OrderDetailScreen} />
      <Stack.Screen name="RefundStatus" component={RefundStatusScreen} />
      <Stack.Screen name="Invoice" component={InvoiceScreen} />
      <Stack.Screen name="ChatWithShop" component={ChatWithShopScreen} />
      <Stack.Screen name="CompareListQuotes" component={CompareListQuotesScreen} />
      <Stack.Screen name="SavedShops" component={SavedShopsScreen} />
      <Stack.Screen name="OrderAgain" component={OrderAgainScreen} />
      <Stack.Screen name="CancelOrder" component={CancelOrderScreen} />
      <Stack.Screen name="ReportIssue" component={ReportIssueScreen} />
      <Stack.Screen name="Wallet" component={WalletScreen} />
      <Stack.Screen name="ReferEarn" component={ReferEarnScreen} />
      <Stack.Screen name="SetupSubscription" component={SetupSubscriptionScreen} />
      <Stack.Screen name="MySubscriptions" component={MySubscriptionsScreen} />
      <Stack.Screen name="DesignGallery" component={DesignGalleryScreen} />
    </Stack.Navigator>
  );
}
