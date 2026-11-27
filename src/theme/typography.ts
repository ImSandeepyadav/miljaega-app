/**
 * Typography tokens.
 * Display = Bricolage Grotesque, Body = Hanken Grotesque.
 * The static-weight .ttf files live in src/assets/fonts and are linked into the
 * native projects (react-native.config.js + `npx react-native-asset`). Family
 * names below match each file's internal + file name, so they resolve on both
 * Android (by file name) and iOS (by PostScript name). Keep all font references
 * pointing at these constants.
 */
export const fonts = {
  display: 'BricolageGrotesque-SemiBold',
  displayBold: 'BricolageGrotesque-Bold',
  body: 'HankenGrotesque-Regular',
  bodyMedium: 'HankenGrotesque-Medium',
  bodySemiBold: 'HankenGrotesque-SemiBold',
  bodyBold: 'HankenGrotesque-Bold',
} as const;

export const type = {
  display: { fontFamily: fonts.displayBold, fontSize: 30, lineHeight: 36 },
  h1: { fontFamily: fonts.display, fontSize: 24, lineHeight: 30 },
  h2: { fontFamily: fonts.display, fontSize: 20, lineHeight: 26 },
  h3: { fontFamily: fonts.bodySemiBold, fontSize: 17, lineHeight: 24 },
  bodyLg: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24 },
  body: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20 },
  bodyMedium: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 20 },
  label: { fontFamily: fonts.bodySemiBold, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: fonts.body, fontSize: 12, lineHeight: 16 },
  button: { fontFamily: fonts.bodySemiBold, fontSize: 16, lineHeight: 22 },
} as const;

export type TypeToken = keyof typeof type;
