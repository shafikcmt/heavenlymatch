import 'package:material_ui/material_ui.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:go_router/go_router.dart';
import '../../core/api.dart';
import '../../core/i18n.dart';
import '../../core/session.dart';
import '../../core/theme.dart';
import '../../widgets/common.dart';

class SplashScreen extends StatefulWidget {
  const SplashScreen({super.key});
  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen> {
  @override
  void initState() {
    super.initState();
    Future.delayed(const Duration(milliseconds: 2300), () async {
      var ok = await Api.restore();
      if (!ok) {
        final saved = await Session.load();
        if (saved != null) {
          try {
            await Api.login(saved.$1, saved.$2);
            ok = true;
          } catch (_) {}
        }
      }
      if (mounted) context.go(ok ? '/home' : '/onboarding');
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      body: Stack(children: [
        Positioned(
          top: -120,
          right: -100,
          child: Container(
            width: 320,
            height: 320,
            decoration: BoxDecoration(shape: BoxShape.circle, gradient: RadialGradient(colors: [Hm.love100, Colors.white])),
          ).animate().scale(duration: 1400.ms, curve: Curves.easeOutCubic),
        ),
        Positioned(
          bottom: -140,
          left: -120,
          child: Container(
            width: 360,
            height: 360,
            decoration: BoxDecoration(shape: BoxShape.circle, gradient: RadialGradient(colors: [Hm.primary100, Colors.white])),
          ).animate().scale(duration: 1400.ms, curve: Curves.easeOutCubic),
        ),
        Center(
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            Image.asset('assets/images/logo-stacked.png', width: 170)
                .animate()
                .fadeIn(duration: 700.ms)
                .scale(begin: const Offset(.8, .8), duration: 900.ms, curve: Curves.easeOutBack),
            const SizedBox(height: 22),
            Text(isBn ? 'পবিত্র সম্পর্কের শুরু' : 'Where blessed bonds begin',
                    style: const TextStyle(fontSize: 15, color: Hm.slate500, letterSpacing: .4))
                .animate()
                .fadeIn(delay: 700.ms, duration: 700.ms),
          ]),
        ),
      ]),
    );
  }
}

class OnboardingScreen extends StatefulWidget {
  const OnboardingScreen({super.key});
  @override
  State<OnboardingScreen> createState() => _OnboardingScreenState();
}

class _OnboardingScreenState extends State<OnboardingScreen> {
  final _c = PageController();
  int _i = 0;
  static const _icons = [Icons.favorite_rounded, Icons.nightlight_round, Icons.verified_user_rounded];
  static const _grads = [Hm.loveGradient, LinearGradient(colors: [Color(0xFF059669), Color(0xFF0F766E)]), Hm.brandGradient];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      body: SafeArea(
        child: Column(children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 8, 12, 0),
            child: Row(children: [
              const Logo(height: 30),
              const Spacer(),
              _LangToggle(onChanged: () => setState(() {})),
              TextButton(onPressed: () => context.go('/login'), child: Text(t('skip'))),
            ]),
          ),
          Expanded(
            child: PageView.builder(
              controller: _c,
              itemCount: 3,
              onPageChanged: (v) => setState(() => _i = v),
              itemBuilder: (_, i) => Padding(
                padding: const EdgeInsets.symmetric(horizontal: 32),
                child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                  Container(
                    width: 190,
                    height: 190,
                    decoration: BoxDecoration(
                      gradient: _grads[i],
                      shape: BoxShape.circle,
                      boxShadow: [BoxShadow(color: Hm.primary700.withValues(alpha: .25), blurRadius: 40, offset: const Offset(0, 18))],
                    ),
                    child: Icon(_icons[i], size: 88, color: Colors.white),
                  ).animate(key: ValueKey('ic$i')).scale(duration: 600.ms, curve: Curves.easeOutBack).fadeIn(),
                  const SizedBox(height: 44),
                  Text(t('ob${i + 1}_t'),
                          textAlign: TextAlign.center,
                          style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w700, color: Hm.ink, height: 1.25))
                      .animate(key: ValueKey('t$i'))
                      .fadeIn(duration: 450.ms)
                      .slideY(begin: .2, end: 0),
                  const SizedBox(height: 14),
                  Text(t('ob${i + 1}_d'),
                          textAlign: TextAlign.center,
                          style: const TextStyle(fontSize: 16, color: Hm.slate500, height: 1.5))
                      .animate(key: ValueKey('d$i'))
                      .fadeIn(delay: 150.ms, duration: 450.ms),
                ]),
              ),
            ),
          ),
          Row(mainAxisAlignment: MainAxisAlignment.center, children: [
            for (var i = 0; i < 3; i++)
              AnimatedContainer(
                duration: const Duration(milliseconds: 280),
                margin: const EdgeInsets.symmetric(horizontal: 4),
                width: _i == i ? 28 : 8,
                height: 8,
                decoration: BoxDecoration(
                  color: _i == i ? Hm.primary700 : Hm.slate200,
                  borderRadius: BorderRadius.circular(8),
                ),
              ),
          ]),
          Padding(
            padding: const EdgeInsets.fromLTRB(24, 28, 24, 28),
            child: GradientButton(
              _i == 2 ? t('get_started') : t('continue'),
              onTap: () {
                if (_i == 2) {
                  context.go('/login');
                } else {
                  _c.nextPage(duration: const Duration(milliseconds: 380), curve: Curves.easeOutCubic);
                }
              },
            ),
          ),
        ]),
      ),
    );
  }
}

