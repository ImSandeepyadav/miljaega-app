module.exports = {
  root: true,
  extends: '@react-native',
  rules: {
    // MilJaega uses a runtime theme (light customer / dark-teal shop chrome), so
    // component styles are computed from theme tokens at render time and cannot
    // live in a static StyleSheet. Static geometry still uses StyleSheet; this
    // rule would otherwise flag every token-driven style. Disabled by design.
    'react-native/no-inline-styles': 'off',
  },
};
