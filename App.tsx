import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider, useAuth } from './mobile/src/contexts/AuthContext';
import { RootStackParamList, MainTabParamList } from './mobile/src/types';

// Import screens
import AuthScreen from './mobile/src/screens/AuthScreen';
import ProfileScreen from './mobile/src/screens/ProfileScreen';
import CalendarScreen from './mobile/src/screens/CalendarScreen';
import SearchScreen from './mobile/src/screens/SearchScreen';
import ProgramDetailScreen from './mobile/src/screens/ProgramDetailScreen';
import FolderDetailScreen from './mobile/src/screens/FolderDetailScreen';
import CreateProgramScreen from './mobile/src/screens/CreateProgramScreen';
import CreateFolderScreen from './mobile/src/screens/CreateFolderScreen';

// Import icons
import { Ionicons } from '@expo/vector-icons';

const Stack = createStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

// Main tab navigator
function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap;

          if (route.name === 'Profile') {
            iconName = focused ? 'person' : 'person-outline';
          } else if (route.name === 'Calendar') {
            iconName = focused ? 'calendar' : 'calendar-outline';
          } else if (route.name === 'Search') {
            iconName = focused ? 'search' : 'search-outline';
          } else {
            iconName = 'help-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#2563eb',
        tabBarInactiveTintColor: 'gray',
        headerShown: false,
      })}
    >
      <Tab.Screen 
        name="Profile" 
        component={ProfileScreen}
        options={{ title: 'My Programs' }}
      />
      <Tab.Screen 
        name="Calendar" 
        component={CalendarScreen}
        options={{ title: 'Calendar' }}
      />
      <Tab.Screen 
        name="Search" 
        component={SearchScreen}
        options={{ title: 'Discover' }}
      />
    </Tab.Navigator>
  );
}

// Main navigation component
function Navigation() {
  const { user, loading } = useAuth();

  if (loading) {
    // You can create a proper loading screen here
    return null;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {user ? (
          // Authenticated user
          <>
            <Stack.Screen name="Main" component={MainTabs} />
            <Stack.Screen 
              name="ProgramDetail" 
              component={ProgramDetailScreen}
              options={{ headerShown: true, title: 'Program Details' }}
            />
            <Stack.Screen 
              name="FolderDetail" 
              component={FolderDetailScreen}
              options={{ headerShown: true, title: 'Folder Details' }}
            />
            <Stack.Screen 
              name="CreateProgram" 
              component={CreateProgramScreen}
              options={{ headerShown: true, title: 'Create Program' }}
            />
            <Stack.Screen 
              name="CreateFolder" 
              component={CreateFolderScreen}
              options={{ headerShown: true, title: 'Create Folder' }}
            />
          </>
        ) : (
          // Not authenticated
          <Stack.Screen name="Auth" component={AuthScreen} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

// Main App component
export default function App() {
  return (
    <AuthProvider>
      <StatusBar style="auto" />
      <Navigation />
    </AuthProvider>
  );
}