class _LangToggle extends StatelessWidget {
  final VoidCallback onChanged;
  const _LangToggle({required this.onChanged});
  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(3),
      decoration: BoxDecoration(color: Hm.slate100, borderRadius: BorderRadius.circular(20)),
      child: Row(children: [
        for (final l in const ['bn', 'en'])
          GestureDetector(
            onTap: () {
              tap();
              lang.value = l;
              onChanged();
            },
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 200),
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 5),
              decoration: BoxDecoration(
                color: lang.value == l ? Colors.white : Colors.transparent,
                borderRadius: BorderRadius.circular(16),
                boxShadow: lang.value == l ? Hm.softShadow : null,
              ),
              child: Text(l == 'bn' ? 'বাং' : 'EN',
                  style: TextStyle(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w700,
                      color: lang.value == l ? Hm.primary700 : Hm.slate500)),
            ),
          ),
      ]),
    );
  }
}

class _AuthScaffold extends StatelessWidget {
  final String title, subtitle;
  final List<Widget> children;
  final bool back;
  const _AuthScaffold({required this.title, required this.subtitle, required this.children, this.back = false});
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      appBar: back
          ? AppBar(backgroundColor: Colors.white, leading: IconButton(icon: const Icon(Icons.arrow_back_rounded), onPressed: () => context.pop()))
          : null,
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(24, 16, 24, 32),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            if (!back) const Logo(height: 36),
            SizedBox(height: back ? 4 : 36),
            Text(title, style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w700, color: Hm.ink)).animate().fadeIn().slideY(begin: .2, end: 0),
            const SizedBox(height: 6),
            Text(subtitle, style: const TextStyle(fontSize: 15.5, color: Hm.slate500)).animate().fadeIn(delay: 100.ms),
            const SizedBox(height: 28),
            ...children,
          ]),
        ),
      ),
    );
  }
}

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});
  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  bool _hide = true, _remember = true;
  final _email = TextEditingController(), _pass = TextEditingController();

  @override
  void initState() {
    super.initState();
    Session.load().then((v) {
      if (!mounted || v == null) return;
      setState(() {
        _email.text = v.$1;
        _pass.text = v.$2;
        _remember = true;
      });
    });
  }

  @override
  void dispose() {
    _email.dispose();
    _pass.dispose();
    super.dispose();
  }

  bool _busy = false;
  String? _error;

  Future<void> _login() async {
    final email = _email.text.trim(), pass = _pass.text;
    if (email.isEmpty || pass.isEmpty) {
      setState(() => _error = isBn ? 'ইমেইল ও পাসওয়ার্ড দিন' : 'Enter email and password');
      return;
    }
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await Api.login(email, pass);
      await Session.save(_remember ? email : null, _remember ? pass : null);
      if (mounted) context.go('/home');
    } on ApiException catch (e) {
      if (mounted) {
        setState(() => _error = e.status == 401 ? (isBn ? 'ইমেইল বা পাসওয়ার্ড ভুল' : 'Wrong email or password') : (e.status == 0 ? (isBn ? 'ইন্টারনেট সংযোগ নেই' : 'No internet connection') : e.message));
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return _AuthScaffold(
      title: t('welcome_back'),
      subtitle: t('login_sub'),
      children: [
        TextField(controller: _email, autofillHints: const [AutofillHints.username, AutofillHints.email], keyboardType: TextInputType.emailAddress, decoration: InputDecoration(labelText: t('email'), prefixIcon: const Icon(Icons.mail_outline_rounded))),
        const SizedBox(height: 14),
        TextField(
          controller: _pass,
          autofillHints: const [AutofillHints.password],
          obscureText: _hide,
          decoration: InputDecoration(
            labelText: t('password'),
            prefixIcon: const Icon(Icons.lock_outline_rounded),
            suffixIcon: IconButton(
              icon: Icon(_hide ? Icons.visibility_off_outlined : Icons.visibility_outlined),
              onPressed: () => setState(() => _hide = !_hide),
            ),
          ),
        ),
        const SizedBox(height: 6),
        Row(children: [
          Expanded(
            child: InkWell(
              borderRadius: BorderRadius.circular(8),
              onTap: () => setState(() => _remember = !_remember),
              child: Row(children: [
                Checkbox(value: _remember, activeColor: Hm.primary600, onChanged: (v) => setState(() => _remember = v ?? false)),
                Flexible(child: Text(t('remember_me'), style: const TextStyle(fontSize: 14))),
              ]),
            ),
          ),
          TextButton(onPressed: () {}, child: Text(t('forgot'))),
        ]),
        const SizedBox(height: 8),
        if (_error != null) Padding(padding: const EdgeInsets.only(bottom: 10), child: Text(_error!, style: const TextStyle(color: Hm.red, fontWeight: FontWeight.w600))),
        _busy ? const Center(child: Padding(padding: EdgeInsets.all(12), child: CircularProgressIndicator())) : GradientButton(t('login'), onTap: _login),
        const SizedBox(height: 22),
        Row(mainAxisAlignment: MainAxisAlignment.center, children: [
          Text(t('no_account'), style: const TextStyle(color: Hm.slate500)),
          TextButton(onPressed: () => context.push('/register'), child: Text(t('register'))),
        ]),
      ],
    );
  }
}

