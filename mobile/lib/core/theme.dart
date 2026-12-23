import 'package:cupertino_ui/cupertino_ui.dart' show CupertinoPageTransitionsBuilder;
import 'package:material_ui/material_ui.dart';

/// Brand palette — mirrors tailwind.config.js of the website.
class Hm {
  static const primary50 = Color(0xFFEEF4FF);
  static const primary100 = Color(0xFFDCE8FF);
  static const primary200 = Color(0xFFBAD2FF);
  static const primary400 = Color(0xFF4D8AEE);
  static const primary500 = Color(0xFF1D68DC);
  static const primary600 = Color(0xFF0A47B8);
  static const primary700 = Color(0xFF02359E); // Deep Royal Blue (brand)
  static const primary800 = Color(0xFF022A7D);
  static const primary900 = Color(0xFF031F5C);

  static const love50 = Color(0xFFEEF4FF);
  static const love100 = Color(0xFFDCE8FF);
  static const love400 = Color(0xFF5B8DEF);
  static const love600 = Color(0xFF0A47B8);

  static const emerald50 = Color(0xFFECFDF5);
  static const emerald600 = Color(0xFF059669);
  static const emerald700 = Color(0xFF047857);
  static const amber400 = Color(0xFFFBBF24);
  static const amber500 = Color(0xFFF59E0B);

  static const ink = Color(0xFF0F172A);
  static const slate500 = Color(0xFF64748B);
  static const slate400 = Color(0xFF94A3B8);
  static const slate200 = Color(0xFFE2E8F0);
  static const slate100 = Color(0xFFF1F5F9);
  static const slate50 = Color(0xFFF8FAFC);
  static const bg = Color(0xFFFAFAF9);
  static const magenta = Color(0xFF0A47B8); // formerly pink accent, now brand blue
  static const tabBlue = Color(0xFF02359E);
  static const red = Color(0xFFEF4444);
  static const crimson = Color(0xFFE11D48);
  static const line = Color(0xFFE7E5E4);
  static const stone500 = Color(0xFF78716C);

  static const brandGradient = LinearGradient(
    colors: [primary700, primary500],
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
  );
  static const loveGradient = LinearGradient(
    colors: [love400, love600],
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
  );

  static List<BoxShadow> get softShadow => [
        BoxShadow(
          color: primary900.withValues(alpha: 0.06),
          blurRadius: 18,
          offset: const Offset(0, 6),
        ),
      ];
}

ThemeData buildTheme() {
  final scheme = ColorScheme.fromSeed(
    seedColor: Hm.primary700,
    primary: Hm.primary700,
    secondary: Hm.love600,
    surface: Colors.white,
  );
  return ThemeData(
    useMaterial3: true,
    fontFamily: 'HindSiliguri',
    fontFamilyFallback: const ['BnDigits'],
    colorScheme: scheme,
    scaffoldBackgroundColor: Hm.bg,
    splashFactory: InkRipple.splashFactory,
    appBarTheme: const AppBarTheme(
      backgroundColor: Colors.white,
      foregroundColor: Hm.ink,
      elevation: 0,
      scrolledUnderElevation: 0.5,
      centerTitle: false,
      titleTextStyle: TextStyle(
        fontFamily: 'HindSiliguri',
        fontFamilyFallback: ['BnDigits'],
        fontSize: 18,
        fontWeight: FontWeight.w600,
        color: Hm.ink,
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: Colors.white,
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: Hm.slate200),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: Hm.slate200),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: Hm.primary700, width: 1.6),
      ),
    ),
    pageTransitionsTheme: const PageTransitionsTheme(builders: {
      TargetPlatform.android: FadeForwardsPageTransitionsBuilder(),
      TargetPlatform.iOS: CupertinoPageTransitionsBuilder(),
    }),
  );
}
