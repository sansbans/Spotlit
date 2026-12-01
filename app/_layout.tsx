import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet } from 'react-native';
import { PatchProvider } from '@/context/PatchContext';
import { CommunityProvider } from '@/community/CommunityContext';
import { Colors } from '@/constants/theme';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <PatchProvider>
        <CommunityProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: Colors.primary },
            headerTintColor: Colors.textInverse,
            headerTitleStyle: { fontWeight: '700' },
            contentStyle: { backgroundColor: Colors.background },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen
            name="patch/add"
            options={{ title: 'New Patch', presentation: 'modal' }}
          />
          <Stack.Screen
            name="patch/[id]"
            options={{ title: 'Patch Details' }}
          />
          <Stack.Screen
            name="log/[patchId]"
            options={{ title: "Today's Log", presentation: 'modal' }}
          />
          <Stack.Screen
            name="patch/fingerprint/[id]"
            options={{ title: 'Patch Fingerprint', presentation: 'modal' }}
          />
          <Stack.Screen
            name="community/join"
            options={{ title: 'Community Profile', presentation: 'modal' }}
          />
          <Stack.Screen
            name="community/new-post"
            options={{ title: 'Share an Update', presentation: 'modal' }}
          />
          <Stack.Screen name="community/post/[id]" options={{ title: 'Update' }} />
          <Stack.Screen name="community/member/[id]" options={{ title: 'Member' }} />
          <Stack.Screen name="community/chat/[id]" options={{ title: 'Chat' }} />
        </Stack>
        </CommunityProvider>
      </PatchProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
