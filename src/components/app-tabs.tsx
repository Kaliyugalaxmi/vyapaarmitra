
import { NativeTabs } from 'expo-router/native-tabs';

export default function AppTabs() {
  return (
    <NativeTabs
      backgroundColor="#FFFFFF"
      indicatorColor="#E5F8FF"
      tintColor="#002970"
      labelStyle={{
        default: {
          color: '#718096',
          fontSize: 11,
        },
        selected: {
          color: '#002970',
          fontSize: 11,
        },
      }}
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          md="home"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="customers">
        <NativeTabs.Trigger.Label>Customers</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          md="people"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="voice">
        <NativeTabs.Trigger.Label>Voice</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          md="mic"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="hisab">
        <NativeTabs.Trigger.Label>Hisab</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          md="receipt_long"
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
