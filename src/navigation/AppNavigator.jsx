import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import StackNavigator from './StackNavigator';

/**
 * Root App Navigator
 * ONLY ONE NavigationContainer exists at the root of the application,
 * preventing any nested NavigationContainer warnings or errors.
 */
export default function AppNavigator({
  isAuthenticated,
  userRole,
  onLogin,
  onLogout,
}) {
  return (
    <NavigationContainer>
      <StackNavigator
        isAuthenticated={isAuthenticated}
        userRole={userRole}
        onLogin={onLogin}
        onLogout={onLogout}
      />
    </NavigationContainer>
  );
}