class RegisterScreen extends StatefulWidget {
  const RegisterScreen({super.key});
  @override
  State<RegisterScreen> createState() => _RegisterScreenState();
}

class _RegisterScreenState extends State<RegisterScreen> {
  String _for = 'for_self';
  int _mode = 0;
  static const _opts = ['for_self', 'for_son', 'for_daughter', 'for_brother', 'for_sister', 'for_relative', 'for_friend'];

  @override
  Widget build(BuildContext context) {
    return _AuthScaffold(
      back: true,
      title: t('register'),
      subtitle: t('login_sub'),
      children: [
        TextField(decoration: InputDecoration(labelText: t('full_name'), prefixIcon: const Icon(Icons.person_outline_rounded))),
        const SizedBox(height: 14),
        TextField(keyboardType: TextInputType.emailAddress, decoration: InputDecoration(labelText: t('email'), prefixIcon: const Icon(Icons.mail_outline_rounded))),
        const SizedBox(height: 14),
        TextField(obscureText: true, decoration: InputDecoration(labelText: t('password'), prefixIcon: const Icon(Icons.lock_outline_rounded))),
        const SizedBox(height: 22),
        Text(t('profile_for'), style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15, color: Hm.ink)),
        const SizedBox(height: 10),
        Wrap(spacing: 8, runSpacing: 8, children: [
          for (final o in _opts)
            ChoiceChip(
              label: Text(t(o)),
              selected: _for == o,
              onSelected: (_) {
                tap();
                setState(() => _for = o);
              },
              selectedColor: Hm.primary700,
              labelStyle: TextStyle(color: _for == o ? Colors.white : Hm.ink, fontWeight: FontWeight.w600),
              showCheckmark: false,
              side: const BorderSide(color: Hm.slate200),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
            ),
        ]),
        const SizedBox(height: 22),
        Text(t('choose_mode'), style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15, color: Hm.ink)),
        const SizedBox(height: 10),
        Row(children: [
          Expanded(child: _ModeCard(0, _mode, Icons.public_rounded, 'mode_general', 'mode_general_d', () => setState(() => _mode = 0))),
          const SizedBox(width: 12),
          Expanded(child: _ModeCard(1, _mode, Icons.nightlight_round, 'mode_islamic', 'mode_islamic_d', () => setState(() => _mode = 1))),
        ]),
        const SizedBox(height: 18),
        TextField(decoration: InputDecoration(labelText: t('referral_code'), prefixIcon: const Icon(Icons.card_giftcard_rounded))),
        const SizedBox(height: 26),
        GradientButton(t('continue'), onTap: () => context.push('/otp')),
      ],
    );
  }
}

class _ModeCard extends StatelessWidget {
  final int i, sel;
  final IconData icon;
  final String title, desc;
  final VoidCallback onTap;
  const _ModeCard(this.i, this.sel, this.icon, this.title, this.desc, this.onTap);
  @override
  Widget build(BuildContext context) {
    final on = i == sel;
    final c = i == 1 ? Hm.emerald600 : Hm.primary700;
    return GestureDetector(
      onTap: () {
        tap();
        onTap();
      },
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 220),
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: on ? c.withValues(alpha: .07) : Colors.white,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: on ? c : Hm.slate200, width: on ? 2 : 1.2),
        ),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Icon(icon, color: c, size: 26),
          const SizedBox(height: 8),
          Text(t(title), style: TextStyle(fontWeight: FontWeight.w700, fontSize: 15.5, color: c)),
          const SizedBox(height: 4),
          Text(t(desc), style: const TextStyle(fontSize: 12.5, color: Hm.slate500, height: 1.35)),
        ]),
      ),
    );
  }
}

class OtpScreen extends StatelessWidget {
  const OtpScreen({super.key});
  @override
  Widget build(BuildContext context) {
    return _AuthScaffold(
      back: true,
      title: t('verify_otp'),
      subtitle: t('otp_sent'),
      children: [
        Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
          for (var i = 0; i < 6; i++)
            SizedBox(
              width: 48,
              child: TextField(
                textAlign: TextAlign.center,
                keyboardType: TextInputType.number,
                maxLength: 1,
                style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w700),
                decoration: const InputDecoration(counterText: '', contentPadding: EdgeInsets.symmetric(vertical: 14)),
                onChanged: (v) {
                  if (v.isNotEmpty) FocusScope.of(context).nextFocus();
                },
              ),
            ),
        ]),
        const SizedBox(height: 30),
        GradientButton(t('verify'), onTap: () => context.go('/wizard')),
      ],
    );
  }
}
